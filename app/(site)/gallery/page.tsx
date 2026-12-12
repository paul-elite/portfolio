import type { Metadata } from 'next';
import Link from 'next/link';
import { getPortfolioContent } from '@/lib/content-service';
import { GalleryGrid, galleryItems } from '@/components/home/HomeGallery';
import s from '@/components/home/benji.module.css';

export const revalidate = 60;

export const metadata: Metadata = {
  title: 'Gallery',
  description: 'Screens from my projects, in their devices, and illustrations.',
};

// Everything the home page's Gallery draws from, all of it, three across.
export default async function GalleryPage() {
  const content = await getPortfolioContent();
  const items = galleryItems(content.projects, content.illustrations);
  return (
    <main className={s.page}>
      <div className={s.col}>
        <section className={s.section} aria-labelledby="gallery-title">
          <div className={s.galleryCta} style={{ margin: '0 0 1.5rem var(--indent)' }}>
            <Link className={s.whiteButton} href="/">← Home</Link>
          </div>
          <h1 id="gallery-title" className={s.sectionLabel}>Gallery</h1>
          {items.length ? (
            <GalleryGrid items={items} />
          ) : (
            <p className={s.galleryCta}>Nothing here yet.</p>
          )}
        </section>
      </div>
    </main>
  );
}
