import { Link } from 'react-router-dom'
import CampaignList from '@/features/campaigns/components/CampaignList'

export default function CampaignsSection() {
  return (
    <section
      id="campagnes"
      aria-labelledby="campaigns-title"
      className="bg-surface px-6 py-20 text-foreground sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="mb-12 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
              Agir concrètement
            </p>

            <h2
              id="campaigns-title"
              className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
            >
              Des projets à soutenir, ici et maintenant
            </h2>

            <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
              Chaque campagne répond à un besoin réel. Découvrez les projets
              et contribuez selon vos possibilités.
            </p>
          </div>

          <Link
            to="/campagnes"
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-border px-6 text-sm font-bold text-foreground transition hover:border-primary hover:text-primary sm:self-auto"
          >
            Toutes les campagnes
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        <CampaignList />
      </div>
    </section>
  )
}
