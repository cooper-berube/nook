import { useCallback, useEffect, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { releaseVelocity, shouldDismiss } from '../lib/sheet-drag';
import type { DragSample } from '../lib/sheet-drag';

interface SheetProps {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

/** How far a finger moves before it counts as a drag, in px. */
const DRAG_SLOP = 8;
/** How long the slide-out on close takes, in ms. */
const CLOSE_MS = 220;
const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** True if the touch is inside something scrolled away from its top. */
function isScrolled(target: EventTarget | null, sheet: HTMLElement): boolean {
  let el = target instanceof Element ? target : null;
  while (el && sheet.contains(el)) {
    if (el.scrollTop > 0) return true;
    el = el.parentElement;
  }
  return false;
}

/** Move the sheet down by `offset` px and dim the backdrop to match. */
function place(sheet: HTMLElement, backdrop: HTMLElement, offset: number) {
  sheet.style.transform = offset > 0 ? `translateY(${offset}px)` : '';
  const height = sheet.offsetHeight;
  const shown = height > 0 ? 1 - Math.min(offset / height, 1) : 1;
  backdrop.style.setProperty('--sheet-dim', String(shown));
}

/**
 * A card that slides up from the bottom of the screen. It closes on a
 * backdrop tap, Escape, or a swipe down; `onClose` must then unmount it.
 */
export function Sheet({ title, onClose, children }: SheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Slide out, then tell the owner; every way of closing goes through here.
  const closing = useRef(false);
  const close = useCallback(() => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (closing.current) return;
    closing.current = true;
    if (!sheet || !backdrop || prefersReducedMotion()) {
      onCloseRef.current();
      return;
    }
    sheet.style.animation = 'none';
    sheet.style.transition = `transform ${CLOSE_MS}ms ease-in`;
    backdrop.style.transition = `background-color ${CLOSE_MS}ms ease-in`;
    place(sheet, backdrop, sheet.offsetHeight);
    closeTimer.current = window.setTimeout(
      () => onCloseRef.current(),
      CLOSE_MS,
    );
  }, []);
  // If the owner removes the sheet mid-animation, don't call it back later.
  const closeTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [close]);

  const suppressClick = useSwipeToClose(sheetRef, backdropRef, close);

  return (
    <div ref={backdropRef} className="sheet-backdrop" onClick={close}>
      <div
        ref={sheetRef}
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        onClickCapture={(e) => {
          // A swipe that ends over a button must not also press it.
          if (!suppressClick.current) return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        <div className="sheet-handle" aria-hidden="true" />
        {children}
      </div>
    </div>
  );
}

/**
 * Let the reader drag a sheet down to close it, like iOS: a downward swipe
 * anywhere on it moves it, as long as the content under the finger is
 * scrolled to the top; otherwise the touch scrolls as usual.
 *
 * @param sheetRef - The sheet card.
 * @param backdropRef - The dimmed backdrop behind it.
 * @param close - Called when a drag is released far or fast enough.
 * @returns A ref that is true once a swipe has closed the sheet, while taps
 *   on it are ignored.
 */
function useSwipeToClose(
  sheetRef: RefObject<HTMLDivElement | null>,
  backdropRef: RefObject<HTMLDivElement | null>,
  close: () => void,
): RefObject<boolean> {
  const suppressClick = useRef(false);

  useEffect(() => {
    const sheet = sheetRef.current;
    const backdrop = backdropRef.current;
    if (!sheet || !backdrop) return;
    // 'idle' until the finger moves past the slop, then 'drag' (we move
    // the sheet) or 'scroll' (the browser handles it).
    let mode: 'idle' | 'drag' | 'scroll' = 'scroll';
    let startX = 0;
    let startY = 0;
    let samples: DragSample[] = [];

    const onStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (e.touches.length > 1 || !touch) {
        // A second finger cancels the drag rather than freezing it.
        if (mode === 'drag') snapBack();
        mode = 'scroll';
        return;
      }
      mode = isScrolled(e.target, sheet) ? 'scroll' : 'idle';
      startX = touch.clientX;
      startY = touch.clientY;
      samples = [{ y: touch.clientY, t: e.timeStamp }];
    };

    const onMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      if (mode === 'scroll' || !touch) return;
      const dy = touch.clientY - startY;
      if (mode === 'idle') {
        const dx = touch.clientX - startX;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < DRAG_SLOP) return;
        if (dy <= 0 || Math.abs(dx) > dy) {
          mode = 'scroll';
          return;
        }
        mode = 'drag';
        // Start from where the finger is now, so the sheet doesn't jump.
        startY = touch.clientY;
        sheet.style.animation = 'none';
        sheet.style.transition = 'none';
        backdrop.style.transition = 'none';
      }
      e.preventDefault();
      samples.push({ y: touch.clientY, t: e.timeStamp });
      place(sheet, backdrop, Math.max(0, touch.clientY - startY));
    };

    const snapBack = () => {
      sheet.style.transition = `transform 0.25s ${EASE_OUT}`;
      backdrop.style.transition = 'background-color 0.25s ease';
      place(sheet, backdrop, 0);
    };

    const onEnd = () => {
      if (mode !== 'drag') return;
      mode = 'scroll';
      const last = samples.at(-1);
      const offset = last ? Math.max(0, last.y - startY) : 0;
      if (shouldDismiss(offset, sheet.offsetHeight, releaseVelocity(samples))) {
        // The sheet stays mounted while it slides out; ignore taps on it.
        suppressClick.current = true;
        close();
        return;
      }
      snapBack();
    };

    // The system took the touch (e.g. an edge gesture): never close then.
    const onCancel = () => {
      if (mode !== 'drag') return;
      mode = 'scroll';
      snapBack();
    };

    sheet.addEventListener('touchstart', onStart, { passive: true });
    // Not passive: a drag must stop the page from scrolling under it.
    sheet.addEventListener('touchmove', onMove, { passive: false });
    sheet.addEventListener('touchend', onEnd);
    sheet.addEventListener('touchcancel', onCancel);
    return () => {
      sheet.removeEventListener('touchstart', onStart);
      sheet.removeEventListener('touchmove', onMove);
      sheet.removeEventListener('touchend', onEnd);
      sheet.removeEventListener('touchcancel', onCancel);
    };
  }, [sheetRef, backdropRef, close]);

  return suppressClick;
}
