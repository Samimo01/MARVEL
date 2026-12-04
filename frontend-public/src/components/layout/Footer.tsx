import { Link } from 'react-router-dom'

export const PUBLIC_FOOTER_TEXT = '© MARVEL'

type FooterProps = {
  text?: string
}

export default function Footer({ text = PUBLIC_FOOTER_TEXT }: FooterProps) {
  const copyright = text.replace('©', `© ${new Date().getFullYear()}`)

  return (
    <footer className="border-t border-border bg-surface-muted py-12">
      <div className="mx-auto w-[min(1180px,calc(100%-48px))]">
        <div className="flex flex-col justify-between gap-10 md:flex-row">
          <div className="max-w-md">
            <Link
              to="/"
              aria-label="MARVEL, retour à l'accueil"
              className="text-2xl font-black tracking-[0.14em] text-foreground"
            >
              MAR<span className="text-primary">V</span>EL
            </Link>

            <p className="mt-4 text-sm leading-relaxed text-muted">
              Mouvement Associatif pour la Redistribution des Valeurs et
              l’Entraide Locale
            </p>
          </div>

          <nav aria-label="Liens de pied de page">
            <ul className="grid grid-cols-2 gap-x-8 gap-y-4 text-sm text-muted">
              <li><a href="#campagnes" className="hover:text-foreground">Campagnes</a></li>
              <li><a href="#evenements" className="hover:text-foreground">Événements</a></li>
              <li><a href="#inscription" className="hover:text-foreground">Inscription</a></li>
              <li><a href="#aide" className="hover:text-foreground">Demander une aide</a></li>
              <li><span>Contact</span></li>
              <li><span>Mentions légales</span></li>
              <li><span>Confidentialité</span></li>
            </ul>
          </nav>
        </div>

        <div className="mt-9 flex flex-col justify-between gap-3 border-t border-border pt-5 text-xs text-muted sm:flex-row">
          <span>{copyright}</span>
          <span>Maquette de démonstration · photos d’illustration</span>
        </div>
      </div>
    </footer>
  )
}
