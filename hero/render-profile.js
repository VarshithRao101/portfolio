// Keep native scrolling and the inline site for reduced-motion touch devices.
// A rotation shouldn't rebuild the scene or reset a gesture in progress.
export const journeyEnabled = matchMedia(
  '(prefers-reduced-motion: no-preference), (min-width: 768px) and (hover: hover) and (pointer: fine)',
);
export const compact = matchMedia('(pointer: coarse), (hover: none), (max-width: 767px)').matches;

// Bound both fill rate and GPU buffer memory, especially on 3x screens.
export function mobileRatio(width, height) {
  return Math.min(devicePixelRatio, 1.6, Math.sqrt(760000 / (width * height)));
}
