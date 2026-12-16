/* Ledger — quote and invoice builder. Runs entirely in the browser. */
(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const KEY = 'ledger-doc-v1';
  const SAMPLE = {
    docType: 'invoice', docNo: 'INV-2026-014', docDate: '2026-12-16', docDue: '2027-01-15', currency: 'USD',
    bizName: 'Northline Studio',
    bizDetails: '14 Corniche Road\nAlexandria, Egypt\nhello@northline.example\n+20 100 000 0000',
    cliName: 'Harbor Analytics',
    cliDetails: 'Attn: Finance\n2200 West Loop\nHouston, TX 77027',
    tax: 0, discount: 0,
    notes: 'Payment by bank transfer within 30 days. Thank you for the work.',
    items: [
      { desc: 'Website design and build — 6 pages', qty: 1, rate: 2400 },
      { desc: 'Arabic localisation and RTL layout', qty: 1, rate: 600 },
      { desc: 'Monthly care plan (first month)', qty: 1, rate: 90 }
    ]
  };
  const blank = () => ({
    docType: 'invoice', docNo: 'INV-' + new Date().getFullYear() + '-001',
    docDate: new Date().toISOString().slice(0, 10), docDue: '', currency: 'USD',
    bizName: '', bizDetails: '', cliName: '', cliDetails: '',
    tax: 0, discount: 0, notes: '', items: [{ desc: '', qty: 1, rate: 0 }]
  });

  let doc = load() || blank();

  function load() {
    try { const raw = localStorage.getItem(KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(doc)); $('#status').textContent = 'Saved locally'; }
    catch (e) { $('#status').textContent = 'Not saved (storage blocked)'; }
  }

  const nf = (v, cur) => new Intl.NumberFormat('en-US', { style: 'currency', currency: cur || doc.currency, maximumFractionDigits: 2 }).format(isFinite(v) ? v : 0);
  const num = v => { const n = parseFloat(v); return isFinite(n) ? n : 0; };

  function totals() {
    const sub = doc.items.reduce((n, it) => n + num(it.qty) * num(it.rate), 0);
    const disc = sub * num(doc.discount) / 100;
    const taxed = (sub - disc) * num(doc.tax) / 100;
    return { sub, disc, taxed, total: sub - disc + taxed };
  }

  function dateText(v) {
    if (!v) return '—';
    const d = new Date(v + 'T00:00:00');
    return isNaN(d) ? '—' : d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function renderItems() {
    const host = $('#items');
    host.innerHTML = doc.items.map((it, i) => `
      <div class="item">
        <input data-i="${i}" data-k="desc" value="${esc(it.desc)}" placeholder="Description" aria-label="Item ${i + 1} description">
        <input data-i="${i}" data-k="qty" type="number" min="0" step="1" value="${it.qty}" aria-label="Quantity">
        <input data-i="${i}" data-k="rate" type="number" min="0" step="1" value="${it.rate}" aria-label="Rate">
        <button class="kill" data-del="${i}" type="button" aria-label="Remove line ${i + 1}">×</button>
        <div class="item-total">${nf(num(it.qty) * num(it.rate))}</div>
      </div>`).join('');
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function renderPaper() {
    const t = totals();
    const title = doc.docType === 'quote' ? 'Quote' : 'Invoice';
    const hasContent = doc.bizName || doc.cliName || doc.items.some(i => i.desc || num(i.rate));
    if (!hasContent) {
      $('#paper').innerHTML = '<div class="empty-hint">Fill in the details on the left, or press <b>Load sample</b> to see a finished document.</div>';
      return;
    }
    $('#paper').innerHTML = `
      <div class="doc-head">
        <div>
          <h1 class="doc-title">${title}<span class="badge">${doc.docType === 'quote' ? 'Not a tax invoice' : 'Sample'}</span></h1>
          <div class="doc-no">${esc(doc.docNo || '—')}</div>
        </div>
        <div class="doc-meta">
          <div><b>Issued</b> ${dateText(doc.docDate)}</div>
          <div><b>${doc.docType === 'quote' ? 'Valid until' : 'Due'}</b> ${dateText(doc.docDue)}</div>
          <div><b>Currency</b> ${esc(doc.currency)}</div>
        </div>
      </div>
      <div class="parties">
        <div><h3>From</h3><b>${esc(doc.bizName || 'Your business')}</b><p>${esc(doc.bizDetails)}</p></div>
        <div><h3>Bill to</h3><b>${esc(doc.cliName || 'Client name')}</b><p>${esc(doc.cliDetails)}</p></div>
      </div>
      <table class="doc">
        <thead><tr><th>Description</th><th class="num">Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead>
        <tbody>
          ${doc.items.filter(it => it.desc || num(it.rate)).map(it => `<tr>
            <td class="desc">${esc(it.desc || 'Item')}</td>
            <td class="num mono">${num(it.qty)}</td>
            <td class="num mono">${nf(num(it.rate))}</td>
            <td class="num mono">${nf(num(it.qty) * num(it.rate))}</td>
          </tr>`).join('') || '<tr><td colspan="4" style="color:#98a6b8">No line items yet.</td></tr>'}
        </tbody>
      </table>
      <div class="totals">
        <div><span>Subtotal</span><span class="mono">${nf(t.sub)}</span></div>
        ${t.disc ? `<div><span>Discount (${num(doc.discount)}%)</span><span class="mono">−${nf(t.disc)}</span></div>` : ''}
        ${t.taxed ? `<div><span>Tax (${num(doc.tax)}%)</span><span class="mono">${nf(t.taxed)}</span></div>` : ''}
        <div class="grand"><span>Total</span><span class="mono">${nf(t.total)}</span></div>
      </div>
      ${doc.notes ? `<div class="doc-foot">${esc(doc.notes)}</div>` : ''}`;
  }

  function syncForm() {
    ['docType', 'docNo', 'docDate', 'docDue', 'currency', 'bizName', 'bizDetails', 'cliName', 'cliDetails', 'tax', 'discount', 'notes']
      .forEach(k => { const el = document.getElementById(k); if (el) el.value = doc[k] == null ? '' : doc[k]; });
    renderItems();
  }

  function update() { renderPaper(); save(); }

  ['docType', 'docNo', 'docDate', 'docDue', 'currency', 'bizName', 'bizDetails', 'cliName', 'cliDetails', 'tax', 'discount', 'notes']
    .forEach(k => {
      const el = document.getElementById(k);
      if (!el) return;
      el.addEventListener('input', () => { doc[k] = el.value; update(); });
      el.addEventListener('change', () => { doc[k] = el.value; update(); });
    });

  $('#items').addEventListener('input', e => {
    const i = e.target.dataset.i, k = e.target.dataset.k;
    if (i == null || !k) return;
    doc.items[i][k] = k === 'desc' ? e.target.value : e.target.value;
    const line = e.target.closest('.item');
    const it = doc.items[i];
    if (line) line.querySelector('.item-total').textContent = nf(num(it.qty) * num(it.rate));
    renderPaper(); save();
  });
  $('#items').addEventListener('click', e => {
    const del = e.target.dataset.del;
    if (del == null) return;
    if (doc.items.length === 1) doc.items = [{ desc: '', qty: 1, rate: 0 }];
    else doc.items.splice(Number(del), 1);
    renderItems(); update();
  });
  $('#addItem').addEventListener('click', () => {
    doc.items.push({ desc: '', qty: 1, rate: 0 });
    renderItems(); update();
    const inputs = $('#items').querySelectorAll('input[data-k="desc"]');
    if (inputs.length) inputs[inputs.length - 1].focus();
  });
  $('#sampleBtn').addEventListener('click', () => { doc = JSON.parse(JSON.stringify(SAMPLE)); syncForm(); update(); });
  $('#resetBtn').addEventListener('click', () => { doc = blank(); syncForm(); update(); });
  $('#printBtn').addEventListener('click', () => { window.print(); });

  syncForm();
  renderPaper();
})();
