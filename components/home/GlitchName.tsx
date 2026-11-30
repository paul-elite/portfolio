'use client';

import { useEffect, useState } from 'react';
import g from './glitch.module.css';

// The home name decodes itself: every letter shuffles through random
// characters, then each one locks in at its own random moment, so the
// characters and the settle order differ on every load.
// Pool = glyphs of roughly one width at the name's own weight (mid-width
// lowercase, tabular digits, a few same-width symbols), so the word keeps its
// shape and colour while it scrambles. No i/l/j/t/f/r (narrow) or m/w (wide).
const POOL = 'abcdeghknopqsuvxyz0123456789#$?';
const TICK_MS = 60; // how often unlocked letters change
const MIN_SETTLE_MS = 252; // 168ms x 1.5
const MAX_SETTLE_MS = 956; // 637ms x 1.5

// Saturated accents that flash on some scrambling characters:
// navy, orange, sky, yellow, then purple, lime, magenta, vivid yellow, sage, slate.
const ACCENTS = [
  '#185277', '#f5561f', '#92d3f9', '#fdd339',
  '#ba90fe', '#9fe000', '#ff4af1', '#ffe401', '#a3ac77', '#695f84',
];
const ACCENT_CHANCE = 0.3; // per scrambling character, per tick
// Every other scrambling character is a light neutral (the theme's muted ink);
// the dark ink only appears once a letter settles.
const NEUTRAL = 'rgba(0, 0, 0, 0.3)';

function randomChar() {
  return POOL[Math.floor(Math.random() * POOL.length)];
}

function scrambleColor() {
  return Math.random() < ACCENT_CHANCE ? ACCENTS[Math.floor(Math.random() * ACCENTS.length)] : NEUTRAL;
}

export default function GlitchName({ name, className }: { name: string; className?: string }) {
  const [done, setDone] = useState(false);
  const [cells, setCells] = useState<{ ch: string; color?: string }[]>([]);
  // each play: a number to restart the effect, and where it starts from (0..1 across the name, or none = random order)
  const [run, setRun] = useState<{ n: number; from: number | null }>({ n: 0, from: null });

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = requestAnimationFrame(() => setDone(true));
      return () => cancelAnimationFrame(id);
    }
    const chars = [...name];
    const n = Math.max(1, chars.length - 1);
    // On load, a fresh random settle time per letter = a different order every load. On hover (the user,
    // 2026-11-30), the letters settle outward from where the pointer came in: nearest first, a little jitter.
    const settleAt = chars.map((_, i) => {
      if (run.from === null) return MIN_SETTLE_MS + Math.random() * (MAX_SETTLE_MS - MIN_SETTLE_MS);
      const d = Math.abs(i / n - run.from);
      return MIN_SETTLE_MS + Math.min(1, d * 1.15 + Math.random() * 0.12) * (MAX_SETTLE_MS - MIN_SETTLE_MS);
    });
    const end = Math.max(...settleAt);
    setDone(false);
    const start = performance.now();
    let raf = 0;
    let last = -Infinity;

    const tick = (now: number) => {
      const t = now - start;
      if (now - last >= TICK_MS) {
        last = now;
        setCells(
          chars.map((ch, i) =>
            ch === ' ' || t >= settleAt[i] ? { ch } : { ch: randomChar(), color: scrambleColor() },
          ),
        );
      }
      if (t < end) raf = requestAnimationFrame(tick);
      else setDone(true);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [name, run]);

  // Hovering the name plays the entrance again from the pointer's position (mouse only, and not mid-play)
  const replay = (e: React.PointerEvent<HTMLHeadingElement>) => {
    if (e.pointerType !== 'mouse' || !done) return;
    const r = e.currentTarget.querySelector('span')?.getBoundingClientRect() ?? e.currentTarget.getBoundingClientRect();
    const from = Math.min(1, Math.max(0, (e.clientX - r.left) / Math.max(1, r.width)));
    setRun((p) => ({ n: p.n + 1, from }));
  };

  return (
    <>
      <h1 className={`${className ?? ''} ${g.root}`} aria-label={name} onPointerEnter={replay}>
        {/* Holds the final width/height so nothing shifts while letters decode. */}
        <span className={g.base} aria-hidden="true" data-hidden={!done || undefined}>
          {name}
        </span>
        {!done && (
          <span className={g.overlay} aria-hidden="true">
            {cells.map((c, i) => (
              <span key={i} style={c.color ? { color: c.color } : undefined}>
                {c.ch}
              </span>
            ))}
          </span>
        )}
      </h1>
      <noscript>
        <style>{`.${g.base}[data-hidden]{visibility:visible!important}`}</style>
      </noscript>
    </>
  );
}
