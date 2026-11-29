import { NextResponse, type NextRequest } from 'next/server';

// The shop's own address (2026-11-26). On shop.paulelite.com the shop's pages are served at the root:
// "/" is the list of templates, "/<slug>" a template, "/order/<token>" an order. The API and Next's own
// files pass through as they are. Its pages under /store on paulelite.com move to the shop's address,
// so each page has one address.
// The shop is moving to paulelite.shop (2026-11-29). Every address in SHOP_HOSTS serves the shop at its root.
// SHOP is the one the others send people to: it stays shop.paulelite.com until paulelite.shop's DNS points at
// this Worker, then becomes 'paulelite.shop' (and the old address will redirect to it, see below).
const SHOP: string = 'shop.paulelite.com';
const SHOP_HOSTS = new Set(['paulelite.shop', 'www.paulelite.shop', 'shop.paulelite.com']);
const PASS = /^\/(api|_next|favicon\.ico|icon\.png|apple-icon\.png|robots\.txt|sitemap\.xml)(\/|$)|\.[a-z0-9]{2,5}$/i;

export function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
  const { pathname, search } = req.nextUrl;

  if (SHOP_HOSTS.has(host)) {
    if (PASS.test(pathname)) return NextResponse.next();
    // one address for each page: the shop's other addresses move to the main one (the API stays put, so a
    // webhook registered on an older address keeps working)
    if (host !== SHOP && SHOP === 'paulelite.shop') {
      return NextResponse.redirect(`https://${SHOP}${pathname}${search}`, 308);
    }
    // an old /store address on the shop's own host: drop the prefix
    if (pathname === '/store' || pathname.startsWith('/store/')) {
      const url = req.nextUrl.clone();
      url.pathname = pathname.slice('/store'.length) || '/';
      return NextResponse.redirect(url, 308);
    }
    const url = req.nextUrl.clone();
    url.pathname = '/store' + (pathname === '/' ? '' : pathname);
    return NextResponse.rewrite(url);
  }

  if ((host === 'paulelite.com' || host === 'www.paulelite.com') && (pathname === '/store' || pathname.startsWith('/store/'))) {
    return NextResponse.redirect(`https://${SHOP}${pathname.slice('/store'.length) || '/'}${search}`, 308);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image).*)'],
};
