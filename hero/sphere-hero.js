import { journeyEnabled } from './render-profile.js';

export function initSphereHero(root) {
  let scene,
    generation = 0;

  async function selectMode() {
    const request = ++generation;
    scene?.destroy();
    scene = null;
    root.classList.toggle('sh-fallback', !journeyEnabled.matches);
    if (!journeyEnabled.matches) return;
    try {
      const { startJourney } = await import('./bee-journey.js?v=mobile-1');
      if (generation === request) scene = startJourney(root);
    } catch (error) {
      console.warn('Could not start the bee scene.', error);
      if (generation === request) root.classList.add('sh-fallback');
    }
  }

  const visibility = new IntersectionObserver(([entry]) => {
    document.body.classList.toggle('sphere-hero-in-view', entry.isIntersecting);
  });
  visibility.observe(root);
  journeyEnabled.addEventListener('change', selectMode);
  selectMode();

  return {
    destroy() {
      generation++;
      journeyEnabled.removeEventListener('change', selectMode);
      scene?.destroy();
      visibility.disconnect();
      root.classList.remove('sh-fallback');
      document.body.classList.remove('sphere-hero-in-view');
    },
  };
}

const root = document.querySelector('.sphere-hero');
if (root) window.trntbeeSphereHero = initSphereHero(root);
