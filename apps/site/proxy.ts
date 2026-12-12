import { NextResponse, type NextRequest } from 'next/server'

const locales = ['pt-BR', 'en']

/** Escolhe o idioma pelo navegador: português para qualquer variante "pt", inglês no resto. */
function pickLocale(request: NextRequest) {
  const header = request.headers.get('accept-language') ?? ''
  const first = header.split(',')[0]?.trim().toLowerCase() ?? ''
  return first.startsWith('pt') || first === '' ? 'pt-BR' : 'en'
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hasLocale = locales.some((l) => pathname === `/${l}` || pathname.startsWith(`/${l}/`))
  // Arquivos (icon.svg, imagens) passam direto.
  if (hasLocale || /\.[a-z0-9]+$/i.test(pathname)) return
  request.nextUrl.pathname = `/${pickLocale(request)}${pathname === '/' ? '' : pathname}`
  return NextResponse.redirect(request.nextUrl)
}

export const config = {
  // Tudo menos os arquivos internos do Next.js; arquivos com extensão saem no início do proxy.
  matcher: ['/((?!_next).*)'],
}
