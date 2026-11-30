import Link from 'next/link';
import { Hedvig_Letters_Serif, Hedvig_Letters_Sans } from 'next/font/google';
import r from './reader.module.css';
import ScrollRail from './ScrollRail';
import BackBar from './BackBar';
import ArticleVisits from './ArticleVisits';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowTurnBackwardIcon } from '@hugeicons/core-free-icons';

// Hedvig serif for the body, Hedvig sans for headers (exposed as CSS vars).
const serif = Hedvig_Letters_Serif({ subsets: ['latin'], weight: '400', variable: '--font-serif', display: 'swap' });
const sans = Hedvig_Letters_Sans({ subsets: ['latin'], weight: '400', variable: '--font-sans', display: 'swap' });

type Toc = { id: string; label: string }[];

export default function ArticleReader({
  title,
  date,
  toc = [],
  back = true,
  rules = true,
  children,
}: {
  title: string;
  date?: string;
  toc?: Toc;
  // false shows Back as "Back to Home", disabled and faded (a project tagged 'no-back')
  back?: boolean;
  // false sets sections apart with white space only, no line above each heading (a project tagged 'no-rules')
  rules?: boolean;
  children: React.ReactNode;
}) {
  return (
    <main data-reader data-rules={rules ? undefined : 'off'} className={`${serif.variable} ${sans.variable} ${r.page}`}>
      <BackBar>
        {back ? (
          <Link href="/" className={r.back}>
            <HugeiconsIcon icon={ArrowTurnBackwardIcon} size={16} strokeWidth={1.5} aria-hidden="true" />
            Back
          </Link>
        ) : (
          <span className={r.back} aria-disabled="true" data-disabled>
            <HugeiconsIcon icon={ArrowTurnBackwardIcon} size={16} strokeWidth={1.5} aria-hidden="true" />
            Back to Home
          </span>
        )}
      </BackBar>
      <div className={r.wrap}>
        <article className={r.article}>
          <h1 className={r.title}>{title}</h1>
          {date && <time className={r.date}>{date}</time>}
          {children}
        </article>
      </div>
      {/* the contents ruler at the left gave way to a scrollbar at the right (2026-11-30, after makingsoftware.com) */}
      {toc.length > 0 && <ScrollRail sections={toc} />}
      {/* at the foot of the window (the end of the article on phones) */}
      <ArticleVisits />
    </main>
  );
}
