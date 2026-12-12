import type { Dictionary } from '@/lib/i18n'
import { APP_NAME, REPO_URL } from '@/lib/site'

export function Footer({ dict }: { dict: Dictionary }) {
  return (
    <footer className="mt-auto border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-wrap gap-x-6 gap-y-1 px-5 py-6 text-sm text-muted-foreground">
        <span className="font-bold text-foreground">{APP_NAME}</span>
        <span>{dict.footer.localFirst}</span>
        <a href={`${REPO_URL}/blob/main/LICENSE`} className="ml-auto hover:text-foreground">
          {dict.footer.license}
        </a>
      </div>
    </footer>
  )
}
