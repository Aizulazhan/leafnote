export async function request(path, method = 'GET', data) {
  const response = await fetch('/api/' + path, {
    method,
    headers: data ? { 'Content-Type': 'application/json' } : {},
    body: data ? JSON.stringify(data) : undefined
  })
  if (response.status === 204) return
  if (!response.headers.get('Content-Type')?.includes('application/json')) {
    throw new Error('Could not reach your notebook. Please reload the page.')
  }
  const result = await response.json()
  if (!response.ok) throw new Error(result.error || 'Could not save changes.')
  return result
}
