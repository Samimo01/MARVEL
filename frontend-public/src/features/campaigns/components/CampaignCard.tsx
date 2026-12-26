import { useState } from 'react'
import { formatAmount } from '@/lib/format.ts'
import type { Campaign } from '@/features/campaigns/types.ts'

function formatDate(value: string | null): string | null {
  if (!value) return null

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return null

  return new Intl.DateTimeFormat('fr-DZ', {
    month: 'long',
  }).format(date)
}

function formatPeriod(
  startAt: string | null,
  finishAt: string | null,
): string | null {
  const start = formatDate(startAt)
  const finish = formatDate(finishAt)

  if (start && finish) {
    return `${start} – ${finish}`
  }

  if (start) return `Depuis ${start}`
  if (finish) return `Jusqu'à ${finish}`

  return null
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
  const [imageError, setImageError] = useState(false)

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

  const period = formatPeriod(campaign.start_at, campaign.finish_at)
  const category = campaign.categories?.[0]

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-[24px] border border-border bg-surface shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg">
      {/* Image de la campagne */}
      <div className="relative aspect-[16/10] w-full shrink-0 overflow-hidden bg-surface-soft">
        {campaign.image_url && !imageError ? (
          <img
            src={campaign.image_url}
            alt={campaign.title}
            loading="lazy"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-gradient-to-br from-primary/15 via-surface-soft to-secondary/15"
          >
            <span className="font-display text-5xl font-bold text-primary/40">
              M
            </span>
          </div>
        )}
      </div>

      {/* Contenu de la campagne */}
      <div className="flex flex-1 flex-col p-5">
        {/* Badges */}
        {(period || category) && (
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {period && (
              <span className="rounded-full border border-border bg-surface-alt px-3 py-1.5 text-xs font-semibold text-muted">
                {period}
              </span>
            )}

            {category && (
              <span className="rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-violet-text">
                {formatCategory(category)}
              </span>
            )}
          </div>
        )}

        {/* Titre et description */}
        <div className="flex-1">
          <h3 className="font-display text-xl font-bold leading-snug text-foreground">
            {campaign.title}
          </h3>

          {campaign.description && (
            <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">
              {campaign.description}
            </p>
          )}
        </div>

        {/* Barre de progression */}
        <div className="mt-5">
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

          {/* Montant collecté et objectif */}
          <div className="mt-3 flex items-center justify-between gap-3 text-sm">
            <span className="font-extrabold text-foreground">
              {formatAmount(collected)}
            </span>

            <span className="text-right text-muted">
              {goal > 0
                ? `sur ${formatAmount(goal)}`
                : 'Objectif non défini'}
              {' · '}
              {progress.toFixed(0)} %
            </span>
          </div>
        </div>
      </div>
    </article>
  )
}
