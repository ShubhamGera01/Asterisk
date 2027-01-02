let clerkTokenGetter: (() => Promise<string | null>) | null = null;

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\\/$/, '');

export function setClerkTokenGetter(getter: (() => Promise<string | null>) | null): void {
  clerkTokenGetter = getter;
}

export async function authenticatedFetch(path: string, init: RequestInit = {}): Promise<Response> {
  if (!clerkTokenGetter) throw new Error('Authentication is still initializing. Please try again.');
  const token = await clerkTokenGetter();
  if (!token) throw new Error('Please sign in to use AsteRisk AI.');
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return fetch(`${API_BASE_URL}${path}`, { ...init, headers });
}
