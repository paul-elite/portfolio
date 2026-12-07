// macOS system cursors. Hotspots are listed in HOTSPOT in cursor.tsx.
// The three hands are Phinger cursors (light) by Philipp Schaffrath, CC BY-SA 4.0, github.com/phisch/phinger-cursors,
// in public/cursors/phinger-*.svg (the user, 2026-12-07: "let our hand cursors for the app and all articles be from here").
// The hands draw a little larger than the arrow, as they do on macOS.

export function MacPointer() {
  return (
    <svg height="24" width="24" viewBox="0 0 32 32" fill="none">
      <g transform="translate(10 7)">
        <path d="m6.148 18.473 1.863-1.003 1.615-.839-2.568-4.816h4.332l-11.379-11.408v16.015l3.316-3.221z" fill="#fff" />
        <path d="m6.431 17 1.765-.941-2.775-5.202h3.604l-8.025-8.043v11.188l2.53-2.442z" fill="#000" />
      </g>
    </svg>
  )
}

export function MacIbeam() {
  return (
    <svg width="10" height="16" viewBox="0 0 10 16" fill="none" overflow="visible">
      {/* A thin edge in the opposite tone, as macOS draws it, so it reads on any surface */}
      <path d="M3 1H7M3 15H7M5 1V15" style={{ stroke: 'var(--ss-cursor-edge, #fff)' }} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M3 1H7M3 15H7M5 1V15" style={{ stroke: 'var(--ss-cursor-line, #000)' }} strokeWidth="1" strokeLinecap="round" />
    </svg>
  )
}

export function MacCrosshair() {
  return (
    <svg width="17" height="17" viewBox="0 0 17 17" fill="none" overflow="visible">
      <path d="M8.5 0V17M0 8.5H17" style={{ stroke: 'var(--ss-cursor-edge, #fff)' }} strokeWidth="2.6" />
      <path d="M8.5 0V17M0 8.5H17" style={{ stroke: 'var(--ss-cursor-line, #000)' }} strokeWidth="1" />
    </svg>
  )
}

// The pointing hand, for links and buttons: a white glove, index finger up,
// the other three fingers folded, thumb along the left. Hotspot at the fingertip.
export function MacPointingHand() {
  // Phinger's pointing hand (light), hotspot at the fingertip (12.5, 4.5 of 32)
  return <img src="/cursors/phinger-pointer.svg" width="24" height="24" alt="" draggable={false} style={{ display: 'block' }} />
}

// The open hand: over something that can be dragged, before it's pressed.
export function MacOpenHand() {
  // Phinger's open hand (light), hotspot in the palm (16.5, 19.5 of 32)
  return <img src="/cursors/phinger-grab.svg" width="26" height="26" alt="" draggable={false} style={{ display: 'block' }} />
}

export function MacGrab() {
  // Phinger's closed hand (light), hotspot in the palm (16.5, 19.5 of 32)
  return <img src="/cursors/phinger-grabbing.svg" width="26" height="26" alt="" draggable={false} style={{ display: 'block' }} />
}

export function MacWait() {
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="8" stroke="rgba(0,0,0,0.15)" strokeWidth="2" />
      <path d="M10 2A8 8 0 0 1 18 10" stroke="black" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

// The resize cursors, measured from macOS's own: two rounded black
// triangles, a 6pt gap between them, each with a 1pt white edge. The pair
// points north-south, and turns for east-west and the two diagonals. Drawn
// at the pointer's scale (a 28pt box at 21px), hotspot at the center.
const RESIZE_TIP = 'M0-8.4 2.55-3.65H-2.55ZM0 8.4 2.55 3.65H-2.55Z'
function MacResize({ turn }: { turn: number }) {
  return (
    <svg width="21" height="21" viewBox="-14 -14 28 28" overflow="visible">
      <g transform={`rotate(${turn})`} strokeLinejoin="round">
        <path d={RESIZE_TIP} style={{ fill: 'var(--ss-cursor-edge, #fff)', stroke: 'var(--ss-cursor-edge, #fff)' }} strokeWidth="3.2" />
        <path d={RESIZE_TIP} style={{ fill: 'var(--ss-cursor-line, #000)', stroke: 'var(--ss-cursor-line, #000)' }} strokeWidth="1.2" />
      </g>
    </svg>
  )
}
export const MacResizeNS = () => <MacResize turn={0} />
export const MacResizeEW = () => <MacResize turn={90} />
export const MacResizeNWSE = () => <MacResize turn={-45} />
export const MacResizeNESW = () => <MacResize turn={45} />
