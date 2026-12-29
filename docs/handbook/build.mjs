// Makes Path-Prohori-documentation.pdf from index.html with Microsoft Edge or Chrome. Run: node docs/handbook/build.mjs
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const PORT = 9377;
const BROWSERS = [process.env.BROWSER_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'];
const program = BROWSERS.find((path) => path && existsSync(path));
if (!program) throw new Error('No browser found. Set BROWSER_PATH to Edge or Chrome.');

const profile = mkdtempSync(join(tmpdir(), 'handbook-'));
const browser = spawn(program, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--disable-sync', 'about:blank'], { stdio: 'ignore' });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

try {
  let tab;
  for (let tries = 0; !tab && tries < 60; tries += 1) {
    await wait(250);
    tab = await fetch(`http://127.0.0.1:${PORT}/json/list`).then((r) => r.json()).then((all) => all.find((t) => t.type === 'page')).catch(() => null);
  }
  if (!tab) throw new Error('The browser did not start.');
  const socket = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((resolve) => { socket.onopen = resolve; });
  let last = 0;
  const waiting = new Map();
  socket.onmessage = ({ data }) => { const { id, result, error } = JSON.parse(data); waiting.get(id)?.(error ? Promise.reject(new Error(error.message)) : result); waiting.delete(id); };
  const send = (method, params) => new Promise((resolve) => { waiting.set(last += 1, resolve); socket.send(JSON.stringify({ id: last, method, params })); });
  const run = async (expression) => (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value;
  const print = async () => Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true, generateDocumentOutline: true, generateTaggedPDF: true })).data, 'base64');
  const pagesIn = (pdf) => pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g).length;

  await send('Page.navigate', { url: new URL('index.html', import.meta.url).href });
  while (await run("document.readyState !== 'complete' || !document.querySelector('#quality')")) await wait(200);
  await run('document.fonts.ready.then(() => 1)');

  // Every chapter starts on a new page. Its number is the pages before it, plus one.
  const chapters = await run("[...document.querySelectorAll('section')].map((s) => s.id)");
  const numbers = {};
  for (const id of chapters) {
    await run(`{ let hide = false; for (const s of document.querySelectorAll('section')) { hide ||= s.id === '${id}'; s.hidden = hide; } }`);
    numbers[id] = pagesIn(await print()) + 1;
  }
  await run(`document.querySelectorAll('section').forEach((s) => { s.hidden = false; }); const n = ${JSON.stringify(numbers)}; document.querySelectorAll('[data-for]').forEach((e) => { e.textContent = n[e.dataset.for]; })`);

  const pdf = await print();
  writeFileSync(new URL('Path-Prohori-documentation.pdf', import.meta.url), pdf);
  console.log(`${pagesIn(pdf)} pages, ${Math.round(pdf.length / 1024)} KB`);
  await send('Browser.close').catch(() => {});
} finally {
  browser.kill();
  await wait(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* The browser may still hold a file. */ }
}
