// Takes the screenshots: starts headless Chrome with a debugging port, opens
// each ?shot= page, waits for the page title "shot-ready" and saves a PNG.
// usage: node tools/shoot.mjs <chrome.exe> <base url> <out dir> <name=query> ...

import { spawn } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [chrome, base, outDir, ...jobs] = process.argv.slice(2);
const port = 9333 + Math.floor(Math.random() * 400);
const profile = mkdtempSync(join(tmpdir(), 'kestrel-shot-'));
const proc = spawn(chrome, [
  '--headless=new',
  `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`,
  '--window-size=1280,720',
  '--hide-scrollbars',
  '--autoplay-policy=no-user-gesture-required',
  'about:blank',
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 60; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
      const page = list.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch {}
    await sleep(250);
  }
  throw new Error('chrome did not start');
}

const ws = new WebSocket(await target());
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0;
const waiting = new Map();
ws.addEventListener('message', (e) => {
  const msg = JSON.parse(e.data);
  if (msg.id && waiting.has(msg.id)) {
    waiting.get(msg.id)(msg);
    waiting.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    console.log('EXCEPTION', JSON.stringify(msg.params.exceptionDetails).slice(0, 600));
  } else if (msg.method === 'Runtime.consoleAPICalled') {
    console.log('console', msg.params.args.map((a) => a.value ?? a.description).join(' '));
  }
});
const send = (method, params = {}) => new Promise((r) => {
  id += 1;
  waiting.set(id, r);
  ws.send(JSON.stringify({ id, method, params }));
});

await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
for (const job of jobs) {
  const cut = job.indexOf('=');
  const name = job.slice(0, cut);
  const query = job.slice(cut + 1);
  await send('Page.navigate', { url: `${base}${query}` });
  let ready = false;
  for (let i = 0; i < 90 && !ready; i++) {
    await sleep(500);
    const r = await send('Runtime.evaluate', { expression: 'document.title' });
    ready = r.result?.result?.value === 'shot-ready';
  }
  if (!ready) {
    const r = await send('Runtime.evaluate', { expression: 'JSON.stringify({title: document.title, game: typeof window.kestrel, state: window.kestrel && window.kestrel.state})' });
    console.log('page state', r.result?.result?.value);
  }
  await sleep(400);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(join(outDir, `${name}.png`), Buffer.from(shot.result.data, 'base64'));
  console.log(name, ready ? 'ok' : 'TIMEOUT');
}
ws.close();
proc.kill();
process.exit(0);
