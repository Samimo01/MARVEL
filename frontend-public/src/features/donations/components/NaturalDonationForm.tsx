import { useState, type FormEvent } from 'react'

import type {
  NaturalDonationDraftItem,
  NaturalDonationPayload,
  ObjectType,
} from '@/features/donations/types.ts'
import { objectStateLabels } from '@/features/donations/presentation.ts'

type NaturalDonationFormProps = {
  objectTypes: ObjectType[]
  loadingObjectTypes: boolean
  objectTypesError: string | null
  pending: boolean
  error: string | null
  onSubmit: (
    payload: NaturalDonationPayload,
    draftItems: NaturalDonationDraftItem[],
  ) => void
}

function createDraft(idObject = ''): NaturalDonationDraftItem {
  return {
    localId: crypto.randomUUID(),
    id_object: idObject,
    declared_quantity: '1',
    declared_state: 'Good',
    description: '',
  }
}

export default function NaturalDonationForm({
  objectTypes,
  loadingObjectTypes,
  objectTypesError,
  pending,
  error,
  onSubmit,
}: NaturalDonationFormProps) {
  const [items, setItems] = useState<NaturalDonationDraftItem[]>([createDraft()])
  const [recoveryMode, setRecoveryMode] =
    useState<NaturalDonationPayload['recovery_mode']>('Deposit')
  const [address, setAddress] = useState('')

  function updateItem(localId: string, changes: Partial<NaturalDonationDraftItem>) {
    setItems((current) =>
      current.map((item) => (item.localId === localId ? { ...item, ...changes } : item)),
    )
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(
      {
        recovery_mode: recoveryMode,
        collection_address: recoveryMode === 'Collect' ? address.trim() : null,
        items: items.map(
          ({ id_object, declared_quantity, declared_state, description }) => ({
            id_object: id_object || objectTypes[0]?.id_object || '',
            declared_quantity: declared_quantity.trim(),
            declared_state,
            description: description.trim() || null,
          }),
        ),
      },
      items.map((item) => ({
        ...item,
        id_object: item.id_object || objectTypes[0]?.id_object || '',
      })),
    )
  }

  const canSubmit =
    !pending &&
    !loadingObjectTypes &&
    objectTypes.length > 0 &&
    items.every((item) => item.id_object || objectTypes[0]?.id_object)

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-foreground">Votre don en nature</h2>
        <p className="text-muted-foreground mt-1 text-sm leading-relaxed">
          Décrivez les objets proposés. MARVEL vous informera après l’étude de votre
          déclaration.
        </p>
      </div>

      {objectTypesError && (
        <p
          role="alert"
          className="bg-destructive/10 text-destructive rounded-xl p-3 text-sm"
        >
          {objectTypesError}
        </p>
      )}
      {!loadingObjectTypes && !objectTypesError && objectTypes.length === 0 && (
        <p className="text-muted-foreground rounded-xl border border-border p-4 text-sm">
          Aucun type d’objet n’est disponible pour le moment.
        </p>
      )}

      <fieldset className="space-y-4">
        <legend className="text-sm font-semibold text-foreground">Objets proposés</legend>
        {items.map((item, index) => (
          <section
            key={item.localId}
            aria-labelledby={`natural-item-title-${item.localId}`}
            className="space-y-4 rounded-2xl border border-border p-4 sm:p-5"
          >
            <div className="flex items-center justify-between gap-3">
              <h3
                id={`natural-item-title-${item.localId}`}
                className="font-bold text-foreground"
              >
                Objet {index + 1}
              </h3>
              {items.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setItems((current) =>
                      current.filter((entry) => entry.localId !== item.localId),
                    )
                  }
                  className="text-destructive rounded-md px-2 py-1 text-sm font-semibold underline underline-offset-4"
                >
                  Retirer
                </button>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label
                  htmlFor={`natural-object-${item.localId}`}
                  className="text-sm font-medium text-foreground"
                >
                  Type d’objet
                </label>
                <select
                  id={`natural-object-${item.localId}`}
                  required
                  value={item.id_object || objectTypes[0]?.id_object || ''}
                  onChange={(event) =>
                    updateItem(item.localId, { id_object: event.target.value })
                  }
                  disabled={loadingObjectTypes || objectTypes.length === 0}
                  className="bg-background min-h-11 w-full rounded-xl border border-border px-3 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">
                    {loadingObjectTypes ? 'Chargement…' : 'Sélectionner'}
                  </option>
                  {objectTypes.map((objectType) => (
                    <option key={objectType.id_object} value={objectType.id_object}>
                      {objectType.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`natural-quantity-${item.localId}`}
                  className="text-sm font-medium text-foreground"
                >
                  Quantité
                </label>
                <input
                  id={`natural-quantity-${item.localId}`}
                  type="number"
                  min="0.01"
                  step="0.01"
                  inputMode="decimal"
                  required
                  value={item.declared_quantity}
                  onChange={(event) =>
                    updateItem(item.localId, {
                      declared_quantity: event.target.value,
                    })
                  }
                  className="bg-background min-h-11 w-full rounded-xl border border-border px-3 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`natural-state-${item.localId}`}
                  className="text-sm font-medium text-foreground"
                >
                  État de l’objet
                </label>
                <select
                  id={`natural-state-${item.localId}`}
                  required
                  value={item.declared_state}
                  onChange={(event) =>
                    updateItem(item.localId, {
                      declared_state: event.target
                        .value as NaturalDonationDraftItem['declared_state'],
                    })
                  }
                  className="bg-background min-h-11 w-full rounded-xl border border-border px-3 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                >
                  {Object.entries(objectStateLabels).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor={`natural-image-${item.localId}`}
                  className="text-sm font-medium text-foreground"
                >
                  Photo (facultative)
                </label>
                <input
                  id={`natural-image-${item.localId}`}
                  type="file"
                  accept="image/*"
                  onChange={(event) =>
                    updateItem(item.localId, {
                      image: event.target.files?.[0],
                    })
                  }
                  className="bg-background block min-h-11 w-full rounded-xl border border-border px-3 py-2 text-sm text-foreground file:mr-3 file:rounded-lg file:border-0 file:bg-primary/10 file:px-3 file:py-1 file:font-semibold file:text-accent-text"
                />
              </div>
            </div>
            <div className="space-y-2">
              <label
                htmlFor={`natural-description-${item.localId}`}
                className="text-sm font-medium text-foreground"
              >
                Précisions (facultatif)
              </label>
              <textarea
                id={`natural-description-${item.localId}`}
                rows={3}
                maxLength={500}
                value={item.description}
                onChange={(event) =>
                  updateItem(item.localId, { description: event.target.value })
                }
                placeholder="Ajoutez une description utile pour l’équipe."
                className="bg-background w-full resize-y rounded-xl border border-border px-3 py-2 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </section>
        ))}
        <button
          type="button"
          disabled={loadingObjectTypes || objectTypes.length === 0}
          onClick={() =>
            setItems((current) => [...current, createDraft(objectTypes[0]?.id_object)])
          }
          className="min-h-10 rounded-full border border-primary px-4 text-sm font-semibold text-accent-text transition hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
        >
          Ajouter un objet
        </button>
      </fieldset>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-foreground">
          Comment remettre les objets ?
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ['Deposit', 'Je les déposerai'],
              ['Collect', 'Je souhaite une collecte'],
            ] as const
          ).map(([mode, label]) => (
            <label
              key={mode}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-4 ${
                recoveryMode === mode ? 'border-primary bg-primary/5' : 'border-border'
              }`}
            >
              <input
                type="radio"
                name="recovery-mode"
                value={mode}
                checked={recoveryMode === mode}
                onChange={() => setRecoveryMode(mode)}
                className="size-4 accent-primary"
              />
              <span className="text-sm font-medium text-foreground">{label}</span>
            </label>
          ))}
        </div>
        {recoveryMode === 'Collect' && (
          <div className="space-y-2">
            <label
              htmlFor="natural-collection-address"
              className="text-sm font-medium text-foreground"
            >
              Adresse de collecte
            </label>
            <textarea
              id="natural-collection-address"
              required
              rows={3}
              maxLength={500}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="Adresse complète où l’équipe peut récupérer les objets"
              className="bg-background w-full resize-y rounded-xl border border-border px-3 py-2 text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
            />
            <p className="text-muted-foreground text-xs leading-relaxed">
              La date et l’horaire seront confirmés par l’équipe après étude de votre
              demande.
            </p>
          </div>
        )}
      </fieldset>

      {error && (
        <p
          role="alert"
          className="bg-destructive/10 text-destructive rounded-xl p-3 text-sm"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 motion-reduce:transition-none"
      >
        {pending ? 'Enregistrement…' : 'Envoyer ma proposition'}
      </button>
    </form>
  )
}
