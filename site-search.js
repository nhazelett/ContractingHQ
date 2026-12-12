/* KTHQ site finder. Search terms stay in this page. No search API, tracking or history. */
(function (root) {
  'use strict';
  const normalize = s => String(s || '').normalize('NFKD').toLowerCase()
    .replace(/[\u0300-\u036f]/g,'').replace(/\bset[ -]asides?\b/g,'setaside')
    .replace(/\b(?:exercising|exercised|exercises)\b/g,'exercise')
    .replace(/\bj\s*&\s*as?\b/g,'janda').replace(/\bd\s*&\s*fs?\b/g,'dandf')
    .replace(/\boptions\b/g,'option').replace(/\bmods?\b/g,'modification')
    .replace(/\bmodifications\b/g,'modification').replace(/\bcontracts\b/g,'contract')
    .replace(/\bclauses\b/g,'clause').replace(/\b(?:building|build)\b/g,'builder')
    .replace(/[^a-z0-9]+/g,' ').trim();
  const skip = new Set('a about an and are can do for from help how i in is me my of on or the to what where with'.split(' '));
  const localLink = /^(?!.*\.\.)[a-z0-9][a-z0-9_./-]*(?:\.html|\/)(?:[?#][a-z0-9_.,=&%-]+)?$/i;
  function prepare(records, cases = []) {
    const entries = records.filter(r => localLink.test(r.href)).concat(
      cases.filter(r => /^https:\/\/www\.gao\.gov\/products\/[a-z0-9%.,-]+$/i.test(r.link)).map(r => ({
        kind:'Decision', title:r.caseName || r.title, href:r.link,
        description:[r.bNumberText || r.id, r.displayDate, r.outcomeLabel, 'GAO.gov'].filter(Boolean).join(' · '),
        keywords:['GAO protest', (r.tags || []).join(' '), r.digest, r.officialSynopsis].join(' ')
      }))
    );
    return entries.map(entry => ({
      entry, fields: [entry.title, entry.keywords, entry.description, entry.kind].map(normalize)
    }));
  }
  function search(index, query, kind = '') {
    const phrase = normalize(String(query).slice(0,120));
    const terms = [...new Set(phrase.split(' ').filter(t => t && !skip.has(t)))].slice(0,10);
    if (phrase.length < 2 || !terms.length) return [];
    const scored = [];
    for (const {entry, fields} of index) {
      if (kind && entry.kind !== kind) continue;
      let score = 0;
      for (const t of terms) {
        const at = fields.findIndex(f => (' '+f+' ').includes(' '+t+' '));
        const prefix = at < 0 && t.length >= 2 ? fields.findIndex(f => (' '+f).includes(' '+t)) : -1;
        if (at === -1 && prefix === -1) { score = 0; break; }
        score += at >= 0 ? [80,38,20,8][at] : [36,12,7,3][prefix];
      }
      if (!score) continue;
      const title = fields[0];
      score += title === phrase ? 400 : title.startsWith(phrase+' ') ? 150 : title.includes(phrase) ? 95 : 0;
      if (entry.kind === 'Tool' && title.includes('builder')) score += 8;
      if (entry.kind === 'Training') score += 2;
      // Broad questions should lead to the introductory guidance before narrow use cases.
      if (/^(sole source|single source|janda)$/.test(phrase) &&
          /^far-part(6|12)-/.test(entry.href)) score += 220;
      if (terms.includes('option') && entry.href === 'contract-file-checklist.html') score += 31;
      if (entry.kind === 'Decision' && fields[2].startsWith(phrase)) score += 180;
      scored.push({entry,score});
    }
    return scored.sort((a,b) => b.score-a.score || a.entry.title.localeCompare(b.entry.title)).map(x => x.entry);
  }
  if (typeof module === 'object' && module.exports) module.exports = {prepare,search};
  if (!root.document) return;
  const doc = root.document;
  const host = doc.querySelector('[data-ks-launch],#ks-tools');
  if (!host) return;
  const el = (tag, cls, text) => {
    const node = doc.createElement(tag);
    if (cls) node.className = cls;
    if (text) node.textContent = text;
    return node;
  };
  const button = (label, cls) => {
    const node = el('button',cls,label);
    node.type = 'button';
    return node;
  };
  const base = new URL('.', doc.currentScript.src);
  const version = new URL(doc.currentScript.src).search;
  let data, pending;
  function loadFile(src, key) {
    if (root[key]) return Promise.resolve();
    return new Promise((resolve,reject) => {
      const tag = el('script');
      const timeout = setTimeout(fail,9000);
      function fail() { clearTimeout(timeout); tag.remove(); reject(new Error('Index unavailable')); }
      tag.onerror = fail;
      tag.onload = () => { clearTimeout(timeout); root[key] ? resolve() : fail(); };
      tag.src = new URL(src,base).href;
      doc.head.appendChild(tag);
    });
  }
  function load() {
    if (!pending) {
      pending = loadFile('site-search-index.js'+version,'KTHQ_SEARCH_INDEX').then(() => {
        data = prepare(root.KTHQ_SEARCH_INDEX,root.KTHQ_GAO_DATA?.items);
        loadFile('data/gao-live.js','KTHQ_GAO_DATA').then(() => {
          if (!host.isConnected) return;
          data = prepare(root.KTHQ_SEARCH_INDEX,root.KTHQ_GAO_DATA.items);
          if (dialog.open && !results.contains(doc.activeElement)) render();
          if (tools && !tools.contains(doc.activeElement)) showTools();
        }).catch(() => { feed.textContent = 'Recent cases unavailable. Browse GAO Decisions from the menu.'; });
      }).catch(() => { pending = null; throw new Error('Search unavailable'); });
    }
    return pending;
  }
  function row(item) {
    const link = el('a','ks-row');
    link.href = item.href;
    if (item.href.includes('#') || item.href.startsWith('templates/')) link.dataset.fullReload = '';
    const copy = el('span','ks-copy');
    copy.append(el('strong','',item.title),el('span','ks-desc',item.description));
    link.append(el('span','ks-kind',item.kind),copy,el('span','ks-arrow','↗'));
    link.lastChild.setAttribute('aria-hidden','true');
    return link;
  }
  const dialog = el('dialog','ks-dialog');
  dialog.setAttribute('aria-label','Search KTHQ');
  const top = el('div','ks-top');
  const input = el('input','ks-query');
  Object.assign(input,{type:'search',placeholder:'Search by task, topic or acronym',maxLength:120,autocomplete:'off',spellcheck:false});
  input.setAttribute('aria-label','Search all of KTHQ');
  const close = button('Close','ks-close');
  close.onclick = () => dialog.close();
  top.append(input,close);
  const filters = el('div','ks-filters');
  const summary = el('p','ks-summary');
  summary.setAttribute('role','status');
  const results = el('div','ks-results');
  const feed = el('div','ks-feed');
  const more = button('Show more results','ks-more');
  const scope = {'':'All', Tool:'Tools', Template:'Templates', Training:'Training', Reference:'References', Video:'Videos', Decision:'GAO decisions'};
  let selected = '', limit = 8;
  for (const [key,label] of Object.entries(scope)) {
    const b = button(label,'ks-chip');
    b.dataset.kind = key;
    b.onclick = () => { selected = key; limit = 8; render(); };
    filters.append(b);
  }
  const scroll = el('div','ks-scroll');
  scroll.append(summary,results,more,feed);
  dialog.append(top, filters, scroll);
  doc.body.append(dialog);
  function render() {
    const q = input.value.trim();
    const hits = data ? search(data,q,selected) : [];
    for (const b of filters.children) b.setAttribute('aria-pressed',String(b.dataset.kind === selected));
    scroll.scrollTop = 0;
    results.replaceChildren();
    more.hidden = hits.length <= limit;
    if (!data) { summary.textContent = 'Loading KTHQ search…'; return; }
    if (q.length < 2) {
      summary.textContent = 'Try a common task';
      for (const example of ['Exercise an option','IGCE','QASP','Market research','Sole source']) {
        const b = button(example,'ks-example');
        b.onclick = () => { input.value = example; selected = ''; input.focus(); render(); };
        results.append(b);
      }
      return;
    }
    summary.textContent = hits.length ? hits.length+' result'+(hits.length === 1 ? '' : 's') :
      'No matches. Try fewer words, a different category or an acronym.';
    results.append(...hits.slice(0,limit).map(row));
  }
  function open(query = '') {
    input.value = query;
    selected = ''; limit = 8;
    dialog.showModal();
    input.focus();
    render();
    load().then(render).catch(() => { summary.textContent = 'Search could not load. Close and reopen to retry, or browse Tools and Training.'; });
  }
  input.oninput = () => { limit = 8; render(); };
  more.onclick = () => { const prior = limit; limit += 8; render(); results.children[prior]?.focus(); };
  dialog.addEventListener('click', e => {
    if (e.target.closest('a')) dialog.close();
    if (e.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) dialog.close();
  });
  function arrows(e, field, box) {
    const links = [...box.querySelectorAll('a')];
    if (!links.length) return;
    const i = links.indexOf(e.target);
    if (i === -1 && e.target !== field) return;
    if (e.key === 'ArrowDown' || (e.key === 'ArrowUp' && i >= 0)) {
      e.preventDefault();
      (e.key === 'ArrowDown' ? links[Math.min(i+1,links.length-1)] : links[i-1] || field).focus();
    }
    if (e.key === 'Enter' && e.target === field && !e.isComposing) { e.preventDefault(); links[0].click(); }
  }
  dialog.onkeydown = e => arrows(e,input,results);
  const tools = doc.querySelector('#ks-tools');
  const toolField = doc.querySelector('#toolSearch');
  function showTools() {
    const q = toolField.value.trim();
    const all = doc.querySelector('[data-filter="all"][aria-pressed="true"]');
    const list = q.length >= 2 && all && data ? search(data,q) : [];
    tools.hidden = list.length === 0;
    tools.replaceChildren();
    const empty = doc.querySelector('#toolsEmpty');
    if (empty) empty.hidden = !!list.length || !!doc.querySelector('.td-card:not([hidden])');
    if (!list.length) return;
    const head = el('div','ks-heading');
    const expand = button('Search all KTHQ →','ks-more');
    expand.onclick = () => open(toolField.value);
    head.append(el('h2','','Best matches across KTHQ'),expand);
    tools.append(head,...list.slice(0,4).map(row));
  }
  if (tools) {
    const refresh = () => {
      if (data || toolField.value.trim().length < 2) showTools();
      else load().then(showTools).catch(() => { tools.hidden = true; });
    };
    toolField.addEventListener('input',refresh);
    toolField.addEventListener('focus',() => load().catch(() => {}));
    toolField.addEventListener('keydown', e => arrows(e,toolField,tools));
    tools.addEventListener('keydown',e => arrows(e,toolField,tools));
    doc.querySelectorAll('.td-filter,#clearToolSearch,#resetToolFilters').forEach(b => b.addEventListener('click',refresh));
    if (toolField.value) refresh();
  }
  for (const b of doc.querySelectorAll('[data-ks-launch]')) {
    b.hidden = false;
    b.onclick = () => open(doc.querySelector('#training-query')?.value || toolField?.value || '');
  }
})(typeof window === 'undefined' ? globalThis : window);
