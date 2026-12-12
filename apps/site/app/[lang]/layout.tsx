import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Footer } from '@/components/Footer'
import { Header } from '@/components/Header'
import { getDictionary, hasLocale, locales, otherLocale } from '@/lib/i18n'
import { APP_NAME } from '@/lib/site'
import '../globals.css'

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export async function generateMetadata({ params }: LayoutProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params
  if (!hasLocale(lang)) return {}
  const dict = getDictionary(lang)
  return {
    metadataBase: new URL(process.env.SITE_URL ?? 'http://localhost:3100'),
    title: { default: `${APP_NAME}: ${dict.home.title}`, template: `%s · ${APP_NAME}` },
    description: dict.meta.description,
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(locales.map((l) => [l, `/${l}`])),
    },
    openGraph: { siteName: APP_NAME, locale: lang.replace('-', '_'), type: 'website' },
  }
}

// Segue o tema do sistema antes da primeira pintura, para não piscar claro no escuro.
const themeScript = `document.documentElement.classList.toggle('dark',matchMedia('(prefers-color-scheme: dark)').matches)`

export default async function LangLayout({ children, params }: LayoutProps<'/[lang]'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const dict = getDictionary(lang)
  return (
    <html lang={lang} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Header lang={lang} other={otherLocale(lang)} dict={dict} />
        {children}
        <Footer dict={dict} />
      </body>
    </html>
  )
}
