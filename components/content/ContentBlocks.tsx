'use client';

import Image from 'next/image';
import { preload } from 'react-dom';
import OptimizedImage from '@/components/OptimizedImage';
import type { ContentBlock } from '@/lib/content-model';
import { headingId } from '@/lib/toc';
import InteractiveBlock from '@/components/content/interactive/InteractiveBlock';

// ==like this== in a text block draws a highlighter mark behind those words; `like this` sets an exact
// value (a timing, a size: `150ms`, `64px`) apart in the sans, on a small chip
function marked(text?: string) {
  if (!text || !(text.includes('==') || text.includes('`'))) return text;
  return text.split(/(==[^=]+==|`[^`]+`)/g).map((part, i) =>
    part.startsWith('==') && part.endsWith('==') ? <mark key={i}>{part.slice(2, -2)}</mark>
      : part.length > 2 && part.startsWith('`') && part.endsWith('`') ? <span key={i} data-value>{part.slice(1, -1)}</span>
        : part,
  );
}

interface ContentBlocksProps {
  blocks?: ContentBlock[];
  /** 'essay': larger reading type for long-form case studies */
  variant?: 'default' | 'essay';
}

type Variant = NonNullable<ContentBlocksProps['variant']>;

const TYPE: Record<Variant, { heading: string; text: string; quote: string; list: string; code: string }> = {
  default: {
    heading: 'text-base font-semibold text-gray-900 mt-8 mb-4',
    text: 'text-sm text-gray-600 leading-relaxed mb-4',
    quote: 'border-l-2 border-gray-200 pl-4 my-6 text-gray-500 italic',
    list: 'flex items-start gap-3 text-sm text-gray-600',
    code: 'bg-gray-50 rounded-lg p-4 my-6 overflow-x-auto text-sm',
  },
  essay: {
    heading: 'text-[15px] font-semibold text-gray-900 mt-14 mb-3 tracking-[-0.01em]',
    text: 'text-[15px] text-gray-600 leading-7 mb-5',
    quote: 'border-l-2 border-gray-300 pl-4 my-8 text-[17px] leading-7 text-gray-900',
    list: 'flex items-start gap-3 text-[15px] leading-7 text-gray-600',
    code: 'bg-gray-50 border border-gray-200/70 rounded-xl px-4 py-3.5 my-6 overflow-x-auto text-[12.5px] leading-6 text-gray-700',
  },
};

export default function ContentBlocks({ blocks = [], variant = 'default' }: ContentBlocksProps) {
  // The article's header image: the first image block, if nothing but text and headings comes before it
  const first = blocks.findIndex((b) => b.type !== 'text' && b.type !== 'heading');
  const lead = first >= 0 && blocks[first].type === 'image' ? first : -1;
  return (
    <>
      {blocks.map((block, index) => (
        <ContentBlockView key={`${block.type}-${index}`} block={block} type={TYPE[variant]} lead={index === lead} />
      ))}
    </>
  );
}

// The header image arrives whole (the user, 2026-11-27): fetched first, alongside the page's HTML, with
// no grey placeholder fading out. An SVG is drawn as the file itself; a raster goes out as one small
// AVIF/WebP, which the browser shows only once it has all of it, rather than a big PNG painting in strips
function LeadImage({ src, alt }: { src: string; alt: string }) {
  const svg = /\.svg(\?|$)/i.test(src);
  preload(src, { as: 'image', fetchPriority: 'high' });
  if (svg) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} width={1200} height={630} loading="eager" fetchPriority="high" decoding="sync" className="block w-full h-auto" />;
  }
  return <Image src={src} alt={alt} width={2400} height={1260} priority quality={80} sizes="(max-width: 860px) 100vw, 800px" className="block w-full h-auto" />;
}

function ContentBlockView({ block, type, lead }: { block: ContentBlock; type: (typeof TYPE)[Variant]; lead?: boolean }) {
  switch (block.type) {
    case 'heading':
      return (
        <h2 id={headingId(block.content)} className={`${type.heading} scroll-mt-24`}>
          {block.content}
        </h2>
      );
    case 'text':
      return (
        <p className={type.text}>
          {marked(block.content)}
        </p>
      );
    case 'image':
      return (
        // meta.vignette: the image fades into the page at its edges, like the demos' dotted ground
        <figure className={block.meta?.vignette ? 'my-6' : 'my-6 rounded-lg overflow-hidden'} data-vignette={block.meta?.vignette ? '' : undefined}>
          {lead ? <LeadImage src={block.content} alt={block.meta?.alt || ''} /> : <OptimizedImage
            src={block.content}
            alt={block.meta?.alt || ''}
            width={800}
            height={600}
            className="w-full h-auto"
            sizes="(max-width: 768px) 100vw, 50vw"
          />}
          {block.meta?.caption && (
            <figcaption className="mt-2 text-xs text-gray-400">
              {block.meta.caption}
            </figcaption>
          )}
        </figure>
      );
    case 'quote':
      return (
        <blockquote className={type.quote}>
          {block.content}
        </blockquote>
      );
    case 'code':
      return (
        <pre className={type.code}>
          <code>{block.content}</code>
        </pre>
      );
    case 'svg':
      return (
        <div className="my-6" dangerouslySetInnerHTML={{ __html: block.content }} />
      );
    case 'list': {
      const items = block.meta?.listItems || block.content.split('\n').filter((item) => item.trim());
      const bullets = block.meta?.listBullets || [];

      return (
        <ul className="my-4 space-y-2">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className={type.list}>
              <span className={bullets[index] ? 'mt-0.5' : 'text-gray-400 mt-1.5'}>
                {bullets[index] || '•'}
              </span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    }
    case 'interactive':
      return <InteractiveBlock id={block.content} />;
    default:
      return null;
  }
}
