import {
  getCurrentSession,
  login,
  register,
  changeCurrentUserPassword,
  removeCurrentUserImage,
  updateCurrentUserProfile,
  uploadCurrentUserImage,
} from '@/features/auth/api.ts'

afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
  sessionStorage.clear()
})

describe('auth api', () => {
  it('normalise l’inscription et envoie les champs en multipart', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        message: 'Compte créé.',
        id_user: 'user-id',
        nickname: null,
        image_url: null,
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await register({
      firstname: 'Ada',
      lastname: 'Lovelace',
      email: ' Ada@Example.com ',
      password: 'a-very-strong-password',
      tel: '0612345678',
    })

    const init = fetchMock.mock.calls[0][1] as RequestInit
    const body = init.body as FormData
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/auth/register')
    expect(init.method).toBe('POST')
    expect(init.credentials).toBe('include')
    expect(body.get('email')).toBe('ada@example.com')
    expect(body.get('tel')).toBe('0612345678')
  })

  it('normalise la connexion et envoie un corps JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Connexion réussie.' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await login({
      email: ' ADA@Example.com ',
      password: 'a-very-strong-password',
    })

    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/auth/login')
    expect(JSON.parse(String(init.body))).toEqual({
      email: 'ada@example.com',
      password: 'a-very-strong-password',
      remember_me: false,
    })
    expect(init.credentials).toBe('include')
  })

  it('récupère les rôles de la session via le cookie HttpOnly', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        id_user: 'user-id',
        user: {
          id_user: 'user-id',
          firstname: 'Ada',
          lastname: 'Lovelace',
          nickname: null,
          email: 'ada@example.com',
          tel: '0612345678',
          image_url: null,
          active: true,
          created_at: '2026-01-01T00:00:00Z',
        },
        roles: ['Collection_Manager'],
      }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await expect(getCurrentSession()).resolves.toEqual({
      id_user: 'user-id',
      user: {
        id_user: 'user-id',
        firstname: 'Ada',
        lastname: 'Lovelace',
        nickname: null,
        email: 'ada@example.com',
        tel: '0612345678',
        image_url: null,
        active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
      roles: ['Collection_Manager'],
    })
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/users/me')
    expect((fetchMock.mock.calls[0][1] as RequestInit).credentials).toBe('include')
  })

  it('met à jour les informations personnelles avec PATCH JSON', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id_user: 'user-id' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await updateCurrentUserProfile({
      firstname: 'Ada',
      lastname: 'Lovelace',
      email: 'ada@example.com',
      tel: '0612345678',
    })

    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/users/me')
    expect(init.method).toBe('PATCH')
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json')
    expect(JSON.parse(String(init.body))).toEqual({
      firstname: 'Ada',
      lastname: 'Lovelace',
      email: 'ada@example.com',
      tel: '0612345678',
    })
  })

  it('ajoute ou remplace la photo de profil avec la méthode correspondante', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ id_user: 'user-id' }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const image = new File(['image'], 'avatar.png', { type: 'image/png' })

    await uploadCurrentUserImage('user-id', image, false)
    await uploadCurrentUserImage('user-id', image, true)

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/auth/user-id/image')
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('POST')
    expect(
      ((fetchMock.mock.calls[0][1] as RequestInit).body as FormData).get('image'),
    ).toBe(image)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/v1/users/user-id/image')
    expect((fetchMock.mock.calls[1][1] as RequestInit).method).toBe('PATCH')
  })

  it('retire la photo du compte connecté avec une requête authentifiée', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ image_url: null }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await removeCurrentUserImage()

    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/users/me/image')
    expect((fetchMock.mock.calls[0][1] as RequestInit).method).toBe('DELETE')
    expect((fetchMock.mock.calls[0][1] as RequestInit).credentials).toBe('include')
  })

  it('envoie les trois champs requis pour changer le mot de passe', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ message: 'Mot de passe modifié.' }),
    })
    vi.stubGlobal('fetch', fetchMock)

    await changeCurrentUserPassword({
      current_password: 'old-password',
      new_password: 'new-password-123',
      confirm_new_password: 'new-password-123',
    })

    const init = fetchMock.mock.calls[0][1] as RequestInit
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/users/me/password')
    expect(init.method).toBe('PATCH')
    expect(JSON.parse(String(init.body))).toEqual({
      current_password: 'old-password',
      new_password: 'new-password-123',
      confirm_new_password: 'new-password-123',
    })
  })
})
