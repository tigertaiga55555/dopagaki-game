import { describe, expect, it } from 'vitest'
import { formatRankLabel } from './rankDisplay'

describe('[順位表示統一ラウンド] formatRankLabel', () => {
  it('未プレイ(rankがnull)は「未プレイ」を返す', () => {
    expect(formatRankLabel(null)).toBe('未プレイ')
  })

  it('100位以内はそのまま「{rank}位」を返す', () => {
    expect(formatRankLabel(1)).toBe('1位')
    expect(formatRankLabel(50)).toBe('50位')
    expect(formatRankLabel(100)).toBe('100位')
  })

  it('101位以下(ランク外)は「ランク外」を返す(自己ベストの値自体は呼び出し元が別途表示する)', () => {
    expect(formatRankLabel(101)).toBe('ランク外')
    expect(formatRankLabel(9999)).toBe('ランク外')
  })
})
