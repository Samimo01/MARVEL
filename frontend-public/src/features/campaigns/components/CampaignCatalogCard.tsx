import { Link } from 'react-router-dom'
import { formatAmount } from '@/lib/format.ts'
import type { Campaign } from '@/features/campaigns/types.ts'

function formatDate(value: string | null): string | null {
    if (!value) return null

    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return null

    return new Intl.DateTimeFormat('fr-DZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(date)
}

function formatCategory(value: string): string {
    const categories: Record<string, string> = {
        Food_aid: 'Aide alimentaire',
        Urgence: 'Urgence',
        Clothing_cover: 'Vêtements et couvertures',
    }

    return categories[value] ?? value.replaceAll('_', ' ')
}

export default function CampaignCatalogCard({
    campaign,
}: {
    campaign: Campaign
}) {
    const collected = Math.max(0, Number(campaign.collected_amount) || 0)
    const goal = Math.max(0, Number(campaign.goal) || 0)

    const progress = Number.isFinite(campaign.progress_percent)
        ? Math.min(100, Math.max(0, campaign.progress_percent))
        : goal > 0
            ? Math.min(100, (collected / goal) * 100)
            : 0

    const startDate = formatDate(campaign.start_at)
    const finishDate = formatDate(campaign.finish_at)

    return (
        <Link
            to={`/campagnes/${campaign.id_campaign}`}
            viewTransition
            aria-label={`Consulter la campagne ${campaign.title}`}
            className="group block h-full rounded-[28px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
        >
            <article className="flex h-full flex-col overflow-hidden rounded-[28px] border border-border bg-surface transition duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl">
                <div className="relative aspect-[16/9] overflow-hidden bg-surface-raised">
                    {campaign.image_url ? (
                        <img
                            src={campaign.image_url}
                            alt={campaign.title}
                            loading="lazy"
                            style={{
                                viewTransitionName: `campaign-image-${campaign.id_campaign}`,
                            }}
                            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center text-muted">
                            <span className="text-sm">Image non disponible</span>
                        </div>
                    )}

                    <div className="absolute inset-0 bg-gradient-to-t from-[#100b24]/80 via-transparent to-transparent" />

                    {campaign.categories?.length ? (
                        <div className="absolute left-5 top-5 flex flex-wrap gap-2">
                            {campaign.categories.map((category) => (
                                <span
                                    key={category}
                                    className="rounded-full border border-white/20 bg-[#171429]/85 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-sm"
                                >
                                    {formatCategory(category)}
                                </span>
                            ))}
                        </div>
                    ) : null}

                    <div className="absolute bottom-5 left-5 right-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/75">
                            Campagne solidaire
                        </p>
                        <h2 className="mt-2 font-display text-2xl font-bold leading-tight text-white sm:text-3xl">
                            {campaign.title}
                        </h2>
                    </div>
                </div>

                <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex-1">
                        {campaign.description && (
                            <p className="line-clamp-3 text-sm leading-7 text-muted">
                                {campaign.description}
                            </p>
                        )}

                        {(startDate || finishDate) && (
                            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-border pt-4 text-xs text-muted">
                                {startDate && (
                                    <span>
                                        <span className="font-semibold text-foreground">
                                            Début :
                                        </span>{' '}
                                        {startDate}
                                    </span>
                                )}

                                {finishDate && (
                                    <span>
                                        <span className="font-semibold text-foreground">
                                            Fin :
                                        </span>{' '}
                                        {finishDate}
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="mt-6 rounded-2xl bg-surface-raised p-4 sm:p-5">
                        <div className="flex items-end justify-between gap-3">
                            <div>
                                <p className="text-xs font-medium text-muted">
                                    Montant collecté
                                </p>
                                <p className="mt-1 font-display text-xl font-bold text-foreground sm:text-2xl">
                                    {formatAmount(collected)}
                                </p>
                            </div>

                            <span className="rounded-full bg-primary-soft px-3 py-1.5 text-sm font-bold text-accent-text">
                                {progress.toFixed(0)} %
                            </span>
                        </div>

                        <div
                            role="progressbar"
                            aria-label={`Progression de ${campaign.title}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={Math.round(progress)}
                            className="mt-4 h-2.5 overflow-hidden rounded-full bg-track"
                        >
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-700"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-muted">
                            <span>Progression de la collecte</span>
                            <span className="text-right">
                                {goal > 0
                                    ? `Objectif : ${formatAmount(goal)}`
                                    : 'Objectif non défini'}
                            </span>
                        </div>
                    </div>
                </div>
            </article>
        </Link>
    )
}
