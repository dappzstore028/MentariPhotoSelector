import type { SelectionToken } from '../types'

const KNOWN_EXTENSIONS = new Set([
  '.arw', '.cr2', '.cr3', '.nef', '.nrw', '.raf', '.rw2', '.orf', '.pef', '.dng',
  '.jpg', '.jpeg', '.heic', '.png',
])

export function normalizeName(value: string): string {
  return value
    .trim()
    .replace(/[\u200B\uFEFF]/g, '')
    .replace(/[.\s]+$/g, '')
    .toLocaleLowerCase()
}

function stripLeadingIndex(value: string): string {
  return value.replace(/^\s*\d+\s*(?:[.)\-:]|•)\s*/u, '')
}

function cleanToken(raw: string): { value: string; extension?: string } {
  let value = stripLeadingIndex(raw.trim())
    .replace(/[\u0000-\u001F]/g, ' ')
    .replace(/[.\s]+$/g, '')
    .trim()

  const extensionMatch = value.match(/(\.[a-z0-9]{2,5})$/i)
  const extension = extensionMatch?.[1]?.toLowerCase()
  if (extension && KNOWN_EXTENSIONS.has(extension)) {
    value = value.slice(0, -extension.length).replace(/[.\s]+$/g, '')
  }

  return { value, extension }
}

/**
 * Parse a pasted client list. Delimiters can be newlines, commas, semicolons,
 * or whitespace. A leading row number and a known file extension are ignored.
 */
export function parseSelectionList(input: string): SelectionToken[] {
  const rows = input.replace(/\r/g, '').split(/[\n,;]+/u)
  const values: string[] = []

  for (const row of rows) {
    const stripped = row.trim()
    if (!stripped) continue
    const withoutIndex = stripLeadingIndex(stripped)
    const pieces = withoutIndex.split(/\s+/u).filter(Boolean)
    // A whitespace-separated row is a list unless it looks like a filename
    // with an intentional space. Camera filenames almost never contain spaces.
    values.push(...(pieces.length > 1 ? pieces : [withoutIndex]))
  }

  return values.map((raw, index) => {
    const cleaned = cleanToken(raw)
    const normalized = normalizeName(cleaned.value)
    const numericSuffix = /^\d{3,5}$/u.test(normalized) ? normalized : undefined
    return {
      index,
      raw,
      value: cleaned.value,
      normalized,
      extension: cleaned.extension,
      numericSuffix,
    }
  }).filter((token) => token.normalized.length > 0)
}

export function uniqueTokens(tokens: SelectionToken[]): SelectionToken[] {
  const seen = new Set<string>()
  return tokens.filter((token) => {
    if (seen.has(token.normalized)) return false
    seen.add(token.normalized)
    return true
  })
}

export function tokenHasDuplicate(tokens: SelectionToken[], token: SelectionToken): boolean {
  return tokens.filter((candidate) => candidate.normalized === token.normalized).length > 1
}
