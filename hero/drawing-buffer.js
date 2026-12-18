import { compact } from './render-profile.js';

// The phone toolbar can change 100dvh on every swipe frame. The camera
// follows the visible aspect immediately, but only reallocate GPU buffers
// once the height settles. Width changes (rotation) take effect at once.
export function drawingBuffer(update) {
  let previousWidth = 0;
  let timer;
  return {
    resize(width) {
      clearTimeout(timer);
      if (compact && previousWidth === width) timer = setTimeout(update, 120);
      else update();
      previousWidth = width;
    },
    dispose() {
      clearTimeout(timer);
    },
  };
}
