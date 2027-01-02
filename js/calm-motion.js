export function calmMode() {
  return document.documentElement.classList.contains('calm');
}

export function calmMs() {
  // Match --ease-ms in calm.css without forcing a style flush when the
  // switch has just changed the motion rules for the entire document.
  return calmMode() && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 160 : 0;
}

// A tap should register immediately, even when animations are unavailable.
export function calmReveal(el) {
  if (!calmMode() || !el?.animate || document.hidden) return;
  const duration = calmMs();
  if (!duration) return;
  try {
    return el.animate({ transform: ['translateY(4px) scale(.98)', 'none'] }, { duration, easing: 'ease-out' });
  } catch {
    // Older WebViews can lack support for SVG transforms.
  }
}
