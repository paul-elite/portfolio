'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Hedvig_Letters_Serif } from 'next/font/google';
import s from './benji.module.css';

// how the word is said, set in Hedvig's serif (the user, 2026-11-30)
const serif = Hedvig_Letters_Serif({ subsets: ['latin'], weight: '400', display: 'swap' });

/* The first thing under the name on the home page (the user, 2026-11-28): "designeer", set like a dictionary
   entry: the word, how it's said, its part of speech and its meaning, with a button that says it aloud.
   The voice is the visitor's own device's (the Web Speech API), so nothing is downloaded; where a browser
   has no voice the button isn't shown. */
const WORD = 'designeer';
const SAID = 'designiya'; // how the user says it (2026-11-30), shown and spoken

export default function Designeer() {
  // whether this browser can speak: false on the server and until the page is live in the browser
  const can = useSyncExternalStore(() => () => {}, () => 'speechSynthesis' in window, () => false);
  const [saying, setSaying] = useState(false);
  const voice = useRef<SpeechSynthesisVoice | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const pick = () => {
      const all = window.speechSynthesis.getVoices();
      voice.current = all.find((v) => v.lang === 'en-GB') || all.find((v) => v.lang.startsWith('en')) || null;
    };
    pick();
    window.speechSynthesis.addEventListener?.('voiceschanged', pick);
    return () => { window.speechSynthesis.removeEventListener?.('voiceschanged', pick); window.speechSynthesis.cancel(); };
  }, []);

  const say = () => {
    const synth = window.speechSynthesis;
    synth.cancel();
    const u = new SpeechSynthesisUtterance(SAID);
    if (voice.current) u.voice = voice.current;
    u.lang = voice.current?.lang || 'en-GB';
    u.rate = 0.8;
    u.onend = u.onerror = () => setSaying(false);
    setSaying(true);
    synth.speak(u);
  };

  return (
    <div className={s.dict}>
      <p className={s.dictHead}>
        <dfn className={s.dictWord}>{WORD}</dfn>
        <span className={`${s.dictIpa} ${serif.className}`} aria-label={`pronounced ${SAID}`}>/{SAID}/</span>
        {can && (
          <button type="button" className={s.dictSay} onClick={say} data-on={saying || undefined} aria-label={`Hear how ${WORD} is pronounced`}>
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2.5 6.2v3.6h2.3L8 12.5v-9L4.8 6.2H2.5z" />
              <path className={s.dictWave} d="M10.4 6a2.8 2.8 0 0 1 0 4" />
              <path className={s.dictWave} d="M12.2 4.2a5.4 5.4 0 0 1 0 7.6" />
            </svg>
          </button>
        )}
        <span className={s.dictPos}>noun</span>
      </p>
      <p className={s.dictDef}>
        A designer who also engineers. Someone who designs a thing, then builds it.
      </p>
      <p className={s.dictFrom}>From <i>designer</i> + <i>engineer</i>.</p>
    </div>
  );
}
