import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Markdown from 'react-markdown'
import { getChangelog } from '@/lib/changelog'
import { getDictionary, hasLocale } from '@/lib/i18n'

export async function generateMetadata({
  params,
}: PageProps<'/[lang]/changelog'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const dict = getDictionary(lang)
  return { title: dict.changelog.title, description: dict.changelog.lead }
}

export default async function ChangelogPage({ params }: PageProps<'/[lang]/changelog'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const dict = getDictionary(lang)
  const changelog = await getChangelog()

  return (
    <main className="mx-auto w-full max-w-3xl px-5 py-14">
      <h1 className="text-4xl font-extrabold">{dict.changelog.title}</h1>
      <p className="mt-3 text-lg text-muted-foreground">{dict.changelog.lead}</p>
      {lang !== 'pt-BR' && (
        <p className="mt-2 text-sm text-muted-foreground">{dict.changelog.onlyPortuguese}</p>
      )}
      <article lang="pt-BR" className="prose-changelog">
        <Markdown>{changelog}</Markdown>
      </article>
    </main>
  )
}
