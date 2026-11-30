// Adds the Outfit and Face tiles to the "Tabs that stack" scenes' art (components/stageshow/tabs/assets.ts), drawn by
// the editor's own library, as scripts/avatars-assets.mjs does for the hair. Run: node scripts/tabs-assets.mjs
// (2026-11-29: the examples were all Hair; the user asked for more Outfit and for every category to appear.)
import fs from 'node:fs';
const LIB = process.env.AVATAR_BUILDER || `${process.env.HOME}/avatar-builder`;
const FILE = new URL('../components/stageshow/tabs/assets.ts', import.meta.url);
const Av = await import(`${LIB}/src/lib/avatar.js`);
const src = fs.readFileSync(FILE, 'utf8');
const at = src.indexOf('export const A = ') + 'export const A = '.length;
let depth = 0, end = at, inStr = false;
for (; end < src.length; end++) {
  const ch = src[end];
  if (inStr) { if (ch === '\\') end++; else if (ch === '"') inStr = false; continue; }
  if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}' && !--depth) break;
}
end++;
const A = JSON.parse(src.slice(at, end));
const GREY = '#9ea1a9', GREEN = '#50c810';
const tile = (inner, view) => `<svg viewBox="${view}" width="40" height="40" aria-hidden="true">${inner.replace(/(\d+\.\d{2})\d+/g, '$1')}</svg>`;
const base = { category: 'woman', perspective: 'front', style: 'detailed' };
const FITS = ['tee', 'hoodie', 'shirt', 'turtleneck'];
const fit = (colour) => Object.fromEntries(FITS.map((o) => [o, tile(Av.itemSvg('outfit', { ...base, outfit: o, outfitColor: colour }), Av.ITEM_VIEWS.outfit)]));
A.outfitTiles = { grey: fit(GREY), green: fit(GREEN) };
const PARTS = { head: { head: '1' }, eyes: { eyes: '1' }, nose: { nose: '1' }, mouth: { mouth: '1' }, glasses: { glasses: '1' } };
A.faceTiles = Object.fromEntries(Object.entries(PARTS).map(([k, cfg]) => [k, tile(Av.itemSvg(k, { ...base, ...cfg }), Av.ITEM_VIEWS[k])]));
fs.writeFileSync(FILE, src.slice(0, at) + JSON.stringify(A) + src.slice(end));
console.log('assets.ts: outfits', FITS.join(','), '| face parts', Object.keys(PARTS).join(','), '| sizes', Object.values(A.outfitTiles.grey).map((s) => s.length).join(','), Object.values(A.faceTiles).map((s) => s.length).join(','));
