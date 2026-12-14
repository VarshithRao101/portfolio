const form = document.querySelector('#registration-form');
const fields = form.elements;
const track = fields.namedItem('track');
const requestedTrack = new URLSearchParams(location.search).get('track');
if (requestedTrack === 'school' || requestedTrack === 'college') track.value = requestedTrack;
const status = form.querySelector('.form-status');
const submit = form.querySelector('[type="submit"]');
const trackFields = {
  school: form.querySelectorAll('.school-only'),
  college: form.querySelectorAll('.college-only')
};
const textFields = [
  [fields.namedItem('name'), 'Enter your full name.'],
  [fields.namedItem('institution'), 'Enter your school or college name.'],
  [fields.namedItem('year'), 'Enter your course and year.']
];
const phone = fields.namedItem('phone');

function syncTrack() {
  for (const [trackName, groups] of Object.entries(trackFields)) {
    const active = track.value === trackName;
    for (const group of groups) {
      group.hidden = !active;
      const field = group.querySelector('input, select');
      field.disabled = !active;
      field.required = active;
    }
  }
}

function clearStatus() {
  status.classList.remove('ready', 'error');
  status.textContent = '';
}

function validateFields() {
  for (const [field, message] of textFields) {
    field.setCustomValidity(field.disabled || field.value.trim() ? '' : message);
  }
  const phoneNumber = phone.value.trim();
  const digits = phoneNumber.replace(/\D/g, '');
  const validPhone = /^\+?[\d().\s-]+$/.test(phoneNumber) && digits.length >= 7 && digits.length <= 15;
  phone.setCustomValidity(validPhone ? '' : 'Enter a WhatsApp number with 7 to 15 digits. You can include a country code.');
  return form.reportValidity();
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  syncTrack();
  clearStatus();

  if (!validateFields()) {
    status.textContent = 'Check the highlighted field before preparing your email.';
    status.classList.add('error');
    return;
  }

  const data = Object.fromEntries(
    Array.from(new FormData(form), ([name, value]) => [name, value.trim()])
  );
  const isSchool = data.track === 'school';
  const trackDetails = isSchool
    ? [`Grade: ${data.grade}`, 'Parent or guardian permission: Confirmed']
    : [`Course and year: ${data.year}`, `Registration type: ${data.team}`, `Laptop access: ${data.laptop}`];
  const subject = 'TRNT BEE workshop interest';
  const details = [
    `Name: ${data.name}`,
    `Track: ${isSchool ? 'School – AI Explorers' : 'College – Agent Builders'}`,
    `WhatsApp: ${data.phone}`,
    `Email: ${data.email || 'Not provided'}`,
    `Preferred city: ${data.location}`,
    `Institution: ${data.institution}`,
    ...trackDetails,
    `Lunch pass preference: ${data.lunch}`,
    'Permission to contact me and use my details for event coordination: Agreed'
  ].join('\r\n');

  const link = document.createElement('a');
  link.href = `mailto:ravindarraodevarneni@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(details)}`;
  link.textContent = 'Open email draft';
  status.append('Your draft is ready. Open it in your email app, review it, and send it to the organiser. ', link);
  status.classList.add('ready');
});

form.addEventListener('input', (event) => {
  event.target.setCustomValidity('');
  clearStatus();
});
track.addEventListener('change', syncTrack);

document.querySelectorAll('a[data-track]').forEach((link) => {
  link.addEventListener('click', (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    track.value = link.dataset.track;
    syncTrack();
    clearStatus();
  });
});

window.addEventListener('pageshow', () => {
  syncTrack();
  clearStatus();
});
syncTrack();
submit.disabled = false;

const header = document.querySelector('header');
const nav = header.querySelector('.nav');
const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
const motionToggle = document.querySelector('.motion-toggle');
let motionPaused = motionPreference.matches;
function syncMotion() {
  document.body.classList.toggle('motion-paused', motionPaused);
  motionToggle.setAttribute('aria-pressed', String(motionPaused));
  motionToggle.setAttribute('aria-label', motionPaused?'Enable decorative motion':'Pause decorative motion');
  motionToggle.firstElementChild.textContent=motionPaused?'▶':'Ⅱ';

}
motionToggle.addEventListener('click',()=>{motionPaused=!motionPaused;syncMotion();});
motionPreference.addEventListener('change',()=>{motionPaused=motionPreference.matches;syncMotion();});
syncMotion();
// The opening camera move is optional. Never hold up a deep link or native scrolling.
const opening = document.querySelector('.hero');
if (!motionPaused && !location.hash && scrollY < 4 &&
    !document.referrer.startsWith(new URL('.', location.href).href)) {
  opening.classList.add('opening');
  function settle(event) {
    // If the visitor scrolls during the camera move, coast from its current
    // pose. Let keyboard focus, pause and reduced motion settle immediately.
    const stage = opening.querySelector('.flight-stage');
    const coast = event?.type === 'scroll' && !motionPaused && stage.animate;
    const pose = coast && getComputedStyle(stage).transform;
    opening.classList.remove('opening');
    if (pose && pose !== 'none') {
      const glide = stage.animate([{transform:pose},{transform:'none'}],{
        duration:520, easing:'cubic-bezier(.2,.75,.18,1)'
      });
      const finish = () => glide.finish();
      motionToggle.addEventListener('click',finish,{once:true});
      motionPreference.addEventListener('change',finish,{once:true});
      glide.onfinish=()=>{
        motionToggle.removeEventListener('click',finish);
        motionPreference.removeEventListener('change',finish);
      };
    }
    window.removeEventListener('scroll', settle);
    opening.removeEventListener('focusin', settle);
    motionToggle.removeEventListener('click', settle);
    motionPreference.removeEventListener('change', settle);
  }
  window.addEventListener('scroll', settle, { passive: true });
  opening.addEventListener('focusin', settle);
  motionToggle.addEventListener('click', settle);
  motionPreference.addEventListener('change', settle);
  setTimeout(settle, 3900);
}
nav.addEventListener('pointermove',event=>{if(motionPaused || event.pointerType!=='mouse')return;const r=nav.getBoundingClientRect();nav.style.setProperty('--pointer-x',`${event.clientX-r.left}px`);nav.style.setProperty('--pointer-y',`${event.clientY-r.top}px`);});
function syncHeader(){header.classList.toggle('is-scrolled',window.scrollY>24);}
window.addEventListener('scroll',syncHeader,{passive:true});syncHeader();
const navLinks=[...header.querySelectorAll('nav a[href^="#"]')];
const sectionObserver=new IntersectionObserver(entries=>{for(const entry of entries){if(!entry.isIntersecting)continue;navLinks.forEach(link=>{if(link.hash===`#${entry.target.id}`)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});}},{rootMargin:'-15% 0px -55% 0px'});
document.querySelectorAll('section[id]').forEach(section=>sectionObserver.observe(section));
document.querySelectorAll('.mobile-nav a').forEach(link => link.addEventListener('click', () => {
  document.querySelector('.mobile-nav').open = false;
}));

// Slow, local effects; the native pointer and scrolling stay untouched.
const progressLine = document.createElement('div');
progressLine.className='scroll-progress';progressLine.setAttribute('aria-hidden','true');
document.body.append(progressLine);
let progressFrame=0;
function updatePageProgress(){
  const distance=document.documentElement.scrollHeight-innerHeight;
  progressLine.style.setProperty('--page-progress',distance>0?Math.min(1,scrollY/distance):0);
  progressFrame=0;
}
window.addEventListener('scroll',()=>{if(!progressFrame)progressFrame=requestAnimationFrame(updatePageProgress);},{passive:true});
window.addEventListener('resize',updatePageProgress);updatePageProgress();

document.querySelectorAll('.track,.fees article').forEach(card=>{
  card.addEventListener('pointermove',event=>{
    if(motionPaused||event.pointerType!=='mouse')return;
    const r=card.getBoundingClientRect(),x=event.clientX-r.left,y=event.clientY-r.top;
    card.style.setProperty('--spot-x',`${x}px`);card.style.setProperty('--spot-y',`${y}px`);
    card.style.setProperty('--card-x',`${(.5-y/r.height)*5}deg`);card.style.setProperty('--card-y',`${(x/r.width-.5)*6}deg`);
  });
  card.addEventListener('pointerleave',()=>{card.style.setProperty('--card-x','0deg');card.style.setProperty('--card-y','0deg');});
});
function updateFormJourney(){
  const required=[...form.elements].filter(field=>field.required&&!field.disabled);
  const complete=required.filter(field=>field.type==='checkbox'?field.checked:field.value.trim()&&field.validity.valid).length;
  const percent=required.length?Math.round(complete/required.length*100):0;
  const meter=document.querySelector('.form-progress');
  meter.style.setProperty('--completion',`${percent}%`);meter.setAttribute('aria-valuenow',String(percent));
  document.querySelector('#form-progress-label').textContent=track.value?`${complete} of ${required.length} required fields`:'Choose your track';
  document.querySelector('#pass-preview').textContent=`Proposed pass ${fields.namedItem('lunch').value==='Yes'?'₹300 + ₹150 lunch interest':'₹300'}`;
}
form.addEventListener('input',updateFormJourney);form.addEventListener('change',updateFormJourney);
document.querySelectorAll('[data-track]').forEach(link=>link.addEventListener('click',updateFormJourney));
window.addEventListener('pageshow',updateFormJourney);updateFormJourney();
