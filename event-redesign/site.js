(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const q = new URLSearchParams(location.search);

  const menu = $('#menu');
  $('[data-menu]').addEventListener('click', () => menu.showModal());
  $('[data-close]', menu).addEventListener('click', () => menu.close());
  $$('a', menu).forEach(a => a.addEventListener('click', () => menu.close()));
  matchMedia('(min-width:1081px)').addEventListener('change', e => e.matches && menu.close());
  if (q.has('menu')) menu.showModal();

  const moments = $$('.moments li');
  moments.forEach(li => li.addEventListener('click', () => moments.forEach(m => {
    m.classList.toggle('on', m === li); $('button', m).setAttribute('aria-pressed', m === li);
  })));

  // On phones every moment shows its own picture, so their buttons are plain headings.
  const phone = matchMedia('(max-width:700px)'), lock = () => moments.forEach(li => { $('button', li).disabled = phone.matches; });
  lock(); phone.addEventListener('change', lock);

  const lunch = $('#lunchsw');
  if (lunch) { const sum = () => { $('#total').textContent = lunch.checked ? '₹450' : '₹300'; }; lunch.addEventListener('change', sum); addEventListener('pageshow', sum); }

  const show = $('#show');
  if (show) {
    const tiles = $$('.tile'), img = $('.pic img', show), pause = $('[data-pause]', show);
    let at = 0, timer = 0;
    const draw = i => {
      at = (i + tiles.length) % tiles.length; const t = tiles[at], s = $('img', t);
      img.src = s.src.replace('-800', '-1600'); img.alt = s.alt; $('#show-t').textContent = $('b', t).textContent;
    };
    const play = on => {
      clearInterval(timer); timer = on ? setInterval(() => draw(at + 1), 4000) : 0;
      pause.setAttribute('aria-label', on ? 'Pause slideshow' : 'Play slideshow'); $('use', pause).setAttribute('href', on ? '#i-pause' : '#i-play');
    };
    const open = (i, on) => { draw(i); show.showModal(); play(on && !still); };
    $$('[data-show]').forEach(b => b.addEventListener('click', () => open(+b.dataset.show, !b.matches('.tile'))));
    pause.addEventListener('click', () => play(!timer));
    $('[data-prev]', show).addEventListener('click', () => { play(false); draw(at - 1); });
    $('[data-next]', show).addEventListener('click', () => { play(false); draw(at + 1); });
    $('[data-close]', show).addEventListener('click', () => show.close());
    show.addEventListener('click', e => e.target === show && show.close());
    show.addEventListener('close', () => play(false));
    if (q.has('show')) open(0, false);
  }

  // The review page asks for one panel at a time.
  const want = q.get('panel');
  if (want) addEventListener('load', () => {
    const el = $(`[data-panel="${want}"]`);
    if (el && want !== 'H1') { document.documentElement.style.scrollBehavior = 'auto'; scrollTo(0, el.getBoundingClientRect().top + scrollY - $('.bar').offsetHeight); }
  });
})();
