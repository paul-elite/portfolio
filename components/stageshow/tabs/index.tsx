'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Stage, type Act } from '../kit'
import { A } from './assets'
import { humanHand } from '../hand'
import '../cursor.css'
import './tabs.css'

/* The "Tabs that stack" write-up's scenes (its own copy of the Avatars scenes, made 27 Nov 2026 so the
   Avatars article's demos stay as they were; change these, not ../avatars, for that article): the editor's tab bars on their own (no avatar), built from the
   editor (avatars.paulelite.com) and its Figma (Avatars file, frame 113:9122). The art is the
   editor's own: the hair tiles, tab icons and swatches are generated from its library into assets.ts.

   One stack of bars, three ways to show it:
     AvatarsStack   the whole story: Hair rises from behind the main bar, a style is picked,
                    Colour rises from behind Hair (Hair slides down muted, the main bar folds into
                    the tray), green is picked, both bars close, and undo puts the look back
     AvatarsTabs    switching tabs in place: Style → Headwear, a hat goes on (the Colour tile
                    arrives and the bar widens), off again, back to Style
     AvatarsMuted   a still of the three levels: the bar in focus, the muted bar, the tray      */

// The hairstyle tiles are the editor's (the Editable Avatars set, as of 21 Nov 2026): four of the woman's
// styles, regenerated into assets.ts by scripts/avatars-assets.mjs
type Hair = 'ponytail' | 'bob' | 'bun' | 'wavy'
// The bar over the main one belongs to a category. Hair was the only one drawn until 2026-11-29, when the user asked
// for the examples to use Outfit more and to touch every category: each now has its own row, as in the editor
// (Outfit: tops and their colour · Face: a tile per part, and the skin's colour · Frame: the background's colours).
type Cat = 'hair' | 'outfit' | 'face' | 'frame'
type Fit = 'tee' | 'hoodie' | 'shirt' | 'turtleneck'
type Part = 'head' | 'eyes' | 'nose' | 'mouth' | 'glasses'
type S = {
  level: 0 | 1 | 2 // the main bar · Hair over it · Colour over Hair
  enter: 'hair' | 'colour' | null // the bar that just rose, so its options slide in
  hair: Hair
  green: boolean
  tab: 'style' | 'wear'
  cap: boolean
  panel?: boolean // every colour at once: the Colour bar grown into a panel over both bars
  cat?: Cat // whose bar is over the main one (Hair, unless said)
  fit?: Fit // the top that is on (the tee, unless said)
  tones?: Partial<Record<Cat, string>> // the colour chosen in each category, by the reader
  // Only the hands-on versions set these (the scripted ones never do, so they draw exactly as before):
  bare?: boolean // no hair: the None tile is the chosen one
  wear?: 'hat' | 'hijab' // which headwear is on, when cap is true (the hat, unless said)
  tone?: string // the colour chosen, any of them; without it the colour is black, or green when `green`
  canUndo?: boolean // the reader's own history, in place of counting differences from the start
  canRedo?: boolean
}
const base: S = { level: 0, enter: null, hair: 'bob', green: false, tab: 'style', cap: false }

// ---- Sizes (px), wide and compact. Bars hug their contents; widths are worked out so the
// stage can ease them like the editor does. ----
type Z = ReturnType<typeof sizes>
const sizes = (compact: boolean) => compact
  ? { tab: 40, opt: 48, gap: 6, more: 48, sw: 30, swGap: 2, tool: 36, padL: 4, padR: 10, colPad: 10, close: 24, sep: 2, hairs: ['ponytail', 'bob', 'wavy'] as Hair[], hats: ['hat'] as const, fits: ['tee', 'hoodie', 'shirt'] as Fit[], parts: ['head', 'eyes', 'nose', 'mouth'] as Part[], swatches: ['#1a1a1a', '#5a3620', '#50c810', '#f70492'], main: 326 }
  : { tab: 54, opt: 48, gap: 10, more: 48, sw: 32, swGap: 4, tool: 40, padL: 4, padR: 16, colPad: 12, close: 28, sep: 2, hairs: ['ponytail', 'bob', 'bun', 'wavy'] as Hair[], hats: ['hat', 'hijab'] as const, fits: ['tee', 'hoodie', 'shirt', 'turtleneck'] as Fit[], parts: ['head', 'eyes', 'nose', 'mouth', 'glasses'] as Part[], swatches: ['#1a1a1a', '#5a3620', '#a8693f', '#e8b04b', '#50c810', '#f70492'], main: 444 }
// Bars are centred with translateX(-50%): an even width keeps them on whole pixels
const even = (n: number) => Math.ceil(n / 2) * 2
const sum = (n: number, size: number, gap: number) => n * size + Math.max(0, n - 1) * gap
const closeW = (z: Z) => z.gap + z.sep + z.gap + z.close
function hairWidth(s: S, z: Z) {
  const cat = s.cat ?? 'hair'
  if (cat === 'outfit') return even(z.padL + sum(z.fits.length, z.opt, 9) + z.gap + z.more + closeW(z) + z.padR)
  if (cat === 'face') return even(z.padL + sum(z.parts.length, z.opt, 9) + z.gap + z.more + closeW(z) + z.padR)
  if (cat === 'frame') return even(z.colPad + sum(z.swatches.length, z.sw, z.swGap) + closeW(z) + z.colPad)
  const opts = 1 + (s.tab === 'style' ? z.hairs.length : z.hats.length)
  const colour = s.tab === 'style' || s.cap
  return even(z.padL + sum(opts, z.opt, 9) + (colour ? z.gap + z.more : 0) + closeW(z) + z.padR)
}
const colourWidth = (z: Z) => even(z.colPad + 2 * z.tool + 6 + z.gap + z.sep + z.gap + sum(z.swatches.length, z.sw, z.swGap) + z.gap + z.close + closeW(z) + z.colPad)

const Svg = ({ src, className, ...rest }: { src: string; className?: string } & Record<`data-${string}`, unknown>) => <span className={className} aria-hidden dangerouslySetInnerHTML={{ __html: src }} {...rest} />

// ---- Icons the editor draws inline ----
const LINE = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
const Undo = ({ redo }: { redo?: boolean }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden style={redo ? undefined : { transform: 'scaleX(-1)' }}>
    <path d="M20.99 8h-12a6 6 0 0 0 0 12h4M16.99 4l1.16.88C20.04 6.32 20.99 7.04 20.99 8s-.95 1.68-2.84 3.12L16.99 12" {...LINE} />
  </svg>
)
// The panel's colours, as the editor lays them out: twelve hues across, pale at the top to deep at the foot,
// and a row of greys. One cell is the scene's green.
const HUES = [0, 22, 38, 52, 86, 140, 168, 196, 216, 250, 282, 318]
const TONES: [number, number][] = [[80, 92], [82, 84], [84, 75], [84, 64], [88, 51], [84, 37], [82, 25]]
const GRID: string[][] = [
  ...TONES.map(([sat, light]) => HUES.map((h) => `hsl(${h} ${sat}% ${light}%)`)),
  Array.from({ length: 12 }, (_, i) => `hsl(40 4% ${Math.round(100 - i * (100 / 11))}%)`),
]
const GREEN_AT = { row: 4, col: 4 }
// Expand: the editor's four arrows pointing outward (every option at once). Every colour bar has it, beside the ×
const EXPAND = ['M8 3.1S4.03 2.74 3.39 3.39C2.74 4.03 3.1 8 3.1 8', 'M8 20.9s-3.97.36-4.61-.29C2.74 19.97 3.1 16 3.1 16', 'M16 3.1s3.97-.36 4.61.29C21.26 4.03 20.9 8 20.9 8', 'M16 20.9s3.97.36 4.61-.29C21.26 19.97 20.9 16 20.9 16', 'M14.01 10l6.05-6.05', 'M10 14l-6.36 6.38', 'M10 10L3.85 3.86', 'M13.98 14l6.55 6.5']
// drawn at the ×'s size: the arrows reach 18 of the box and the × 12, so the view is widened to match,
// the stroke thickened to stay 1.5px (as the editor, 2026-11-27)
const Expand = () => <svg width="24" height="24" viewBox="-6 -6 36 36" aria-hidden>{EXPAND.map((d) => <path key={d} d={d} {...LINE} strokeWidth={2.25} />)}</svg>
const Close = () => <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden><path d="M18 6 6 18M6 6l12 12" {...LINE} /></svg>
const More = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden>
    {[6, 12, 18].map((y) => <circle key={y} cx="12" cy={y} r="1.1" fill="currentColor" />)}
  </svg>
)
const None = () => (
  <svg viewBox="0 0 40 40" width="40" height="40" aria-hidden>
    <circle cx="20" cy="20" r="9" fill="none" stroke="#c8c8c7" strokeWidth="1.5" />
    <path d="M13.6 26.4 26.4 13.6" stroke="#c8c8c7" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
)
// The shades button: the editor's ring of dots, exactly as drawn in Figma (373:36673): seven dots, 15 across
// in a 60 box at these centres, shown 22px across. It shows the shades of the colour in use, dark to light
const RING_DOTS = [[30, 7.5], [48, 16.5], [52.5, 36], [40.5, 52.5], [21, 52.5], [7.5, 36], [12, 16.5]]
const Cluster = ({ fills }: { fills: string[] }) => (
  <svg width="22" height="22" viewBox="0 0 60 60" aria-hidden>
    {RING_DOTS.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7.5" fill={fills[i % fills.length]} />)}
  </svg>
)
const SHADES_BLACK = ['#1a1a1a', '#3a3a3a', '#5a5a5a', '#7a7a7a', '#9a9a9a', '#bcbcbc', '#dedede']
const SHADES_GREEN = ['#1c4a06', '#2c6f0a', '#3d950d', '#50c810', '#79da48', '#a5e886', '#d0f4c0']

// ---- The scene ----
// Art that changes (a colour, a tint, a selection) never swaps its markup: every version stays
// mounted in one cell and they crossfade, so nothing snaps or vanishes mid-move.
function Layers({ show, items, className }: { show: number; items: string[]; className?: string }) {
  return (
    <span className={'tb-layers' + (className ? ' ' + className : '')} aria-hidden>
      {items.map((src, i) => <Svg key={i} src={src} data-on={i === show || undefined} />)}
    </span>
  )
}

// Hair's tabs (Style · Headwear): one white chip that slides to the chosen tab, as in the editor
// (the user, 2026-11-27). The chip is measured from the chosen tab; the first time it is placed without moving
function Crumb({ open, tab }: { open: boolean; tab: 'style' | 'wear' }) {
  const box = useRef<HTMLDivElement>(null)
  const chip = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const b = box.current, c = chip.current
    const on = b?.querySelector<HTMLElement>('.tb-crumb__tab[data-on]')
    if (!b || !c || !on) return
    const first = !c.dataset.placed
    if (first) c.style.transition = 'none'
    c.style.width = on.offsetWidth + 'px'
    c.style.transform = `translateX(${on.offsetLeft}px)`
    if (first) { void c.offsetWidth; c.style.transition = ''; c.dataset.placed = '1' }
  }, [tab])
  return (
    <div className="tb-crumb" ref={box} data-on={open || undefined} role="tablist">
      <span className="tb-crumb__chip" ref={chip} aria-hidden />
      <span className="tb-crumb__tab" data-on={tab === 'style' || undefined} data-target="tab-style" data-cursor="hand">Style</span>
      <span className="tb-crumb__tab" data-on={tab === 'wear' || undefined} data-target="tab-wear" data-cursor="hand">Headwear</span>
    </div>
  )
}

// The editor's art is drawn in its green; for any other colour the reader picks, the same drawing is recoloured
const tint = (svg: string, to: string) => svg.replace(/#50c810/gi, to)
const BLACK = '#1a1a1a', GREEN = '#50c810'
// the Colour tile's ring is a baked picture in black, green and pink; any other colour gets the same ring, drawn
const ring = (c: string) => `<svg viewBox="0 0 40 40" width="100%" height="100%" aria-hidden="true"><circle cx="20" cy="20" r="9.5" fill="#fff" stroke="${c}" stroke-width="5.5"/><circle cx="20" cy="20" r="12.6" fill="none" stroke="rgba(0,0,0,.12)" stroke-width=".8"/></svg>`

function Scene({ s, compact }: { s: S; compact: boolean }) {
  const z = sizes(compact)
  const hairPos = s.level === 0 ? 'under' : s.level === 1 ? 'top' : 'below'
  const colourPos = s.level === 2 ? 'top' : 'under'
  const mainPos = s.level === 2 ? 'tray' : 'floor'
  const edits = s.canUndo ?? ((s.hair !== 'bob' ? 1 : 0) + (s.green ? 1 : 0) + (s.cap ? 1 : 0) > 0)
  const cat = s.cat ?? 'hair'
  const mainKey = cat === 'frame' ? 'color' : cat // the main bar calls the Frame tile "color"
  // the colour of the category in focus: the reader's choice, else green when the script picked it, else its own start
  const tone = (cat === 'frame' ? undefined : s.tones?.[cat]) ?? (cat === 'hair' ? s.tone : undefined) ?? (s.green ? GREEN : cat === 'face' ? '#5a3620' : BLACK)
  const bg = s.tones?.frame ?? '#fff'
  const fit = s.fit ?? 'tee'
  const other = tone !== BLACK && tone !== GREEN // a colour the scripted versions never use
  const worn = s.cap ? s.wear ?? 'hat' : null
  const hw = hairWidth(s, z)
  const g = tone === BLACK ? 0 : 1 // 0: the colour is black · 1: green, or any colour the reader picked (the green drawing, recoloured)
  return (
    // Which way the stack is moving, so its bars can go one at a time: opening Colour, the main bar
    // folds, then Hair slides down, then Colour rises; closing it, the same steps run backwards
    <div className="tb-scene" data-step={s.level === 2 ? 'open' : s.level === 1 && !s.enter ? 'return' : undefined} data-panel={s.panel || undefined}>
      {/* Every colour: the Colour bar grown into a panel over its own place and the bar's beneath. The bar
          beneath is put away while it is open, with only a sliver of it showing under the panel; the
          panel's one button sits outside it, beside the colours. */}
      <div className="tb-panel" data-on={s.panel || undefined} aria-hidden={!s.panel}>
        <span className="tb-panel__peek" />
        <div className="tb-grid">
          {GRID.map((row, r) => (
            <div key={r} className="tb-grid__row">
              {row.map((fill, c) => {
                const green = r === GREEN_AT.row && c === GREEN_AT.col
                return <span key={c} className="tb-cell" style={{ background: green ? '#50c810' : fill }} data-target={green ? 'cell-green' : 'cell-' + fill} data-cursor="hand" />
              })}
            </div>
          ))}
        </div>
        <span className="tb-panel__close" data-target="collapse" data-cursor="hand"><Close /></span>
      </div>

      {/* The tray: the main bar folded under Hair */}
      <div className="tb-tray" data-on={s.level === 2 || undefined} style={{ width: hw - 64 }} />

      {/* Colour: rises from behind Hair */}
      <div className="tb-bar tb-colour" data-pos={colourPos} data-enter={s.enter === 'colour' || undefined} style={{ width: colourWidth(z), '--w': colourWidth(z) + 'px' } as CSSProperties}>
        <div className="tb-tools">
          <span className="tb-tool" data-target="shades" data-cursor="hand">
            <span className="tb-layers" aria-hidden>
              <span data-on={!s.green || undefined}><Cluster fills={SHADES_BLACK} /></span>
              <span data-on={s.green || undefined}><Cluster fills={SHADES_GREEN} /></span>
            </span>
          </span>
          <span className="tb-tool" data-target="wheel" data-cursor="hand"><Svg className="tb-wheel" src={A.wheel.spectrum} /></span>
        </div>
        <span className="tb-sep" />
        <div className="tb-row tb-swatches">
          {z.swatches.map((c) => {
            const on = c === tone
            const d = A.dot[c as keyof typeof A.dot]
            return (
              <span key={c} className="tb-swatch" data-target={c === '#50c810' ? 'green' : c === '#1a1a1a' ? 'black' : 'sw-' + c} data-cursor="hand">
                <Layers show={on ? 1 : 0} items={[d.off, d.on]} />
              </span>
            )
          })}
        </div>
        <span className="tb-sep" />
        <span className="tb-close tb-expand" data-target="expand" data-cursor="hand"><Expand /></span>
        <span className="tb-close" data-target="close-colour" data-cursor="hand"><Close /></span>
      </div>

      {/* Hair's tabs: a small pill over the bar in focus (Figma 156:17484), gone once Hair is under Colour */}
      <Crumb open={s.level === 1 && cat === 'hair'} tab={s.tab} />

      {/* Hair: rises from behind the main bar; slides down muted under Colour */}
      <div className="tb-bar tb-hair" data-pos={hairPos} data-muted={s.level === 2 || undefined} data-enter={s.enter === 'hair' || undefined} style={{ width: hw, '--w': hw + 'px' } as CSSProperties}>
        {/* Both tabs' rows share one cell (they're the same width); the chosen one crosses in */}
        {cat === 'hair' ? (
        <div className="tb-rows">
          <div className="tb-row" data-on={s.tab === 'style' || undefined}>
            {/* None comes first and never scrolls, as in the editor */}
            <span className="tb-opt" data-on={s.bare || undefined} data-target={s.tab === 'style' ? 'hair-none' : undefined} data-cursor="hand"><None /></span>
            {z.hairs.map((h) => (
              <span key={h} className="tb-opt" data-on={(!s.bare && s.hair === h) || undefined} data-target={s.tab === 'style' ? 'hair-' + h : undefined} data-cursor="hand">
                {/* only the chosen style wears the hair colour; the rest stay grey */}
                <Layers show={!s.bare && s.hair === h ? 1 + g : 0} items={[A.hairTiles.black[h], A.hairTiles.ink[h], other ? tint(A.hairTiles.green[h], tone) : A.hairTiles.green[h]]} />
              </span>
            ))}
          </div>
          <div className="tb-row" data-on={s.tab === 'wear' || undefined}>
            <span className="tb-opt" data-on={!s.cap || undefined} data-target={s.tab === 'wear' ? 'hat-none' : undefined} data-cursor="hand"><None /></span>
            {z.hats.map((h) => (
              <span key={h} className="tb-opt" data-on={worn === h || undefined} data-target={s.tab === 'wear' ? 'hat-' + h : undefined} data-cursor="hand">
                {/* the chosen hat wears the headwear colour; the rest stay grey */}
                {h === 'hat' ? <Layers show={worn === 'hat' ? 1 : 0} items={[A.hatTiles.hat, A.hatTiles.hatOn]} /> : <Layers show={worn === h ? 1 : 0} items={[A.hatTiles[h], A.hatTiles[h].replace(/#9ea1a9/gi, '#f70492')]} />}
              </span>
            ))}
          </div>
        </div>
        ) : (
          <div className="tb-rows">
            <div className="tb-row" data-on>
              {/* Outfit: the tops; the chosen one wears the outfit's colour, the rest stay grey */}
              {cat === 'outfit' && z.fits.map((f) => (
                <span key={f} className="tb-opt" data-on={fit === f || undefined} data-target={'fit-' + f} data-cursor="hand">
                  <Layers show={fit === f ? 1 : 0} items={[A.outfitTiles.grey[f], tint(A.outfitTiles.green[f], tone)]} />
                </span>
              ))}
              {/* Face: one tile per part, each of which opens that part's own bar in the editor */}
              {cat === 'face' && z.parts.map((part) => (
                <span key={part} className="tb-opt" data-target={'part-' + part} data-cursor="hand"><Svg src={A.faceTiles[part]} /></span>
              ))}
              {/* Frame: the background's colours, straight in the bar */}
              {cat === 'frame' && z.swatches.map((c) => {
                const d = A.dot[c as keyof typeof A.dot]
                return <span key={c} className="tb-swatch" data-target={'bg-' + c} data-cursor="hand"><Layers show={bg === c ? 1 : 0} items={[d.off, d.on]} /></span>
              })}
            </div>
          </div>
        )}
        {/* No label: the options beside it are unlabelled icons, so the Colour tile matches them */}
        <span className="tb-more" aria-label="Colour" data-show={(cat === 'hair' ? s.tab === 'style' || s.cap : cat !== 'frame') || undefined} data-on={s.level === 2 || undefined} data-target="colour" data-cursor="hand">
          <Layers className="tb-more__art" show={cat === 'hair' && s.tab === 'wear' ? 2 : g ? 1 : 0} items={[A.wheel.black, other ? ring(tone) : A.wheel.green, A.wheel.pink]} />
        </span>
        <span className="tb-sep" />
        <span className="tb-close" data-target="close-hair" data-cursor="hand"><Close /></span>
      </div>

      {/* The main bar: the floor */}
      <div className="tb-bar tb-main" data-pos={mainPos} style={{ width: z.main }}>
        <div className="tb-history">
          <span className="tb-hist" data-off={!edits || undefined} data-target="undo" data-cursor={edits ? 'hand' : 'pointer'}><Undo /></span>
          <span className="tb-hist" data-off={!s.canRedo || undefined} data-target="redo" data-cursor="pointer"><Undo redo /></span>
        </div>
        <span className="tb-groove" />
        <div className="tb-cats">
          <span className="tb-ind" data-k={mainKey} data-on={s.level > 0 || undefined} />
          {(['face', 'hair', 'outfit', 'color'] as const).map((k) => (
            <span key={k} className="tb-cat" data-k={k} data-on={(s.level > 0 && k === mainKey) || undefined} data-target={'main-' + (k === 'color' ? 'frame' : k)} data-cursor="hand">
              {k === 'hair'
                ? <Layers className="tb-cat__art" show={s.level > 0 && cat === 'hair' ? 1 : 0} items={[A.bar.hair, A.bar.hairOn]} />
                : k === 'color'
                  ? <span className="tb-cat__art" aria-hidden><span className="tb-rainbow" data-solid style={{ '--c': bg } as CSSProperties} /></span>
                  : <Svg src={A.bar[k]} className="tb-cat__art" />}
              {/* (the tile for the background: the editor calls it Frame since 26 Nov 2026. Its wheel is solid in the
                  frame's colour, as the editor draws it, rather than the rainbow) */}
              <span className="tb-label">{k === 'color' ? 'Frame' : k[0].toUpperCase() + k.slice(1)}</span>
            </span>
          ))}
        </div>
        <span className="tb-groove" />
        <span className="tb-hist tb-more-btn" data-target="more" data-cursor="hand"><More /></span>
      </div>
    </div>
  )
}

// Rest in the top-right gutter, clear of every target
// Off the stage, past its bottom-right corner: the cursor comes in to act and goes back out, never parked in view
const REST = { wide: { x: 700, y: 410 }, compact: { x: 400, y: 300 } }

// A screen with no hover (a phone): scenes play once as they come into view instead of looping on hover.
// The cursor is the same rounded arrow and hand everywhere, with no tap marks
function useTouch() {
  const [touch, setTouch] = useState(false)
  useEffect(() => {
    const m = window.matchMedia('(hover: none)')
    const on = () => setTouch(m.matches)
    on()
    m.addEventListener('change', on)
    return () => m.removeEventListener('change', on)
  }, [])
  return touch
}

// On hover a scene keeps going for as long as the pointer stays: it holds on its ending, the stack eases
// back to where it began (the bars close the way they always do), and it plays again. Leaving stops it
// at once. Replay and phones play it once.
function whileHovered(script: (a: Act<S>) => Promise<void>, initial: S) {
  return async (a: Act<S>) => {
    for (;;) {
      await script(a)
      await a.wait(1400)
      await a.set(initial)
      await a.wait(900)
    }
  }
}

type FrameProps = {
  initial: S; poster: S; script?: (a: Act<S>) => Promise<void>; still?: boolean; label: string
  slow?: number // the bars' motion and the pauses play this many times slower; the cursor doesn't
  reduced?: boolean // shows the reduced-motion version
  caption?: string
  cursor?: boolean // false: the camera tells it, nothing is pressed
}
// How slow a slowed scene plays (the user, 2026-11-27): our own menu, not the browser's, so it can look like
// the rest of the site. The button is a warm-grey pill; the list is a warm-grey tray with the chosen speed
// on a white chip, like the tab switcher, its corners nested inside the tray's. Keyboard: arrows move,
// Enter or Space picks, Escape closes; a click anywhere else closes it.
const SPEEDS = [1, 2, 3]
const speedLabel = (n: number) => (n === 1 ? 'Real speed 1x' : `Slowed down ${n}x`)
function SpeedMenu({ speed, onPick }: { speed: number; onPick: (n: number) => void }) {
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(speed)
  const root = useRef<HTMLDivElement>(null)
  const btn = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    setAt(speed)
    const away = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('pointerdown', away)
    return () => document.removeEventListener('pointerdown', away)
  }, [open, speed])
  const pick = (n: number) => { setOpen(false); btn.current?.focus(); if (n !== speed) onPick(n) }
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); return }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (!open) { setOpen(true); return }
      const k = SPEEDS.indexOf(at) + (e.key === 'ArrowDown' ? 1 : -1)
      setAt(SPEEDS[(k + SPEEDS.length) % SPEEDS.length])
    }
    if (open && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pick(at) }
  }
  return (
    <div className="tb-speed" ref={root} onKeyDown={keys}>
      <button
        ref={btn}
        type="button"
        className="tb-speed__pick"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Speed: ${speedLabel(speed)}`}
        onClick={() => setOpen((o) => !o)}
      >
        {speedLabel(speed)}
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden><path d="M2 3.5 5 6.5 8 3.5" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </button>
      <ul className="tb-speed__menu" role="listbox" aria-label="Speed" data-open={open || undefined}>
        {SPEEDS.map((n) => (
          <li
            key={n}
            role="option"
            aria-selected={n === speed}
            className="tb-speed__opt"
            data-on={n === speed || undefined}
            data-at={(open && n === at) || undefined}
            onPointerEnter={() => setAt(n)}
            onClick={() => pick(n)}
          >
            {speedLabel(n)}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Frame({ initial, poster, script, still, label, slow = 1, reduced, caption, cursor = true }: FrameProps) {
  const touch = useTouch()
  const [run, setRun] = useState(0)
  // A scene that is shown slowed down lets the reader choose how slow (the user, 2026-11-26): a menu of
  // 1x, 2x and 3x in place of a fixed "Slowed down 3×". It opens on the speed the scene was written
  // for; choosing another plays the scene again at that speed. 1x is the editor's real speed.
  const slowable = slow > 1
  const [speed, setSpeed] = useState(slow)
  // Nothing loops: a scene plays once while the pointer is over it (once when seen, on a phone),
  // and Replay plays it again straight away
  const play = run > 0 ? 'once' : 'hover'
  return (
    <figure className="tb-figure" aria-label={label} style={{ '--t': speed } as CSSProperties}>
      <Stage
        key={run}
        width={648}
        height={360}
        compact={{ below: 480, width: 358, height: 260 }}
        initial={initial}
        poster={poster}
        script={script ? humanHand(play === 'hover' && !touch ? whileHovered(script, initial) : script, speed) : undefined}
        play={still ? undefined : play}
        cursor={still || !cursor ? undefined : { at: REST, style: 'arrow' }}
        className={'tb-card' + (reduced ? ' tb-reduced' : '')}
      >
        {(s, _rect, layout) => (
            <Scene s={s} compact={layout === 'compact'} />
        )}
      </Stage>
      {(caption || !still) && (
        <div className="tb-foot">
          {slowable ? (
            <SpeedMenu speed={speed} onPick={(n) => { setSpeed(n); setRun((r) => r + 1) }} />
          ) : (
            caption && <figcaption className="tb-caption">{caption}</figcaption>
          )}
          {!still && (
            <button type="button" className="tb-replay" onClick={() => setRun((n) => n + 1)}>Replay</button>
          )}
        </div>
      )}
    </figure>
  )
}


/* ---- The whole story, once (about 6s), ending on the payoff ---- */
async function stack(a: Act<S>) {
  await a.wait(700)
  a.mark('open hair')
  await a.enter({ at: 'main-outfit', x: 0.55, y: 0.34 })
  await a.click({ at: 'main-outfit', x: 0.55, y: 0.34 })
  await a.set({ cat: 'outfit', level: 1, enter: 'hair' })
  await a.wait(800)
  a.mark('pick style')
  await a.click({ at: 'fit-hoodie', x: 0.5, y: 0.5 })
  await a.set({ fit: 'hoodie' })
  await a.wait(700)
  a.mark('open colour')
  await a.click({ at: 'colour', x: 0.52, y: 0.5 })
  await a.set({ level: 2, enter: 'colour' })
  await a.wait(800)
  a.mark('pick green')
  await a.click({ at: 'green', x: 0.5, y: 0.5 })
  await a.set({ green: true })
  await a.move(REST)
}
export function AvatarsStack() {
  return <Frame label="The stack of bars: Outfit rises from the main bar, then Colour rises from Outfit" initial={base} poster={{ ...base, cat: 'outfit', fit: 'hoodie', level: 2, green: true }} script={stack} />
}

/* ---- Tabs switching in place (about 9s) ---- */
const tabsStart: S = { ...base, level: 1, hair: 'wavy' }
async function tabs(a: Act<S>) {
  await a.wait(400)
  a.mark('wear')
  await a.enter({ at: 'tab-wear', x: 0.55, y: 0.6 })
  await a.click({ at: 'tab-wear', x: 0.55, y: 0.6 })
  await a.set({ tab: 'wear' })
  await a.wait(700)
  a.mark('cap on')
  await a.click({ at: 'hat-hat', x: 0.5, y: 0.5 })
  await a.set({ cap: true })
  await a.wait(1700)
  a.mark('cap off')
  await a.click({ at: 'hat-none', x: 0.5, y: 0.5 })
  await a.set({ cap: false })
  await a.wait(500)
  await a.click({ at: 'tab-style', x: 0.55, y: 0.6 })
  await a.set({ tab: 'style' })
  await a.wait(500)
  await a.move(REST)
  await a.wait(1100)
}
export function AvatarsTabs() {
  return <Frame label="Switching between Style and Headwear inside the Hair bar" initial={tabsStart} poster={{ ...tabsStart, tab: 'wear', cap: true }} script={tabs} />
}

/* ---- A still of the three levels ---- */
const mutedStart: S = { ...base, cat: 'outfit', fit: 'hoodie', level: 2, green: true }
export function AvatarsMuted() {
  return <Frame label="The bar in focus, the muted bar under it and the tray" initial={mutedStart} poster={mutedStart} still />
}

/* ---- The bar at rest: tap Hair and it lights and opens; the × cancels it straight away (about 4s) ---- */
async function rest(a: Act<S>) {
  await a.wait(900)
  await a.enter({ at: 'main-face', x: 0.55, y: 0.34 })
  await a.click({ at: 'main-face', x: 0.55, y: 0.34 })
  await a.set({ cat: 'face', level: 1, enter: 'hair' })
  // no dwell: the hand heads straight for the bar's × and closes it while the row is still filling in
  await a.wait(80)
  a.mark('cancel')
  await a.click({ at: 'close-hair', x: 0.5, y: 0.5 })
  await a.set({ level: 0, enter: null })
  await a.wait(300)
  await a.move(REST)
  await a.wait(1200)
}
export function AvatarsRest() {
  return <Frame label="Tapping Face opens its bar; its × closes it again before it has settled" initial={base} poster={{ ...base, cat: 'face', level: 1 }} script={rest} />
}

/* ---- Growing in place: Hair grows over the main bar and sinks back (slowed 3×) ---- */
async function rise(a: Act<S>) {
  await a.wait(300)
  a.mark('rise')
  await a.enter({ at: 'main-frame', x: 0.55, y: 0.34 })
  await a.click({ at: 'main-frame', x: 0.55, y: 0.34 })
  await a.set({ cat: 'frame', level: 1, enter: 'hair' })
  await a.wait(900)
  a.mark('sink')
  await a.click({ at: 'close-hair', x: 0.5, y: 0.5 })
  await a.set({ level: 0, enter: null })
  await a.wait(500)
  await a.move(REST)
  await a.wait(900)
}
export function AvatarsRise() {
  return <Frame label="Frame growing in place over the main bar, then sinking back, slowed down" initial={base} poster={{ ...base, cat: 'frame', level: 1 }} script={rise} slow={3} />
}

/* ---- The stack makes room: Colour rises, Hair slides down and the main bar folds into the tray (slowed 3×) ---- */
const roomStart: S = { ...base, cat: 'outfit', fit: 'hoodie', level: 1 }
async function room(a: Act<S>) {
  await a.wait(300)
  a.mark('open colour')
  await a.enter({ at: 'colour', x: 0.52, y: 0.5 })
  await a.click({ at: 'colour', x: 0.52, y: 0.5 })
  await a.set({ level: 2, enter: 'colour' })
  await a.wait(1300)
  a.mark('close')
  await a.click({ at: 'close-colour', x: 0.5, y: 0.5 })
  await a.set({ level: 1, enter: null })
  await a.wait(400)
  await a.move(REST)
  await a.wait(800)
}
export function AvatarsRoom() {
  return <Frame label="Colour rises, Outfit slides down and the main bar folds into the tray, slowed down" initial={roomStart} poster={{ ...roomStart, level: 2 }} script={room} slow={3} />
}

/* ---- Closing: both bars close, then open again, slowed 2× ---- */
const closeStart: S = { ...base, level: 2, hair: 'wavy', green: true }
async function closing(a: Act<S>) {
  await a.wait(700)
  await a.enter({ at: 'close-colour', x: 0.5, y: 0.5 })
  await a.click({ at: 'close-colour', x: 0.5, y: 0.5 })
  await a.set({ level: 1, enter: null })
  await a.wait(500)
  await a.click({ at: 'close-hair', x: 0.5, y: 0.5 })
  await a.set({ level: 0 })
  await a.wait(700)
  // and back, so the loop ends where it began
  await a.click({ at: 'main-hair', x: 0.55, y: 0.34 })
  await a.set({ level: 1, enter: 'hair' })
  await a.wait(450)
  await a.click({ at: 'colour', x: 0.52, y: 0.5 })
  await a.set({ level: 2, enter: 'colour' })
  await a.move(REST)
  await a.wait(900)
}
export function AvatarsClose() {
  return <Frame label="Each bar sinks back behind the one under it as it closes, slowed down" initial={closeStart} poster={closeStart} script={closing} slow={2} />
}

/* ---- With reduced motion: the same stack, fades only ---- */
async function reducedRun(a: Act<S>) {
  await a.wait(700)
  await a.enter({ at: 'main-face', x: 0.55, y: 0.34 })
  await a.click({ at: 'main-face', x: 0.55, y: 0.34 })
  await a.set({ cat: 'face', level: 1, enter: 'hair' })
  await a.wait(800)
  await a.click({ at: 'colour', x: 0.52, y: 0.5 })
  await a.set({ level: 2, enter: 'colour' })
  await a.wait(1100)
  await a.click({ at: 'close-colour', x: 0.5, y: 0.5 })
  await a.set({ level: 1, enter: null })
  await a.wait(500)
  await a.click({ at: 'close-hair', x: 0.5, y: 0.5 })
  await a.set({ level: 0 })
  await a.move(REST)
  await a.wait(900)
}
/* ---- Every colour at once: the wheel grows the Colour bar into a panel over both bars; a colour is picked
   there and the panel folds back into the bar, which now wears it ---- */
const panelStart: S = { ...base, cat: 'outfit', fit: 'hoodie', level: 2 }
async function panel(a: Act<S>) {
  await a.wait(500)
  a.mark('open the panel')
  await a.enter({ at: 'wheel', x: 0.5, y: 0.5 })
  await a.click({ at: 'wheel', x: 0.5, y: 0.5 })
  await a.set({ panel: true })
  await a.wait(1300)
  a.mark('pick green')
  await a.click({ at: 'cell-green', x: 0.5, y: 0.5 })
  await a.set({ green: true, panel: false })
  await a.wait(500)
  await a.move(REST)
  await a.wait(600)
}
export function AvatarsPanel() {
  return <Frame label="Every colour at once: the Colour bar grows into a panel over both bars, a colour is picked, and it folds back" initial={panelStart} poster={{ ...panelStart, panel: true }} script={panel} />
}
export function AvatarsReduced() {
  return <Frame label="With reduced motion, bars fade in and out without moving" initial={base} poster={{ ...base, cat: 'face', level: 2 }} script={reducedRun} reduced caption="With reduced motion on" />
}

/* ---- The same scenes, in the reader's hands (the user, 2026-11-29: "the tabs would be interactive components
   for each example instead of mere videos") ----
   Nothing is scripted here and there is no drawn cursor: the reader taps the bar and it does what the editor's
   does. It is the same Scene the scripted versions draw, so the two can never drift apart; a tap is turned into
   the next state by `press`, which holds the editor's rules (Hair opens over the main bar, Colour over Hair, a
   bar's × closes that bar, tapping the muted bar brings it back, undo takes back the last change). Each example
   starts where its scripted twin starts and says in one line what to try; Reset puts it back. */
function press(s: S, t: string): S | null {
  const cat = s.cat ?? 'hair'
  const colour = (c: string): S => ({ ...s, tones: { ...s.tones, [cat]: c }, ...(cat === 'hair' ? { tone: c, green: c.toLowerCase() === GREEN } : {}) })
  if (t.startsWith('main-')) {
    const to = t.slice(5) as Cat
    // a category's tile opens its bar; tapped again it closes it; another category's tile swaps the bar in place
    return s.level > 0 && to === cat ? { ...s, level: 0, enter: null, panel: false } : { ...s, cat: to, level: 1, enter: 'hair', panel: false }
  }
  switch (t) {
    case 'close-hair': return { ...s, level: 0, enter: null, panel: false }
    case 'colour': return s.level === 1 && cat !== 'frame' ? { ...s, level: 2, enter: 'colour' } : null
    case 'close-colour': return { ...s, level: 1, enter: null, panel: false }
    case 'tab-style': return { ...s, tab: 'style' }
    case 'tab-wear': return { ...s, tab: 'wear' }
    case 'hair-none': return { ...s, bare: true }
    case 'hat-none': return { ...s, cap: false }
    case 'hat-hat': return { ...s, cap: true, wear: 'hat' }
    case 'hat-hijab': return { ...s, cap: true, wear: 'hijab' }
    case 'green': return colour(GREEN)
    case 'black': return colour(BLACK)
    case 'wheel': case 'expand': return s.level === 2 ? { ...s, panel: true } : null
    case 'cell-green': return { ...colour(GREEN), panel: false }
    case 'collapse': return { ...s, panel: false }
  }
  if (t.startsWith('hair-')) return { ...s, bare: false, hair: t.slice(5) as Hair }
  if (t.startsWith('fit-')) return { ...s, fit: t.slice(4) as Fit }
  if (t.startsWith('bg-')) return { ...s, tones: { ...s.tones, frame: t.slice(3) } }
  if (t.startsWith('sw-')) return colour(t.slice(3))
  if (t.startsWith('cell-')) return { ...colour(t.slice(5)), panel: false }
  return null
}
// Controls the editor has that these examples do not go into: pressing one says so, in place of the tip, for a moment
const ELSEWHERE: Record<string, string> = {
  more: 'That menu saves and shares the avatar in the editor.',
  shades: 'In the editor that offers lighter and darker shades of the colour.',
  'part-head': 'In the editor, Head opens the head shapes in a bar of their own.',
  'part-eyes': 'In the editor, Eyes opens the eyes in a bar of their own.',
  'part-nose': 'In the editor, Nose opens the noses in a bar of their own.',
  'part-mouth': 'In the editor, Mouth opens the mouths in a bar of their own.',
  'part-glasses': 'In the editor, Glasses opens the frames in a bar of their own.',
}
// the reader's look: what undo and redo step through (opening and closing bars is not an edit)
type Look = Pick<S, 'hair' | 'bare' | 'cap' | 'wear' | 'tone' | 'green' | 'fit' | 'tones'>
const lookOf = (s: S): Look => ({ hair: s.hair, bare: s.bare, cap: s.cap, wear: s.wear, tone: s.tone, green: s.green, fit: s.fit, tones: s.tones })
const flat = (a: Look) => JSON.stringify([a.hair, !!a.bare, a.cap, a.cap ? a.wear ?? 'hat' : 0, a.tone ?? (a.green ? GREEN : BLACK), a.fit ?? 'tee', a.tones?.outfit ?? 0, a.tones?.face ?? 0, a.tones?.frame ?? 0])
const sameLook = (a: Look, b: Look) => flat(a) === flat(b)
// what each control is called, for a screen reader (the scene draws them as unlabelled spans for the scripted versions)
const NAMES: Record<string, string> = {
  'main-hair': 'Hair', 'close-hair': 'Close the Hair bar', colour: 'Colour', 'close-colour': 'Close the Colour bar', 'tab-style': 'Style', 'tab-wear': 'Headwear',
  'hat-none': 'No headwear', 'hat-hat': 'Hat', 'hat-hijab': 'Hijab', 'hair-none': 'No hair', expand: 'Every colour', redo: 'Redo', more: 'More', shades: 'Shades', 'main-face': 'Face', 'main-outfit': 'Outfit', 'main-frame': 'Frame', green: 'Green', black: 'Black', wheel: 'Every colour', 'cell-green': 'Green', collapse: 'Close the colours', undo: 'Undo',
}
type LiveProps = { start: S; label: string; hint: string; slow?: number; reduced?: boolean }
function Live({ start, label, hint, slow = 1, reduced }: LiveProps) {
  const [s, setS] = useState(start)
  const [speed, setSpeed] = useState(slow)
  const [past, setPast] = useState<Look[]>([])
  const [future, setFuture] = useState<Look[]>([])
  const [aside, setAside] = useState('') // said in place of the tip for a moment, when a control leads out of the example
  const box = useRef<HTMLDivElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const quiet = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const apply = (next: S | null) => {
    if (!next) return
    clearTimeout(timer.current)
    if (!sameLook(lookOf(s), lookOf(next))) { setPast((p) => [...p, lookOf(s)]); setFuture([]) }
    setS(next)
    // "enter" only says a bar has just risen, so its options slide in; it is cleared once they have
    if (next.enter) timer.current = setTimeout(() => setS((x) => ({ ...x, enter: null })), 900 * speed)
  }
  const step = (from: Look[], setFrom: (l: Look[]) => void, to: Look[], setTo: (l: Look[]) => void) => {
    if (!from.length) return
    setTo([...to, lookOf(s)]); setFrom(from.slice(0, -1)); setS({ ...s, ...from[from.length - 1] })
  }
  const act = (el: Element | null) => {
    if (!el) return
    // the muted bar under Colour is one target: tapping it anywhere brings it back into focus
    if (s.level === 2 && !s.panel && el.closest('.tb-hair')) return apply(press(s, 'close-colour'))
    const t = el.closest<HTMLElement>('[data-target]')?.dataset.target
    if (!t) return
    if (t === 'undo') return step(past, setPast, future, setFuture)
    if (t === 'redo') return step(future, setFuture, past, setPast)
    if (ELSEWHERE[t]) { setAside(ELSEWHERE[t]); clearTimeout(quiet.current); quiet.current = setTimeout(() => setAside(''), 3200); return }
    apply(press(s, t))
  }
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(quiet.current) }, [])
  useEffect(() => {
    box.current?.querySelectorAll<HTMLElement>('[data-target]').forEach((el) => {
      const t = el.dataset.target || ''
      el.tabIndex = 0
      el.setAttribute('role', 'button')
      el.setAttribute('aria-label', NAMES[t] || t.replace(/^hair-/, 'Hairstyle: ').replace(/^(sw|cell)-/, 'Colour ').replace(/-/g, ' '))
    })
  })
  const changed = s.level !== start.level || (s.cat ?? 'hair') !== (start.cat ?? 'hair') || s.tab !== start.tab || !!s.panel !== !!start.panel || !sameLook(lookOf(s), lookOf(start))
  return (
    <figure className="tb-figure tb-live" aria-label={label} style={{ '--t': speed } as CSSProperties}>
      <div ref={box} className="tb-live__stage" onClick={(e) => act(e.target as Element)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act(e.target as Element) } }}>
        <Stage width={648} height={360} compact={{ below: 480, width: 358, height: 260 }} initial={start} className={'tb-card' + (reduced ? ' tb-reduced' : '')}>
          {(_s, _rect, layout) => <Scene s={{ ...s, canUndo: past.length > 0, canRedo: future.length > 0 }} compact={layout === 'compact'} />}
        </Stage>
      </div>
      <div className="tb-foot">
        {slow > 1 && <SpeedMenu speed={speed} onPick={setSpeed} />}
        {/* the tip stays; a control that leads out of the example borrows its line for a moment */}
        <figcaption className="tb-caption" aria-live="polite">{aside || hint}</figcaption>
        <button type="button" className="tb-replay" disabled={!changed && !past.length} onClick={() => { clearTimeout(timer.current); setS(start); setPast([]); setFuture([]); setAside('') }}>Reset</button>
      </div>
    </figure>
  )
}
const LIVE: Record<string, LiveProps> = {
  'tabs-live-stack': { start: base, label: 'The stack of bars, yours to work: Outfit rises from the main bar, then Colour rises from Outfit', hint: 'Try it: tap Outfit, pick a top, then the colour tile.' },
  'tabs-live-rest': { start: base, label: 'The main bar at rest: tapping Face opens its bar, its × closes it', hint: 'Tap Face to open its bar. The × closes it.' },
  'tabs-live-tabs': { start: tabsStart, label: 'Switching between Style and Headwear inside the Hair bar', hint: 'Switch to Headwear and put the hat on. The bar widens for its colour.' },
  'tabs-live-rise': { start: base, label: 'Frame growing in place over the main bar, then sinking back', hint: 'Tap Frame, then its ×.', slow: 3 },
  'tabs-live-room': { start: roomStart, label: 'Colour rises, Outfit slides down and the main bar folds into the tray', hint: 'Tap the colour tile at the end of the bar.', slow: 3 },
  'tabs-live-muted': { start: mutedStart, label: 'The bar in focus, the muted bar under it and the tray', hint: 'Tap the muted bar to bring it back.' },
  'tabs-live-close': { start: closeStart, label: 'Each bar sinks back behind the one under it as it closes', hint: 'Close Colour, then Hair.', slow: 2 },
  'tabs-live-panel': { start: panelStart, label: 'Every colour at once: the Colour bar grows into a panel over both bars', hint: 'Tap the colour wheel to see every colour, then pick one.' },
  'tabs-live-reduced': { start: base, label: 'With reduced motion, bars fade in and out without moving', hint: 'With reduced motion on. Tap Face, then the colour tile.', reduced: true },
}
const liveDemos = Object.fromEntries(Object.entries(LIVE).map(([id, p]) => [id, () => <Live {...p} />])) as Record<string, () => ReactNode>

export const TABS_DEMOS: Record<string, () => ReactNode> = {
  'tabs-rest': AvatarsRest,
  'tabs-rise': AvatarsRise,
  'tabs-room': AvatarsRoom,
  'tabs-close': AvatarsClose,
  'tabs-reduced': AvatarsReduced,
  'tabs-panel': AvatarsPanel,
  'tabs-stack': AvatarsStack,
  'tabs-tabs': AvatarsTabs,
  'tabs-muted': AvatarsMuted,
  ...liveDemos,
}
