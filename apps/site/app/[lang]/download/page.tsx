import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { fill, getDictionary, hasLocale } from '@/lib/i18n'
import { getLatestRelease } from '@/lib/releases'
import { APP_URL, RELEASES_URL } from '@/lib/site'

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/download'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const dict = getDictionary(lang)
  return { title: dict.download.title, description: dict.download.lead }
}

export default async function DownloadPage({ params }: PageProps<'/[lang]/download'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const dict = getDictionary(lang)
  const release = await getLatestRelease()
  const date = release
    ? new Intl.DateTimeFormat(lang, { dateStyle: 'long', timeZone: 'UTC' }).format(
        new Date(release.publishedAt),
      )
    : null

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14">
      <h1 className="text-4xl font-extrabold">{dict.download.title}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{dict.download.lead}</p>

      <section className="mt-10 rounded-xl border-2 border-border p-6">
        {release ? (
          <>
            <h2 className="text-2xl font-extrabold">
              {fill(dict.download.latest, { version: release.version })}
            </h2>
            {date && (
              <p className="mt-1 text-sm text-muted-foreground">
                {fill(dict.download.publishedOn, { date })}
              </p>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              {release.msi && (
                <a
                  href={release.msi}
                  className="rounded-lg bg-primary px-5 py-3 font-bold text-primary-foreground hover:opacity-90"
                >
                  {dict.download.msi}
                </a>
              )}
              {release.exe && (
                <a
                  href={release.exe}
                  className="rounded-lg border-2 border-border px-5 py-3 font-bold hover:border-primary"
                >
                  {dict.download.exe}
                </a>
              )}
              <a href={APP_URL} className="px-2 py-3 font-bold text-primary hover:underline">
                {dict.home.ctaWeb}
              </a>
            </div>
          </>
        ) : (
          <p role="status">{dict.download.unavailable}</p>
        )}
        <a
          href={RELEASES_URL}
          className="mt-6 inline-block text-sm text-muted-foreground underline underline-offset-2"
        >
          {dict.download.allReleases}
        </a>
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold">{dict.download.smartScreenTitle}</h2>
        <p className="mt-1.5 text-muted-foreground">{dict.download.smartScreenText}</p>
      </section>
    </main>
  )
}
