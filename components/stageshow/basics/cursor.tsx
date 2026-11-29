'use client'

import { Bar, Button, Field, Roll, Stage, Text, Window, type Act } from '../kit'
import './basics.css'

// "Cursor states": one small window, and the system's own cursors changing as the pointer crosses what is in it.
// A strip under the title names the cursor on screen and says what it is promising. Beats: the arrow rests on
// nothing; over the button it is the pointing hand, and it clicks; over the field it is the I-beam, and a word
// is typed; over the card it is the open hand, which closes to carry the card to the other slot; on the panel's
// edge it is the resize arrows, and the edge moves. Then each thing is put back the way it was moved, so the
// loop's reset has causes.
//
// (The edge is dragged with the resize arrows kept: a plain drag would close the hand on it.)
// The cursors are the kit's macOS set (cursor style "real"), switched by each element's own data-cursor as the
// pointer crosses its edge: nothing here draws a cursor by hand. Real strings: the readout's names and lines,
// the button, the field's word, the card's name.

const READ = [
  ['Arrow', 'Nothing here to act on'],
  ['Pointing hand', 'This can be clicked'],
  ['I-beam', 'Text you can type or select'],
  ['Open hand', 'This can be picked up'],
  ['Closed hand', 'You are holding it'],
  ['Resize', 'This edge can be moved'],
] as const
const SIDE = 132
const WORD = 'Lagos'

type S = { read: number; saved: boolean; focus: boolean; text: string; slot: number; dx: number; side: number }
const initial: S = { read: 0, saved: false, focus: false, text: '', slot: 0, dx: 0, side: SIDE }
const poster: S = { read: 5, saved: true, focus: false, text: WORD, slot: 1, dx: 0, side: SIDE + 44 }
const REST = { wide: { x: 300, y: 318 }, compact: { x: 180, y: 380 } }

async function script(a: Act<S>) {
  await a.wait(1100)

  a.mark('hand')
  await a.move({ at: 'save', x: 0.5, y: 0.55 })
  await a.set({ read: 1 })
  await a.wait(900)
  await a.click({ at: 'save', x: 0.5, y: 0.55 })
  await a.set({ saved: true })
  await a.wait(800)

  a.mark('ibeam')
  await a.move({ at: 'field', x: 0.3, y: 0.5 })
  await a.set({ read: 2 })
  await a.wait(800)
  await a.click({ at: 'field', x: 0.3, y: 0.5 })
  await a.set({ focus: true })
  await a.type('text', WORD, { interval: 90 })
  await a.wait(600)

  a.mark('grab')
  await a.move({ at: 'card', x: 0.5, y: 0.5 })
  await a.set({ read: 3, focus: false })
  await a.wait(900)
  a.put({ read: 4 })
  // carried exactly one slot across (measured), so where it is let go is where it will sit
  const step = a.rect('slot-1').x - a.rect('slot-0').x
  const c = a.rect('card')
  await a.drag({ x: c.x + c.width / 2 + step, y: c.y + c.height / 2 }, (at, from) => a.put({ dx: at.x - from.x }), { duration: 900 })
  // let go first (the card settles back to its own size), then it belongs to the new slot, with no jump
  await a.set({ read: 3, dx: step })
  await a.wait(260)
  await a.snap({ slot: 1, dx: 0 })
  await a.wait(800)

  a.mark('resize')
  await a.move({ at: 'edge', x: 0.5, y: 0.4 })
  await a.set({ read: 5 })
  await a.wait(800)
  const e = a.rect('edge')
  await a.drag({ x: e.x + e.width / 2 - 44, y: e.y + e.height * 0.4 }, (at, from) => a.put({ side: SIDE + (from.x - at.x) }), { duration: 800, cursor: 'preserve' })
  await a.wait(700)
  await a.move(REST)
  await a.set({ read: 0 })
  await a.wait(2200)

  // put back, the way each was moved
  a.mark('reset')
  await a.move({ at: 'edge', x: 0.5, y: 0.4 })
  const e2 = a.rect('edge')
  await a.drag({ x: e2.x + e2.width / 2 + 44, y: e2.y + e2.height * 0.4 }, (at, from) => a.put({ side: SIDE + 44 + (from.x - at.x) }), { duration: 500, cursor: 'preserve' })
  await a.move({ at: 'card', x: 0.5, y: 0.5 })
  const c2 = a.rect('card')
  await a.drag({ x: c2.x + c2.width / 2 - step, y: c2.y + c2.height / 2 }, (at, from) => a.put({ dx: at.x - from.x }), { duration: 600 })
  await a.set({ dx: -step })
  await a.wait(120)
  await a.snap({ slot: 0, dx: 0 })
  await a.click({ at: 'save', x: 0.5, y: 0.55 })
  await a.set({ saved: false, text: '' })
  await a.move(REST)
  await a.wait(700)
}

export default function BasicsCursor() {
  return (
    <Stage<S> width={600} height={380} compact={{ below: 520, width: 358, height: 430 }} initial={initial} poster={poster} script={script} cursor={{ at: REST, style: 'real' }} className="bs bs-cursor">
      {(s) => (
        <Window title="Cursor" className="bs-win">
          <div className="bs-cursor__body" style={{ ['--side' as string]: `${s.side}px` }}>
            <div className="bs-cursor__read">
              <span className="bs-cursor__name"><Roll>{READ[s.read][0]}</Roll></span>
              <span className="bs-cursor__says"><Roll variant="fade">{READ[s.read][1]}</Roll></span>
            </div>
            <div className="bs-cursor__main">
              <div className="bs-cursor__row">
                <Field className="bs-cursor__field" value={s.text} placeholder="City" focused={s.focus} box={{ 'data-target': 'field', 'data-cursor': 'ibeam' } as never} />
                <Button variant="primary" data-target="save" data-cursor="hand">{s.saved ? 'Saved' : 'Save'}</Button>
              </div>
              <div className="bs-cursor__slots">
                {[0, 1].map((i) => (
                  <div key={i} className="bs-cursor__slot" data-target={`slot-${i}`}>
                    {s.slot === i && (
                      <div className="bs-cursor__card" data-target="card" data-cursor="open" data-held={s.read === 4 || undefined} style={{ transform: `translateX(${s.dx}px)` }}>
                        <span className="bs-cursor__grip" />
                        <Text className="bs-cursor__cardname">Hero image</Text>
                        <Bar w="70%" h={6} r={3} tone={2} />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="bs-cursor__edge" data-target="edge" data-cursor="resize-ew" data-on={s.read === 5 || undefined} />
            <div className="bs-cursor__side">
              <Bar w="60%" h={8} r={4} tone={3} />
              <Bar w="88%" h={6} r={3} tone={2} />
              <Bar w="74%" h={6} r={3} tone={2} />
              <Bar w="82%" h={6} r={3} tone={2} />
            </div>
          </div>
        </Window>
      )}
    </Stage>
  )
}
