import { describe, expect, it } from 'vitest'
import { buildAppleAppSiteAssociation } from './appleAppSiteAssociation'

describe('buildAppleAppSiteAssociation', () => {
  it('falls back to the placeholder team ID when none is provided', () => {
    const body = JSON.parse(buildAppleAppSiteAssociation())
    expect(body.applinks.details[0].appID).toBe('TEAMID_PLACEHOLDER.com.yugonakai.dopagakigame')
  })

  it('falls back to the placeholder team ID when given an empty/whitespace string', () => {
    expect(JSON.parse(buildAppleAppSiteAssociation('')).applinks.details[0].appID).toBe(
      'TEAMID_PLACEHOLDER.com.yugonakai.dopagakigame',
    )
    expect(JSON.parse(buildAppleAppSiteAssociation('   ')).applinks.details[0].appID).toBe(
      'TEAMID_PLACEHOLDER.com.yugonakai.dopagakigame',
    )
  })

  it('uses the real team ID once configured', () => {
    const body = JSON.parse(buildAppleAppSiteAssociation('ABCDE12345'))
    expect(body.applinks.details[0].appID).toBe('ABCDE12345.com.yugonakai.dopagakigame')
  })

  it('declares both share URL path prefixes (/challenge/* and /s/*), matching challenge/url.ts and share/resultShareUrl.ts', () => {
    const body = JSON.parse(buildAppleAppSiteAssociation('ABCDE12345'))
    expect(body.applinks.details[0].paths).toEqual(['/challenge/*', '/s/*'])
  })
})
