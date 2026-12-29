import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import Skeleton from '@/components/feedback/Skeleton.tsx'
import PasswordInput from '@/components/ui/PasswordInput.tsx'
import PublicLayout from '@/pages/PublicLayout.tsx'
import ProfileAvatar from '@/features/auth/components/ProfileAvatar.tsx'
import {
  changeCurrentUserPassword,
  removeCurrentUserImage,
  updateCurrentUserProfile,
  uploadCurrentUserImage,
} from '@/features/auth/api.ts'
import { useAuth } from '@/features/auth/useAuth.ts'
import type { AuthSession } from '@/features/auth/types.ts'

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : 'Une erreur est survenue. Veuillez réessayer.'
}

function getInitials(firstname: string, lastname: string): string {
  return `${firstname.trim().charAt(0)}${lastname.trim().charAt(0)}`.toLocaleUpperCase()
}

function formatMemberSince(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Date inconnue'

  return new Intl.DateTimeFormat('fr-FR', {
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export default function ProfilePage() {
  const { isAuthenticated, isLoading, user } = useAuth()

  return (
    <PublicLayout>
      <main className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        {isLoading && !user ? (
          <div
            role="status"
            aria-label="Chargement de votre profil"
            aria-busy="true"
            className="grid items-start gap-12 lg:grid-cols-[minmax(300px,.85fr)_minmax(0,1.15fr)]"
          >
            <Skeleton className="min-h-[430px] rounded-[30px]" />
            <div className="space-y-5">
              <Skeleton className="h-12 w-64 max-w-full rounded-xl" />
              <Skeleton className="h-5 w-80 max-w-full rounded-full" />
              <div className="grid grid-cols-2 gap-6 pt-5">
                {[0, 1, 2, 3].map((item) => (
                  <Skeleton key={item} className="h-14 rounded-none" />
                ))}
              </div>
              <Skeleton className="h-11 w-48 rounded-full" />
              <Skeleton className="mt-8 h-12 w-full rounded-none" />
            </div>
          </div>
        ) : !isAuthenticated ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <h1 className="text-3xl font-bold text-foreground">
              Connectez-vous pour consulter votre profil
            </h1>
            <Link
              to="/auth?mode=login&next=%2Fprofil"
              className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover"
            >
              Se connecter
            </Link>
          </section>
        ) : user ? (
          <ProfileEditor key={user.id_user} user={user} />
        ) : (
          <p
            role="status"
            className="mx-auto max-w-xl rounded-2xl border border-border p-6 text-muted"
          >
            Les informations de votre profil ne sont pas disponibles.
          </p>
        )}
      </main>
    </PublicLayout>
  )
}

function ProfileEditor({ user }: { user: AuthSession['user'] }) {
  const { refreshSession } = useAuth()
  const imageInputRef = useRef<HTMLInputElement>(null)
  const [firstname, setFirstname] = useState(user.firstname)
  const [lastname, setLastname] = useState(user.lastname)
  const [email, setEmail] = useState(user.email)
  const [tel, setTel] = useState(user.tel ?? '')
  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [selectedImage, setSelectedImage] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingImage, setSavingImage] = useState(false)
  const [removingImage, setRemovingImage] = useState(false)
  const [savingPassword, setSavingPassword] = useState(false)
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)
    setSavingProfile(true)
    const updatedProfile = {
      firstname: firstname.trim(),
      lastname: lastname.trim(),
      email: email.trim().toLowerCase(),
      tel: tel.trim() || null,
    }

    try {
      await updateCurrentUserProfile(updatedProfile)
      await refreshSession()
      setFirstname(updatedProfile.firstname)
      setLastname(updatedProfile.lastname)
      setEmail(updatedProfile.email)
      setTel(updatedProfile.tel ?? '')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setIsEditingProfile(Boolean(selectedImage))
      setNotice('Vos informations ont été mises à jour.')
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setSavingProfile(false)
    }
  }

  async function saveImage() {
    if (!selectedImage) return

    setError(null)
    setNotice(null)
    setSavingImage(true)

    try {
      await uploadCurrentUserImage(user.id_user, selectedImage, Boolean(user.image_url))
      await refreshSession()
      setSelectedImage(null)
      setPreviewUrl('')
      if (imageInputRef.current) imageInputRef.current.value = ''
      setNotice('Votre photo de profil a été mise à jour.')
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setSavingImage(false)
    }
  }

  async function removeImage() {
    if (!user.image_url) return

    setError(null)
    setNotice(null)
    setRemovingImage(true)

    try {
      await removeCurrentUserImage()
      await refreshSession()
      setSelectedImage(null)
      setPreviewUrl('')
      if (imageInputRef.current) imageInputRef.current.value = ''
      setNotice('Votre photo a été supprimée. Votre avatar par défaut est rétabli.')
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setRemovingImage(false)
    }
  }

  async function savePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setNotice(null)

    if (newPassword !== confirmPassword) {
      setError('La confirmation du nouveau mot de passe ne correspond pas.')
      return
    }

    setSavingPassword(true)
    try {
      await changeCurrentUserPassword({
        current_password: currentPassword,
        new_password: newPassword,
        confirm_new_password: confirmPassword,
      })
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setNotice('Votre mot de passe a été modifié.')
    } catch (caught) {
      setError(getErrorMessage(caught))
    } finally {
      setSavingPassword(false)
    }
  }

  function selectImage(event: ChangeEvent<HTMLInputElement>) {
    const image = event.target.files?.[0] ?? null
    setError(null)
    setNotice(null)

    if (image && !image.type.startsWith('image/')) {
      setSelectedImage(null)
      setPreviewUrl('')
      setError('Sélectionnez un fichier image valide.')
      return
    }

    setSelectedImage(image)
    setPreviewUrl(image ? URL.createObjectURL(image) : '')
  }

  function cancelProfileEdit() {
    setFirstname(user.firstname)
    setLastname(user.lastname)
    setEmail(user.email)
    setTel(user.tel ?? '')
    setCurrentPassword('')
    setNewPassword('')
    setConfirmPassword('')
    setSelectedImage(null)
    setPreviewUrl('')
    if (imageInputRef.current) imageInputRef.current.value = ''
    setIsEditingProfile(false)
    setError(null)
    setNotice(null)
  }

  function cancelImageSelection() {
    setSelectedImage(null)
    setPreviewUrl('')
    if (imageInputRef.current) imageInputRef.current.value = ''
    setError(null)
    setNotice(null)
  }

  const imageSrc = previewUrl || user.image_url
  const memberFirstname = firstname.trim() || 'Prénom'
  const memberLastname = lastname.trim() || 'Nom'

  return (
    <div className="grid items-start gap-12 lg:grid-cols-[minmax(300px,.85fr)_minmax(0,1.15fr)] lg:gap-16">
      <section
        aria-labelledby="profile-card-heading"
        className="mx-auto w-full max-w-sm px-3 pt-3"
      >
        <article className="rotate-[-2deg] rounded-[30px] bg-gradient-to-br from-primary via-[#df6e9a] to-secondary p-7 text-[#171429] shadow-xl transition-transform duration-300 hover:rotate-0 sm:p-8">
          <header className="flex items-center justify-between gap-3 text-[11px] font-extrabold tracking-[0.2em]">
            <span>MARVEL</span>
            <span className="tracking-normal">Carte de membre</span>
          </header>

          <div className="mt-8">
            <ProfileAvatar
              imageUrl={imageSrc}
              alt={`Photo de profil de ${memberFirstname} ${memberLastname}`}
              initials={getInitials(memberFirstname, memberLastname)}
              className="grid size-32 place-items-center overflow-hidden rounded-full border-4 border-white/30 bg-[#f7e7b6] text-4xl font-bold text-[#171429] sm:size-36"
            />
          </div>

          <h2
            id="profile-card-heading"
            className="mt-7 font-display text-4xl leading-[1.05] font-extrabold break-words"
          >
            <span className="block">{memberFirstname}</span>
            <span className="block">{memberLastname}</span>
          </h2>
          <p className="mt-3 text-sm font-medium break-all">
            {user.nickname || 'Membre MARVEL'}
          </p>
          <p className="mt-1 text-xs">
            Membre depuis {formatMemberSince(user.created_at)}
          </p>
          <p className="mt-8 max-w-[250px] text-[10px] leading-relaxed">
            Mouvement Associatif pour la Redistribution des Valeurs et l’Entraide Locale
          </p>
        </article>

        {isEditingProfile && (
          <div className="mt-5 flex flex-col items-start gap-3 px-1">
            <label className="cursor-pointer text-sm font-semibold text-primary underline decoration-primary/60 underline-offset-4 hover:text-primary-hover">
              Changer ma photo
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                aria-label="Changer ma photo"
                onChange={selectImage}
                className="sr-only"
              />
            </label>
            {selectedImage && (
              <div className="flex flex-wrap items-center gap-3">
                <span className="max-w-56 truncate text-xs text-muted">
                  {selectedImage.name}
                </span>
                <button
                  type="button"
                  onClick={() => void saveImage()}
                  disabled={savingImage}
                  className="text-xs font-bold text-foreground underline underline-offset-4 disabled:opacity-50"
                >
                  {savingImage ? 'Enregistrement…' : 'Enregistrer la photo'}
                </button>
                <button
                  type="button"
                  onClick={cancelImageSelection}
                  disabled={savingImage}
                  aria-label="Annuler la sélection de la photo"
                  className="text-xs font-semibold text-muted underline underline-offset-4 disabled:opacity-50"
                >
                  Annuler
                </button>
              </div>
            )}
            {user.image_url && (
              <button
                type="button"
                onClick={() => void removeImage()}
                disabled={removingImage || savingImage}
                className="text-xs font-semibold text-muted underline underline-offset-4 hover:text-danger disabled:opacity-50"
              >
                {removingImage ? 'Suppression…' : 'Retirer ma photo'}
              </button>
            )}
          </div>
        )}
      </section>

      <div className="min-w-0 space-y-8">
        <section aria-labelledby="profile-heading">
          <h1
            id="profile-heading"
            className="font-display text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl"
          >
            C’est bien vous ?
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            Modifiez vos informations : votre carte se met à jour en direct.
          </p>
        </section>

        {(error || notice) && (
          <p
            role={error ? 'alert' : 'status'}
            className={`rounded-xl p-3 text-sm ${
              error ? 'bg-danger/10 text-danger' : 'bg-success/10 text-success'
            }`}
          >
            {error || notice}
          </p>
        )}

        {isEditingProfile ? (
          <form onSubmit={(event) => void saveProfile(event)}>
            <div className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <label className="grid gap-1 text-xs font-semibold text-foreground">
                Prénom
                <input
                  autoComplete="given-name"
                  minLength={2}
                  maxLength={100}
                  required
                  value={firstname}
                  onChange={(event) => setFirstname(event.target.value)}
                  className="min-h-11 border-0 border-b border-border bg-transparent px-1 text-base text-foreground transition outline-none focus:border-primary focus:ring-0"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-foreground">
                Nom
                <input
                  autoComplete="family-name"
                  minLength={2}
                  maxLength={100}
                  required
                  value={lastname}
                  onChange={(event) => setLastname(event.target.value)}
                  className="min-h-11 border-0 border-b border-border bg-transparent px-1 text-base text-foreground transition outline-none focus:border-primary focus:ring-0"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-foreground">
                Adresse e-mail
                <input
                  autoComplete="email"
                  type="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="min-h-11 border-0 border-b border-border bg-transparent px-1 text-base text-foreground transition outline-none focus:border-primary focus:ring-0"
                />
              </label>
              <label className="grid gap-1 text-xs font-semibold text-foreground">
                Téléphone (facultatif)
                <input
                  autoComplete="tel"
                  type="tel"
                  inputMode="tel"
                  minLength={10}
                  maxLength={10}
                  pattern="0[567][0-9]{8}"
                  value={tel}
                  onChange={(event) => setTel(event.target.value)}
                  className="min-h-11 border-0 border-b border-border bg-transparent px-1 text-base text-foreground transition outline-none focus:border-primary focus:ring-0"
                />
                <span className="pt-1 text-[11px] leading-relaxed font-normal text-muted">
                  Facultatif. 05, 06 ou 07 suivi de huit chiffres.
                </span>
              </label>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={savingProfile || savingImage || removingImage}
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingProfile ? 'Enregistrement…' : 'Enregistrer les modifications'}
              </button>
              <button
                type="button"
                onClick={cancelProfileEdit}
                disabled={savingProfile || savingImage || removingImage}
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-border px-6 text-sm font-semibold text-foreground transition hover:bg-surface-raised disabled:opacity-50"
              >
                Annuler
              </button>
            </div>
          </form>
        ) : (
          <section aria-label="Informations personnelles">
            <dl className="grid gap-x-6 gap-y-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold text-muted">Prénom</dt>
                <dd className="mt-1 min-h-11 border-b border-border px-1 py-2 text-base text-foreground">
                  {firstname}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">Nom</dt>
                <dd className="mt-1 min-h-11 border-b border-border px-1 py-2 text-base text-foreground">
                  {lastname}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">Adresse e-mail</dt>
                <dd className="mt-1 min-h-11 border-b border-border px-1 py-2 text-base break-all text-foreground">
                  {email}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-muted">Téléphone</dt>
                <dd className="mt-1 min-h-11 border-b border-border px-1 py-2 text-base text-foreground">
                  {tel || 'Non renseigné'}
                </dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => {
                setError(null)
                setNotice(null)
                setIsEditingProfile(true)
              }}
              className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
            >
              Modifier mes infos
            </button>
          </section>
        )}

        {isEditingProfile && (
          <details className="group border-y border-border py-4">
            <summary className="cursor-pointer list-none font-display text-base font-bold text-foreground marker:hidden">
              <span
                aria-hidden="true"
                className="mr-2 inline-block transition-transform group-open:rotate-90"
              >
                ▸
              </span>
              Changer mon mot de passe
            </summary>
            <form onSubmit={(event) => void savePassword(event)} className="pt-5">
              <p className="text-sm leading-relaxed text-muted">
                Confirmez votre mot de passe actuel pour en choisir un nouveau.
              </p>
              <div className="mt-5 grid gap-4">
                <label className="grid gap-2 text-sm font-semibold text-foreground">
                  Mot de passe actuel
                  <PasswordInput
                    autoComplete="current-password"
                    minLength={1}
                    required
                    value={currentPassword}
                    onChange={(event) => setCurrentPassword(event.target.value)}
                    aria-label="Mot de passe actuel"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-foreground">
                  Nouveau mot de passe
                  <PasswordInput
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    aria-label="Nouveau mot de passe"
                  />
                </label>
                <label className="grid gap-2 text-sm font-semibold text-foreground">
                  Confirmer le nouveau mot de passe
                  <PasswordInput
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={128}
                    required
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    aria-label="Confirmer le nouveau mot de passe"
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={savingPassword}
                className="mt-6 inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingPassword ? 'Modification…' : 'Modifier le mot de passe'}
              </button>
            </form>
          </details>
        )}
      </div>
    </div>
  )
}
