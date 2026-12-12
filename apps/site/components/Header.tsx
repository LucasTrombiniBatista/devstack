import Link from 'next/link'
import type { Dictionary, Locale } from '@/lib/i18n'
import { APP_NAME, APP_URL, REPO_URL } from '@/lib/site'

type Props = { lang: Locale; other: Locale; dict: Dictionary }

export function Header({ lang, other, dict }: Props) {
  return (
    <header className="border-b border-border">
      <nav
        aria-label={APP_NAME}
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-4"
      >
        <Link href={`/${lang}`} className="mr-auto text-lg font-extrabold">
          {APP_NAME}
          <span aria-hidden className="text-primary">
            .
          </span>
        </Link>
        <Link href={`/${lang}/download`} className="text-sm font-semibold hover:text-primary">
          {dict.nav.download}
        </Link>
        <Link href={`/${lang}/changelog`} className="text-sm font-semibold hover:text-primary">
          {dict.nav.changelog}
        </Link>
        <a href={REPO_URL} className="text-sm font-semibold hover:text-primary">
          {dict.nav.github}
        </a>
        <Link
          href={`/${other}`}
          hrefLang={other}
          lang={other}
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          {dict.nav.language}
        </Link>
        <a
          href={APP_URL}
          className="rounded-lg bg-primary px-3.5 py-2 text-sm font-bold text-primary-foreground hover:opacity-90"
        >
          {dict.nav.openApp}
        </a>
      </nav>
    </header>
  )
}
