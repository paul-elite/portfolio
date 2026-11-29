import 'server-only';
import { headers } from 'next/headers';

// The shop lives at shop.paulelite.com (2026-11-26). There its pages sit at the root ("/", "/<slug>",
// "/order/<token>"); on any other address they are under /store, which middleware.ts sends on to the
// shop host when the address is paulelite.com. `shopBase()` is the prefix for the address being served.

// The shop is moving to its own domain, paulelite.shop (the user, 2026-11-29). Both addresses serve the shop
// at their root, so it works on the new one the moment its DNS points here; middleware.ts holds which of them
// the others redirect to.
export const SHOP_HOST = 'shop.paulelite.com';
export const SHOP_HOSTS = ['paulelite.shop', 'www.paulelite.shop', 'shop.paulelite.com'];

export const isShopHost = (host: string | null | undefined) => {
  if (!host) return false;
  const h = host.split(':')[0].toLowerCase();
  return SHOP_HOSTS.includes(h) || h.startsWith('shop.');
};

/** "" on the shop's own address, "/store" anywhere else */
export async function shopBase(): Promise<string> {
  const h = await headers();
  return isShopHost(h.get('x-forwarded-host') || h.get('host')) ? '' : '/store';
}

/** The origin and prefix of the address a request came in on, for Bachs to send the buyer back to */
export function shopUrlFor(requestUrl: string): string {
  const u = new URL(requestUrl);
  return u.origin + (isShopHost(u.host) ? '' : '/store');
}
