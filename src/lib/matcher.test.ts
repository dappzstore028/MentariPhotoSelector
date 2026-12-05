import { describe, expect, it } from 'vitest'
import { matchFiles, summarizeMatches } from './matcher'
import { parseSelectionList } from './parser'
import type { FileItem } from '../types'

const file = (id: string, name: string): FileItem => ({ id, name, path: name, relativePath: name, extension: `.${name.split('.').pop()}`, baseName: name.split('.')[0], size: 100, kind: 'raw' })

describe('matchFiles', () => {
  it('matches exact names without considering extension', () => {
    const result = matchFiles(parseSelectionList('DSC01234.JPG'), [file('1', 'DSC01234.ARW')])
    expect(result[0].status).toBe('found')
  })

  it('matches three to five trailing digits', () => {
    const result = matchFiles(parseSelectionList('8986'), [file('1', 'RYN08986.ARW')])
    expect(result[0].status).toBe('found')
  })

  it('marks one input matching multiple files as ambiguous', () => {
    const result = matchFiles(parseSelectionList('DSC01234'), [file('1', 'DSC01234.ARW'), file('2', 'DSC01234.JPG')])
    expect(result[0].status).toBe('ambiguous')
  })

  it('marks a repeated match as duplicate', () => {
    const result = matchFiles(parseSelectionList('DSC01234 DSC01234'), [file('1', 'DSC01234.ARW')])
    expect(result[0].status).toBe('found')
    expect(result[1].status).toBe('duplicate')
  })

  it('provides a fuzzy suggestion for a typo', () => {
    const result = matchFiles(parseSelectionList('DSC01235'), [file('1', 'DSC01234.ARW')], { fuzzy: true, fuzzyThreshold: 1 })
    expect(result[0].status).toBe('found')
    expect(result[0].suggestion).toBe('DSC01234.ARW')
  })

  it('summarizes all statuses', () => {
    const result = matchFiles(parseSelectionList('A001, MISSING, A001'), [file('1', 'A001.ARW')])
    expect(summarizeMatches(result)).toEqual({ total: 3, found: 1, missing: 1, duplicate: 1, ambiguous: 0 })
  })
})
