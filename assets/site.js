/* Progressive enhancement. All interactions are local to the browser. */
'use strict';
(() => {
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  document.documentElement.classList.add('js');
  const menu = $('.menu-toggle');
  const navigation = $('#navigation');
  const mobile = window.matchMedia('(max-width: 850px)');
  if (menu && navigation) {
    menu.hidden = false;
    const setMenu = (open, focus = false) => {
      navigation.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', String(open));
      if (focus) menu.focus();
    };
    const syncMenu = () => { menu.hidden = !mobile.matches; setMenu(false); };
    syncMenu();
    mobile.addEventListener('change', syncMenu);
    menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
    navigation.addEventListener('click', event => { if (event.target.closest('a') && mobile.matches) setMenu(false); });
    document.addEventListener('keydown', event => { if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') setMenu(false, true); });
  }
  $$('[data-copy]').forEach(button => button.addEventListener('click', async () => {
    const value = button.dataset.copy;
    const status = $('[data-copy-status]', button.closest('.identifier'));
    try {
      if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(value);
      else {
        const field = document.createElement('textarea');
        field.value = value; field.readOnly = true; field.style.position = 'fixed'; field.style.opacity = '0';
        document.body.append(field); field.select();
        let copied = false;
        try { copied = document.execCommand('copy'); } finally { field.remove(); button.focus(); }
        if (!copied) throw new Error('Clipboard unavailable');
      }
      status.textContent = `${value} copied to clipboard.`;
    } catch { status.textContent = `Could not access the clipboard. Select and copy ${value} manually.`; }
  }));
  $$('[data-print]').forEach(button => button.addEventListener('click', () => window.print()));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
  const logo = $('.logo-plate');
  if (logo) {
    logo.disabled = false;
    const replay = () => { logo.classList.remove('replay'); if (reduce.matches) return; void logo.offsetWidth; logo.classList.add('replay'); };
    logo.addEventListener('click', replay); replay();
  }
  const errorSkip = $('#error-skip');
  if (errorSkip) errorSkip.addEventListener('click', event => { event.preventDefault(); $('#main').focus(); });
  const tabs = $$('[data-tab]').sort((a,b) => Number(a.dataset.tab) - Number(b.dataset.tab));
  const modes = $$('[data-mode]');
  if (!tabs.length) return;
  const tablist = $('.tabs');
  tablist.setAttribute('role', 'tablist');
  tablist.hidden = false;
  const states = modes.map(() => ({stage: 0, approved: false}));
  const originalCases = $('tbody', modes[0]).innerHTML;
  const originalDraft = $('#draft').value;
  let active = 3;
  const stepNames = ['Input', 'System', 'Human review', 'Handoff'];
  const announce = (mode, message) => { $('.demo-status', mode).textContent = message; };
  function render(i) {
    const mode = modes[i], state = states[i];
    const current = state.stage;
    $$('[data-step]', mode).forEach((step, j) => {
      // Approval controls govern delivery regardless of motion preference.
      step.hidden = j > current;
      const content = $('.step-content', step);
      if (j === 3) {
        content.hidden = !state.approved;
        const pending = $('.handoff-pending', step);
        if (pending) { pending.hidden = state.approved; pending.textContent = 'Handoff appears after approval.'; }
      }
      if (j === 1) $$('button,select,input', step).forEach(control => { control.disabled = current < 1; });
      if (j === 2) $$('button,textarea', step).forEach(control => { control.disabled = current < 2 || state.approved; });
    });
    $$('[data-track]', mode).forEach((item, j) => {
      if (j === current) item.setAttribute('aria-current', 'step'); else item.removeAttribute('aria-current');
      item.dataset.complete = String(j < current);
    });
    const next = $('[data-next]', mode);
    next.disabled = current >= 2;
    next.textContent = current === 0 ? 'Run example' : current === 1 ? 'Review output' : current === 2 ? 'Awaiting human review' : 'Example complete';
    if (current < 2) next.setAttribute('aria-label', current === 0 ? 'Run example' : 'Review output'); else next.removeAttribute('aria-label');
  }
  function activate(i, focus = false) {
    active = i;
    tabs.forEach((tab, j) => { tab.setAttribute('aria-selected', String(j === i)); tab.tabIndex = j === i ? 0 : -1; });
    modes.forEach((mode, j) => { mode.hidden = j !== i; });
    render(i);
    if (focus) tabs[i].focus();
  }
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab'); tab.setAttribute('aria-controls', modes[i].id);
    modes[i].setAttribute('role', 'tabpanel'); modes[i].setAttribute('aria-labelledby', tab.id); modes[i].tabIndex = 0;
    tab.addEventListener('click', () => activate(i));
    tab.addEventListener('keydown', event => {
      const order = $$('[data-tab]').map(t => Number(t.dataset.tab));
      const pos = order.indexOf(i);
      const map = {ArrowRight: order[(pos + 1) % order.length], ArrowLeft: order[(pos + order.length - 1) % order.length], Home: order[0], End: order[order.length - 1]};
      if (Object.prototype.hasOwnProperty.call(map, event.key)) { event.preventDefault(); activate(map[event.key], true); }
    });
  });
  $$('[data-open-mode]').forEach(link => link.addEventListener('click', () => activate(Number(link.dataset.openMode), true)));
  modes.forEach((mode, i) => {
    $$('[data-js]', mode).forEach(element => { element.hidden = false; });
    $$('.static-only', mode).forEach(element => { element.hidden = true; });
    const last = $('[data-step="3"]', mode);
    const pending = document.createElement('p'); pending.className = 'handoff-pending small'; pending.textContent = 'Handoff appears after approval.'; last.insertBefore(pending, $('.step-content', last));
    $('[data-next]', mode).addEventListener('click', () => {
      if (states[i].stage >= 2) return;
      states[i].stage = 2; render(i); announce(mode, `${stepNames[states[i].stage]} step is ready.`);
      if (states[i].stage === 2) $('[data-approve]', mode).focus();
    });
    $('[data-approve]', mode).addEventListener('click', () => {
      if (states[i].stage !== 2) return;
      states[i] = {stage: 3, approved: true};
      if (i === 1) $('.approved-draft', mode).textContent = $('#draft').value;
      render(i); announce(mode, 'Approved by a person. The illustrative handoff is ready.'); $('[data-reset]', mode).focus();
    });
    $('[data-change]', mode).addEventListener('click', () => {
      states[i] = {stage: 1, approved: false}; render(i); announce(mode, 'Change requested. Check the system output and select Review output when ready.'); $('[data-next]', mode).focus();
    });
    $('[data-reset]', mode).addEventListener('click', () => {
      states[i] = {stage: 0, approved: false};
      if (i === 0) { $('tbody', mode).innerHTML = originalCases; setCaseView('desktop'); }
      if (i === 1) { $('#draft').value = originalDraft; $('.approved-draft', mode).textContent = ''; }
      if (i === 3) clearSource();
      if (i === 4) { $$('input[type=radio]', mode).forEach(input => { input.checked = false; }); $('.quiz-status', mode).textContent = ''; }
      render(i); announce(mode, 'Example reset to input.'); $('[data-next]', mode).focus();
    });
  });
  function setCaseView(view) {
    $('.case-frame').classList.toggle('phone', view === 'phone');
    $$('[data-view]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.view === view)));
  }
  $$('[data-view]').forEach(button => button.addEventListener('click', () => setCaseView(button.dataset.view)));
  $('[data-add-case]').addEventListener('click', () => {
    const tbody = $('tbody', modes[0]);
    const id = `C-${1041 + tbody.rows.length}`;
    const row = document.createElement('tr');
    [['Case', id], ['Requester', 'Sample Requester'], ['Type', 'Records'], ['Status', '']].forEach(([label, value]) => {
      const cell = document.createElement('td'); cell.dataset.label = label; cell.textContent = value; row.append(cell);
    });
    const select = document.createElement('select'); select.setAttribute('aria-label', `Status for ${id}`);
    ['Open', 'In review', 'Closed'].forEach(value => select.add(new Option(value, value)));
    row.lastElementChild.append(select); tbody.append(row); announce(modes[0], `Sample case ${id} added.`); select.focus();
  });
  const findings = $$('[data-source]', modes[3]);
  function clearSource() {
    $$('.source-selected', modes[3]).forEach(node => { node.classList.remove('source-selected'); delete node.dataset.marker; const marker = $('.finding-marker', node); if (marker) marker.remove(); });
    findings.forEach(button => button.setAttribute('aria-pressed', 'false'));
    $('.source-status', modes[3]).textContent = '';
  }
  findings.forEach((button, index) => button.addEventListener('click', () => {
    clearSource();
    const source = document.getElementById(button.dataset.source);
    source.classList.add('source-selected'); source.dataset.marker = `Finding ${index + 1}`;
    const marker = document.createElement('span'); marker.className = 'finding-marker'; marker.textContent = `Finding ${index + 1}`;
    const sourceText = source.textContent.trim(); source.prepend(marker);
    button.setAttribute('aria-pressed', 'true');
    $('.source-status', modes[3]).textContent = `Finding ${index + 1} of ${findings.length} highlighted: Line ${source.dataset.line}, ${sourceText}`;
    { const box = source.getBoundingClientRect(); const outside = box.top < 80 || box.bottom > window.innerHeight - 24; if (outside || window.matchMedia('(max-width: 1100px)').matches) source.scrollIntoView({block: 'center', behavior: reduce.matches ? 'auto' : 'smooth'}); }
  }));
  const heroRun = $('[data-hero-run]');
  if (heroRun) heroRun.addEventListener('click', event => {
    event.preventDefault(); clearSource(); states[3] = {stage: 2, approved: false}; activate(3);
    announce(modes[3], 'Document packet reviewed. Three findings are ready for human review.');
    const heading = $('#workbench-title');
    const target = mobile.matches ? $('[data-step="1"]', modes[3]) : heading;
    if (target !== heading) target.tabIndex = -1;
    target.focus({preventScroll: true});
    target.scrollIntoView({block: 'start', behavior: reduce.matches ? 'auto' : 'smooth'});
  });
  $$('input[name=practice]').forEach(radio => radio.addEventListener('change', () => {
    $('.quiz-status', modes[4]).textContent = radio.value === '1' ? 'Correct. The request is de-identified and the task is limited to a checklist.' : 'Try again. Follow the approved-tool, privacy and human-review rules.';
  }));
  reduce.addEventListener('change', () => render(active));
  activate(3);
})();
