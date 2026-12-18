// Only load Three.js and build the geometry for a desktop pointing device.
// Crossing the breakpoint releases the scene and its scroll track.
export function initSphereHero(root) {
  const desktop = matchMedia('(min-width: 768px) and (hover: hover) and (pointer: fine)');
  let scene,
    generation = 0;

  async function selectMode() {
    const request = ++generation;
    scene?.destroy();
    scene = null;
    root.classList.toggle('sh-fallback', !desktop.matches);
    if (!desktop.matches) return;
    try {
      const { startJourney } = await import('./bee-journey.js?v=signature-2');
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
  desktop.addEventListener('change', selectMode);
  selectMode();

  return {
    destroy() {
      generation++;
      desktop.removeEventListener('change', selectMode);
      scene?.destroy();
      visibility.disconnect();
      root.classList.remove('sh-fallback');
      document.body.classList.remove('sphere-hero-in-view');
    },
  };
}

const root = document.querySelector('.sphere-hero');
if (root) window.trntbeeSphereHero = initSphereHero(root);
