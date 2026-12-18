// The selector always points to a real link. Cycling a profile excites the
// same swarm each time, without replacing its silhouette with a logo.
export function setupClosing({ links, accounts }, on, start) {
  const wrap = links.querySelector('.ps-profiles');
  const [prev, link, next] = wrap.children;
  let selected = 2,
    pulse = 0,
    direction = 1;
  function choose(delta) {
    const count = accounts.length;
    selected = (selected + delta + count) % count;
    const entry = accounts[selected];
    prev.textContent = accounts[(selected - 1 + count) % count].name;
    next.textContent = accounts[(selected + 1) % count].name;
    link.textContent = entry.name;
    link.href = entry.href;
    link.target = entry.href.startsWith('mailto:') ? '_self' : '_blank';
    if (delta) {
      pulse = 1;
      direction = delta;
      start();
    }
  }
  choose(0);
  for (const button of links.querySelectorAll('[data-dir]')) {
    on(button, 'click', () => choose(Number(button.dataset.dir)));
  }
  on(link, 'pointerenter', () => {
    pulse = 0.55;
    start();
  });
  on(link, 'focus', () => {
    pulse = 0.55;
    start();
  });
  function animate(dt, reduce) {
    pulse = reduce ? 0 : Math.max(0, pulse - dt * 1.05);
    return direction * pulse;
  }
  return { choose, animate };
}
