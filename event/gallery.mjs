export const artwork = {
  discovery: { title: 'Discover how AI learns', alt: 'Concept illustration of a yellow notebook, learning tokens and connected glass nodes.' },
  agents: { title: 'Build something useful', alt: 'Concept illustration of a laptop surrounded by connected golden agent tools.' },
  teamwork: { title: 'Find your hive', alt: 'Concept illustration of abstract figures collaborating around a round table.' },
  testing: { title: 'Test, question, improve', alt: 'Concept illustration of branching paths, a magnifying lens and a protective shield.' },
  creative: { title: 'Turn a prompt into an idea', alt: 'Concept illustration of a paper flower, sketchbook and sculptural sound waves.' },
  showcase: { title: 'Share what you learned', alt: 'Concept illustration of a miniature presentation stage in a warm spotlight.' }
};
export function picture(name, wide = false) {
  const item = artwork[name];
  return `<figure class="workshop-picture${wide ? ' picture-wide' : ''}"><img src="assets/workshop/${name}-960.webp" srcset="assets/workshop/${name}-480.webp 480w, assets/workshop/${name}-960.webp 960w, assets/workshop/${name}-1440.webp 1440w" sizes="${wide ? '(max-width: 767px) 92vw, (max-width: 1200px) 88vw, 1120px' : '(max-width: 620px) 90vw, (max-width: 1000px) 44vw, 380px'}" width="1440" height="960" loading="lazy" decoding="async" alt="${item.alt}"><figcaption><span>${item.title}</span><small>Concept illustration</small></figcaption></figure>`;
}
export function gallery() {
  return `<section class="shell section workshop-gallery"><p class="eyebrow">Imagine your two days</p><h2>Learn by <em>doing.</em></h2><p>From the first question to the final demo. A visual introduction to the ideas behind our workshop.</p><div class="gallery-grid">${Object.keys(artwork).map(name => picture(name)).join('')}</div></section>`;
}
