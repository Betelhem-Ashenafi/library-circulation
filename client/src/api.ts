export async function apiFetch(path: string, options: RequestInit = {}) {
  const token = localStorage.getItem('library_token')

  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  })

  if (response.status === 401 && path !== '/auth/login') {
    localStorage.removeItem('library_token')
    window.dispatchEvent(new Event('library-unauthorized'))
  }

  return response
}
