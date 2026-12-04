const events = [
  {
    date: '12',
    month: 'DÉC.',
    title: 'Collecte alimentaire de quartier',
    time: '10h – 17h',
    location: 'Lieu à préciser',
  },
  {
    date: '20',
    month: 'DÉC.',
    title: 'Collecte de vêtements chauds',
    time: '14h – 18h',
    location: 'Lieu à préciser',
  },
]

const missions = [
  {
    date: '16',
    month: 'DÉC.',
    title: 'Tri et rangement des dons',
    category: 'Organisation',
    places: '6 places',
    location: 'Lieu à préciser',
  },
  {
    date: '20',
    month: 'DÉC.',
    title: 'Accueil pendant la collecte',
    category: 'Sens du contact',
    places: '4 places',
    location: 'Lieu à préciser',
  },
]

function DateBlock({ date, month }: { date: string; month: string }) {
  return (
    <div className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center rounded-2xl bg-surface-raised text-foreground">
      <span className="text-2xl font-extrabold leading-none">{date}</span>
      <span className="mt-1 text-[10px] font-bold tracking-wider">{month}</span>
    </div>
  )
}

export default function EventsMissionsSection() {
  return (
    <section
      id="evenements"
      aria-labelledby="events-title"
      className="bg-surface-raised px-6 py-20 text-foreground sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="mb-12 max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Participer à nos actions
          </p>

          <h2
            id="events-title"
            className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            Événements et missions à venir
          </h2>

          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
            Retrouvez les prochaines collectes et les missions ouvertes aux
            bénévoles.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Collectes */}
          <div className="rounded-[24px] border border-border bg-surface p-6 sm:p-8">
            <div className="mb-7 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">
                  À noter dans votre agenda
                </p>
                <h3 className="mt-2 text-2xl font-bold">Collectes</h3>
              </div>
              <span aria-hidden="true" className="text-3xl text-primary">
                ♡
              </span>
            </div>

            <div className="space-y-5">
              {events.map((event) => (
                <article
                  key={event.title}
                  className="flex gap-4 border-b border-border pb-5 last:border-0 last:pb-0"
                >
                  <DateBlock date={event.date} month={event.month} />

                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold leading-snug">{event.title}</h4>
                    <p className="mt-2 text-sm text-muted">
                      {event.time} · {event.location}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>

          {/* Missions bénévoles */}
          <div className="rounded-[24px] bg-surface-inverted p-6 text-foreground-inverted sm:p-8">
            <div className="mb-7 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-champagne">
                  Votre aide compte
                </p>
                <h3 className="mt-2 text-2xl font-bold">Missions bénévoles</h3>
              </div>
              <span aria-hidden="true" className="text-3xl text-champagne">
                ✳
              </span>
            </div>

            <div className="space-y-5">
              {missions.map((mission) => (
                <article
                  key={mission.title}
                  className="flex gap-4 border-b border-border-inverted pb-5 last:border-0 last:pb-0"
                >
                  <div className="flex h-[66px] w-[66px] shrink-0 flex-col items-center justify-center rounded-2xl bg-white/10 text-foreground-inverted">
                    <span className="text-2xl font-extrabold leading-none">
                      {mission.date}
                    </span>
                    <span className="mt-1 text-[10px] font-bold tracking-wider text-champagne">
                      {mission.month}
                    </span>
                  </div>

                  <div className="min-w-0 flex-1">
                    <h4 className="font-bold leading-snug">{mission.title}</h4>
                    <p className="mt-2 text-sm text-muted-inverted">
                      {mission.category} · {mission.places}
                    </p>
                    <p className="mt-1 text-xs text-muted-inverted">
                      {mission.location}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-6 text-xs leading-relaxed text-muted">
          Les dates, horaires et lieux présentés sont des exemples et restent
          à confirmer par l’association.
        </p>
      </div>
    </section>
  )
}
