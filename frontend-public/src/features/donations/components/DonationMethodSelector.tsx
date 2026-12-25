export type DonationMethod = 'financial' | 'natural'

type DonationMethodSelectorProps = {
  value: DonationMethod
  onChange: (value: DonationMethod) => void
}

const methods: { id: DonationMethod; title: string; description: string }[] = [
  {
    id: 'financial',
    title: 'Don financier',
    description: 'Soutenez une campagne avec le montant de votre choix.',
  },
  {
    id: 'natural',
    title: 'Don en nature',
    description: 'Proposez des objets utiles aux actions de MARVEL.',
  },
]

export default function DonationMethodSelector({
  value,
  onChange,
}: DonationMethodSelectorProps) {
  return (
    <div aria-label="Type de don" className="grid gap-3 sm:grid-cols-2">
      {methods.map((method) => {
        const selected = value === method.id
        return (
          <button
            key={method.id}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(method.id)}
            className={`rounded-2xl border p-4 text-left transition-colors motion-reduce:transition-none ${
              selected
                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                : 'bg-background border-border hover:border-primary/50'
            }`}
          >
            <span className="block font-bold text-foreground">{method.title}</span>
            <span className="text-muted-foreground mt-1 block text-sm leading-relaxed">
              {method.description}
            </span>
          </button>
        )
      })}
    </div>
  )
}
