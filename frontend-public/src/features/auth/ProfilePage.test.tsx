import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'

import ProfilePage from '@/features/auth/ProfilePage.tsx'
import {
  changeCurrentUserPassword,
  removeCurrentUserImage,
  updateCurrentUserProfile,
  uploadCurrentUserImage,
} from '@/features/auth/api.ts'
import type { AuthSession } from '@/features/auth/types.ts'

const mocks = vi.hoisted(() => ({
  refreshSession: vi.fn(),
  changeCurrentUserPassword: vi.fn(),
  removeCurrentUserImage: vi.fn(),
  updateCurrentUserProfile: vi.fn(),
  uploadCurrentUserImage: vi.fn(),
  user: {
    id_user: 'user-1',
    firstname: 'Ada',
    lastname: 'Lovelace',
    nickname: null,
    email: 'ada@example.com',
    tel: '0612345678',
    image_url: null,
    active: true,
    created_at: '2026-01-01T00:00:00Z',
  },
}))

vi.mock('@/features/auth/useAuth.ts', () => ({
  useAuth: () => ({
    isAuthenticated: true,
    isLoading: false,
    user: mocks.user,
    refreshSession: mocks.refreshSession,
  }),
}))

vi.mock('@/features/auth/api.ts', () => ({
  changeCurrentUserPassword: mocks.changeCurrentUserPassword,
  removeCurrentUserImage: mocks.removeCurrentUserImage,
  updateCurrentUserProfile: mocks.updateCurrentUserProfile,
  uploadCurrentUserImage: mocks.uploadCurrentUserImage,
}))

vi.mock('@/pages/PublicLayout.tsx', () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}))

const user = mocks.user as AuthSession['user']

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.user.image_url = null
    mocks.user.nickname = null
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: vi.fn(() => 'blob:profile-preview'),
    })
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: vi.fn(),
    })
    mocks.refreshSession.mockResolvedValue({ user })
    mocks.changeCurrentUserPassword.mockResolvedValue({
      message: 'Mot de passe modifié.',
    })
    mocks.removeCurrentUserImage.mockResolvedValue({ ...user, image_url: null })
    mocks.updateCurrentUserProfile.mockResolvedValue(user)
    mocks.uploadCurrentUserImage.mockResolvedValue(user)
  })

  it('updates account information and refreshes the session', async () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.change(screen.getByLabelText('Prénom'), {
      target: { value: 'Augusta' },
    })
    expect(screen.getByText('Augusta', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Lovelace', { selector: 'span' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer les modifications' }))

    await waitFor(() =>
      expect(updateCurrentUserProfile).toHaveBeenCalledWith({
        firstname: 'Augusta',
        lastname: 'Lovelace',
        email: 'ada@example.com',
        tel: '0612345678',
      }),
    )
    expect(mocks.refreshSession).toHaveBeenCalledOnce()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Vos informations ont été mises à jour.',
    )
  })

  it('uploads a profile picture for a user without an existing picture', async () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )
    const image = new File(['image'], 'avatar.png', { type: 'image/png' })

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.change(screen.getByLabelText('Changer ma photo'), {
      target: { files: [image] },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Enregistrer la photo' }))

    await waitFor(() =>
      expect(uploadCurrentUserImage).toHaveBeenCalledWith('user-1', image, false),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Votre photo de profil a été mise à jour.',
    )
  })

  it('cancels profile edits without changing the displayed information', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.change(screen.getByLabelText('Prénom'), {
      target: { value: 'Augusta' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }))

    expect(screen.getByText('Ada', { selector: 'span' })).toBeInTheDocument()
    expect(screen.queryByLabelText('Prénom')).not.toBeInTheDocument()
    expect(updateCurrentUserProfile).not.toHaveBeenCalled()
  })

  it('cancels a selected profile picture without uploading it', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )
    const image = new File(['image'], 'avatar.png', { type: 'image/png' })

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.change(screen.getByLabelText('Changer ma photo'), {
      target: { files: [image] },
    })
    fireEvent.click(
      screen.getByRole('button', {
        name: 'Annuler la sélection de la photo',
      }),
    )

    expect(uploadCurrentUserImage).not.toHaveBeenCalled()
    expect(
      screen.queryByRole('button', { name: 'Enregistrer la photo' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: 'Photo de profil de Ada Lovelace' }),
    ).toHaveAttribute('src', '/profil.webp')
  })

  it('only shows photo and password controls after choosing to edit the profile', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(screen.queryByLabelText('Changer ma photo')).not.toBeInTheDocument()
    expect(screen.queryByText('Changer mon mot de passe')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))

    expect(screen.getByLabelText('Changer ma photo')).toBeInTheDocument()
    expect(screen.getByText('Changer mon mot de passe')).toBeInTheDocument()
  })

  it('shows the generated nickname on the member card without an editable field', () => {
    mocks.user.nickname = 'ada-lovelace'

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(screen.getByText('ada-lovelace')).toBeInTheDocument()
    expect(screen.queryByLabelText('Pseudo')).not.toBeInTheDocument()
  })

  it('shows account identity and membership information on the member card', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(screen.getByText('Ada', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Lovelace', { selector: 'span' })).toBeInTheDocument()
    expect(screen.getByText('Membre MARVEL')).toBeInTheDocument()
    expect(screen.getByText('ada@example.com')).toBeInTheDocument()
    expect(screen.getByText('Membre depuis janvier 2026')).toBeInTheDocument()
  })

  it('uses the default profile image when the user has no picture', () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('img', { name: 'Photo de profil de Ada Lovelace' }),
    ).toHaveAttribute('src', '/profil.webp')
  })

  it('removes the current picture and refreshes the session', async () => {
    mocks.user.image_url = 'https://example.com/avatar.webp'

    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.click(screen.getByRole('button', { name: 'Retirer ma photo' }))

    await waitFor(() => expect(removeCurrentUserImage).toHaveBeenCalledOnce())
    expect(mocks.refreshSession).toHaveBeenCalledOnce()
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Votre photo a été supprimée.',
    )
  })

  it('does not send a password change if confirmation does not match', async () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.click(screen.getByText('Changer mon mot de passe'))
    fireEvent.change(screen.getByLabelText('Mot de passe actuel'), {
      target: { value: 'old-password' },
    })
    fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), {
      target: { value: 'new-password-123' },
    })
    fireEvent.change(screen.getByLabelText('Confirmer le nouveau mot de passe'), {
      target: { value: 'different-password' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La confirmation du nouveau mot de passe ne correspond pas.',
    )
    expect(changeCurrentUserPassword).not.toHaveBeenCalled()
  })

  it('changes password using the current password and matching confirmation', async () => {
    render(
      <MemoryRouter>
        <ProfilePage />
      </MemoryRouter>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Modifier mes infos' }))
    fireEvent.click(screen.getByText('Changer mon mot de passe'))
    fireEvent.change(screen.getByLabelText('Mot de passe actuel'), {
      target: { value: 'old-password' },
    })
    fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), {
      target: { value: 'new-password-123' },
    })
    fireEvent.change(screen.getByLabelText('Confirmer le nouveau mot de passe'), {
      target: { value: 'new-password-123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Modifier le mot de passe' }))

    await waitFor(() =>
      expect(changeCurrentUserPassword).toHaveBeenCalledWith({
        current_password: 'old-password',
        new_password: 'new-password-123',
        confirm_new_password: 'new-password-123',
      }),
    )
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Votre mot de passe a été modifié.',
    )
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveValue('')
  })
})
