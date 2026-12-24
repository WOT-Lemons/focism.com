// One-page-at-a-time Bible viewer. PDF.js 6.5.438 files are vendored in js/pdfjs, renamed from .mjs so any web server sends a JavaScript type.
const view = document.getElementById('scripture-view');
const canvas = view.querySelector('canvas');
const input = document.getElementById('scripture-page');
const base = new URL('pdfjs/', import.meta.url).href;
let doc, task, page = 1, turn = 0;

async function show(n) {
  if (!doc) return;
  page = Math.min(Math.max(Math.trunc(n) || page, 1), doc.numPages);
  input.value = page;
  const mine = ++turn;
  const p = await doc.getPage(page);
  if (mine !== turn) return; // a newer jump replaced this one
  if (task) { task.cancel(); await task.promise.catch(() => {}); }
  if (mine !== turn) return;
  const size = p.getViewport({ scale: 1 });
  const fit = Math.min(view.clientWidth / size.width, view.clientHeight / size.height) * 0.98;
  const viewport = p.getViewport({ scale: fit * (window.devicePixelRatio || 1) });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  canvas.style.width = size.width * fit + 'px';
  canvas.setAttribute('aria-label', 'Page ' + page + ' of the Holy Bible of Focism');
  task = p.render({ canvas, viewport });
  task.promise.catch(e => { if (e.name !== 'RenderingCancelledException') throw e; });
}

async function open() {
  try {
    const pdfjs = await import('./pdfjs/pdf.min.js');
    pdfjs.GlobalWorkerOptions.workerSrc = base + 'pdf.worker.min.js';
    // Fetch only the parts of the file that the current page needs.
    doc = await pdfjs.getDocument({ url: 'scripture/bible.pdf', standardFontDataUrl: base, useSystemFonts: false, disableAutoFetch: true, disableStream: true }).promise;
    document.getElementById('scripture-total').textContent = doc.numPages;
    await show(page);
  } catch (e) {
    view.innerHTML = '<p class="text-white">The Bible could not be loaded here. Use the "Open the Bible" button.</p>';
    throw e;
  }
}

document.querySelectorAll('#scripture-section nav a').forEach(a => a.addEventListener('click', e => {
  e.preventDefault();
  page = +a.hash.match(/page=(\d+)/)[1]; // remembered if the file is still opening
  show(page);
}));
document.getElementById('scripture-prev').addEventListener('click', () => show(page - 1));
document.getElementById('scripture-next').addEventListener('click', () => show(page + 1));
input.addEventListener('change', () => show(+input.value));
let timer;
window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => show(page), 200); });
new IntersectionObserver((seen, o) => { if (seen.some(s => s.isIntersecting)) { o.disconnect(); open(); } }, { rootMargin: '300px' }).observe(view);
