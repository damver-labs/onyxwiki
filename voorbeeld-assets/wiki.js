// wiki.js - zoeken, filteren, kopiëren, inhoudsopgave, vinkjes en bewerken op /voorbeeld.
// Gebruikt de bestaande API van de wiki (/api/pages...), dus wijzigingen zijn echt.
(function () {
  const W = window.WIKI || {};
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COPY = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/></svg>';

  // Dialogen sluiten met elke knop met data-close.
  $$('dialog').forEach((d) => {
    $$('[data-close]', d).forEach((b) => b.addEventListener('click', () => d.close()));
    d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  });

  /* ---------- kopiëren ---------- */
  async function copy(btn, text) {
    try { await navigator.clipboard.writeText(text); } catch {
      const r = document.createRange(); r.selectNodeContents(btn.previousElementSibling || btn); getSelection().removeAllRanges(); getSelection().addRange(r);
      return;
    }
    btn.classList.add('done'); btn.setAttribute('aria-label', 'Gekopieerd');
    setTimeout(() => { btn.classList.remove('done'); btn.setAttribute('aria-label', 'Kopiëren'); }, 1400);
  }
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-copy]');
    if (b) copy(b, b.dataset.copy);
  });

  /* ---------- tekst: tabellen in een eigen scroll, kopieerknop op code, diagrammen ---------- */
  function enhance(root) {
    if (!root) return;
    $$('table', root).forEach((t) => {
      if (t.parentElement.classList.contains('table-wrap')) return;
      const w = document.createElement('div'); w.className = 'table-wrap'; t.replaceWith(w); w.appendChild(t);
    });
    $$('pre > code', root).forEach((code) => {
      if (code.classList.contains('language-mermaid')) {
        const pre = document.createElement('pre'); pre.className = 'mermaid'; pre.textContent = code.textContent; code.parentElement.replaceWith(pre); return;
      }
      const pre = code.parentElement;
      if ($('.copy', pre)) return;
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'copy'; b.setAttribute('aria-label', 'Code kopiëren'); b.innerHTML = COPY;
      b.addEventListener('click', () => copy(b, code.textContent));
      pre.appendChild(b);
    });
    // Externe links in een nieuw tabblad.
    $$('a[href^="http"]', root).forEach((a) => { if (a.host !== location.host) { a.target = '_blank'; a.rel = 'noopener noreferrer'; } });
    if (window.mermaid && $('pre.mermaid', root)) {
      try { mermaid.run({ nodes: $$('pre.mermaid:not([data-processed])', root) }); } catch {}
    }
  }
  if (window.mermaid) {
    const css = getComputedStyle(document.documentElement);
    mermaid.initialize({
      startOnLoad: false, theme: 'base',
      themeVariables: {
        darkMode: true, fontFamily: '"Public Sans", system-ui, sans-serif', fontSize: '13px',
        background: '#131217', primaryColor: '#212023', primaryTextColor: '#ffffff', primaryBorderColor: '#3a3a3e',
        lineColor: '#8a8c92', secondaryColor: '#1c1b1f', tertiaryColor: '#171719', clusterBkg: '#171719', clusterBorder: '#3a3a3e',
        edgeLabelBackground: '#131217', nodeTextColor: '#ffffff', titleColor: '#ffffff', textColor: '#e4e4e7',
        mainBkg: '#212023', nodeBorder: css.getPropertyValue('--accent').trim() || '#3a3a3e',
      },
    });
  }
  enhance($('#renderedContent'));

  /* ---------- filters op lijsten (zijbalk en overzicht) ---------- */
  $$('[data-filter]').forEach((input) => {
    const list = $(input.dataset.filter);
    const count = $('[data-count]');
    const empty = $('[data-empty]', list);
    input.addEventListener('input', () => {
      const q = input.value.trim().toLowerCase();
      let n = 0;
      $$('[data-text]', list).forEach((row) => { const hit = !q || row.dataset.text.includes(q); row.hidden = !hit; n += hit; });
      if (count) count.textContent = `${n} ${n === 1 ? 'pagina' : "pagina's"}`;
      if (empty) empty.hidden = n > 0;
    });
    input.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter') return;
      const first = $$('[data-text]', list).find((r) => !r.hidden);
      const a = first && $('a', first);
      if (a) location.href = a.href;
    });
  });

  /* ---------- zoeken (/ of Ctrl+K) ---------- */
  const dlg = $('#searchDlg'), input = $('#searchInput'), results = $('#searchResults');
  let sel = 0, timer = 0, items = [];
  function openSearch() { if (!dlg) return; dlg.showModal(); input.select(); if (!input.value) draw([]); }
  function draw(list, q) {
    items = list; sel = 0; input.removeAttribute('aria-activedescendant');
    if (!q) { results.innerHTML = '<li class="none">Typ minstens twee tekens.</li>'; return; }
    if (!list.length) { results.innerHTML = `<li class="none">Niets gevonden voor "${esc(q)}".</li>`; return; }
    results.innerHTML = list.map((r, i) => `<li><a href="${esc(r.href)}" role="option" aria-selected="${i === 0}" id="r${i}">
      <span class="t"><i style="background:${esc(r.accent)}"></i><span>${esc(r.title)}</span><span class="muted" style="font-weight:400;font-size:12px">${esc(r.tab)}</span></span>
      ${r.snippet ? `<span class="s">${esc(r.snippet)}</span>` : ''}</a></li>`).join('');
  }
  function mark() { $$('a', results).forEach((a, i) => a.setAttribute('aria-selected', String(i === sel))); input.setAttribute('aria-activedescendant', `r${sel}`); $(`#r${sel}`)?.scrollIntoView({ block: 'nearest' }); }
  if (dlg) {
    $$('[data-search]').forEach((b) => b.addEventListener('click', openSearch));
    input.addEventListener('input', () => {
      clearTimeout(timer);
      const q = input.value.trim();
      if (q.length < 2) return draw([]);
      timer = setTimeout(async () => {
        try { draw(await (await fetch(`${W.base}/zoek?q=${encodeURIComponent(q)}`)).json(), q); } catch { results.innerHTML = '<li class="none">Zoeken lukte niet. Probeer het opnieuw.</li>'; }
      }, 120);
    });
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' && items.length) { sel = (sel + 1) % items.length; mark(); e.preventDefault(); }
      if (e.key === 'ArrowUp' && items.length) { sel = (sel - 1 + items.length) % items.length; mark(); e.preventDefault(); }
      if (e.key === 'Enter' && items[sel]) location.href = items[sel].href;
    });
  }
  document.addEventListener('keydown', (e) => {
    const typing = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName) || document.activeElement?.isContentEditable;
    if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(); }
  });

  /* ---------- inhoudsopgave: volgt mee met lezen ---------- */
  const tocLinks = $$('.toc a');
  if (tocLinks.length && 'IntersectionObserver' in window) {
    const byId = new Map(tocLinks.map((a) => [decodeURIComponent(a.hash.slice(1)), a]));
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => (en.isIntersecting ? seen.add(en.target.id) : seen.delete(en.target.id)));
      const first = [...byId.keys()].find((id) => seen.has(id));
      if (first) tocLinks.forEach((a) => a.classList.toggle('on', a === byId.get(first)));
    }, { rootMargin: '0px 0px -70% 0px' });
    byId.forEach((_, id) => { const h = document.getElementById(id); if (h) io.observe(h); });
  }

  /* ---------- vinkjes ---------- */
  const content = $('#renderedContent');
  if (content && W.pageId) {
    $$('input[type="checkbox"][data-idx]', content).forEach((cb) => {
      cb.disabled = false;
      cb.closest('li')?.classList.toggle('done', cb.checked);
      cb.addEventListener('change', async () => {
        const checked = cb.checked;
        cb.disabled = true;
        try {
          const res = await fetch(`/api/pages/${W.pageId}/checkbox`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ index: Number(cb.dataset.idx), checked }) });
          if (!res.ok) throw new Error();
          cb.closest('li')?.classList.toggle('done', checked);
        } catch { cb.checked = !checked; }
        cb.disabled = false;
      });
    });
  }

  /* ---------- bewerken ---------- */
  const editor = $('#editor'), md = $('#mdInput'), preview = $('#mdPreview'), titleIn = $('#titleInput');
  const facts = $('.facts'), actions = $('#viewActions');
  let dirty = false, pt = 0;
  function renderPreview() {
    if (!window.marked || !preview || getComputedStyle(preview).display === 'none') return;
    preview.innerHTML = window.marked.parse(md.value || '');
    enhance(preview);
  }
  function startEdit() {
    content.hidden = true; if (facts) facts.hidden = true; actions.hidden = true; editor.hidden = false;
    renderPreview(); md.focus();
  }
  function stopEdit() {
    if (dirty && !window.confirm('Je wijzigingen zijn nog niet opgeslagen. Toch stoppen?')) return;
    editor.hidden = true; content.hidden = false; if (facts) facts.hidden = false; actions.hidden = false; dirty = false;
  }
  async function save() {
    const btn = $('#saveBtn');
    btn.disabled = true; btn.textContent = 'Opslaan…';
    try {
      const res = await fetch(`/api/pages/${W.pageId}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: titleIn.value.trim() || titleIn.defaultValue, content_md: md.value }) });
      if (!res.ok) throw new Error(String(res.status));
      dirty = false; location.reload();
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Opslaan';
      $('.edit-foot .hint').textContent = `Opslaan lukte niet (${e.message}). Je tekst staat er nog; probeer het opnieuw.`;
    }
  }
  function wrap(before, after = before) {
    const { selectionStart: a, selectionEnd: b, value: v } = md;
    const mid = v.slice(a, b) || 'tekst';
    md.setRangeText(before + mid + after, a, b, 'end');
    md.selectionStart = a + before.length; md.selectionEnd = a + before.length + mid.length;
    md.focus(); md.dispatchEvent(new Event('input'));
  }
  function prefix(p) {
    const { selectionStart: a, selectionEnd: b, value: v } = md;
    const s = v.lastIndexOf('\n', a - 1) + 1;
    let e = v.indexOf('\n', b); if (e < 0) e = v.length;
    md.setRangeText(v.slice(s, e).split('\n').map((l) => (l.startsWith(p) ? l : p + l)).join('\n'), s, e, 'end');
    md.focus(); md.dispatchEvent(new Event('input'));
  }
  function insert(text) { md.setRangeText(text, md.selectionStart, md.selectionEnd, 'end'); md.focus(); md.dispatchEvent(new Event('input')); }
  if (editor && md) {
    $('#editBtn').addEventListener('click', startEdit);
    $('#cancelBtn').addEventListener('click', stopEdit);
    $('#saveBtn').addEventListener('click', save);
    md.addEventListener('input', () => { dirty = true; clearTimeout(pt); pt = setTimeout(renderPreview, 150); });
    titleIn.addEventListener('input', () => { dirty = true; });
    $$('.tb[data-wrap]').forEach((b) => b.addEventListener('click', () => wrap(b.dataset.wrap)));
    $$('.tb[data-block]').forEach((b) => b.addEventListener('click', () => prefix(b.dataset.block)));
    $$('.tb[data-insert]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.insert;
      if (k === 'table') insert('\n| | |\n| --- | --- |\n| | |\n');
      if (k === 'link') wrap('[', '](https://)');
      if (k === 'log') insert(`\n- ${new Date().toLocaleDateString('sv-SE')}: `);
    }));
    document.addEventListener('keydown', (e) => {
      if (editor.hidden) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') { e.preventDefault(); wrap('**'); }
      if (e.key === 'Escape' && !$('dialog[open]')) { e.preventDefault(); stopEdit(); }
    });
    window.addEventListener('beforeunload', (e) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } });
  }

  /* ---------- nieuwe pagina en verwijderen ---------- */
  const newDlg = $('#newDlg');
  $$('[data-new]').forEach((b) => b.addEventListener('click', () => { newDlg.showModal(); $('input', newDlg).value = ''; $('input', newDlg).focus(); }));
  $('#newForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = new FormData(e.target).get('title').trim();
    if (!title) return;
    const res = await fetch('/api/pages', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tabSlug: W.tabSlug, title }) });
    if (res.ok) { const d = await res.json(); location.href = `${W.base}/${d.tabSlug}/${d.pageSlug}#bewerk`; }
  });
  if (location.hash === '#bewerk' && editor) { history.replaceState(null, '', location.pathname); startEdit(); }
  const delDlg = $('#delDlg');
  $('#deleteBtn')?.addEventListener('click', () => delDlg.showModal());
  $('#delGo')?.addEventListener('click', async () => {
    const res = await fetch(`/api/pages/${W.pageId}`, { method: 'DELETE' });
    if (res.ok) location.href = `${W.base}/${(await res.json()).tabSlug}`;
  });

  /* ---------- bevestigen bij formulieren (gebruiker verwijderen) ---------- */
  const cDlg = $('#confirmDlg');
  $$('form[data-confirm]').forEach((f) => f.addEventListener('submit', (e) => {
    if (f.dataset.ok) return;
    e.preventDefault();
    $('#confirmText').textContent = f.dataset.confirm;
    cDlg.showModal();
    $('#confirmGo').onclick = () => { f.dataset.ok = '1'; f.submit(); };
  }));
})();

// ---------- beweging: binnenkomst, de selectielijn en de inhoudsopgave ----------
(function () {
  const $$ = (s) => [...document.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) {
    const blocks = [...$$('.crumbs, .title-row, .facts, .index-wrap, .side section, .set-row, .login form'), ...$$('#renderedContent > *').slice(0, 10)];
    blocks.forEach((el, i) => { el.classList.add('reveal'); el.style.setProperty('--i', i); });
  }
  // De lijn onder de actieve pagina is precies zo breed als de naam.
  const label = document.querySelector('.pages a[aria-current="page"] .label');
  if (label) {
    const a = label.parentElement;
    a.style.setProperty('--lw', Math.min(label.scrollWidth, label.clientWidth) + 'px');
    a.scrollIntoView({ block: 'nearest' });
  }
  // Inhoudsopgave: één lijn die naar de kop glijdt die je nu leest.
  const ol = document.querySelector('.toc ol');
  if (ol) {
    const ind = document.createElement('span'); ind.className = 'ind'; ol.appendChild(ind);
    const move = () => {
      const on = ol.querySelector('a.on');
      if (!on) return;
      ind.style.opacity = 1; ind.style.height = on.offsetHeight + 'px'; ind.style.transform = `translateY(${on.offsetTop}px)`;
    };
    new MutationObserver(move).observe(ol, { subtree: true, attributes: true, attributeFilter: ['class'] });
    const first = ol.querySelector('a'); if (first && !ol.querySelector('a.on')) first.classList.add('on');
    move();
  }
  // Zoekresultaten komen kort na elkaar binnen.
  const res = document.getElementById('searchResults');
  if (res) new MutationObserver(() => [...res.children].forEach((li, i) => li.style.setProperty('--i', i))).observe(res, { childList: true });
})();

// ---------- online-controle: elke 20 s, alleen als het tabblad zichtbaar is ----------
(function () {
  const els = [...document.querySelectorAll('[data-st]')];
  const sum = document.querySelector('[data-st-sum]');
  if (!els.length) return;
  const base = (window.WIKI || {}).base || '/voorbeeld';
  let timer = 0;
  async function load() {
    clearTimeout(timer);
    try {
      const { items } = await (await fetch(`${base}/status`)).json();
      els.forEach((el) => {
        const s = items[el.dataset.st];
        el.classList.toggle('up', !!s && s.up);
        el.classList.toggle('down', !!s && !s.up);
        const t = el.querySelector('.st-t');
        if (t) t.innerHTML = !s ? '–' : s.up ? `Online <span class="ms">${s.ms} ms</span>` : 'Offline';
        if (el.classList.contains('st-dot')) el.title = !s ? '' : s.up ? `Online, ${s.ms} ms` : 'Offline';
      });
      if (sum) {
        const all = Object.entries(items);
        const down = all.filter(([, s]) => !s.up).length;
        sum.textContent = down ? `${down} van ${all.length} offline` : `alle ${all.length} online`;
        sum.classList.toggle('bad', down > 0);
      }
    } catch { if (sum) sum.textContent = 'online-controle lukte niet'; }
    if (!document.hidden) timer = setTimeout(load, 20_000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) load(); });
  load();
})();
