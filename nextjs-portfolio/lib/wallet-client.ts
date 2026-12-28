export class RequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

/** Fetches JSON, or throws a RequestError whose message can be shown to the user. */
export async function requestJson<T>(url: string, body?: object): Promise<T> {
  let response: Response
  let data: unknown
  try {
    response = await fetch(url, {
      cache: 'no-store',
      ...(body && {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    })
    data = await response.json()
  } catch {
    throw new RequestError('No connection. Please try again.', 0)
  }
  if (!response.ok) throw new RequestError((data as { error: string }).error, response.status)
  return data as T
}
