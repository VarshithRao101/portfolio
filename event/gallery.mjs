export const artwork = {
  discovery: { title: 'Discover how AI learns', alt: 'A student looking at a luminous data projection reflected in her glasses.' },
  agents: { title: 'Build something useful', alt: 'A student designing a connected workflow on a laptop.' },
  teamwork: { title: 'Find your hive', alt: 'Three students sharing ideas around a table.' },
  testing: { title: 'Test, question, improve', alt: 'A close-up of testing a circuit board.' },
  creative: { title: 'Turn a prompt into an idea', alt: 'A designer arranging cut paper on a sketchbook.' },
  showcase: { title: 'Share what you learned', alt: 'A student presenting to an audience under golden lights.' }
};
export function picture(name, wide = false) {
  const item = artwork[name];
  return `<figure class="workshop-picture${wide ? ' picture-wide' : ''}"><img src="assets/editorial/${name}.webp" width="762" height="334" loading="lazy" decoding="async" alt="${item.alt}"><figcaption><span>${item.title}</span><small>AI-generated</small></figcaption></figure>`;
}
export function gallery() {
  return `<section class="shell section workshop-gallery"><p class="eyebrow">Workshop imagery</p><h2>In <em>focus.</em></h2><div class="gallery-grid">${Object.keys(artwork).map(name => picture(name)).join('')}</div></section>`;
}
