import { describe, expect, it } from 'vitest'
import { formatRankLabel } from './rankDisplay'
import type { RankLabelWords } from '../i18n/sections/ranking'

const WORDS: RankLabelWords = {
  unplayed: '未プレイ',
  outOfRank: 'ランク外',
  ranked: (rank) => `${rank}位`,
}

describe('[順位表示統一ラウンド] formatRankLabel', () => {
  it('未プレイ(rankがnull)は「未プレイ」を返す', () => {
    expect(formatRankLabel(null, WORDS)).toBe('未プレイ')
  })

  it('100位以内はそのまま「{rank}位」を返す', () => {
    expect(formatRankLabel(1, WORDS)).toBe('1位')
    expect(formatRankLabel(50, WORDS)).toBe('50位')
    expect(formatRankLabel(100, WORDS)).toBe('100位')
  })

  it('101位以下(ランク外)は「ランク外」を返す(自己ベストの値自体は呼び出し元が別途表示する)', () => {
    expect(formatRankLabel(101, WORDS)).toBe('ランク外')
    expect(formatRankLabel(9999, WORDS)).toBe('ランク外')
  })

  it('[多言語対応ラウンド] 言語ごとに異なる文言セットをそのまま使い分ける', () => {
    const en: RankLabelWords = { unplayed: 'Not played', outOfRank: 'Unranked', ranked: (rank) => `#${rank}` }
    expect(formatRankLabel(null, en)).toBe('Not played')
    expect(formatRankLabel(12, en)).toBe('#12')
    expect(formatRankLabel(150, en)).toBe('Unranked')
  })
})
