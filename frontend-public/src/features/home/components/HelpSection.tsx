import { Link } from 'react-router-dom'
import Skeleton from '@/components/feedback/Skeleton.tsx'
import ActionArrow from '@/components/icons/ActionArrow.tsx'
import { useAuth } from '@/features/auth/useAuth.ts'
import useScrollReveal from '@/features/home/useScrollReveal.ts'

const steps = [
  {
    number: '01',
    title: 'Créez votre compte',
    description: 'Ou connectez-vous, en une minute.',
  },
  {
    number: '02',
    title: 'Présentez-vous',
    description: 'Particulier ou association : le formulaire s’adapte.',
  },
  {
    number: '03',
    title: 'Expliquez votre besoin',
    description: 'Ajoutez les justificatifs demandés.',
  },
  {
    number: '04',
    title: 'Suivez votre dossier',
    description: 'Depuis votre espace, en toute confidentialité.',
  },
]

export default function HelpSection() {
  const { ref, className: revealClassName } = useScrollReveal<HTMLElement>()
  const { isAuthenticated, isLoading } = useAuth()

  return (
    <section
      ref={ref}
      id="aide"
      aria-labelledby="help-title"
      className={`${revealClassName} relative isolate overflow-hidden bg-surface-inverted py-20 text-foreground-inverted sm:py-24`}
    >
      <div
        aria-hidden="true"
        className="absolute -right-40 -top-40 -z-10 h-[500px] w-[500px] rounded-full border border-border-inverted"
      />
      <div
        aria-hidden="true"
        className="absolute -right-20 -top-20 -z-10 h-[340px] w-[340px] rounded-full border border-border-inverted"
      />

      <div className="home-container">
        <div className="mb-14 max-w-2xl">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.16em] text-champagne">
            Un accompagnement accessible
          </p>

          <h2
            id="help-title"
            className="text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl"
          >
            Quatre étapes, à votre rythme
          </h2>

          <p className="mt-4 text-base leading-relaxed text-muted-inverted sm:text-lg">
            Vous avez besoin d’aide ? Notre démarche vous permet de présenter
            votre situation et de suivre votre demande.
          </p>
        </div>

        <ol className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step) => (
            <li key={step.number} className="relative">
              <span className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-border-inverted bg-white/10 text-lg font-extrabold text-champagne">
                {step.number}
              </span>

              <h3 className="text-xl font-bold">{step.title}</h3>

              <p className="mt-3 text-sm leading-relaxed text-muted-inverted">
                {step.description}
              </p>
            </li>
          ))}
        </ol>

        <div className="mt-14 flex flex-col items-start justify-between gap-5 rounded-[24px] border border-border-inverted bg-white/[0.06] p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h3 className="text-xl font-bold sm:text-2xl">
              Vous souhaitez demander une aide ?
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted-inverted">
              {isLoading
                ? 'Vérification de votre session…'
                : isAuthenticated
                  ? 'Votre compte est prêt pour déposer une demande.'
                  : 'Commencez votre démarche en créant votre compte.'}
            </p>
          </div>

          {isLoading ? (
            <Skeleton
              tone="inverse"
              className="h-14 w-48 shrink-0 rounded-full"
            />
          ) : (
            <Link
              to={isAuthenticated ? '/demande-aide' : '/auth?mode=register'}
              className="group inline-flex min-h-14 shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-7 font-bold text-primary-foreground transition hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              Demander une aide
              <ActionArrow />
            </Link>
          )}
        </div>

        <p className="mt-5 text-xs leading-relaxed text-muted-inverted/70">
          Chaque demande est étudiée avec attention, sans garantie
          d’acceptation.
        </p>
      </div>
    </section>
  )
}
