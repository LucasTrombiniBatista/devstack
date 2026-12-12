import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { ImageResponse } from 'next/og'
import { getDictionary, hasLocale, locales, type Locale } from '@/lib/i18n'
import { APP_NAME } from '@/lib/site'

export const size = { width: 1200, height: 630 }
export const contentType = 'image/png'
export const alt = APP_NAME

// O gerador não lê variáveis CSS: estas são as cores do tema claro em packages/ui/theme.css.
const colors = {
  background: '#f1eadc',
  foreground: '#25272a',
  primary: '#b81437',
  muted: '#5c6066',
}

// Cada leitura com o caminho escrito por extenso (o build roda em apps/site): com caminho
// montado em tempo de execução, o Next.js empacotaria o projeto inteiro junto do servidor.
const loadFont = () =>
  readFile(path.join(process.cwd(), 'assets/fonts/nunito-latin-800-normal.woff'))

const loadBoard = (locale: Locale) =>
  locale === 'en'
    ? readFile(path.join(process.cwd(), '../../docs/assets/screenshots/en/01-quadro-light.png'))
    : readFile(path.join(process.cwd(), '../../docs/assets/screenshots/pt-BR/01-quadro-light.png'))

const dataUrl = (png: Buffer) => `data:image/png;base64,${png.toString('base64')}`

// Uma imagem por idioma, gerada no build.
export function generateStaticParams() {
  return locales.map((lang) => ({ lang }))
}

export default async function OpenGraphImage({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const locale: Locale = hasLocale(lang) ? lang : 'pt-BR'
  const dict = getDictionary(locale)
  const [bold, board] = await Promise.all([loadFont(), loadBoard(locale).then(dataUrl)])

  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: colors.background,
        color: colors.foreground,
        fontFamily: 'Nunito',
        padding: '64px 72px 0',
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', fontSize: 34, fontWeight: 800 }}>
        {APP_NAME}
        <span style={{ color: colors.primary }}>.</span>
      </div>
      <div
        style={{
          marginTop: 24,
          fontSize: 60,
          fontWeight: 800,
          lineHeight: 1.05,
          maxWidth: 760,
        }}
      >
        {dict.home.title}
      </div>
      {/* O quadro sangra pela borda de baixo e da direita: é a "foto" do produto. */}
      <img
        src={board}
        alt=""
        width={900}
        height={562}
        style={{
          position: 'absolute',
          left: 300,
          top: 330,
          borderRadius: 16,
          border: `2px solid ${colors.primary}`,
          boxShadow: '0 20px 60px rgba(37, 39, 42, 0.25)',
        }}
      />
    </div>,
    {
      ...size,
      fonts: [{ name: 'Nunito', data: bold, weight: 800, style: 'normal' }],
    },
  )
}
