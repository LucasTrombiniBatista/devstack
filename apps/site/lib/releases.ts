import { cacheLife } from 'next/cache'
import { REPO } from '@devstack/core/constants'

export type Release = {
  version: string
  publishedAt: string
  url: string
  msi: string | null
  exe: string | null
}

type GitHubRelease = {
  tag_name: string
  published_at: string
  html_url: string
  assets: { name: string; browser_download_url: string }[]
}

/** Última release no GitHub. Em cache por horas: uma release nova aparece sem novo deploy. */
export async function getLatestRelease(): Promise<Release | null> {
  'use cache'
  cacheLife('hours')
  try {
    const response = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    })
    if (!response.ok) return null
    const data = (await response.json()) as GitHubRelease
    const asset = (ext: string) =>
      data.assets.find((a) => a.name.endsWith(ext))?.browser_download_url ?? null
    return {
      version: data.tag_name.replace(/^v/, ''),
      publishedAt: data.published_at,
      url: data.html_url,
      msi: asset('.msi'),
      exe: asset('-setup.exe') ?? asset('.exe'),
    }
  } catch {
    return null
  }
}
