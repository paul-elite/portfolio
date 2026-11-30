'use client';

import { useEffect, useRef, useState } from 'react';
import s from './scrollrail.module.css';

/* The article's scrollbar (the user, 2026-11-30, after makingsoftware.com's chapter pages; it replaces the
   contents ruler that sat at the left). A ruler down the right edge of the window:
   - a faint tick every 10px; under the pointer a tick grows and darkens, and a click goes to that point;
   - a darker tick where each section starts; hovering the ruler (or tabbing to a section) shows the names;
   - a blue marker where the reader is, with how far through they are, 0.00 to 1.00.
   Hidden on narrow screens, as theirs is. The same component is on the cohort site (src/guide/ScrollRail.jsx). */
const GAP = 10;

export default function ScrollRail({ sections }: { sections: { id: string; label: string }[] }) {
  const rail = useRef<HTMLDivElement>(null);
  const [h, setH] = useState(0);
  const [p, setP] = useState(0);
  const [marks, setMarks] = useState<{ id: string; label: string; at: number }[]>([]);

  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const el = rail.current;
      if (!el) return;
      const height = el.clientHeight;
      const span = Math.max(1, document.documentElement.scrollHeight - innerHeight);
      setH(height);
      setP(Math.min(1, Math.max(0, scrollY / span)));
      // a section's mark sits where the scroll is when its heading reaches the top of the window
      setMarks(sections.map((s) => {
        const t = document.getElementById(s.id);
        if (!t) return null;
        const at = Math.min(1, Math.max(0, (t.getBoundingClientRect().top + scrollY - 80) / span));
        return { ...s, at };
      }).filter((m): m is { id: string; label: string; at: number } => m !== null));
    };
    const ask = () => { if (!raf) raf = requestAnimationFrame(measure); };
    measure();
    const late = setTimeout(measure, 600); // after fonts and figures have settled the page's height
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', ask);
    return () => { cancelAnimationFrame(raf); clearTimeout(late); removeEventListener('scroll', ask); removeEventListener('resize', ask); };
  }, [sections]);

  const n = Math.max(2, Math.floor(h / GAP) + 1);
  const goTo = (f: number) => {
    const span = document.documentElement.scrollHeight - innerHeight;
    scrollTo({ top: f * span, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const y = (f: number) => Math.round(f * (h - 1));
  // the names keep 15px apart so short sections near each other don't overprint; each tick stays at its place
  const placed = marks.map((m) => ({ ...m, ty: y(m.at), ly: y(m.at) }));
  for (let i = 1; i < placed.length; i++) placed[i].ly = Math.max(placed[i].ly, placed[i - 1].ly + 15);
  for (let i = placed.length - 1; i >= 0; i--) placed[i].ly = Math.min(placed[i].ly, (i === placed.length - 1 ? h - 1 : placed[i + 1].ly - 15));

  return (
    <nav className={s.sr} aria-label="Sections">
      <div className={s.rail} ref={rail}>
        {h > 0 && Array.from({ length: n }, (_, i) => (
          <span key={i} className={s.tick} style={{ top: i * GAP }} onClick={() => goTo(i / (n - 1))} aria-hidden="true"><i /></span>
        ))}
        {placed.map((m) => (
          <a key={m.id} href={`#${m.id}`} className={s.mark} style={{ top: m.ly }}><span>{m.label}</span><i style={{ transform: `translateY(${m.ty - m.ly}px)` }} /></a>
        ))}
        {h > 0 && <span className={s.now} style={{ transform: `translateY(${y(p)}px)` }} aria-hidden="true"><b>{p.toFixed(2)}</b><i /></span>}
      </div>
    </nav>
  );
}
