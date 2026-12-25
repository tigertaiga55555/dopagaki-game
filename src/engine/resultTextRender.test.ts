import { describe, expect, it } from 'vitest'
import { crimeRecordEn } from '../i18n/sections/crimeRecord.en'
import { crimeRecordJa } from '../i18n/sections/crimeRecord.ja'
import { resultCommentEn } from '../i18n/sections/resultComment.en'
import { resultCommentJa } from '../i18n/sections/resultComment.ja'
import type { CrimeRecordEntry, ResultCommentDescriptor } from '../types'
import { renderCrimeRecord, renderResultComment } from './resultTextRender'

describe('renderResultComment: 構造化データ(ResultCommentDescriptor)からlocale別の表示文字列へ変換する', () => {
  const kinds: ResultCommentDescriptor[] = [
    { kind: 'nearMissOne' },
    { kind: 'nearMissClose' },
    { kind: 'over100' },
    { kind: 'exactly100' },
    { kind: 'great' },
    { kind: 'good' },
    { kind: 'okay' },
    { kind: 'default' },
    { kind: 'finalTrialCleared200' },
    { kind: 'finalTrialZeroCleared' },
    { kind: 'challenge500Cleared' },
    { kind: 'challenge500Floor400' },
    { kind: 'challenge500Floor300' },
    { kind: 'challenge500Floor200' },
  ]

  it.each(kinds)('%o: ja/enどちらも空文字にならず、localeで異なる文字列を返す', (descriptor) => {
    const ja = renderResultComment(descriptor, resultCommentJa)
    const en = renderResultComment(descriptor, resultCommentEn)
    expect(ja.length).toBeGreaterThan(0)
    expect(en.length).toBeGreaterThan(0)
    expect(ja).not.toBe(en)
  })

  it('finalTrialProgress: trialsCleared数値をja/enどちらの文面にも反映する', () => {
    const descriptor: ResultCommentDescriptor = { kind: 'finalTrialProgress', trialsCleared: 9 }
    expect(renderResultComment(descriptor, resultCommentJa)).toContain('9 / 16')
    expect(renderResultComment(descriptor, resultCommentEn)).toContain('9 / 16')
  })
})

describe('renderCrimeRecord: 構造化データ(CrimeRecordEntry)からlocale別の表示文字列へ変換する', () => {
  it('comboLostToNoPress: 数値パラメータがja/en両方の文面に反映される', () => {
    const entry: CrimeRecordEntry = { kind: 'comboLostToNoPress', combo: 12 }
    expect(renderCrimeRecord(entry, crimeRecordJa)).toContain('12')
    expect(renderCrimeRecord(entry, crimeRecordEn)).toContain('12')
  })

  it('noPressFails: total/failsの両方が反映される', () => {
    const entry: CrimeRecordEntry = { kind: 'noPressFails', total: 5, fails: 3 }
    const ja = renderCrimeRecord(entry, crimeRecordJa)
    const en = renderCrimeRecord(entry, crimeRecordEn)
    expect(ja).toContain('5')
    expect(ja).toContain('3')
    expect(en).toContain('5')
    expect(en).toContain('3')
  })

  it('fastestReaction: msが秒(小数点2桁)へ整形され、単位はlocaleごとに異なる(秒/s)', () => {
    const entry: CrimeRecordEntry = { kind: 'fastestReaction', ms: 423 }
    expect(renderCrimeRecord(entry, crimeRecordJa)).toBe('最速反応 0.42秒')
    expect(renderCrimeRecord(entry, crimeRecordEn)).toBe('Fastest reaction: 0.42s')
  })

  it('findTarget: icon(絵文字)がそのまま文面に含まれる', () => {
    const entry: CrimeRecordEntry = { kind: 'findTarget', icon: '🍎', ms: 1200 }
    expect(renderCrimeRecord(entry, crimeRecordJa)).toContain('🍎')
    expect(renderCrimeRecord(entry, crimeRecordEn)).toContain('🍎')
  })

  it('全16種のCrimeRecordEntry kindについて、ja/enどちらも空文字を返さない', () => {
    const entries: CrimeRecordEntry[] = [
      { kind: 'comboLostToNoPress', combo: 1 },
      { kind: 'noPressFails', total: 1, fails: 1 },
      { kind: 'maxTapsInOneSecond', taps: 1 },
      { kind: 'fastestReaction', ms: 100 },
      { kind: 'maxCombo', combo: 1 },
      { kind: 'earlyPress', count: 1 },
      { kind: 'overPress', count: 1 },
      { kind: 'stopAt100', stopped: 1 },
      { kind: 'notificationClearRed', count: 1, ms: 100 },
      { kind: 'sequenceTap', ms: 100 },
      { kind: 'findTarget', icon: '⭐', ms: 100 },
      { kind: 'releaseZoneOver', ms: 100 },
      { kind: 'shortVideoSkip', ms: 100 },
      { kind: 'colorWordFooled', count: 1 },
      { kind: 'notifRush', count: 1, ms: 100 },
      { kind: 'rapidStopRedTaps', count: 1 },
    ]
    for (const entry of entries) {
      expect(renderCrimeRecord(entry, crimeRecordJa).length).toBeGreaterThan(0)
      expect(renderCrimeRecord(entry, crimeRecordEn).length).toBeGreaterThan(0)
    }
  })
})
