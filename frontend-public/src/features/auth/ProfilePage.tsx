import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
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
      <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-8">
          <p className="mb-3 text-xs font-bold tracking-[0.16em] text-primary uppercase">
            Votre compte
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Mon profil
          </h1>
          <p className="mt-3 max-w-2xl leading-relaxed text-muted">
            Consultez et mettez à jour les informations associées à votre compte.
          </p>
        </header>

        {isLoading && !user ? (
          <div
            role="status"
            aria-label="Chargement de votre profil"
            aria-busy="true"
            className="space-y-6"
          >
            <section className="flex items-center gap-5 rounded-2xl border border-border bg-surface p-6">
              <Skeleton className="size-16 shrink-0 rounded-full" />
              <div className="flex-1 space-y-3">
                <Skeleton className="h-6 w-48 rounded-full" />
                <Skeleton className="h-4 w-64 max-w-full rounded-full" />
              </div>
            </section>
            <div className="grid gap-6 lg:grid-cols-2">
              {[0, 1].map((item) => (
                <section
                  key={item}
                  className="space-y-4 rounded-2xl border border-border bg-surface p-6"
                >
                  <Skeleton className="h-6 w-40 rounded-full" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-12 w-full rounded-xl" />
                  <Skeleton className="h-11 w-36 rounded-full" />
                </section>
              ))}
            </div>
          </div>
        ) : !isAuthenticated ? (
          <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8">
            <h2 className="text-xl font-bold text-foreground">
              Connectez-vous pour consulter votre profil
            </h2>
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
          <p role="status" className="rounded-2xl border border-border p-6 text-muted">
            Les informations de votre profil ne sont pas disponibles.
          </p>
        )}
      </main>
    </PublicLayout>
  )
}

function ProfileEditor({ user }: { user: AuthSession['user'] }) {
  const { refreshSession } = useAuth()
  const [firstname, setFirstname] = useState(user.firstname)
  const [lastname, setLastname] = useState(user.lastname)
  const [email, setEmail] = useState(user.email)
  const [tel, setTel] = useState(user.tel ?? '')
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

    try {
      await updateCurrentUserProfile({
        firstname: firstname.trim(),
        lastname: lastname.trim(),
        email: email.trim().toLowerCase(),
        tel: tel.trim() || null,
      })
      await refreshSession()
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

  const imageSrc = previewUrl || user.image_url

  return (
    <div className="space-y-5">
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

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(240px,.75fr)_minmax(0,1.25fr)]">
        <section
          aria-labelledby="profile-photo-heading"
          className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
        >
          <h2 id="profile-photo-heading" className="text-lg font-bold text-foreground">
            Photo de profil
          </h2>
          <div className="mt-5 flex flex-col items-center gap-4">
            <ProfileAvatar
              imageUrl={imageSrc}
              alt={`Photo de profil de ${user.firstname} ${user.lastname}`}
              initials={getInitials(user.firstname, user.lastname)}
              className="grid size-28 place-items-center overflow-hidden rounded-full border border-border bg-surface-raised text-2xl font-bold text-foreground"
            />
            <div className="text-center">
              <p className="font-bold text-foreground">
                {user.firstname} {user.lastname}
              </p>
              <p className="mt-1 text-sm break-all text-muted">{user.email}</p>
              <p className="mt-1 text-xs text-muted">
                Membre depuis {formatMemberSince(user.created_at)}
              </p>
            </div>
            <label className="w-full text-sm font-semibold text-foreground">
              Choisir une photo
              <input
                type="file"
                accept="image/*"
                onChange={selectImage}
                className="mt-2 block w-full cursor-pointer text-xs text-muted file:mr-3 file:min-h-10 file:cursor-pointer file:rounded-lg file:border-0 file:bg-surface-raised file:px-3 file:font-semibold file:text-foreground"
              />
            </label>
            <button
              type="button"
              onClick={() => void saveImage()}
              disabled={!selectedImage || savingImage}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-primary px-4 font-bold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {savingImage ? 'Enregistrement…' : 'Enregistrer la photo'}
            </button>
            {user.image_url && (
              <button
                type="button"
                onClick={() => void removeImage()}
                disabled={removingImage || savingImage}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-xl border border-danger/30 px-4 font-bold text-danger transition hover:bg-danger/10 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {removingImage ? 'Suppression…' : 'Retirer ma photo'}
              </button>
            )}
          </div>
        </section>

        <form
          onSubmit={(event) => void saveProfile(event)}
          className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
        >
          <h2 className="text-lg font-bold text-foreground">Informations personnelles</h2>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <label className="grid gap-2 text-sm font-semibold text-foreground">
              Prénom
              <input
                autoComplete="given-name"
                minLength={2}
                maxLength={100}
                required
                value={firstname}
                onChange={(event) => setFirstname(event.target.value)}
                className="min-h-12 rounded-xl border border-border bg-surface-muted px-4 text-foreground transition outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-foreground">
              Nom
              <input
                autoComplete="family-name"
                minLength={2}
                maxLength={100}
                required
                value={lastname}
                onChange={(event) => setLastname(event.target.value)}
                className="min-h-12 rounded-xl border border-border bg-surface-muted px-4 text-foreground transition outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15"
              />
            </label>
            <div className="grid gap-2 text-sm font-semibold text-foreground">
              <label htmlFor="profile-nickname">Pseudo</label>
              <input
                id="profile-nickname"
                readOnly
                value={user.nickname ?? '—'}
                aria-describedby="profile-nickname-help"
                className="min-h-12 cursor-not-allowed rounded-xl border border-border bg-surface-raised px-4 text-muted outline-none"
              />
              <span id="profile-nickname-help" className="text-xs font-normal text-muted">
                Généré automatiquement et non modifiable.
              </span>
            </div>
            <label className="grid gap-2 text-sm font-semibold text-foreground sm:col-span-2">
              Adresse e-mail
              <input
                autoComplete="email"
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="min-h-12 rounded-xl border border-border bg-surface-muted px-4 text-foreground transition outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15"
              />
            </label>
            <label className="grid gap-2 text-sm font-semibold text-foreground sm:col-span-2">
              Téléphone
              <input
                autoComplete="tel"
                type="tel"
                inputMode="tel"
                minLength={10}
                maxLength={10}
                pattern="0[567][0-9]{8}"
                value={tel}
                onChange={(event) => setTel(event.target.value)}
                className="min-h-12 rounded-xl border border-border bg-surface-muted px-4 text-foreground transition outline-none focus:border-secondary focus:ring-4 focus:ring-secondary/15"
              />
              <span className="text-xs font-normal text-muted">
                Facultatif. Si renseigné : 05, 06 ou 07 suivi de huit chiffres.
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {savingProfile ? 'Enregistrement…' : 'Enregistrer les modifications'}
          </button>
        </form>
      </div>

      <form
        onSubmit={(event) => void savePassword(event)}
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm sm:p-6"
      >
        <h2 className="text-lg font-bold text-foreground">Sécurité du compte</h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">
          Confirmez votre mot de passe actuel pour en choisir un nouveau.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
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
          className="mt-6 inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 font-bold text-primary-foreground transition hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
        >
          {savingPassword ? 'Modification…' : 'Modifier le mot de passe'}
        </button>
      </form>
    </div>
  )
}
