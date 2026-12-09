/**
 * Keeps the page pinned to the area the user can actually see.
 *
 * CSS viewport units are unreliable on mobile Safari: since iOS 26 the toolbar floats over
 * the page and 100dvh can include the strip behind it, and the on-screen keyboard shrinks
 * and pans the visible area without changing vh units. visualViewport reports the real
 * visible rectangle, so it is mirrored into CSS variables that global.css uses to size and
 * position <body>:
 *   --app-viewport-height  visible height in CSS px
 *   --app-viewport-top     how far the visible area is panned down (keyboard open)
 */
export function installAppViewportSync(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  const root = document.documentElement;
  const viewport = window.visualViewport;
  let frame = 0;

  const apply = () => {
    frame = 0;

    // While the user is pinch-zoomed the visual viewport is a magnified slice of the page;
    // following it would shrink the layout, so fall back to the window size.
    const useVisual = viewport !== null && viewport.scale <= 1.01;
    const height = useVisual ? viewport.height : window.innerHeight;
    const top = useVisual ? viewport.offsetTop : 0;

    root.style.setProperty('--app-viewport-height', `${Math.round(height)}px`);
    root.style.setProperty('--app-viewport-top', `${Math.max(0, Math.round(top))}px`);
  };

  const schedule = () => {
    if (frame === 0) {
      frame = window.requestAnimationFrame(apply);
    }
  };

  // iOS reports the final size a beat after rotation finishes.
  const scheduleSettled = () => {
    schedule();
    window.setTimeout(schedule, 350);
  };

  apply();

  window.addEventListener('resize', schedule);
  window.addEventListener('orientationchange', scheduleSettled);
  window.addEventListener('pageshow', schedule);
  viewport?.addEventListener('resize', schedule);
  viewport?.addEventListener('scroll', schedule);

  // When the keyboard closes iOS can leave the document scrolled; snap it back.
  document.addEventListener('focusout', () => {
    window.setTimeout(() => {
      if (window.scrollY !== 0 || window.scrollX !== 0) {
        window.scrollTo(0, 0);
      }
      scheduleSettled();
    }, 50);
  });
}
