import type { FileItem, SourceKind } from '../types'

export interface StorageFolder {
  id?: string
  name: string
  path?: string
}

/** Provider contract used by the workspace. Dropbox and OneDrive can implement this without changing the wizard. */
export interface StorageAdapter {
  readonly kind: SourceKind
  connect(): Promise<void>
  pickFolder(): Promise<StorageFolder>
  listFiles(folderId: string, recursive: boolean): Promise<FileItem[]>
  copy(fileId: string, destinationFolderId: string, name?: string): Promise<void>
  move(fileId: string, destinationFolderId: string, previousParentId?: string): Promise<void>
}
