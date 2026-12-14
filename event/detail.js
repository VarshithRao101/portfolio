const preference = matchMedia('(prefers-reduced-motion: reduce)');
const toggle = document.querySelector('.motion-toggle');
let paused = preference.matches;
function sync() {
  document.body.classList.toggle('motion-paused', paused);
  toggle.setAttribute('aria-pressed', String(paused));
  toggle.setAttribute('aria-label', paused ? 'Enable decorative motion' : 'Pause decorative motion');
  toggle.firstElementChild.textContent = paused ? '▶' : 'Ⅱ';
}
toggle.addEventListener('click', () => { paused = !paused; sync(); });
preference.addEventListener('change', () => { paused = preference.matches; sync(); });
sync();
document.querySelectorAll('.mobile-nav a').forEach(link => link.addEventListener('click', () => {
  document.querySelector('.mobile-nav').open = false;
}));

function tintHeader(){document.querySelector('#top').classList.toggle('is-scrolled',window.scrollY>24)}
window.addEventListener('scroll',tintHeader,{passive:true});tintHeader();
