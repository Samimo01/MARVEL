import { Link } from 'react-router-dom'
import { formatAmount } from '@/lib/format.ts'
import type { Campaign } from '@/features/campaigns/types.ts'

function formatDate(value: string | null): string | null {
  if (!value) return null

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('fr-DZ', {
    day: 'numeric',
    month: 'short',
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

export default function CampaignCard({
  campaign,
}: {
  campaign: Campaign
}) {
  const collected = Math.max(
    0,
    Number(campaign.collected_amount) || 0,
  )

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
      className="group block h-full rounded-[24px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
    >
      <article className="flex h-full flex-col overflow-hidden rounded-[24px] border border-border bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
        <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-surface-soft">
          {campaign.image_url ? (
            <img
              src={campaign.image_url}
              alt={campaign.title}
              loading="lazy"
              style={{
                viewTransitionName: `campaign-image-${campaign.id_campaign}`,
              }}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div
              aria-hidden="true"
              className="flex h-full items-center justify-center text-muted"
            >
              <span className="text-sm">Image non disponible</span>
            </div>
          )}

          {campaign.categories?.[0] && (
            <span className="absolute left-4 top-4 rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-bold text-violet-text">
              {formatCategory(campaign.categories[0])}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col p-4 sm:p-5">
          <div className="flex-1">
            <h3 className="font-display text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-accent-text">
              {campaign.title}
            </h3>

            {campaign.description && (
              <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
                {campaign.description}
              </p>
            )}

            {(startDate || finishDate) && (
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
                {startDate && <span>Début : {startDate}</span>}
                {finishDate && <span>Fin : {finishDate}</span>}
              </div>
            )}
          </div>

          <div className="mt-5 border-t border-border pt-4">
            <div className="mb-2 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs text-muted">Montant collecté</p>
                <p className="mt-1 text-lg font-bold text-foreground">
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
              className="h-[9px] overflow-hidden rounded-full bg-track"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-primary to-secondary transition-[width] duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>

            <div className="mt-2 flex justify-between gap-2 text-xs text-muted">
              <span>Progression</span>
              <span>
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