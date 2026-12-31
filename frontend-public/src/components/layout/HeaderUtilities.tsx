import { HandHeartIcon, MoonIcon, SunIcon } from '@/components/icons/index.tsx'
import { focusRing } from '@/components/layout/classes.ts'
import { Link } from 'react-router-dom'

type HeaderUtilitiesProps = {
  isDark: boolean
  onToggleTheme: () => void
}

export default function HeaderUtilities({ isDark, onToggleTheme }: HeaderUtilitiesProps) {
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors duration-200 ${
          isDark
            ? 'border-border/60 bg-foreground/5 text-muted hover:bg-foreground/10 hover:text-foreground'
            : 'border-white/20 bg-white/10 text-white/85 hover:bg-white/20 hover:text-white'
        }`}
        aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
        aria-pressed={isDark}
        title={isDark ? 'Passer au mode clair' : 'Passer au mode sombre'}
        onClick={onToggleTheme}
      >
        {isDark ? (
          <MoonIcon className="h-4 w-4" />
        ) : (
          <SunIcon className="h-4 w-4 text-primary" />
        )}
        <span className="sr-only">
          {isDark ? 'Mode sombre activé' : 'Mode clair activé'}
        </span>
      </button>

      <Link
        to="/don"
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-primary/40 bg-primary/10 text-primary transition-colors duration-200 hover:bg-primary/20 ${focusRing}`}
        aria-label="Faire un don"
        title="Faire un don"
      >
        <HandHeartIcon className="h-5 w-5" />
        <span className="sr-only">Faire un don</span>
      </Link>
    </div>
  )
}
