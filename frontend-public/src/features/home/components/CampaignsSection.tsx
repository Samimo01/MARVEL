import { Link } from 'react-router-dom'
import CampaignList from '@/features/campaigns/components/CampaignList'

export default function CampaignsSection() {
  return (
    <section
      id="campagnes"
      aria-labelledby="campaigns-title"
      className="bg-surface-alt px-6 py-16 text-foreground sm:py-20"
    >
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="mb-9 max-w-3xl">
          <div className="mb-4 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-accent-text">
            <span className="h-[2px] w-6 bg-primary" />
            Campagnes
          </div>

          <h2
            id="campaigns-title"
            className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[2.6rem]"
          >
            Des projets à soutenir,{' '}
            <span className="text-primary">ici et maintenant.</span>
          </h2>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Choisissez la cause qui vous parle et suivez son avancée.
          </p>
        </div>

        <CampaignList />

        <div className="mt-9 flex justify-center">
          <Link
            to="/campagnes"
            className="inline-flex min-h-12 items-center justify-center gap-3 rounded-full border border-border px-7 text-sm font-bold text-foreground transition hover:border-primary hover:bg-primary-soft hover:text-accent-text"
          >
            Voir toutes les campagnes
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </section>
  )
}
