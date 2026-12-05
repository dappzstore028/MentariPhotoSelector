import { matchFiles } from '../lib/matcher'
import type { FileItem, SelectionToken } from '../types'

interface WorkerRequest {
  tokens: SelectionToken[]
  files: FileItem[]
  fuzzy: boolean
  fuzzyThreshold: number
}

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const { tokens, files, fuzzy, fuzzyThreshold } = event.data
  const results = matchFiles(tokens, files, { fuzzy, fuzzyThreshold })
  self.postMessage(results)
}
