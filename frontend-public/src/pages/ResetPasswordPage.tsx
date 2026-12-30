import { useState, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Button from '@/components/ui/Button.tsx'
import PasswordInput from '@/components/ui/PasswordInput.tsx'
import PasswordStrength from '@/features/auth/components/PasswordStrength.tsx'
import AuthLayout from '@/features/auth/components/AuthLayout.tsx'
import AuthFormHeading from '@/features/auth/components/AuthFormHeading.tsx'
import { resetPassword } from '@/features/auth/api.ts'
import { ApiError } from '@/lib/api-client.ts'

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token') ?? ''

  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [confirmTouched, setConfirmTouched] = useState(false)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [success, setSuccess] = useState(false)

  const confirmInvalid = confirmTouched && confirmPassword !== newPassword

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!token) {
      setError('Lien de réinitialisation invalide ou expiré.')
      return
    }
    if (newPassword.length < 8 || newPassword.length > 128) {
      setError('Le mot de passe doit contenir entre 8 et 128 caractères.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('Les deux mots de passe ne correspondent pas.')
      return
    }

    setPending(true)
    try {
      await resetPassword({ token, new_password: newPassword })
      setSuccess(true)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Impossible de modifier le mot de passe.',
      )
    } finally {
      setPending(false)
    }
  }

  return (
    <AuthLayout mode="login">
      {success ? (
        <div className="space-y-4">
          <AuthFormHeading
            title="Mot de passe modifié"
            description="Vous pouvez maintenant vous connecter avec votre nouveau mot de passe."
          />
          <p className="rounded-xl bg-success/10 p-3 text-sm text-success">
            Votre mot de passe a été modifié avec succès.
          </p>
          <Link
            to="/auth?mode=login"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 text-sm font-bold text-primary-foreground transition hover:bg-primary-hover"
          >
            Aller à la connexion
          </Link>
        </div>
      ) : (
        <>
          <AuthFormHeading
            title="Choisir un nouveau mot de passe"
            description="Choisissez un mot de passe solide pour sécuriser votre compte."
          />
          {error && (
            <div className="mb-4">
              <ErrorMessage message={error} />
            </div>
          )}
          <form className="mt-4 space-y-3" onSubmit={handleSubmit}>
            <PasswordInput
              name="new_password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              minLength={8}
              maxLength={128}
              placeholder="Nouveau mot de passe"
              aria-label="Nouveau mot de passe"
              autoComplete="new-password"
              required
            />
            <PasswordStrength password={newPassword} />
            <PasswordInput
              name="confirm_password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              onBlur={() => setConfirmTouched(true)}
              invalid={confirmInvalid}
              aria-describedby={confirmInvalid ? 'confirm-password-hint' : undefined}
              placeholder="Confirmer le mot de passe"
              aria-label="Confirmer le mot de passe"
              autoComplete="new-password"
              required
            />
            {confirmInvalid && (
              <p
                id="confirm-password-hint"
                className="px-1 text-xs text-danger motion-safe:animate-fade-up"
              >
                Les deux mots de passe ne correspondent pas.
              </p>
            )}
            <Button type="submit" loading={pending}>
              {pending ? 'Enregistrement...' : 'Enregistrer le mot de passe'}
            </Button>
          </form>
        </>
      )}
    </AuthLayout>
  )
}