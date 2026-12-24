import Link from 'next/link';
import type { Illustration, Project } from '@/lib/content-model';
import { projectImageList } from '@/lib/mockups';
import DeviceShot from '@/components/home/DeviceShot';
import s from '@/components/home/benji.module.css';

/**
 * The gallery at the end of the home page: shots from the projects (each in
 * its device) and the illustrations, mixed in one grid under the same
 * label-and-rule as Featured and Appearances. A project shot opens its
 * project; an illustration opens Illustrations. Only real images: no mockups
 * or placeholders (draft projects are already out of `projects`).
 * The home page shows two rows and a "See gallery" button; /gallery shows all.
 */
export type GalleryItem = { key: string; src: string; label: string; href: string; kind: 'shot' | 'illustration' };

const SHOTS_PER_PROJECT = 6;
/** Most tiles across, here and on /gallery (one third of the column each). */
const COLUMNS = 3;
const HOME_ROWS = 2;

function projectShots(projects: Project[]): GalleryItem[] {
  const out: GalleryItem[] = [];
  for (const project of projects) {
    const list = projectImageList(project);
    const images = list.length ? list : project.preview ? [project.preview] : [];
    images
      .filter((src) => src && !src.startsWith('/mockups/'))
      .slice(0, SHOTS_PER_PROJECT)
      .forEach((src, i) =>
        out.push({ key: `p-${project.id}-${i}`, src, label: project.title, href: `/projects/${project.slug}`, kind: 'shot' }),
      );
  }
  return out;
}

function illustrationShots(illustrations: Illustration[]): GalleryItem[] {
  return illustrations
    .filter((item) => item.thumbnail || item.avatar)
    .map((item) => ({
      key: `i-${item.id}`,
      src: (item.thumbnail || item.avatar) as string,
      label: item.title,
      href: '/illustration',
      kind: 'illustration' as const,
    }));
}

/** Alternate the sources so neither clumps at one end. */
function interleave<T>(a: T[], b: T[]) {
  const out: T[] = [];
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if (a[i]) out.push(a[i]);
    if (b[i]) out.push(b[i]);
  }
  return out;
}

export function galleryItems(projects: Project[], illustrations: Illustration[]) {
  return interleave(projectShots(projects), illustrationShots(illustrations));
}

export function GalleryGrid({ items, columns = COLUMNS }: { items: GalleryItem[]; columns?: number }) {
  return (
    <ul className={s.gallery} style={{ '--cols': columns } as React.CSSProperties}>
      {items.map((item) => (
        <li key={item.key}>
          <Link className={s.galleryTile} href={item.href} title={item.label}>
            {item.kind === 'shot' ? (
              <DeviceShot src={item.src} alt={item.label} />
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img className={s.galleryArt} src={item.src} alt={item.label} loading="lazy" decoding="async" />
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/**
 * Two full rows: up to three across, and an even count so both rows match
 * (four shots make two rows of two).
 */
function twoRows(all: GalleryItem[]) {
  let count = Math.min(all.length, COLUMNS * HOME_ROWS);
  if (count > 1 && count % 2) count -= 1;
  return { items: all.slice(0, count), columns: count > 1 ? count / HOME_ROWS : 1 };
}

export default function HomeGallery({ projects, illustrations }: { projects: Project[]; illustrations: Illustration[] }) {
  const all = galleryItems(projects, illustrations);
  if (!all.length) return null;
  const { items, columns } = twoRows(all);
  return (
    <section className={s.section} aria-labelledby="home-gallery">
      <p id="home-gallery" className={s.sectionLabel}>Gallery</p>
      <div className={s.galleryPanel}>
        <GalleryGrid items={items} columns={columns} />
        <div className={s.galleryCta}>
          <Link className={s.whiteButton} href="/gallery">See gallery</Link>
        </div>
      </div>
    </section>
  );
}
