import 'server-only'
import en from '@devstack/i18n/site/en.json'
import ptBR from '@devstack/i18n/site/pt-BR.json'

export const locales = ['pt-BR', 'en'] as const
export type Locale = (typeof locales)[number]
export const defaultLocale: Locale = 'pt-BR'

export type Dictionary = typeof ptBR
const dictionaries: Record<Locale, Dictionary> = { 'pt-BR': ptBR, en }

export const hasLocale = (value: string): value is Locale =>
  (locales as readonly string[]).includes(value)

export const getDictionary = (locale: Locale) => dictionaries[locale]

/** Troca `{{nome}}` pelos valores, no mesmo formato do i18next usado no app. */
export const fill = (text: string, values: Record<string, string>) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => values[key] ?? '')

export const otherLocale = (locale: Locale): Locale => (locale === 'en' ? 'pt-BR' : 'en')
