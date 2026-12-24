export const API = '/api'

/** Calls the API and returns the answer; a refusal becomes an Error with the message of the server */
export async function request(path, { method = 'GET', body } = {}) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body && JSON.stringify(body)
  })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw Object.assign(new Error(data?.error || 'The server did not answer'), { status: res.status })
  return data
}
