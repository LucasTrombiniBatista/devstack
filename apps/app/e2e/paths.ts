import { fileURLToPath } from 'node:url'

/** O DevStack.md fica na raiz do monorepo; o caminho não depende da pasta em que o teste roda. */
export const DEVSTACK_MD = fileURLToPath(new URL('../../../DevStack.md', import.meta.url))
