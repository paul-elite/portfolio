import Link from 'next/link';
import type { Illustration, Project } from '@/lib/content-model';
import { projectImageList } from '@/lib/mockups';
import s from '@/components/home/benji.module.css';

/**
 * The gallery at the end of the home page: shots from the projects and the
 * illustrations, mixed in one grid under the same label-and-rule as Featured
 * and Appearances. A project shot opens its project; an illustration opens
 * Illustrations. Only real images: no mockups or placeholders (draft projects
 * are already out of `projects`). More sources (a gallery of their own) can
 * join the mix later.
 */
type Item = { key: string; src: string; label: string; href: string };

const SHOTS_PER_PROJECT = 6;
/** Matches grid-template-columns in .gallery */
const COLUMNS = 3;

function projectShots(projects: Project[]): Item[] {
  const out: Item[] = [];
  for (const project of projects) {
    const list = projectImageList(project);
    const images = list.length ? list : project.preview ? [project.preview] : [];
    images
      .filter((src) => src && !src.startsWith('/mockups/'))
      .slice(0, SHOTS_PER_PROJECT)
      .forEach((src, i) => out.push({ key: `p-${project.id}-${i}`, src, label: project.title, href: `/projects/${project.slug}` }));
  }
  return out;
}

function illustrationShots(illustrations: Illustration[]): Item[] {
  return illustrations
    .filter((item) => item.thumbnail || item.avatar)
    .map((item) => ({ key: `i-${item.id}`, src: (item.thumbnail || item.avatar) as string, label: item.title, href: '/illustration' }));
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

export default function HomeGallery({ projects, illustrations }: { projects: Project[]; illustrations: Illustration[] }) {
  const all = interleave(projectShots(projects), illustrationShots(illustrations));
  // Full rows only: a lone tile on the last row reads as unfinished.
  const items = all.length > COLUMNS ? all.slice(0, all.length - (all.length % COLUMNS)) : all;
  if (!items.length) return null;
  return (
    <section className={s.section} aria-labelledby="home-gallery">
      <p id="home-gallery" className={s.sectionLabel}>Gallery</p>
      <ul className={s.gallery}>
        {items.map((item) => (
          <li key={item.key}>
            <Link className={s.galleryTile} href={item.href} title={item.label}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.src} alt={item.label} loading="lazy" decoding="async" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
