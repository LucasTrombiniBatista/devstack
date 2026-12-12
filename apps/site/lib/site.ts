import { APP_NAME, REPO_URL } from '@devstack/core/constants'

export { APP_NAME, REPO_URL }

/** O app web é servido no mesmo domínio, em /app (ver docs/COMMUNITY.md). */
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? '/app/'
export const RELEASES_URL = `${REPO_URL}/releases`
