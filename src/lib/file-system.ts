import JSZip from 'jszip'
import type { ConflictMode, FileItem, SourceKind, SubfolderMode } from '../types'
import { ALL_EXTENSIONS, kindForExtension } from '../types'

export interface ScanOptions {
  recursive: boolean
  extensions: string[]
  onProgress?: (count: number) => void
}

export interface ExecutionOptions {
  action: 'copy' | 'move'
  conflict: ConflictMode
  preserveStructure: boolean
  subfolderMode: SubfolderMode
  clientName: string
  date: string
  sequential: boolean
  prefix: string
  signal?: { cancelled: boolean; paused: boolean }
  onProgress?: (progress: number, label: string) => void
}

export interface ExecutionLogEntry {
  source: string
  destination: string
  name: string
  sourceHandle?: unknown
  sourceParentHandle?: unknown
  destinationHandle?: unknown
}

export const supportsDirectoryPicker = (): boolean => typeof window !== 'undefined' && 'showDirectoryPicker' in window

export function extensionOf(name: string): string {
  const match = name.match(/\.[^.]+$/u)
  return match ? match[0].toLowerCase() : ''
}

export function makeFileItem(file: File, path = file.name): FileItem {
  const extension = extensionOf(file.name)
  const relativePath = path.replaceAll('\\', '/')
  return {
    id: `${relativePath}-${file.size}-${file.lastModified}`,
    name: file.name,
    path: relativePath,
    relativePath,
    extension,
    baseName: file.name.replace(/\.[^.]+$/u, ''),
    size: file.size,
    modifiedAt: file.lastModified,
    kind: kindForExtension(extension),
    file,
    thumbUrl: extension === '.jpg' || extension === '.jpeg' || extension === '.png' ? URL.createObjectURL(file) : undefined,
  }
}

export function filterFiles(files: FileItem[], extensions: string[]): FileItem[] {
  const allowed = new Set(extensions.length ? extensions.map((ext) => ext.toLowerCase()) : ALL_EXTENSIONS)
  return files.filter((file) => allowed.has(file.extension.toLowerCase()))
}

async function scanDirectoryHandle(
  handle: any,
  path: string,
  options: ScanOptions,
  results: FileItem[],
): Promise<void> {
  for await (const [name, entry] of handle.entries()) {
    const childPath = path ? `${path}/${name}` : name
    if (entry.kind === 'directory' && options.recursive) {
      await scanDirectoryHandle(entry, childPath, options, results)
      continue
    }
    if (entry.kind !== 'file') continue
    const extension = extensionOf(name)
    if (options.extensions.length && !options.extensions.includes(extension)) continue
    const file = await entry.getFile()
    results.push({ ...makeFileItem(file, childPath), handle: entry, parentHandle: handle })
    options.onProgress?.(results.length)
  }
}

export async function scanDirectory(handle: unknown, options: ScanOptions): Promise<FileItem[]> {
  const results: FileItem[] = []
  await scanDirectoryHandle(handle, '', options, results)
  return results
}

export function fileListToItems(fileList: FileList | File[]): FileItem[] {
  return Array.from(fileList).map((file) => makeFileItem(file, (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name))
}

function sanitizeSegment(value: string): string {
  return value.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').slice(0, 80) || 'Mentari'
}

async function ensureDirectory(root: any, path: string): Promise<any> {
  let current = root
  for (const segment of path.split('/').filter(Boolean)) {
    current = await current.getDirectoryHandle(segment, { create: true })
  }
  return current
}

function outputName(file: FileItem, index: number, options: ExecutionOptions): string {
  const extension = extensionOf(file.name)
  if (!options.sequential && !options.prefix.trim()) return file.name
  const prefix = options.prefix.trim() ? `${sanitizeSegment(options.prefix)}_` : ''
  return options.sequential ? `${prefix}${String(index + 1).padStart(3, '0')}${extension}` : `${prefix}${file.name}`
}

function subfolderPath(options: ExecutionOptions, file: FileItem): string {
  if (options.subfolderMode === 'client') return sanitizeSegment(options.clientName)
  if (options.subfolderMode === 'date') return options.date || new Date().toISOString().slice(0, 10)
  if (options.subfolderMode === 'type') return file.kind.toUpperCase()
  return ''
}

async function writeOneFile(root: any, file: FileItem, targetName: string, targetPath: string, conflict: ConflictMode): Promise<any> {
  const targetDirectory = await ensureDirectory(root, targetPath)
  let resolvedName = targetName
  if (conflict === 'rename') {
    let counter = 1
    while (true) {
      try {
        await targetDirectory.getFileHandle(resolvedName)
        const dot = targetName.lastIndexOf('.')
        const stem = dot > 0 ? targetName.slice(0, dot) : targetName
        const extension = dot > 0 ? targetName.slice(dot) : ''
        resolvedName = `${stem} (${counter})${extension}`
        counter += 1
      } catch {
        break
      }
    }
  }
  if (conflict === 'skip') {
    try {
      await targetDirectory.getFileHandle(resolvedName)
      return { skipped: true, handle: undefined }
    } catch {
      // The target does not exist.
    }
  }
  const targetFile = await targetDirectory.getFileHandle(resolvedName, { create: true })
  const writable = await targetFile.createWritable()
  const source = file.file ?? ((file.handle as any)?.getFile ? await (file.handle as any).getFile() : undefined)
  if (!source) throw new Error(`File ${file.name} tidak dapat dibaca oleh browser.`)
  await writable.write(await source.arrayBuffer())
  await writable.close()
  return { skipped: false, handle: targetFile }
}

export async function executeLocal(
  files: FileItem[],
  destinationHandle: unknown,
  options: ExecutionOptions,
): Promise<ExecutionLogEntry[]> {
  if (!destinationHandle) throw new Error('Folder tujuan belum dipilih.')
  const root = destinationHandle as any
  const log: ExecutionLogEntry[] = []
  for (let index = 0; index < files.length; index += 1) {
    while (options.signal?.paused && !options.signal.cancelled) await new Promise((resolve) => setTimeout(resolve, 120))
    if (options.signal?.cancelled) break
    const file = files[index]
    const preservePath = options.preserveStructure ? file.relativePath.split('/').slice(0, -1).join('/') : ''
    const targetPath = [subfolderPath(options, file), preservePath].filter(Boolean).join('/')
    const targetName = outputName(file, index, options)
    const result = await writeOneFile(root, file, targetName, targetPath, options.conflict)
    if (!result.skipped) {
      if (options.action === 'move') {
        if (file.parentHandle && typeof (file.parentHandle as any).removeEntry === 'function') await (file.parentHandle as any).removeEntry(file.name)
        else if (file.handle && typeof (file.handle as any).remove === 'function') await (file.handle as any).remove()
      }
      log.push({ source: file.path, destination: `${targetPath}/${targetName}`.replace(/^\//, ''), name: targetName, sourceHandle: file.handle, sourceParentHandle: file.parentHandle, destinationHandle: result.handle })
    }
    options.onProgress?.(((index + 1) / files.length) * 100, file.name)
  }
  return log
}

export async function downloadZip(files: FileItem[], zipName = 'mentari-photo-selection.zip'): Promise<void> {
  const zip = new JSZip()
  for (const file of files) {
    if (!file.file) continue
    zip.file(file.relativePath || file.name, file.file)
  }
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = zipName
  anchor.click()
  URL.revokeObjectURL(url)
}

export async function readTextFile(file: File): Promise<string> {
  return file.text()
}

export function isSupportedSourceKind(kind: SourceKind | null): boolean {
  return kind === 'local' || kind === 'drive'
}
