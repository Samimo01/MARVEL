import { Link } from 'react-router-dom'

import Skeleton from '@/components/feedback/Skeleton.tsx'
import { HandHeartIcon } from '@/components/icons/index.tsx'
import {
  FinancialDonationCard,
  NaturalDonationCard,
} from '@/features/donations/components/DonorHistoryCards.tsx'
import { useDonorSpace } from '@/features/donations/hooks/useDonorSpace.ts'
import { formatAmount } from '@/lib/format.ts'
import PublicLayout from '@/pages/PublicLayout.tsx'
import '@/styles/donation-page.css'

function DonationListSkeleton({ label }: { label: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      aria-busy="true"
      className="space-y-3"
    >
      <span className="sr-only">{label}…</span>
      {[0, 1].map((item) => (
        <div
          key={item}
          className="flex gap-4 rounded-2xl border border-border bg-surface p-5"
        >
          <Skeleton className="size-12 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-3">
            <Skeleton className="h-5 w-1/2 rounded-full" />
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-4 w-1/3 rounded-full" />
          </div>
          <Skeleton className="hidden h-8 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}

function DonorSpaceSkeleton() {
  return (
    <div
      aria-busy="true"
      className="space-y-10"
    >
      {[
        'Chargement des dons financiers',
        'Chargement des dons en nature',
      ].map((label) => (
        <section key={label} className="space-y-4">
          <div className="flex items-end justify-between gap-4">
            <div className="space-y-3">
              <Skeleton className="h-6 w-40 rounded-full" />
              <Skeleton className="h-4 w-64 max-w-full rounded-full" />
            </div>
            <Skeleton className="h-5 w-28 rounded-full" />
          </div>
          <DonationListSkeleton label={label} />
        </section>
      ))}
    </div>
  )
}

export default function DonorSpacePage() {  const {
    isAuthenticated,
    isLoading,
    financialDonations,
    naturalDonations,
    campaignNames,
    objectTypeNames,
    catalogError,
    campaignsLoading,
    objectTypesLoading,
    financialLoading,
    naturalLoading,
    financialError,
    naturalError,
    historyFilter,
    setHistoryFilter,
    historyEntries,
    visibleHistoryEntries,
    confirmedFinancialTotal,
    retryFinancial,
    retryNatural,
  } = useDonorSpace()
  return (
    <PublicLayout fullWidth>
      <header className="donation-hero">
        <img
          className="donation-hero__image absolute inset-0 -z-10 h-full w-full object-cover"
          src="https://loremflickr.com/1600/900/charity,volunteer,donation?lock=7"
          alt=""
          aria-hidden="true"
          fetchPriority="high"
          onError={(event) => {
            if (event.currentTarget.dataset.fallback === 'true') return
            event.currentTarget.dataset.fallback = 'true'
            event.currentTarget.src =
              'https://images.unsplash.com/photo-1593113598332-cd288d649433?auto=format&fit=crop&w=1800&q=80'
          }}
        />
        <div className="donation-hero__overlay" aria-hidden="true" />
        <div className="donation-hero__ring" aria-hidden="true" />
        <div className="mx-auto w-[min(1180px,calc(100%-32px))] py-28 sm:w-[min(1180px,calc(100%-48px))] sm:py-32">
          <div className="grid items-end gap-8 lg:grid-cols-[1.2fr_0.8fr]">
            <div>
              <nav
                aria-label="Fil d’Ariane"
                className="donation-hero__breadcrumb mb-5 flex flex-wrap items-center gap-2 text-sm font-semibold text-white/70"
              >
                <Link
                  to="/"
                  className="donation-hero__breadcrumb-link transition hover:text-white hover:underline hover:underline-offset-4"
                >
                  Accueil
                </Link>
                <span aria-hidden="true">/</span>
                <span
                  aria-current="page"
                  className="donation-hero__breadcrumb-current text-white"
                >
                  Mon espace donateur
                </span>
              </nav>
              <p className="donation-hero__eyebrow mb-4 flex items-center gap-3 text-xs font-bold tracking-[0.14em] text-white/80 uppercase">
                <span className="h-0.5 w-6 rounded bg-primary" aria-hidden="true" />
                Votre engagement
              </p>
              <h1 className="max-w-[760px] text-[clamp(2.5rem,5.5vw,4.6rem)] leading-[.98] font-extrabold tracking-[-.035em]">
                Merci pour votre <span className="text-primary">élan.</span>
              </h1>
              <p className="donation-hero__description mt-5 max-w-[590px] text-base leading-relaxed text-white/85 sm:text-lg">
                Retrouvez vos dons financiers confirmés, vos propositions en nature
                et leur état d’avancement.
              </p>
            </div>

            <section
              aria-label="Résumé de vos dons"
              className="rounded-2xl border border-white/20 bg-surface-raised/90 p-5 shadow-2xl backdrop-blur-md"
            >
              {isLoading ? (
                <p className="text-sm text-muted">Chargement de votre résumé…</p>
              ) : !isAuthenticated ? (
                <>
                  <h2 className="text-xl font-bold text-foreground">
                    Accédez à votre historique
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    Connectez-vous pour retrouver les dons liés à votre compte.
                  </p>
                  <Link
                    to="/connexion"
                    className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover"
                  >
                    Se connecter
                  </Link>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 border-b border-border pb-5">
                    <div>
                      <p className="text-xs font-semibold text-muted">
                        Dons financiers
                      </p>
                      <p className="mt-2 text-xl font-bold text-foreground tabular-nums">
                        {financialLoading
                          ? '—'
                          : formatAmount(confirmedFinancialTotal)}
                      </p>
                      <p className="mt-1 text-xs text-primary">
                        {financialLoading
                          ? 'Chargement…'
                          : `${financialDonations.filter(
                              (donation) => donation.status === 'Success',
                            ).length} confirmation${financialDonations.filter(
                              (donation) => donation.status === 'Success',
                            ).length > 1 ? 's' : ''}`}
                      </p>
                    </div>
                    <div className="border-l border-border pl-4">
                      <p className="text-xs font-semibold text-muted">
                        Dons en nature
                      </p>
                      <p className="mt-2 text-xl font-bold text-foreground">
                        {naturalLoading ? '—' : naturalDonations.length}
                      </p>
                      <p className="mt-1 text-xs text-muted">
                        {naturalLoading
                          ? 'Chargement…'
                          : `proposition${naturalDonations.length > 1 ? 's' : ''}`}
                      </p>
                    </div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <Link
                      to="/don"
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
                    >
                      Faire un don
                    </Link>
                    <Link
                      to="/don"
                      className="inline-flex min-h-11 flex-1 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-bold text-foreground transition hover:bg-surface-raised"
                    >
                      Proposer des objets
                    </Link>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        {isLoading ? (
          <DonorSpaceSkeleton />
        ) : !isAuthenticated ? (
          <section className="bg-card rounded-2xl border border-border p-6 sm:p-8">
            <h2 className="text-xl font-bold text-foreground">
              Connectez-vous pour accéder à vos dons
            </h2>
            <p className="text-muted-foreground mt-2">
              Cet espace est privé et réservé aux dons liés à votre compte.
            </p>
            <Link
              to="/connexion"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover motion-reduce:transition-none"
            >
              Se connecter
            </Link>
          </section>
        ) : (
          <div className="space-y-10">
            {catalogError && (
              <p role="status" className="text-muted-foreground text-sm">
                {catalogError}
              </p>
            )}
            <section aria-labelledby="contributions-heading">
              <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="contributions-heading"
                    className="text-2xl font-bold text-foreground"
                  >
                    Vos contributions
                  </h2>
                  <p className="text-muted-foreground mt-1 text-sm">
                    Les confirmations financières disponibles sont des simulations :
                    aucun paiement réel n’est traité.
                  </p>
                </div>
                <div
                  role="tablist"
                  aria-label="Filtrer les contributions"
                  className="grid w-full grid-cols-3 rounded-full border border-border bg-surface-raised p-1 sm:flex sm:w-fit sm:grid-cols-none"
                >
                  {[
                    ['all', 'Toutes', historyEntries.length],
                    ['financial', 'Financiers', financialDonations.length],
                    ['inkind', 'En nature', naturalDonations.length],
                  ].map(([filter, label, count]) => (
                    <button
                      key={filter}
                      type="button"
                      role="tab"
                      aria-selected={historyFilter === filter}
                      onClick={() =>
                        setHistoryFilter(
                          filter as 'all' | 'financial' | 'inkind',
                        )
                      }
                      className={`inline-flex min-w-0 items-center justify-center gap-1 whitespace-nowrap rounded-full px-2 py-2 text-xs font-bold transition sm:gap-2 sm:px-4 sm:text-sm ${
                        historyFilter === filter
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted hover:text-foreground'
                      }`}
                    >
                      {filter === 'financial' && (
                        <HandHeartIcon className="size-4" />
                      )}
                      {filter === 'inkind' && (
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          className="size-4"
                        >
                          <path d="M4 7h16v13H4zM4 7l3-3h10l3 3M9 12h6" />
                        </svg>
                      )}
                      {label} ({count})
                    </button>
                  ))}
                </div>
              </div>

              {financialLoading || campaignsLoading || naturalLoading || objectTypesLoading ? (
                <DonationListSkeleton label="Chargement de vos contributions" />
              ) : (
                <>
                  {financialError && (
                    <div
                      role="alert"
                      className="bg-destructive/10 text-destructive mb-3 rounded-2xl p-5 text-sm"
                    >
                      <p>Impossible de charger vos dons financiers : {financialError}</p>
                      <button
                        type="button"
                        onClick={retryFinancial}
                        className="mt-3 rounded-lg px-3 py-2 font-bold underline underline-offset-4"
                      >
                        Réessayer les dons financiers
                      </button>
                    </div>
                  )}
                  {naturalError && (
                    <div
                      role="alert"
                      className="bg-destructive/10 text-destructive mb-3 rounded-2xl p-5 text-sm"
                    >
                      <p>Impossible de charger vos propositions : {naturalError}</p>
                      <button
                        type="button"
                        onClick={retryNatural}
                        className="mt-3 rounded-lg px-3 py-2 font-bold underline underline-offset-4"
                      >
                        Réessayer les dons en nature
                      </button>
                    </div>
                  )}

                  {visibleHistoryEntries.length === 0 ? (
                    <p className="text-muted-foreground rounded-2xl border border-dashed border-border p-5">
                      {historyFilter === 'financial'
                        ? 'Vous n’avez pas encore de don financier.'
                        : historyFilter === 'inkind'
                          ? 'Vous n’avez pas encore proposé de don en nature.'
                          : 'Vous n’avez pas encore de contribution.'}
                    </p>
                  ) : (
                    <div
                      role="region"
                      tabIndex={0}
                      aria-label="Historique des contributions"
                      className="donor-history-table divide-y divide-border overflow-x-auto rounded-2xl border border-border bg-surface-raised focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      {visibleHistoryEntries.map((entry) =>
                        entry.kind === 'financial' ? (
                          <FinancialDonationCard
                            key={`financial-${entry.donation.id_don_f}`}
                            donation={entry.donation}
                            campaignTitle={campaignNames.get(
                              entry.donation.id_campaign,
                            )}
                          />
                        ) : (
                          <NaturalDonationCard
                            key={`inkind-${entry.donation.id_don_n}`}
                            donation={entry.donation}
                            objectTypeNames={objectTypeNames}
                          />
                        ),
                      )}
                    </div>
                  )}
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </PublicLayout>
  )
}




