// Booking preview. All seat counts and references are samples. Nothing is sent or stored.
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const form = $('#bf'), book = $('#book'), flow = $('#flow'), state = $('#state'), el = form.elements;
  const SEATS = { school: { Hanamkonda: 18, Karimnagar: 6 }, college: { Hanamkonda: 11, Karimnagar: 0 } };
  const NAME = { school: 'AI Explorers', college: 'Agent Builders' };
  const q = new URLSearchParams(location.search);
  const icon = n => `<svg class="i" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const val = n => (el[n]?.value || '').trim();
  const other = () => val('location') === 'Karimnagar' ? 'Hanamkonda' : 'Karimnagar';
  let step = 1;

  function sync() {
    const t = val('track');
    $$('[data-only]').forEach(g => {
      const on = g.dataset.only === (t || 'school'); g.hidden = !on;
      $$('input,select', g).forEach(f => { f.disabled = !on; });
    });
    $('[data-inst]').textContent = t === 'college' ? 'College name' : 'School name';
    $$('input[name=location]').forEach(r => {
      const n = t ? SEATS[t][r.value] : null;
      $('[data-seats]', r.closest('.opt')).textContent = n === null ? 'Choose a workshop to see places' : n ? `${n} places left (sample)` : 'Full (sample)';
    });
    const out = { track: NAME[t] || 'Not chosen yet', location: val('location') || 'Not chosen yet', lunch: { Yes: '₹150', No: 'No lunch' }[val('lunch')] || 'Not chosen yet', total: val('lunch') === 'Yes' ? '₹450' : '₹300' };
    for (const k in out) $(`[data-s="${k}"]`).textContent = out[k];
    const src = `img/${{ school: 'explorers', college: 'builders' }[t] || 'hero'}-800.webp`;
    if ($('#stub-img').getAttribute('src') !== src) $('#stub-img').src = src;
  }

  const RULES = {
    track: 'Choose a workshop.', location: 'Choose a city.', name: 'Enter your full name.',
    institution: () => `Enter your ${val('track') === 'college' ? 'college' : 'school'} name.`, grade: 'Select your grade.', year: 'Enter your course and year, such as B.Tech, 2nd year.',
    team: 'Choose solo, duo or team.', laptop: 'Choose yes, no or not sure yet.', lunch: 'Choose whether you want lunch.',
    guardian: 'Tick to confirm you have permission.', privacy: 'Tick to agree, so the organisers can contact you.',
  };
  const STEPS = { 1: ['track', 'location'], 2: ['name', 'institution', 'phone', 'email', 'grade', 'year', 'team', 'laptop', 'lunch'], 3: ['guardian', 'privacy'] };
  const first = n => el[n] instanceof RadioNodeList ? el[n][0] : el[n];
  function problem(n) {
    const f = first(n); if (f.disabled) return '';
    if (n === 'phone') { const p = val(n), d = p.replace(/\D/g, ''); return /^\+?[\d().\s-]+$/.test(p) && d.length >= 7 && d.length <= 15 ? '' : 'Enter a WhatsApp number with 7 to 15 digits. You can include a country code.'; }
    if (n === 'email') return f.validity.typeMismatch ? 'Enter an email address like name@example.com, or leave it empty.' : '';
    const empty = f.type === 'checkbox' ? !f.checked : !val(n);
    return empty ? (typeof RULES[n] === 'function' ? RULES[n]() : RULES[n]) : '';
  }
  function mark(n, msg) {
    const e = $('#e-' + n), f = first(n), set = f.closest('fieldset'), t = f.type === 'radio' ? set : f;
    e.hidden = !msg; $('span', e).textContent = msg;
    if (f.type === 'radio') set.classList.toggle('bad', !!msg); else f.setAttribute('aria-invalid', String(!!msg));
    const ids = [$('#h-' + n) && 'h-' + n, msg && 'e-' + n].filter(Boolean).join(' ');
    ids ? t.setAttribute('aria-describedby', ids) : t.removeAttribute('aria-describedby');
  }
  function check(s) {
    const bad = STEPS[s].filter(n => { const m = problem(n); mark(n, m); return m; });
    const msg = $(`[data-step="${s}"] [data-msg]`); if (msg) msg.textContent = bad.length ? `${bad.length} ${bad.length > 1 ? 'answers need' : 'answer needs'} your attention.` : '';
    if (bad.length) first(bad[0]).focus();
    return !bad.length;
  }

  function show(s, { push = true, focus = true } = {}) {
    step = s; state.hidden = true; flow.hidden = false; book.classList.remove('done', 'solo'); book.classList.toggle('check', s === 3); $('#bt').hidden = false;
    $$('.step').forEach(d => { d.hidden = +d.dataset.step !== s; });
    $$('.prog li').forEach((l, i) => { l.className = i + 1 < s ? 'past' : ''; i + 1 === s ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'); });
    sync(); if (s === 3) review();
    if (push) history.pushState({ s }, '');
    if (focus) { scrollTo(0, 0); $(`[data-step="${s}"] h2`).focus({ preventScroll: true }); }
  }
  function review() {
    const plan = [['Workshop', NAME[val('track')]], ['City', val('location')], ['Date', 'July 2027, to be announced']], rows = [['Name', val('name')], ['WhatsApp', val('phone')], ['Email', val('email') || 'Not given'], [val('track') === 'college' ? 'College' : 'School', val('institution')]];
    if (val('track') === 'college') rows.push(['Course and year', val('year')], ['Taking part', val('team')], ['Laptop', val('laptop')]); else rows.push(['Grade', val('grade')]);
    plan.push(['Lunch', val('lunch') === 'Yes' ? 'Yes, ₹150 proposed' : 'No lunch']);
    $('#rtotal').textContent = val('lunch') === 'Yes' ? '₹450' : '₹300';
    const box = (t, s, r) => `<div class="box"><div class="bh"><h3>${t}</h3><button class="link" type="button" data-go="${s}" aria-label="Change ${t.toLowerCase()}">Change</button></div><dl>${r.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v || '')}</dd></div>`).join('')}</dl></div>`;
    $('#rev').innerHTML = box('Your workshop', 1, plan) + box('Your details', 2, rows);
  }

  function screen(kind, html, cls = 'solo') {
    flow.hidden = true; state.hidden = false; state.dataset.kind = kind; state.innerHTML = html;
    book.classList.remove('done', 'solo', 'check'); if (cls) book.classList.add(cls); $('#bt').hidden = true;
    scrollTo(0, 0); $('h1,h2', state)?.focus({ preventScroll: true });
  }
  const loading = () => screen('loading', `<div role="status"><span class="big">${icon('spinner-gap').replace('class="i"', 'class="i spin"')}</span><h1 tabindex="-1">Booking your place</h1><p class="lead" style="margin-top:20px">Checking ${NAME[val('track')]} in ${val('location')}. Keep this page open.</p></div>`);
  function full() {
    const o = other(), n = SEATS[val('track')][o];
    screen('full', `<span class="big">${icon('users-three')}</span><h1 tabindex="-1">${val('location')} is full</h1><p class="lead" style="margin-top:20px">Every sample place for ${NAME[val('track')]} in ${val('location')} is taken. ${o} still has ${n} places. Your other answers are kept.</p><div class="acts"><button class="btn" type="button" data-do="switch">Book ${o} instead</button><button class="btn line" type="button" data-do="start">Change workshop or city</button></div>`);
  }
  const failed = () => screen('failed', `<span class="big">${icon('warning-circle')}</span><h1 tabindex="-1">Your place was not booked</h1><p class="lead" style="margin-top:20px">The booking did not go through. Nothing was saved and no payment was taken. Your answers are still here, so you can try again.</p><div class="acts"><button class="btn" type="button" data-do="retry">Try again</button><button class="btn line" type="button" data-do="review">Back to review</button></div><p class="note">${icon('envelope-simple')}<span>Still not working? <a href="mailto:ravindarraodevarneni@gmail.com">Email the organisers</a> and they can help.</span></p>`);
  function done() {
    const who = val('track') === 'school' ? val('grade').split(' /')[0] : val('team');
    screen('done', `<h1 tabindex="-1">Your place is booked</h1><p class="lead" style="margin-top:18px">This is a sample pass, so no real place is held. The organisers would message you on WhatsApp when the date and venue are announced.</p>
<div class="pass"><div class="a"><img src="logo/bee-society-mono.svg" alt="Bee Society, by TRNT BEE"><p class="nm">${esc(val('name'))}</p><h3>${NAME[val('track')]}</h3><dl><div><dt>City</dt><dd>${val('location')}</dd></div><div><dt>Date</dt><dd>July 2027, to be announced</dd></div><div><dt>Entry</dt><dd>${esc(who)}</dd></div><div><dt>Lunch</dt><dd>${val('lunch') === 'Yes' ? 'Requested' : 'No lunch'}</dd></div></dl></div><div class="b"><img src="logo/mark-mono.svg" alt=""><div><p>Sample reference</p><strong>SAMPLE-001</strong></div></div></div>
<div class="acts"><button class="btn" type="button" data-do="print">${icon('printer')}Print your pass</button><a class="link" href="visit.html">See what to bring${icon('arrow-right')}</a></div>
<p class="note">${icon('ticket')}<span>${val('lunch') === 'Yes' ? '₹450' : '₹300'} is the proposed total. No payment was taken. The payment method is still to be decided.</span></p>`, 'done');
  }
  function submit() {
    loading();
    setTimeout(() => { if ($('#fail').checked) return failed(); done(); history.replaceState({ s: 'done' }, ''); }, 1400);
  }

  form.addEventListener('submit', e => {
    e.preventDefault(); if (!check(step)) return;
    if (step === 1 && !SEATS[val('track')][val('location')]) return full();
    step < 3 ? show(step + 1) : submit();
  });
  form.addEventListener('change', e => {
    if (e.target.name === 'track') { // never carry the other workshop's answers
      const clear = e.target.value === 'school' ? ['year', 'team', 'laptop'] : ['grade', 'guardian'];
      clear.forEach(n => { const f = el[n]; if (f instanceof RadioNodeList) f.forEach(r => { r.checked = false; }); else if (f.type === 'checkbox') f.checked = false; else f.value = ''; });
    }
    sync();
  });
  for (const ev of ['input', 'change']) form.addEventListener(ev, e => { const n = e.target.name; if (n && $('#e-' + n) && !$('#e-' + n).hidden) mark(n, problem(n)); });
  $$('[data-back]').forEach(b => b.addEventListener('click', () => show(step - 1)));
  $('#rev').addEventListener('click', e => { const g = e.target.closest('[data-go]'); if (g) show(+g.dataset.go); });
  state.addEventListener('click', e => {
    const a = e.target.closest('[data-do]')?.dataset.do; if (!a) return;
    if (a === 'switch') { const o = other(); el.location.value = o; sync(); show(2); }
    if (a === 'start') show(1);
    if (a === 'retry') { $('#fail').checked = false; submit(); }
    if (a === 'review') show(3);
    if (a === 'print') print();
  });
  addEventListener('popstate', e => show([1, 2, 3].includes(e.state?.s) ? e.state.s : 1, { push: false }));

  // Entry: links from the workshop pages, then the sample states the review page asks for.
  form.reset();
  if (NAME[q.get('workshop')]) el.track.value = q.get('workshop');
  if (SEATS.school[q.get('city')] !== undefined) el.location.value = q.get('city');
  if (q.get('lunch') === 'Yes') el.lunch.value = 'Yes';
  const demo = q.get('state');
  if (demo) {
    const t = q.get('workshop') === 'college' ? 'college' : 'school';
    el.track.value = t; el.location.value = 'Hanamkonda'; el.lunch.value = 'Yes'; sync();
    if (demo !== 'errors') { Object.entries({ name: 'Sample Student', institution: t === 'school' ? 'Sample High School' : 'Sample College', phone: '00000 00000', email: 'student@example.com', grade: 'Grade 9', year: 'B.Tech, 2nd year', team: 'Duo', laptop: 'Yes' }).forEach(([k, v]) => { if (!first(k).disabled) el[k].value = v; }); }
  }
  history.replaceState({ s: 1 }, '');
  const go = { details: () => show(2, { push: false }), review: () => show(3, { push: false }), errors: () => { el.lunch.forEach(r => { r.checked = false; }); show(2, { push: false }); check(2); scrollTo(0, 0); }, full: () => { el.track.value = 'college'; el.location.value = 'Karimnagar'; sync(); full(); }, failed, loading, done }[demo];
  go ? go() : show(1, { push: false, focus: false });
})();
