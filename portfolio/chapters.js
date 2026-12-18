import { compact } from '../hero/render-profile.js';

// Retain the original interactive nodes. Moving them keeps the running demos,
// gallery filters, journal, product URLs and character controls wired up.
export function buildChapters(track, stage, undo) {
  const $ = (selector) => document.querySelector(selector);
  const { research, solutions } = window.TB;
  const esc = window.TBX.esc;
  const steps = [];
  let cursor = 0;
  const highlights = [];
  const divisions = [...document.querySelectorAll('#divisions .d-name')].map((el) => el.textContent);
  divisions.push('Contact');
  const pad = (n) => String(n).padStart(2, '0');

  function move(node, target) {
    const placeholder = document.createComment('portfolio');
    node.replaceWith(placeholder);
    target.append(node);
    undo.push(() => placeholder.replaceWith(node));
  }
  function anchor(id, offset) {
    const source = $('#' + id);
    const mark = document.createElement('div');
    mark.className = 'ps-anchor';
    mark.style.top = offset * 100 + 'svh';
    source?.removeAttribute('id');
    source?.classList.add('ps-source');
    mark.id = id;
    track.append(mark);
    undo.push(() => {
      mark.remove();
      if (source) {
        source.id = id;
        source.classList.remove('ps-source');
      }
    });
  }
  function dialog(name) {
    const box = document.createElement('dialog');
    box.className = 'ps-dialog';
    box.setAttribute('aria-label', name);
    box.setAttribute('data-lenis-prevent', '');
    box.innerHTML = '<button class="ps-close" aria-label="Close">×</button>';
    box.firstChild.onclick = () => box.close();
    box.addEventListener('click', (event) => {
      if (event.target !== box) return;
      const rect = box.getBoundingClientRect();
      if (
        event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom
      )
        box.close();
    });
    document.body.append(box);
    undo.push(() => {
      box.close();
      box.remove();
    });
    return box;
  }

  function add(view, cover, headline, kind, length = cover ? 1.53 : 1.12, stop = cover ? 0.19 : 0.495) {
    const chapter = highlights.at(-1);
    const step = {
      chapter,
      view,
      cover,
      headline,
      kind,
      start: cursor,
      title: steps.at(-1)?.cover ? steps.at(-1) : null,
      // Begin lifting the next object once its predecessor has cleared the screen.
      lead:
        !steps.length || kind === 'flight' || kind === 'signature' ? 0 : steps.at(-1).cover ? 0.052 : 0.119,
      length,
      stop: cursor + length * stop,
    };
    stage.append(view);
    steps.push(step);
    cursor += length;
    return step;
  }
  function section(id, headline) {
    const code = pad(highlights.length + 1);
    const label = divisions[highlights.length];
    highlights.push({ code, label, id });
    const view = document.createElement('div');
    view.className = 'ps-heading';
    view.innerHTML = '<p>' + code + ' &nbsp; / &nbsp; ' + esc(label) + '</p><h2>' + esc(headline) + '</h2>';
    const step = add(view, true, headline, 'cover');
    highlights.at(-1).start = step.stop;
    anchor(id, step.stop);
  }
  function project(kind, tag, title, lead, body) {
    const view = document.createElement('article');
    view.className = 'ps-project ps-' + kind;
    view.innerHTML =
      '<div class="ps-copy"><div class="ps-tag"></div><h3></h3><p class="ps-intro"></p><p class="ps-desc"></p><div class="ps-actions"></div></div><div class="ps-card"></div>';
    const copy = view.firstChild,
      card = view.lastChild;
    copy.querySelector('.ps-tag').textContent = tag;
    copy.querySelector('h3').textContent = title;
    copy.querySelector('.ps-intro').textContent = lead;
    copy.querySelector('.ps-desc').textContent = body;
    const step = add(view, false, title, kind);
    const actions = copy.lastChild;
    function link(text, destination, blank = false) {
      const a = document.createElement('a');
      a.className = 'ps-more';
      a.textContent = text + ' ↗';
      a.href = destination;
      if (blank) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      actions.append(a);
    }
    return { step, view, copy, card, actions, link };
  }

  // Short screens keep the live demo and primary actions in view. Reuse
  // the existing text for a single, lazily created details sheet.
  let details;
  function detailButton(copy, label) {
    const more = document.createElement('button');
    more.className = 'ps-details';
    more.textContent = label + ' ↗';
    more.setAttribute('aria-haspopup', 'dialog');
    more.onclick = () => {
      if (!details) {
        details = dialog(label);
        details.classList.add('ps-detail-dialog');
        details.append(document.createElement('div'));
      }
      details.setAttribute('aria-label', label);
      const text = copy.querySelectorAll('h3,.ps-intro,.ps-desc,.facts,.pillars');
      details.lastChild.replaceChildren(...Array.from(text, (el) => el.cloneNode(true)));
      details.showModal();
      details.scrollTop = 0;
    };
    return more;
  }

  const ip = dialog('Patents and papers');
  move($('.ip'), ip);
  const gallery = dialog('Project gallery');
  gallery.classList.add('ps-gallery', 'light');
  move($('.cat-head'), gallery);
  move($('#exhibition'), gallery);
  section('technologies', 'Research');
  const panels = [...document.querySelectorAll('.rnd-panel')];
  research.forEach((r, i) => {
    const name = r.id === 'sih' ? 'Dam breach' : r.label.split(' · ')[0];
    const { copy, card, actions } = project(
      'research',
      'Research  /  ' + pad(i + 1) + '    ·    ' + r.status,
      name,
      r.title,
      r.body,
    );
    if (r.id === 'sih') copy.querySelector('.ps-tag').textContent = r.label;
    const facts = panels[i].querySelector('.facts');
    move(facts, copy);
    copy.append(detailButton(copy, 'Project details'));
    move(panels[i].querySelector('.rnd-viz'), card);
  });
  section('solutions', 'Work');
  for (const work of solutions.filter((p) => p.featured)) {
    const { view, card, link } = project(
      'work',
      work.kicker + '    /    ' + work.year,
      work.title,
      '',
      work.desc,
    );
    view.classList.add('ps-' + work.id);
    move($('.fcard-' + work.id + ' .fcard-media'), card);
    if (work.url) link('Visit site', work.url, true);
    else {
      const status = document.createElement('span');
      status.className = 'ps-status';
      status.textContent = work.status === 'dev' ? 'In development' : 'Demo coming soon';
      view.querySelector('.ps-actions').append(status);
    }
  }
  section('merch', 'Merchandise');
  window.STORE.products.slice(0, 2).forEach((item, i) => {
    const { card, link } = project(
      'merch',
      'BEE Collection 01    /    ' + pad(i + 1),
      item.color,
      item.name.split(' — ')[0],
      item.desc,
    );
    const a = document.createElement('a');
    a.href = 'store/product.html?id=' + encodeURIComponent(item.id);
    a.setAttribute('aria-label', 'View ' + item.name);
    for (const src of [item.images[1], item.images[0]]) {
      const img = new Image();
      img.src = src;
      img.alt = item.name;
      img.loading = 'lazy';
      a.append(img);
    }
    card.append(a);
    link(item.status === 'coming-soon' ? 'Preview tee' : 'View tee', a.href);
    link('Visit the store', 'store/index.html');
  });
  section('society', 'Bee Society');
  const society = project(
    'community',
    'Student community',
    'Bee Society',
    '',
    $('.society-grid > p').textContent,
  );
  move($('.pillars'), society.copy);
  society.copy.append(detailButton(society.copy, 'About the community'));
  move($('.join'), society.copy);
  const video = $('.society-media video');
  const autoplay = video.autoplay;
  video.autoplay = false;
  video.pause();
  undo.push(() => {
    video.autoplay = autoplay;
    if (autoplay) video.play().catch(() => {});
  });
  move(video, society.card);
  const journal = project('journal', 'Studio journal', 'Our journey', '', '');
  anchor('journey', journal.step.stop);
  move($('.log-choices'), journal.copy);
  move($('.studio-log figure'), journal.card);
  // The direct address is a pause between the exhibits and the trip out.
  const mail = document.createElement('section');
  mail.className = 'ps-mail';
  mail.innerHTML =
    '<div><p class="ps-tag">05 &nbsp; / &nbsp; Contact</p><h2>Got a project,<br>or want to join?</h2></div>';
  move($('.mail-big'), mail.firstChild);
  const contact = { code: '05', label: 'Contact', id: 'contact' };
  highlights.push(contact);
  const note = add(mail, false, 'Contact', 'mail', 1.06);
  contact.start = note.stop;
  anchor('contact', note.stop);

  const accounts = [...document.querySelectorAll('.socials a')].map((a) => ({
    name: a.getAttribute('aria-label'),
    href: a.href,
  }));
  accounts.splice(2, 0, { name: 'LinkedIn', href: 'https://www.linkedin.com/in/varshith-rao' });
  const links = document.createElement('nav');
  links.className = 'ps-links';
  links.setAttribute('aria-label', 'Social profiles');
  links.innerHTML = `
    <button data-dir="-1" aria-label="Previous profile" class="ps-side">←</button>
    <div class="ps-profiles">
      <button data-dir="-1"></button>
      <a rel="noopener" aria-live="polite"></a>
      <button data-dir="1"></button>
    </div>
    <button data-dir="1" aria-label="Next profile" class="ps-side">→</button>`;
  // Give a flick room to coast while the social links are on screen.
  const flight = add(links, false, 'Connect', 'flight', compact ? 1.74 : 1.05, compact ? 0.79 : 0.978);
  anchor('connect', flight.stop);

  // Keep the inline footer intact for the non-WebGL layout.
  const footer = $('footer.footer');
  const end = document.createComment('original footer');
  footer.replaceWith(end);
  undo.push(() => {
    footer.classList.remove('ps-visible');
    footer.removeAttribute('aria-label');
    footer.inert = false;
    end.replaceWith(footer);
  });
  footer.setAttribute('aria-label', 'TRNT BEE');
  add(footer, false, 'TRNT BEE', 'signature', compact ? 0.3 : 0.065, 1);
  const total = cursor;
  anchor('wordmark', total);
  track.style.height = 'calc(' + total * 100 + 'svh + var(--stage-height))';
  return { steps, highlights, ip, gallery, total, accounts, links, footer };
}
