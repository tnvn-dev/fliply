// Browser toolbars can change the viewport slightly without opening a keyboard.
const KEYBOARD_THRESHOLD_PX = 80;

export function watchStudyViewport(input: HTMLInputElement) {
  const page = input.closest('main');
  if (!page) return;

  const viewport = window.visualViewport;
  const hasTouch = navigator.maxTouchPoints > 0 || window.matchMedia('(pointer: coarse)').matches;
  let restingHeightPx = window.innerHeight;
  let layoutWidthPx = window.innerWidth;
  let frameId = 0;

  const resetLayout = () => {
    delete page.dataset.keyboard;
    page.style.removeProperty('--study-top');
    page.style.removeProperty('--study-height');
  };

  const updateLayout = () => {
    const hasFocus = document.activeElement === input;
    const isActive = hasFocus || !!page.dataset.keyboard;
    if (window.innerWidth !== layoutWidthPx || !isActive) {
      layoutWidthPx = window.innerWidth;
      restingHeightPx = window.innerHeight;
    }

    // WebKit can report the window and visual viewport resizes in separate frames.
    const heightPx = Math.min(window.innerHeight, viewport?.height ?? window.innerHeight);
    const referenceHeightPx = hasTouch ? Math.max(restingHeightPx, window.innerHeight) : window.innerHeight;
    const isZoomed = viewport && Math.abs(viewport.scale - 1) > 0.01;
    if (!isActive || isZoomed || referenceHeightPx - heightPx < KEYBOARD_THRESHOLD_PX) {
      resetLayout();
      return;
    }

    // Fixed positioning is relative to the layout viewport, not the document.
    page.dataset.keyboard = 'open';
    page.style.setProperty('--study-top', `${viewport?.offsetTop ?? 0}px`);
    page.style.setProperty('--study-height', `${heightPx}px`);
  };

  const scheduleLayout = () => {
    if (frameId) return;
    frameId = requestAnimationFrame(() => {
      frameId = 0;
      updateLayout();
    });
  };

  // Wait for the viewport to expand instead of moving a tapped button on blur.
  input.addEventListener('focus', updateLayout);
  viewport?.addEventListener('resize', scheduleLayout);
  viewport?.addEventListener('scroll', scheduleLayout);
  window.addEventListener('resize', scheduleLayout);
  return () => {
    cancelAnimationFrame(frameId);
    input.removeEventListener('focus', updateLayout);
    viewport?.removeEventListener('resize', scheduleLayout);
    viewport?.removeEventListener('scroll', scheduleLayout);
    window.removeEventListener('resize', scheduleLayout);
    resetLayout();
  };
}
