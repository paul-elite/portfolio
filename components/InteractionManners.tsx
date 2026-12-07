'use client';

import { useEffect } from 'react';
import { startManners } from '@/lib/manners';

// Mounted once in the public site's layout; see lib/manners.ts for what it does.
export default function InteractionManners() {
  useEffect(() => startManners(), []);
  return null;
}
