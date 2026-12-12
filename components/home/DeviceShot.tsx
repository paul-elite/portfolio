'use client';

import { useState } from 'react';
import s from '@/components/home/benji.module.css';

/**
 * A screenshot shown inside its device: tall shots go in the iPhone frame,
 * wide ones in the MacBook frame. It starts as a phone (most shots are) and
 * switches once the picture has loaded and turns out to be landscape.
 * The frames are /mockups/iphone-16-pro-max.png and /mockups/macbook-pro.svg;
 * the screen insets in benji.module.css are measured from those files.
 */
export default function DeviceShot({ src, alt }: { src: string; alt: string }) {
  const [device, setDevice] = useState<'phone' | 'laptop'>('phone');
  return (
    <span className={s.device} data-device={device}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={s.deviceScreen}
        src={src}
        alt={alt}
        loading="lazy"
        decoding="async"
        draggable={false}
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth > img.naturalHeight) setDevice('laptop');
        }}
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        className={s.deviceFrame}
        src={device === 'phone' ? '/mockups/iphone-16-pro-max.png' : '/mockups/macbook-pro.svg'}
        alt=""
        aria-hidden
        draggable={false}
      />
    </span>
  );
}
