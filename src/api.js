/** Talks to the Lok Ground API with the signed-in admin's token. */

const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'lgtm-analytics.token';
const USER_KEY = 'lgtm-analytics.user';

/** Fired when the API says the token is no longer valid. */
export const SIGNED_OUT_EVENT = 'lgtm-analytics:signed-out';

/** Roles allowed to tune insights. */
const ADMIN_ROLES = ['admin', 'super_admin'];

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

/** The signed-in admin, or null. */
export function readUser() {
  if (!localStorage.getItem(TOKEN_KEY)) return null;
  try {
    return JSON.parse(localStorage.getItem(USER_KEY));
  } catch {
    return null;
  }
}

function forget() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

async function request(method, path, { query, body } = {}) {
  if (!BASE_URL) throw new ApiError('VITE_API_BASE_URL is not set.', 0);

  const url = new URL(BASE_URL + path);
  Object.entries(query || {}).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') url.searchParams.set(key, value);
  });

  const token = localStorage.getItem(TOKEN_KEY);
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        Accept: 'application/json',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Could not reach the server. Check your connection.', 0);
  }

  const json = await response.json().catch(() => null);

  if (response.status === 401 && token) {
    forget();
    window.dispatchEvent(new Event(SIGNED_OUT_EVENT));
  }

  if (!response.ok || json?.success === false) {
    const firstError = json?.errors ? Object.values(json.errors).flat()[0] : null;
    throw new ApiError(firstError || json?.message || `Something went wrong (${response.status}).`, response.status, json?.errors);
  }

  return json;
}

export const api = {
  get: (path, query) => request('GET', path, { query }),
  put: (path, body) => request('PUT', path, { body }),
  del: (path) => request('DELETE', path),
};

/** Signs in with a dashboard account; only admins get in. */
export async function signIn(email, password) {
  const json = await request('POST', '/auth/login', { body: { email, password } });
  const { token, user } = json.data;

  if (!ADMIN_ROLES.includes(user?.role)) {
    await fetch(`${BASE_URL}/auth/logout`, { method: 'POST', headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } }).catch(() => {});
    throw new ApiError('This needs an admin account.', 403);
  }

  const profile = { name: user.name, email: user.email, role: user.role_label || user.role, avatar_url: user.avatar_url };
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(profile));
  return profile;
}

export async function signOut() {
  await request('POST', '/auth/logout').catch(() => {});
  forget();
}
