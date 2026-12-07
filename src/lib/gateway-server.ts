/**
 * VamGard App Gateway (server-side only).
 *
 * The real vamgard.org backend exposes /api/app/v1/* so this app can be developed and
 * tested from anywhere while:
 *   - Finnotech calls leave from vamgard.org's server (registered domain / whitelisted IP),
 *   - VamYar AI + the real loans database are reused as-is.
 *
 * Env (server only — never expose with NEXT_PUBLIC_):
 *   VAMGARD_GATEWAY_URL  default https://vamgard.org/api/app/v1
 *   VAMGARD_GATEWAY_KEY  shared secret sent as X-App-Key (ask the backend owner)
 */
export const GATEWAY_BASE = (process.env.VAMGARD_GATEWAY_URL || "https://vamgard.org/api/app/v1").replace(/\/$/, "");

export const SITE_ORIGIN = new URL(GATEWAY_BASE).origin;

/** Shared app gateway key — same default as committed .env.development for team `next dev`. */
const DEFAULT_GATEWAY_KEY =
  "vgapp_5abc1ee2f08e1e8e08a5292f16a6220d0fc2f18a13f240db3a04a6641402d69c";

export function gatewayKey(): string {
  return process.env.VAMGARD_GATEWAY_KEY || DEFAULT_GATEWAY_KEY;
}

export function isGatewayUrl(url: string): boolean {
  return url.startsWith(GATEWAY_BASE);
}

/** fetch() that automatically authenticates against the gateway when the URL points at it. */
export function gatewayFetch(url: string, init: RequestInit = {}): Promise<Response> {
  if (!isGatewayUrl(url)) return fetch(url, init);
  const headers = new Headers(init.headers);
  const key = gatewayKey();
  if (key) headers.set("X-App-Key", key);
  return fetch(url, { ...init, headers, cache: "no-store" });
}
