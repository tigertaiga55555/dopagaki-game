import { describe, expect, it } from 'vitest'
import { resolveTitleDef, titleLabelFor } from './titleLabel'

describe('[称号レアリティ可視化ラウンド] resolveTitleDef', () => {
  it('nullを渡すとnullを返す(未設定)', () => {
    expect(resolveTitleDef(null)).toBeNull()
  })

  it('不明なIDを渡すとnullを返す', () => {
    expect(resolveTitleDef('no-such-title-id')).toBeNull()
  })

  it('PASS限定称号のIDを渡すとkind:pass + PassTitleDefを返す', () => {
    const resolved = resolveTitleDef('pass_launch_campaign')
    expect(resolved).not.toBeNull()
    expect(resolved?.kind).toBe('pass')
    expect(resolved?.def.name).toBe('初代ドパガキ')
  })

  it('通常の実績称号のIDを渡すとkind:achievement + TitleDef(rarity込み)を返す', () => {
    const resolved = resolveTitleDef('dopa500')
    expect(resolved).not.toBeNull()
    expect(resolved?.kind).toBe('achievement')
    if (resolved?.kind === 'achievement') {
      expect(resolved.def.name).toBe('ドパガキの神')
      expect(resolved.def.rarity).toBe('mythic')
    }
  })

  it('SECRET実績の称号もkind:achievementとして解決できる(レアリティ自体はmythic扱い、SECRET判定は別途achievements.ts参照)', () => {
    const resolved = resolveTitleDef('endlessTripleCrown')
    expect(resolved?.kind).toBe('achievement')
    if (resolved?.kind === 'achievement') {
      expect(resolved.def.name).toBe('三冠王')
    }
  })
})

describe('titleLabelFor', () => {
  it('resolveTitleDefと同じ優先順位(PASS優先)で名前だけを返す', () => {
    expect(titleLabelFor(null)).toBeNull()
    expect(titleLabelFor('no-such-title-id')).toBeNull()
    expect(titleLabelFor('pass_launch_campaign')).toBe('初代ドパガキ')
    expect(titleLabelFor('dopa500')).toBe('ドパガキの神')
  })
})
