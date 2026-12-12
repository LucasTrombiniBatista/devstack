import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { cacheLife } from 'next/cache'

/** O CHANGELOG.md da raiz, sem o cabeçalho de apresentação (tudo antes da primeira versão). */
export async function getChangelog(): Promise<string> {
  'use cache'
  cacheLife('max')
  const text = await readFile(
    // O build roda em apps/site; a página sai pronta no build, então não depende do servidor.
    path.join(process.cwd(), '..', '..', 'CHANGELOG.md'),
    'utf8',
  )
  const start = text.search(/^## \[/m)
  return start === -1 ? text : text.slice(start)
}
