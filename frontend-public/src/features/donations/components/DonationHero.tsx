export default function DonationHero() {
  return (
    <header className="donation-hero">
      <img
        className="donation-hero__image absolute inset-0 -z-10 h-full w-full object-cover"
        src="https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1800&q=80"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
      />
      <div className="donation-hero__overlay" aria-hidden="true" />
      <div className="donation-hero__ring" aria-hidden="true" />

      <div className="mx-auto w-[min(1180px,calc(100%-32px))] py-28 sm:w-[min(1180px,calc(100%-48px))] sm:py-32">
        <div className="max-w-[760px]">
          <nav
            aria-label="Fil d’Ariane"
            className="donation-hero__breadcrumb mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-white/70"
          >
            <a
              href="/"
              className="donation-hero__breadcrumb-link transition hover:text-white hover:underline hover:underline-offset-4"
            >
              Accueil
            </a>
            <span aria-hidden="true">/</span>
            <span
              aria-current="page"
              className="donation-hero__breadcrumb-current text-white"
            >
              Faire un don
            </span>
          </nav>
          <p className="donation-hero__eyebrow mb-4 flex items-center gap-3 text-xs font-bold tracking-[0.14em] text-white/80 uppercase">
            <span className="h-0.5 w-6 rounded bg-primary" aria-hidden="true" />
            Le geste qui fait la différence
          </p>
          <h1 className="max-w-[680px] text-[clamp(2.5rem,5.5vw,4.6rem)] leading-[.98] font-extrabold tracking-[-.035em]">
            Donner, <span className="text-primary">à votre façon.</span>
          </h1>
          <p className="donation-hero__description mt-5 max-w-[550px] text-base leading-relaxed text-white/85 sm:text-lg">
            Un montant pour une campagne, ou des objets utiles au quotidien. Vous
            choisissez, l’équipe MARVEL vous accompagne.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            {['2 façons de donner', '5 étapes courtes', 'Paiement simulé'].map((item) => (
              <span
                key={item}
                className="donation-hero__badge inline-flex min-h-8 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white backdrop-blur"
              >
                <span aria-hidden="true" className="size-1.5 rounded-full bg-champagne" />
                {item}
              </span>
            ))}
          </div>
          <a
            href="#donation-wizard"
            className="donation-hero__scroll mt-6 flex items-center gap-2 text-sm font-semibold text-white/75 transition hover:text-white focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="size-4 animate-bounce motion-reduce:animate-none"
            >
              <path d="M12 5v14m-7-7 7 7 7-7" />
            </svg>
            Faites défiler pour choisir votre type de don
          </a>
        </div>
      </div>
    </header>
  )
}
