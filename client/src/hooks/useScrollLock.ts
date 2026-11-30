import { RefObject, useEffect } from 'react';

type SavedScrollStyles = {
  htmlOverflow: string;
  htmlOverscrollBehavior: string;
  bodyPosition: string;
  bodyTop: string;
  bodyLeft: string;
  bodyWidth: string;
  bodyOverflow: string;
  bodyOverscrollBehavior: string;
  bodyPaddingRight: string;
  scrollX: number;
  scrollY: number;
};

const boundaryStack: Array<RefObject<HTMLElement>> = [];
let savedStyles: SavedScrollStyles | null = null;
let lastTouchX = 0;
let lastTouchY = 0;

const isScrollableOverflow = (value: string) =>
  value === 'auto' || value === 'scroll' || value === 'overlay';

const canElementScroll = (el: HTMLElement, deltaX: number, deltaY: number): boolean => {
  const style = window.getComputedStyle(el);

  if (deltaY !== 0) {
    const canScrollY =
      isScrollableOverflow(style.overflowY) && el.scrollHeight > el.clientHeight + 1;

    if (canScrollY) {
      const atTop = el.scrollTop <= 0;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
      if ((deltaY < 0 && !atTop) || (deltaY > 0 && !atBottom)) {
        return true;
      }
    }
  }

  if (deltaX !== 0) {
    const canScrollX =
      isScrollableOverflow(style.overflowX) && el.scrollWidth > el.clientWidth + 1;

    if (canScrollX) {
      const atLeft = el.scrollLeft <= 0;
      const atRight = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1;
      if ((deltaX < 0 && !atLeft) || (deltaX > 0 && !atRight)) {
        return true;
      }
    }
  }

  return false;
};

const canConsumeScrollInActiveBoundary = (
  target: EventTarget | null,
  deltaX: number,
  deltaY: number
): boolean => {
  const activeBoundary = boundaryStack[boundaryStack.length - 1]?.current;
  if (!activeBoundary || !(target instanceof Node) || !activeBoundary.contains(target)) {
    return false;
  }

  let current: HTMLElement | null =
    target instanceof HTMLElement ? target : target.parentElement;

  while (current) {
    if (canElementScroll(current, deltaX, deltaY)) {
      return true;
    }
    if (current === activeBoundary) break;
    current = current.parentElement;
  }

  return false;
};

const handleWheel = (event: WheelEvent) => {
  if (event.ctrlKey) return;
  if (!canConsumeScrollInActiveBoundary(event.target, event.deltaX, event.deltaY)) {
    event.preventDefault();
  }
};

const handleTouchStart = (event: TouchEvent) => {
  if (event.touches.length !== 1) return;
  lastTouchX = event.touches[0].clientX;
  lastTouchY = event.touches[0].clientY;
};

const handleTouchMove = (event: TouchEvent) => {
  if (event.touches.length !== 1) return;
  const touch = event.touches[0];
  const deltaX = lastTouchX - touch.clientX;
  const deltaY = lastTouchY - touch.clientY;
  lastTouchX = touch.clientX;
  lastTouchY = touch.clientY;

  if (!canConsumeScrollInActiveBoundary(event.target, deltaX, deltaY)) {
    event.preventDefault();
  }
};

const lockScroll = (boundaryRef: RefObject<HTMLElement>) => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  if (boundaryStack.length === 0) {
    const html = document.documentElement;
    const body = document.body;
    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    savedStyles = {
      htmlOverflow: html.style.overflow,
      htmlOverscrollBehavior: html.style.overscrollBehavior,
      bodyPosition: body.style.position,
      bodyTop: body.style.top,
      bodyLeft: body.style.left,
      bodyWidth: body.style.width,
      bodyOverflow: body.style.overflow,
      bodyOverscrollBehavior: body.style.overscrollBehavior,
      bodyPaddingRight: body.style.paddingRight,
      scrollX,
      scrollY,
    };

    const scrollbarWidth = window.innerWidth - html.clientWidth;
    if (scrollbarWidth > 0) {
      const computedPaddingRight = parseFloat(window.getComputedStyle(body).paddingRight) || 0;
      body.style.paddingRight = `${computedPaddingRight + scrollbarWidth}px`;
    }

    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.position = 'fixed';
    body.style.top = `-${scrollY}px`;
    body.style.left = `-${scrollX}px`;
    body.style.width = '100%';
    body.style.overflow = 'hidden';
    body.style.overscrollBehavior = 'none';

    document.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
  }

  boundaryStack.push(boundaryRef);
};

const unlockScroll = (boundaryRef: RefObject<HTMLElement>) => {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const index = boundaryStack.lastIndexOf(boundaryRef);
  if (index !== -1) {
    boundaryStack.splice(index, 1);
  }

  if (boundaryStack.length === 0 && savedStyles) {
    document.removeEventListener('wheel', handleWheel);
    document.removeEventListener('touchstart', handleTouchStart);
    document.removeEventListener('touchmove', handleTouchMove);

    const html = document.documentElement;
    const body = document.body;
    const { scrollX, scrollY } = savedStyles;

    html.style.overflow = savedStyles.htmlOverflow;
    html.style.overscrollBehavior = savedStyles.htmlOverscrollBehavior;
    body.style.position = savedStyles.bodyPosition;
    body.style.top = savedStyles.bodyTop;
    body.style.left = savedStyles.bodyLeft;
    body.style.width = savedStyles.bodyWidth;
    body.style.overflow = savedStyles.bodyOverflow;
    body.style.overscrollBehavior = savedStyles.bodyOverscrollBehavior;
    body.style.paddingRight = savedStyles.bodyPaddingRight;
    savedStyles = null;

    const prevScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'auto';
    window.scrollTo(scrollX, scrollY);
    html.style.scrollBehavior = prevScrollBehavior;
  }
};

export const useScrollLock = (isLocked: boolean, boundaryRef: RefObject<HTMLElement>) => {
  useEffect(() => {
    if (!isLocked) return;

    lockScroll(boundaryRef);
    return () => {
      unlockScroll(boundaryRef);
    };
  }, [isLocked, boundaryRef]);
};
