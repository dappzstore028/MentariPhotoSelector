import { describe, expect, it } from 'vitest'
import { parseSelectionList, tokenHasDuplicate } from './parser'

describe('parseSelectionList', () => {
  it('removes leading sequence numbers', () => {
    const [token] = parseSelectionList('1. RYN08986')
    expect(token.value).toBe('RYN08986')
    expect(token.normalized).toBe('ryn08986')
  })

  it('strips known extensions and captures numeric suffixes', () => {
    const tokens = parseSelectionList('RYN08986.JPG, 8986, 123')
    expect(tokens[0].extension).toBe('.jpg')
    expect(tokens[0].value).toBe('RYN08986')
    expect(tokens[1].numericSuffix).toBe('8986')
    expect(tokens[2].numericSuffix).toBe('123')
  })

  it('accepts newlines, semicolons, commas and spaces', () => {
    expect(parseSelectionList('A001; A002, A003\nA004 A005')).toHaveLength(5)
  })

  it('keeps duplicate inputs visible for review', () => {
    const tokens = parseSelectionList('RYN08986, RYN08986')
    expect(tokenHasDuplicate(tokens, tokens[0])).toBe(true)
  })

  it('normalizes trailing punctuation and whitespace', () => {
    expect(parseSelectionList('  DSC00123...  ')[0].normalized).toBe('dsc00123')
  })
})
