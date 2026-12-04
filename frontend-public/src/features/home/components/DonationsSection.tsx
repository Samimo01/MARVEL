import { Link } from 'react-router-dom'

export default function DonationsSection() {
  return (
    <section
      id="don"
      aria-labelledby="donations-title"
      className="bg-surface-muted px-6 py-20 text-foreground sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="mb-12 max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Chaque contribution compte
          </p>

          <h2
            id="donations-title"
            className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            Deux façons de donner
          </h2>

          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
            Un compte suffit pour commencer. Choisissez la forme de
            contribution qui vous convient.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Don financier */}
          <article className="flex flex-col justify-between rounded-[24px] border border-border bg-surface p-7 sm:p-9">
            <div>
              <span className="inline-flex rounded-full bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary">
                Don financier
              </span>

              <div
                aria-hidden="true"
                className="my-8 flex h-20 w-20 items-center justify-center rounded-[24px] bg-primary/10 text-4xl text-primary"
              >
                ♡
              </div>

              <h3 className="text-2xl font-bold sm:text-3xl">
                Soutenir une campagne
              </h3>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-muted sm:text-base">
                Choisissez une campagne et un montant : votre don fait
                avancer sa jauge et contribue à financer une action solidaire.
              </p>
            </div>

            <div className="mt-9">
              <span className="mb-4 inline-flex rounded-full bg-surface-raised px-3 py-1.5 text-xs font-semibold text-muted">
                Paiement simulé
              </span>

              <Link
                to="/campagnes"
                className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-primary px-6 font-bold text-primary-foreground transition hover:-translate-y-0.5 hover:bg-primary-hover"
              >
                Donner en ligne
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </article>

          {/* Don en nature */}
          <article className="flex flex-col justify-between rounded-[24px] bg-champagne p-7 text-primary-foreground sm:p-9">
            <div>
              <span className="inline-flex rounded-full border border-primary-foreground/15 bg-white/40 px-3 py-1.5 text-xs font-bold">
                Don en nature
              </span>

              <div
                aria-hidden="true"
                className="my-8 flex h-20 w-20 items-center justify-center rounded-[24px] bg-white/50 text-4xl"
              >
                ✳
              </div>

              <h3 className="text-2xl font-bold sm:text-3xl">
                Offrir ce qui peut servir
              </h3>

              <p className="mt-4 max-w-md text-sm leading-relaxed text-primary-foreground/75 sm:text-base">
                Dites-nous ce que vous souhaitez donner, nous organisons la
                suite ensemble pour redistribuer vos dons aux personnes qui
                en ont besoin.
              </p>
            </div>

            <div className="mt-9">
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
