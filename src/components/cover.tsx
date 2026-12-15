import { useState } from 'react';
import { isLightColor } from '../lib/spine';
import type { Book, CoverImage } from '../lib/types';

// One object URL per stored cover, shared by every <Cover> showing it.
// They are not revoked: a shelf holds at most a few hundred small images,
// and revoking on unmount breaks other copies still on screen.
const objectUrls = new WeakMap<CoverImage, string>();

function objectUrlFor(cover: CoverImage): string {
  let url = objectUrls.get(cover);
  if (!url) {
    url = URL.createObjectURL(new Blob([cover.bytes], { type: cover.type }));
    objectUrls.set(cover, url);
  }
  return url;
}

interface CoverProps {
  book: Book;
  size: 'small' | 'large';
  ribbon?: boolean;
}

/** A book's cover, or a drawn one in its spine colour if there is none. */
export function Cover({ book, size, ribbon = false }: CoverProps) {
  const [broken, setBroken] = useState(false);
  const src = book.cover ? objectUrlFor(book.cover) : book.coverUrl;
  const light = isLightColor(book.spineColor);

  return (
    <div className={`cover cover-${size}`}>
      {src && !broken ? (
        <img src={src} alt="" onError={() => setBroken(true)} />
      ) : (
        <div
          className="cover-drawn"
          style={{
            background: book.spineColor,
            color: light ? 'var(--ink)' : 'var(--cream-light)',
          }}
        >
          {size === 'large' && (
            <>
              <span className="cover-title">{book.title}</span>
              <span className="cover-author">{book.author}</span>
            </>
          )}
        </div>
      )}
      {ribbon && <span className="cover-ribbon" aria-hidden="true" />}
    </div>
  );
}
