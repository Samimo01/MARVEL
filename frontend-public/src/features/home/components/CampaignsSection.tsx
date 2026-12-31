import CampaignList from '@/features/campaigns/components/CampaignList'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

export default function CampaignsSection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()

  return (
    <section
      ref={ref}
      id="campagnes"
      aria-labelledby="campaigns-title"
      className={`${revealClassName} bg-surface-alt py-16 text-foreground sm:py-20`}
    >
      <div className="home-container">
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
            <span className="text-primary">
              ici et maintenant.
            </span>
          </h2>

          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Choisissez la cause qui vous parle et suivez son avancée.
          </p>
        </div>

        <CampaignList />
      </div>
    </section>
  )
}
