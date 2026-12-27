import { Link } from 'react-router-dom'
import HomeActionArrow from '@/features/home/components/HomeActionArrow.tsx'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

export default function JoinSection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()

  return (
    <section
      ref={ref}
      id="rejoindre"
      aria-labelledby="join-title"
      className={`${revealClassName} bg-surface py-16 sm:py-20`}
    >
      <div className="home-container">
        <div className="relative isolate overflow-hidden rounded-[28px] bg-secondary px-7 py-12 text-white sm:px-12 sm:py-14 lg:px-16">
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-32 -z-10 h-[430px] w-[430px] rounded-full border border-white/30"
          />
          <div
            aria-hidden="true"
            className="absolute -right-10 -top-16 -z-10 h-[300px] w-[300px] rounded-full border border-white/25"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-40 right-[22%] -z-10 h-[300px] w-[300px] rounded-full bg-white/10 blur-3xl"
          />

          <div className="relative max-w-3xl">
            <p className="mb-4 text-xs font-extrabold uppercase tracking-[0.16em] text-white/75">
              Construisons quelque chose ensemble
            </p>

            <h2
              id="join-title"
              className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[2.6rem]"
            >
              La solidarité commence avec vous.
            </h2>

            <p className="mt-4 max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              Que vous souhaitiez donner, aider ou bénéficier d’un
              accompagnement, votre place est parmi nous. Rejoignez le
              mouvement et faisons grandir l’entraide locale.
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                to="/auth?mode=register"
                className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-surface-inverted px-7 font-bold text-foreground-inverted transition hover:-translate-y-0.5 hover:opacity-90"
              >
                Rejoindre MARVEL
                <HomeActionArrow />
              </Link>

              <a
                href="#actions"
                className="inline-flex min-h-12 items-center justify-center rounded-full border border-white/40 bg-white/10 px-7 font-bold text-white transition hover:bg-white/20"
              >
                Découvrir nos actions
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
