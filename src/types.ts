export type Language = 'id' | 'en'
export type ThemeMode = 'light' | 'dark' | 'system'
export type SourceKind = 'local' | 'drive'
export type InputMode = 'text' | 'jpeg-folder'
export type ConflictMode = 'skip' | 'overwrite' | 'rename'
export type SubfolderMode = 'none' | 'client' | 'date' | 'type'
export type ActionMode = 'copy' | 'move'
export type MatchStatus = 'found' | 'missing' | 'duplicate' | 'ambiguous'

export interface SelectionToken {
  index: number
  raw: string
  value: string
  normalized: string
  extension?: string
  numericSuffix?: string
}

export interface FileItem {
  id: string
  name: string
  path: string
  relativePath: string
  extension: string
  baseName: string
  size: number
  modifiedAt?: number
  kind: 'raw' | 'jpeg' | 'heic' | 'png' | 'other'
  file?: File
  handle?: unknown
  parentHandle?: unknown
  driveId?: string
  thumbUrl?: string
}

export interface MatchResult {
  id: string
  input: SelectionToken
  status: MatchStatus
  matches: FileItem[]
  selected: boolean
  suggestion?: string
  note?: string
}

export interface MatchSummary {
  total: number
  found: number
  missing: number
  duplicate: number
  ambiguous: number
}

export interface SourceMeta {
  kind: SourceKind | null
  name: string
  path?: string
  fileCount: number
  driveId?: string
}

export interface SessionRecord {
  id: string
  clientName: string
  date: string
  createdAt: string
  sourceName: string
  destinationName: string
  inputCount: number
  foundCount: number
  missingCount: number
  action: ActionMode
  selectionText?: string
  selectedExtensions?: string[]
}

export interface AppPreferences {
  language: Language
  theme: ThemeMode
  selectedExtensions: string[]
  fuzzy: boolean
  fuzzyThreshold: number
}

export interface AppState {
  step: 1 | 2 | 3 | 4
  language: Language
  theme: ThemeMode
  selectedExtensions: string[]
  source: SourceMeta
  destination: SourceMeta
  sourceFiles: FileItem[]
  sourceHandle?: unknown
  destinationHandle?: unknown
  scanSubfolders: boolean
  preserveStructure: boolean
  inputMode: InputMode
  selectionText: string
  selectionTokens: SelectionToken[]
  results: MatchResult[]
  fuzzy: boolean
  fuzzyThreshold: number
  clientName: string
  sessionDate: string
  conflictMode: ConflictMode
  subfolderMode: SubfolderMode
  actionMode: ActionMode
  renamePrefix: string
  renameSequential: boolean
  isExecuting: boolean
  executionProgress: number
  executionLabel: string
  sessions: SessionRecord[]
  totalProcessed: number
  timeSavedMinutes: number
  lastSessionAt?: string
  onboardingSeen: boolean
  setStep: (step: 1 | 2 | 3 | 4) => void
  setLanguage: (language: Language) => void
  setTheme: (theme: ThemeMode) => void
  setSelectedExtensions: (extensions: string[]) => void
  setSource: (source: SourceMeta, files?: FileItem[], handle?: unknown) => void
  setDestination: (destination: SourceMeta, handle?: unknown) => void
  setScanSubfolders: (value: boolean) => void
  setPreserveStructure: (value: boolean) => void
  setInputMode: (mode: InputMode) => void
  setSelectionText: (value: string) => void
  setSelectionTokens: (tokens: SelectionToken[]) => void
  setResults: (results: MatchResult[]) => void
  setFuzzy: (value: boolean) => void
  setFuzzyThreshold: (value: number) => void
  setClientName: (value: string) => void
  setSessionDate: (value: string) => void
  setConflictMode: (value: ConflictMode) => void
  setSubfolderMode: (value: SubfolderMode) => void
  setActionMode: (value: ActionMode) => void
  setRenamePrefix: (value: string) => void
  setRenameSequential: (value: boolean) => void
  setExecution: (isExecuting: boolean, progress?: number, label?: string) => void
  addSession: (session: SessionRecord) => void
  importSessions: (sessions: SessionRecord[]) => void
  setOnboardingSeen: (value: boolean) => void
  resetWorkspace: () => void
}

export const RAW_EXTENSIONS = ['.arw', '.cr2', '.cr3', '.nef', '.nrw', '.raf', '.rw2', '.orf', '.pef', '.dng']
export const JPEG_EXTENSIONS = ['.jpg', '.jpeg']
export const OTHER_EXTENSIONS = ['.heic', '.png']
export const ALL_EXTENSIONS = [...RAW_EXTENSIONS, ...JPEG_EXTENSIONS, ...OTHER_EXTENSIONS]

export const EXTENSION_GROUPS = [
  { key: 'sony', label: 'Sony', extensions: ['.arw'] },
  { key: 'canon', label: 'Canon', extensions: ['.cr2', '.cr3'] },
  { key: 'nikon', label: 'Nikon', extensions: ['.nef', '.nrw'] },
  { key: 'fujifilm', label: 'Fujifilm', extensions: ['.raf'] },
  { key: 'panasonic', label: 'Panasonic', extensions: ['.rw2'] },
  { key: 'olympus', label: 'Olympus', extensions: ['.orf'] },
  { key: 'pentax', label: 'Pentax', extensions: ['.pef'] },
  { key: 'dng', label: 'Leica / DNG', extensions: ['.dng'] },
  { key: 'jpeg', label: 'JPEG', extensions: ['.jpg', '.jpeg'] },
  { key: 'heic', label: 'HEIC', extensions: ['.heic'] },
  { key: 'png', label: 'PNG', extensions: ['.png'] },
] as const

export function kindForExtension(extension: string): FileItem['kind'] {
  const normalized = extension.toLowerCase()
  if (RAW_EXTENSIONS.includes(normalized)) return 'raw'
  if (JPEG_EXTENSIONS.includes(normalized)) return 'jpeg'
  if (normalized === '.heic') return 'heic'
  if (normalized === '.png') return 'png'
  return 'other'
}
