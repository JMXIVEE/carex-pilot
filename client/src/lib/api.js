let csrfTokenMemory = null;

function readCookie(name) {
  const match = document.cookie
    .split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : null;
}

export function setCsrfToken(token) {
  if (token) csrfTokenMemory = token;
}

export function getCsrfToken() {
  return csrfTokenMemory || readCookie('carex_csrf');
}

export class ApiError extends Error {
  constructor(message, status, details = null) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export async function apiRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const isMutation = !['GET', 'HEAD', 'OPTIONS'].includes(method);

  const headers = {
    Accept: 'application/json',
    ...(options.body && !(options.body instanceof FormData)
      ? { 'Content-Type': 'application/json' }
      : {}),
    ...(options.headers || {}),
  };

  if (isMutation) {
    let token = getCsrfToken();
    if (!token) {
      await fetchCsrf();
      token = getCsrfToken();
    }
    if (token) {
      headers['X-CSRF-Token'] = token;
    }
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    method,
    headers,
    credentials: 'include',
    body:
      options.body instanceof FormData
        ? options.body
        : options.body !== undefined
          ? JSON.stringify(options.body)
          : undefined,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (data?.csrfToken) {
    setCsrfToken(data.csrfToken);
  }

  if (!response.ok) {
    throw new ApiError(
      data?.error || `Request failed (${response.status}).`,
      response.status,
      data?.details || null
    );
  }

  return data;
}

export async function fetchCsrf() {
  const data = await apiRequest('/auth/csrf', { method: 'GET' });
  if (data?.csrfToken) setCsrfToken(data.csrfToken);
  return data;
}
