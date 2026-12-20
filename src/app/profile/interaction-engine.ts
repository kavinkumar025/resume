/** Pointer and scroll details, shared by portfolio sections without Angular change detection. */
export function mountInteractions(root: HTMLElement): () => void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};

  const surfaces = Array.from(root.querySelectorAll<HTMLElement>(
    '.reel-card, .pro-card, .personal-card, .bento-card, .edu-card, .cert-card, .achievement-card, .about-intro-card, .timeline-card, .project-art, .role-item, .npm-feature-visual'
  ));
  surfaces.forEach(node => node.classList.add('premium-surface'));
  const cursor = root.querySelector<HTMLElement>('.site-cursor');
  const parallax = Array.from(root.querySelectorAll<HTMLElement>('.chapter-bridge__visual'));
  let surface: HTMLElement | null = null;
  let magnet: HTMLElement | null = null;
  let pointerFrame = 0;
  let scrollFrame = 0;
  let x = 0;
  let y = 0;
  let pointerTarget: EventTarget | null = null;

  const clearSurface = () => {
    surface?.classList.remove('is-pointer-active');
    surface?.style.removeProperty('--surface-x');
    surface?.style.removeProperty('--surface-y');
    surface?.style.removeProperty('--tilt-x');
    surface?.style.removeProperty('--tilt-y');
    surface = null;
  };
  const clearMagnet = () => { magnet?.style.removeProperty('translate'); magnet = null; };
  const paintPointer = () => {
    pointerFrame = 0;
    const target = pointerTarget instanceof Element ? pointerTarget : null;
    const nextSurface = target?.closest<HTMLElement>('.premium-surface') || null;
    const nextMagnet = target?.closest<HTMLElement>('.btn-primary, .btn-outline, .nav-cta, .chapter-bridge__link, .npm-feature-primary') || null;
    if (surface !== nextSurface) clearSurface();
    if (magnet !== nextMagnet) clearMagnet();
    surface = nextSurface;
    magnet = nextMagnet;
    if (surface) {
      const rect = surface.getBoundingClientRect();
      const px = Math.max(0, Math.min(1, (x - rect.left) / rect.width));
      const py = Math.max(0, Math.min(1, (y - rect.top) / rect.height));
      surface.classList.add('is-pointer-active');
      surface.style.setProperty('--surface-x', `${(px * 100).toFixed(1)}%`);
      surface.style.setProperty('--surface-y', `${(py * 100).toFixed(1)}%`);
    }
    if (magnet) {
      const rect = magnet.getBoundingClientRect();
      magnet.style.translate = `${((x - rect.left - rect.width / 2) * .12).toFixed(1)}px ${((y - rect.top - rect.height / 2) * .12).toFixed(1)}px`;
    }
    if (cursor) {
      cursor.style.transform = `translate3d(${x - 15}px, ${y - 15}px, 0) scale(${surface || magnet ? 1.45 : 1})`;
      cursor.classList.add('is-visible');
    }
  };
  const onPointer = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    x = event.clientX; y = event.clientY; pointerTarget = event.target;
    if (!pointerFrame) pointerFrame = requestAnimationFrame(paintPointer);
  };
  const onPointerOut = (event: PointerEvent) => {
    if (event.relatedTarget) return;
    cursor?.classList.remove('is-visible');
    clearSurface(); clearMagnet();
  };
  const paintScroll = () => {
    scrollFrame = 0;
    for (const node of parallax) {
      const rect = node.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
      const progress = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
      node.style.translate = `0 ${Math.max(-20, Math.min(20, progress * -28)).toFixed(1)}px`;
    }
  };
  const onScroll = () => { if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScroll); };
  document.addEventListener('pointermove', onPointer, { passive: true });
  document.addEventListener('pointerout', onPointerOut);
  window.addEventListener('scroll', onScroll, { passive: true });
  paintScroll();
  return () => {
    document.removeEventListener('pointermove', onPointer);
    document.removeEventListener('pointerout', onPointerOut);
    window.removeEventListener('scroll', onScroll);
    if (pointerFrame) cancelAnimationFrame(pointerFrame);
    if (scrollFrame) cancelAnimationFrame(scrollFrame);
    clearSurface(); clearMagnet();
    surfaces.forEach(node => node.classList.remove('premium-surface'));
    parallax.forEach(node => node.style.removeProperty('translate'));
    cursor?.classList.remove('is-visible');
  };
}
