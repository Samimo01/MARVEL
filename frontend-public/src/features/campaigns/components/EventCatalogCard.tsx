import { Link } from 'react-router-dom'
import type { PublicEvent } from '@/features/campaigns/types.ts'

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

function getEventStatus(event: PublicEvent) {
    if (!event.event_at) {
        return {
            label: 'Date à confirmer',
            style: 'bg-secondary/10 text-secondary',
            dot: 'bg-secondary',
        }
    }

    const eventDate = new Date(event.event_at).getTime()

    if (eventDate < Date.now()) {
        return {
            label: 'Terminé',
            style: 'bg-surface-alt text-muted',
            dot: 'bg-muted',
        }
    }

    return {
        label: 'À venir',
        style: 'bg-primary-soft text-accent-text',
        dot: 'bg-primary',
    }
}

function getDateParts(value: string | null) {
    if (!value) return null

    const date = new Date(value)

    if (Number.isNaN(date.getTime())) return null

    return {
        day: new Intl.DateTimeFormat('fr-DZ', {
            day: '2-digit',
        }).format(date),
        month: new Intl.DateTimeFormat('fr-DZ', {
            month: 'short',
        })
            .format(date)
            .replace('.', ''),
    }
}

export default function EventCatalogCard({
    event,
    campaignTitle,
}: {
    event: PublicEvent
    campaignTitle?: string
}) {
    const status = getEventStatus(event)
    const dateParts = getDateParts(event.event_at)
    const formattedDate = formatDate(event.event_at)

    return (
        <Link
            to={`/evenements/${event.id_event}`}
            aria-label={`Consulter l'événement ${event.title}`}
            className="group block h-full rounded-[28px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-4"
        >
            <article className="flex h-full flex-col overflow-hidden rounded-[28px] border border-border bg-surface transition duration-300 hover:-translate-y-1 hover:border-primary/50 hover:shadow-xl">
                {/* Visuel de l'événement */}
                <div className="relative flex aspect-[16/9] items-center justify-center overflow-hidden bg-deep">
                    <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(255,107,74,0.35),transparent_40%),radial-gradient(circle_at_80%_80%,rgba(164,120,250,0.4),transparent_45%),linear-gradient(135deg,#2a174e,#141127)]"
                    />

                    <div
                        aria-hidden="true"
                        className="absolute -right-10 -top-16 size-64 rounded-full border border-white/10"
                    />

                    <div
                        aria-hidden="true"
                        className="absolute -bottom-24 -left-10 size-64 rounded-full border border-white/10"
                    />

                    <div className="relative flex size-24 items-center justify-center rounded-[30px] border border-white/20 bg-white/10 text-5xl text-white shadow-2xl backdrop-blur-md transition duration-500 group-hover:scale-110">
                        <span aria-hidden="true">✦</span>
                    </div>

                    <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#100b24]/80 to-transparent" />

                    <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3">
                        <p className="font-display text-xs font-bold uppercase tracking-[0.2em] text-white/80">
                            Événement solidaire
                        </p>

                        {dateParts && (
                            <div className="flex min-w-14 flex-col items-center rounded-xl border border-white/20 bg-[#171429]/85 px-3 py-2 text-white backdrop-blur-sm">
                                <span className="font-display text-2xl font-bold leading-none">
                                    {dateParts.day}
                                </span>
                                <span className="mt-1 text-[10px] font-bold uppercase">
                                    {dateParts.month}
                                </span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Contenu */}
                <div className="flex flex-1 flex-col p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                        <span
                            className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold ${status.style}`}
                        >
                            <span className={`size-1.5 rounded-full ${status.dot}`} />
                            {status.label}
                        </span>
                    </div>

                    <div className="mt-5 flex-1">
                        <h2 className="font-display text-xl font-bold leading-snug text-foreground transition-colors group-hover:text-accent-text sm:text-2xl">
                            {event.title}
                        </h2>

                        {campaignTitle && (
                            <div className="mt-3 rounded-xl bg-primary-soft px-3 py-2.5">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-accent-text">
                                    Campagne associée
                                </p>
                                <p className="mt-1 text-sm font-semibold text-foreground">
                                    {campaignTitle}
                                </p>
                            </div>
                        )}

                        {event.description ? (
                            <p className="mt-3 line-clamp-3 text-sm leading-7 text-muted">
                                {event.description}
                            </p>
                        ) : (
                            <p className="mt-3 text-sm italic text-muted">
                                Aucun détail supplémentaire disponible.
                            </p>
                        )}
                    </div>

                    {/* Informations complémentaires */}
                    <div className="mt-6 space-y-3 border-t border-border pt-5">
                        {formattedDate && (
                            <div className="flex items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-secondary">
                                    ◷
                                </span>

                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                                        Date
                                    </p>
                                    <p className="mt-0.5 text-sm font-medium text-foreground">
                                        {formattedDate}
                                    </p>
                                </div>
                            </div>
                        )}

                        {event.place && (
                            <div className="flex items-center gap-3">
                                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-raised text-secondary">
                                    ⌖
                                </span>

                                <div className="min-w-0">
                                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">
                                        Lieu
                                    </p>
                                    <p className="mt-0.5 break-words text-sm font-medium text-foreground">
                                        {event.place}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </article>
        </Link>
    )
}
