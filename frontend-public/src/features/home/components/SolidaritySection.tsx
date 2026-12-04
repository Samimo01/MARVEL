import { Link } from 'react-router-dom'

const actions = [
  {
    number: '01',
    category: 'Bénévolat',
    title: 'Donner de son temps',
    description:
      'Rejoignez nos bénévoles et participez aux actions solidaires près de chez vous.',
    link: '#evenements',
    linkLabel: 'Devenir bénévole',
    style: 'bg-champagne text-primary-foreground',
  },
  {
    number: '02',
    category: 'Dons',
    title: 'Donner une seconde vie',
    description:
      'Vêtements, fournitures ou produits essentiels : chaque don peut faire la différence.',
    link: '#don',
    linkLabel: 'Faire un don',
    style: 'bg-secondary text-white',
  },
  {
    number: '03',
    category: 'Accompagnement',
    title: 'Besoin d’un coup de main ?',
    description:
      'Découvrez comment déposer une demande d’aide auprès de notre association.',
    link: '#aide',
    linkLabel: 'Découvrir les étapes',
    style: 'bg-surface-raised text-foreground',
  },
]

export default function SolidaritySection() {
  return (
    <section
      id="actions"
      aria-labelledby="actions-title"
      className="bg-surface-muted px-6 py-20 text-foreground sm:py-24"
    >
      <div className="mx-auto w-full max-w-[1180px]">
        <div className="mb-10 max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-primary">
            Ensemble, faisons la différence
          </p>

          <h2
            id="actions-title"
            className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            La solidarité en action
          </h2>

          <p className="mt-4 text-base leading-relaxed text-muted sm:text-lg">
            Collecter, redistribuer, accompagner : voici ce qui se passe en ce
            moment.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {/* Campagne à la une */}
          <article className="relative flex min-h-[300px] flex-col justify-between overflow-hidden rounded-[24px] bg-surface-raised p-7 text-foreground md:col-span-2 lg:min-h-[340px]">
            <div
              aria-hidden="true"
              className="absolute -right-16 -top-20 h-72 w-72 rounded-full border border-border"
            />
            <div
              aria-hidden="true"
              className="absolute -right-5 -top-9 h-52 w-52 rounded-full border border-border"
            />

            <div className="relative">
              <span className="inline-flex rounded-full border border-border bg-surface px-3 py-1 text-xs font-semibold text-primary">
                À la une
              </span>

              <h3 className="mt-6 max-w-lg text-2xl font-bold leading-tight sm:text-3xl">
                Chaque geste peut réchauffer un hiver
              </h3>

              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted sm:text-base">
                Ensemble, apportons des couvertures, des vêtements et des repas
                chauds aux personnes qui en ont besoin.
              </p>
            </div>

            <Link
              to="/campagnes"
              className="relative mt-8 inline-flex w-fit items-center gap-2 text-sm font-bold text-primary transition hover:gap-3"
            >
              Découvrir les campagnes
              <span aria-hidden="true">→</span>
            </Link>
          </article>

          {/* Besoins prioritaires */}
          <article className="flex min-h-[300px] flex-col justify-between rounded-[24px] border border-border bg-surface p-7 lg:min-h-[340px]">
            <div>
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-secondary">
                Besoins prioritaires
              </span>

              <h3 className="mt-5 text-2xl font-bold leading-tight">
                Vos dons sont précieux
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-muted">
                Certains produits sont particulièrement utiles pour soutenir
                les personnes accompagnées.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              {['Vêtements', 'Alimentation', 'Fournitures'].map((item) => (
                <span
                  key={item}
                  className="rounded-full bg-surface-raised px-3 py-2 text-xs font-semibold text-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
          </article>

          {/* Trois autres actions */}
          {actions.map((action) => (
            <article
              key={action.number}
              className={`flex min-h-[260px] flex-col justify-between rounded-[24px] p-7 ${action.style}`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-[0.14em] opacity-75">
                    {action.category}
                  </span>
                  <span className="text-sm font-bold opacity-60">
                    {action.number}
                  </span>
                </div>

                <h3 className="mt-7 text-2xl font-bold leading-tight">
                  {action.title}
                </h3>

                <p className="mt-3 text-sm leading-relaxed opacity-80">
                  {action.description}
                </p>
              </div>

              <a
                href={action.link}
                className="mt-7 inline-flex w-fit items-center gap-2 text-sm font-bold transition hover:gap-3"
              >
                {action.linkLabel}
                <span aria-hidden="true">→</span>
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
