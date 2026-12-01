export const environment = {
  production: false,
  apiBase: 'https://localhost:7160/api'
};



/** Relative asset URLs honor the document's configured base href. */
export function assetUrl(path: string): string {
  return path.replace(/^\/+/, '');
}

export function fileUrl(path?: string | null, fallback = 'icons/user.svg'): string {
  if (!path) return assetUrl(fallback);
  // Frontend-owned fallbacks may pass through several image adapters. Keep this idempotent.
  if (/^\/?icons\//i.test(path)) return assetUrl(path);
  const origin = new URL(environment.apiBase).origin;
  if (path.startsWith(`${origin}/icons/`)) return assetUrl(path.slice(origin.length));
  if (/^https?:\/\//i.test(path)) return path;
  return `${origin}${path.startsWith('/') ? '' : '/'}${path}`;
}

/** Attempt an existing local fallback once, including when the fallback itself fails. */
export function setImageFallback(event: Event, path = 'icons/user.svg'): void {
  const image = event.target as HTMLImageElement;
  const fallback = new URL(assetUrl(path), image.ownerDocument.baseURI).href;
  if (image.src !== fallback) image.src = fallback;
}

export const signalR = {
  hubUrl: 'https://localhost:7160/hubs/notifications',
};