import Image from 'next/image'
import { notFound } from 'next/navigation'
import { getDictionary, hasLocale } from '@/lib/i18n'
import { APP_URL, REPO_URL } from '@/lib/site'
import boardDarkEn from '../../../../docs/assets/screenshots/en/01-quadro-dark.png'
import boardLightEn from '../../../../docs/assets/screenshots/en/01-quadro-light.png'
import boardDarkPt from '../../../../docs/assets/screenshots/pt-BR/01-quadro-dark.png'
import boardLightPt from '../../../../docs/assets/screenshots/pt-BR/01-quadro-light.png'

const shots = {
  'pt-BR': { light: boardLightPt, dark: boardDarkPt },
  en: { light: boardLightEn, dark: boardDarkEn },
}

const featureKeys = ['board', 'capture', 'focus', 'week', 'lobby', 'local'] as const

export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params
  if (!hasLocale(lang)) notFound()
  const dict = getDictionary(lang)
  const shot = shots[lang]

  return (
    <main>
      <section className="mx-auto max-w-6xl px-5 pt-14 pb-10 text-center">
        <h1 className="mx-auto max-w-3xl text-4xl leading-[1.05] font-extrabold text-balance sm:text-5xl">
          {dict.home.title}
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-lg text-pretty text-muted-foreground">
          {dict.home.lead}
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href={`/${lang}/download`}
            className="rounded-lg bg-primary px-5 py-3 font-bold text-primary-foreground hover:opacity-90"
          >
            {dict.home.ctaDownload}
          </a>
          <a
            href={APP_URL}
            className="rounded-lg border-2 border-border px-5 py-3 font-bold hover:border-primary"
          >
            {dict.home.ctaWeb}
          </a>
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-5">
        <div className="overflow-hidden rounded-xl border border-border shadow-xl">
          <Image
            src={shot.light}
            alt={dict.home.screenshotAlt}
            priority
            sizes="(min-width: 1152px) 1112px, 100vw"
            className="block dark:hidden"
          />
          <Image
            src={shot.dark}
            alt={dict.home.screenshotAlt}
            sizes="(min-width: 1152px) 1112px, 100vw"
            className="hidden dark:block"
          />
        </div>
      </div>

      <section className="mx-auto max-w-6xl px-5 py-16" aria-labelledby="features">
        <h2 id="features" className="text-3xl font-extrabold">
          {dict.home.featuresTitle}
        </h2>
        <ul className="mt-8 grid gap-x-10 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
          {featureKeys.map((key) => (
            <li key={key}>
              <h3 className="text-lg font-bold">{dict.home.features[key].title}</h3>
              <p className="mt-1.5 text-muted-foreground">{dict.home.features[key].text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-4 px-5 py-10">
          <div className="mr-auto">
            <h2 className="text-2xl font-extrabold">{dict.home.openSourceTitle}</h2>
            <p className="mt-1 opacity-90">{dict.home.openSourceText}</p>
          </div>
          <a
            href={REPO_URL}
            className="rounded-lg bg-primary-foreground px-5 py-3 font-bold text-primary hover:opacity-90"
          >
            {dict.nav.github}
          </a>
        </div>
      </section>
    </main>
  )
}
