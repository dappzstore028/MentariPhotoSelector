import type { FileItem, MatchResult, MatchSummary, SelectionToken } from '../types'
import { normalizeName } from './parser'

export interface MatchOptions {
  fuzzy?: boolean
  fuzzyThreshold?: number
}

export function basenameWithoutExtension(fileName: string): string {
  return normalizeName(fileName.replace(/\.[^.]+$/u, ''))
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length
  let previous = Array.from({ length: b.length + 1 }, (_, index) => index)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= b.length; j += 1) {
      const insertion = current[j - 1] + 1
      const deletion = previous[j] + 1
      const substitution = previous[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      current[j] = Math.min(insertion, deletion, substitution)
    }
    previous = current
  }
  return previous[b.length]
}

function isNumericSuffixMatch(token: SelectionToken, base: string): boolean {
  if (!token.numericSuffix) return false
  const digits = base.match(/(\d+)$/u)?.[1]
  return Boolean(digits && digits.endsWith(token.numericSuffix))
}

export function matchFiles(
  tokens: SelectionToken[],
  files: FileItem[],
  options: MatchOptions = {},
): MatchResult[] {
  const fuzzy = options.fuzzy ?? false
  const threshold = options.fuzzyThreshold ?? 2
  const used = new Map<string, number>()

  return tokens.map((input) => {
    const exact = files.filter((file) => {
      const base = basenameWithoutExtension(file.name)
      return base === input.normalized || isNumericSuffixMatch(input, base)
    })

    let candidates = exact
    let suggestion: string | undefined
    if (!candidates.length && fuzzy && !input.numericSuffix) {
      const scored = files
        .map((file) => ({ file, distance: levenshtein(input.normalized, basenameWithoutExtension(file.name)) }))
        .filter(({ distance }) => distance <= threshold)
        .sort((a, b) => a.distance - b.distance)
      candidates = scored.slice(0, 4).map(({ file }) => file)
      suggestion = candidates[0]?.name
    }

    let status: MatchResult['status']
    let note: string | undefined
    if (!candidates.length) {
      status = 'missing'
      note = suggestion ? `Apakah maksud Anda ${suggestion}?` : undefined
    } else if (candidates.length > 1) {
      status = 'ambiguous'
      note = 'Satu input cocok dengan beberapa file.'
    } else if (used.has(candidates[0].id)) {
      status = 'duplicate'
      note = 'File yang sama sudah dipilih oleh input lain.'
    } else {
      status = 'found'
      if (suggestion) note = `Apakah maksud Anda ${suggestion}?`
    }

    if (candidates.length === 1) used.set(candidates[0].id, input.index)

    return {
      id: `${input.index}-${input.normalized}`,
      input,
      status,
      matches: candidates,
      selected: status === 'found' && !suggestion,
      suggestion,
      note,
    }
  })
}

export function summarizeMatches(results: MatchResult[]): MatchSummary {
  return results.reduce<MatchSummary>((summary, result) => {
    summary.total += 1
    summary[result.status] += 1
    return summary
  }, { total: 0, found: 0, missing: 0, duplicate: 0, ambiguous: 0 })
}
