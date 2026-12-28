import { Link } from 'react-router-dom'
import ActionArrow from '@/components/icons/ActionArrow.tsx'
import { CoinsIcon, PackageIcon } from '@/components/icons/index.tsx'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

export default function DonationsSection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()

  return (
    <section
      ref={ref}
      id="don"
      aria-labelledby="donations-title"
      className={`${revealClassName} bg-surface-muted py-16 text-foreground sm:py-20`}
    >
      <div className="home-container">
        <div className="mb-10 max-w-3xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Chaque contribution compte
          </p>

          <h2
            id="donations-title"
            className="font-display text-2xl font-bold leading-tight tracking-tight sm:text-3xl lg:text-[2.6rem]"
          >
            Deux façons de donner
          </h2>

          <p className="mt-3 text-base leading-relaxed text-muted sm:text-lg">
            Un compte suffit pour commencer. Choisissez la forme de
            contribution qui vous convient.
          </p>
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          {/* Don financier */}
          <article className="flex flex-col justify-between rounded-[24px] border border-border bg-surface p-6 transition-all duration-300 hover:-translate-y-1 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 sm:p-8">
            <div>
              <span className="inline-flex rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
                Don financier
              </span>

              <div
                aria-hidden="true"
                className="my-6 flex h-16 w-16 items-center justify-center rounded-[20px] bg-primary/10 text-primary"
              >
                <CoinsIcon className="size-8" />
              </div>

              <h3 className="text-xl font-bold sm:text-2xl">
                Soutenir une campagne
              </h3>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
                Choisissez une campagne et un montant : votre don fait
                avancer sa jauge et contribue à financer une action solidaire.
              </p>
            </div>

            <div className="mt-7">
              <span className="mb-3 inline-flex rounded-full bg-surface-raised px-3 py-1.5 text-xs font-semibold text-muted">
                Paiement simulé
              </span>

              <Link
                to="/campagnes"
                className="group flex min-h-12 items-center justify-center gap-2 rounded-full bg-secondary px-6 font-bold text-secondary-foreground transition hover:-translate-y-0.5 hover:opacity-90"
              >
                Donner en ligne
                <ActionArrow />
              </Link>
            </div>
          </article>

          {/* Don en nature */}
          <article className="flex flex-col justify-between rounded-[24px] bg-champagne p-6 text-primary-foreground transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-8">
            <div>
              <span className="inline-flex rounded-full border border-primary-foreground/15 bg-white/40 px-3 py-1.5 text-xs font-bold">
                Don en nature
              </span>

              <div
                aria-hidden="true"
                className="my-6 flex h-16 w-16 items-center justify-center rounded-[20px] bg-white/50"
              >
                <PackageIcon className="size-8" />
              </div>

              <h3 className="text-xl font-bold sm:text-2xl">
                Offrir ce qui peut servir
              </h3>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-primary-foreground/75 sm:text-base">
                Dites-nous ce que vous souhaitez donner, nous organisons la
                suite ensemble pour redistribuer vos dons aux personnes qui
                en ont besoin.
              </p>
            </div>

            <div className="mt-7">
              <ol className="grid grid-cols-3 gap-2 text-center">
                {['Vous proposez', 'Nous validons', 'Collecte ou dépôt'].map(
                  (step, index) => (
                    <li
                      key={step}
                      className="rounded-2xl border border-primary-foreground/10 bg-white/40 px-2 py-3"
                    >
                      <span className="block text-xs font-extrabold">
                        0{index + 1}
                      </span>
                      <span className="mt-1 block text-[11px] font-semibold leading-snug">
                        {step}
                      </span>
                    </li>
                  ),
                )}
              </ol>
            </div>
          </article>
        </div>
      </div>
    </section>
  )
}
