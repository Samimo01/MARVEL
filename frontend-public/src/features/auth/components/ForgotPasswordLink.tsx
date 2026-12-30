import { useState } from 'react'

import ErrorMessage from '@/components/feedback/ErrorMessage.tsx'
import Button from '@/components/ui/Button.tsx'
import PasswordInput from '@/components/ui/PasswordInput.tsx'
import TextInput from '@/components/ui/TextInput.tsx'
import { forgotPassword } from '@/features/auth/api.ts'
import { ApiError } from '@/lib/api-client.ts'

type ForgotPasswordLinkProps = {
  onClose: () => void
}

export default function ForgotPasswordLink({ onClose }: ForgotPasswordLinkProps) {
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)
    try {
      await forgotPassword({ email })
      setSent(true)
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "Impossible d'envoyer la demande. Réessayez.",
      )
    } finally {
      setPending(false)
    }
  }

  if (sent) {
    return (
      <div className="space-y-4">
        <p className="rounded-xl bg-success/10 p-3 text-sm text-success">
          Si un compte existe avec cet email, un lien de réinitialisation a été envoyé.
        </p>
        <p className="text-sm text-muted">
          Vérifiez votre boîte de réception (et le dossier Spam). Le lien est
          valable 30 minutes.
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-sm font-semibold text-primary underline underline-offset-4"
        >
          Retour à la connexion
        </button>
      </div>
    )
  }

  return (
    <>
      <p className="mb-4 text-sm leading-relaxed text-muted">
        Saisissez votre adresse email. Si un compte existe, vous recevrez un lien
        pour choisir un nouveau mot de passe.
      </p>
      {error && (
        <div className="mb-4">
          <ErrorMessage message={error} />
        </div>
      )}
      <form className="space-y-4" onSubmit={handleSubmit}>
        <TextInput
          name="email"
          type="email"
          placeholder="Adresse e-mail"
          aria-label="Adresse e-mail"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <Button type="submit" loading={pending}>
          {pending ? 'Envoi...' : 'Envoyer le lien'}
        </Button>
        <button
          type="button"
          onClick={onClose}
          className="text-sm font-semibold text-primary underline underline-offset-4"
        >
          Retour à la connexion
        </button>
      </form>
    </>
  )
}