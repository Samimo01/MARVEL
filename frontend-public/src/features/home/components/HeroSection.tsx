import './home-hero.css'
import HomeActionArrow from '@/features/home/components/HomeActionArrow.tsx'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

export default function HeroSection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()

  return (
    <section
      ref={ref}
      id="accueil"
      aria-labelledby="hero-title"
      className={`${revealClassName} home-hero relative isolate flex min-h-[100svh] items-center overflow-hidden bg-surface-muted text-white`}
    >
      {/* Image principale de la maquette */}
      <img
        src="https://images.unsplash.com/photo-1531206715517-5c0ba140b2b8?auto=format&fit=crop&w=1800&q=80"
        alt=""
        aria-hidden="true"
        fetchPriority="high"
        className="home-hero__image absolute inset-0 -z-10 h-full w-full object-cover"
      />

      {/* Voile sombre pour garantir la lisibilité du texte */}
      <div
        aria-hidden="true"
        className="home-hero__overlay absolute inset-0 -z-10"
      />

      {/* Cercles décoratifs */}
      <div
        aria-hidden="true"
        className="home-hero__ring pointer-events-none absolute -right-[14%] top-[6%] aspect-square w-[min(55vw,760px)] rounded-full border border-white/20 shadow-[0_0_95px_rgba(164,120,250,.13),inset_0_0_70px_rgba(164,120,250,.06)]"
      >
        <div className="absolute inset-[10%] rounded-full border border-white/10" />
        <div className="absolute inset-[22%] rounded-full border border-primary/30" />
      </div>

      {/* Points lumineux */}
      <span
        aria-hidden="true"
        className="home-hero__sparkle absolute right-[24%] top-[25%] h-1.5 w-1.5 rounded-full bg-champagne shadow-[0_0_20px_#F7E7B6]"
      />
      <span
        aria-hidden="true"
        className="home-hero__sparkle absolute right-[39%] top-[68%] h-1 w-1 rounded-full bg-champagne shadow-[0_0_20px_#F7E7B6]"
      />
      <span
        aria-hidden="true"
        className="home-hero__sparkle absolute right-[12%] top-[57%] h-1.5 w-1.5 rounded-full bg-champagne shadow-[0_0_20px_#F7E7B6]"
      />

      {/* Contenu */}
      <div className="home-container py-28 sm:py-32">
        <div className="max-w-[800px]">
          <p className="home-hero__eyebrow mb-5 inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.15em] text-white/90">
            <span
              aria-hidden="true"
              className="h-0.5 w-6 rounded-full bg-primary"
            />
            MARVEL — Association de solidarité
          </p>

          <h1
            id="hero-title"
            className="mb-6 text-[clamp(2.5rem,6.4vw,5.2rem)] font-extrabold leading-[.98] tracking-[-.03em]"
          >
            Le monde change quand nous décidons{' '}
            <span className="text-primary">d’agir.</span>
          </h1>

          <p className="home-hero__description max-w-[560px] text-base leading-relaxed text-white/85 sm:text-lg">
            Chaque geste compte. Chaque main tendue peut changer une vie.
            Ensemble, faisons de la solidarité une force qui transforme le
            quotidien.
          </p>

          <p className="home-hero__acronym mt-5 flex max-w-[600px] items-start gap-3 text-sm leading-relaxed text-white/80">
            <span
              aria-hidden="true"
              className="mt-2 h-2 w-2 shrink-0 rounded-full bg-champagne shadow-[0_0_14px_rgba(247,231,182,.75)]"
            />
            <span>
              <strong className="text-champagne">M</strong>ouvement{' '}
              <strong className="text-champagne">A</strong>ssociatif pour la{' '}
              <strong className="text-champagne">R</strong>edistribution des{' '}
              <strong className="text-champagne">V</strong>aleurs et l’
              <strong className="text-champagne">E</strong>ntraide{' '}
              <strong className="text-champagne">L</strong>ocale
            </span>
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#don"
              className="group inline-flex min-h-[58px] items-center justify-center gap-2 rounded-[18px] bg-primary px-7 font-bold text-primary-foreground shadow-[0_10px_26px_rgba(255,107,74,.26)] transition duration-200 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-[0_14px_32px_rgba(255,107,74,.36)]"
            >
              Je fais un don
              <HomeActionArrow />
            </a>

            <a
              href="#actions"
              className="home-hero__secondary-action inline-flex min-h-[54px] items-center justify-center rounded-full border border-white/50 bg-white/10 px-6 font-bold text-white backdrop-blur-md transition duration-200 hover:-translate-y-0.5 hover:bg-white/20"
            >
              Découvrir nos actions
            </a>
          </div>
        </div>
      </div>

      {/* Invitation à défiler */}
      <a
        href="#actions"
        aria-label="Défiler vers nos actions"
        className="home-hero__scroll absolute bottom-5 left-1/2 flex -translate-x-1/2 flex-col items-center gap-1 text-[11px] font-semibold uppercase tracking-[.14em] text-white/80 transition hover:text-white motion-safe:animate-bounce"
      >
        <span>Découvrir</span>
        <span aria-hidden="true" className="text-lg">
          ↓
        </span>
      </a>
    </section>
  )
}
