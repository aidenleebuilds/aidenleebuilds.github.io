// Minimal real-browser harness over the Chrome DevTools Protocol.
// No npm packages: uses the system Chrome, node's global fetch and WebSocket.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const CHROME = process.env.CHROME_PATH
  ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function nextId() { return ++nextId.n; } nextId.n = 0;

class Session {
  constructor(ws) {
    this.ws = ws;
    this.pending = new Map();
    this.listeners = [];
    ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
      } else if (msg.method) {
        for (const l of this.listeners) l(msg);
      }
    });
  }
  send(method, params = {}) {
    const id = nextId();
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  once(method, timeoutMs = 15000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error(`timeout waiting for ${method}`)), timeoutMs);
      const l = (msg) => {
        if (msg.method !== method) return;
        clearTimeout(timer);
        this.listeners = this.listeners.filter((x) => x !== l);
        resolve(msg.params);
      };
      this.listeners.push(l);
    });
  }
}

function open(url) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(url);
    ws.addEventListener('open', () => resolve(new Session(ws)), { once: true });
    ws.addEventListener('error', (e) => reject(new Error(`websocket failed: ${url}`)), { once: true });
  });
}

async function launch() {
  const profile = await mkdtemp(join(tmpdir(), 'portfolio-chrome-'));
  // --disable-gpu makes headless deterministic, but it also drops 3D planes:
  // anything with perspective photographs flat. CHROME_GPU=1 keeps the GPU on
  // so a capture of the hook's carousel shows what a reader actually sees.
  const proc = spawn(CHROME, [
    '--headless=new', '--remote-debugging-port=0', `--user-data-dir=${profile}`,
    '--no-first-run', '--no-default-browser-check',
    ...(process.env.CHROME_GPU === '1' ? [] : ['--disable-gpu']),
    '--hide-scrollbars', '--force-device-scale-factor=1', 'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let buf = '';
    const timer = setTimeout(() => reject(new Error('chrome did not start')), 20000);
    proc.stderr.on('data', (chunk) => {
      buf += chunk;
      const m = buf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (m) { clearTimeout(timer); resolve(m[1]); }
    });
    proc.on('exit', (code) => { clearTimeout(timer); reject(new Error(`chrome exited (${code})`)); });
  });

  return {
    wsUrl,
    port: new URL(wsUrl).port,
    async close() {
      proc.kill();
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
}

/**
 * Render a URL in a real browser and return its post-load DOM.
 * @param {string} url
 * @param {{js?: boolean, width?: number, height?: number, screenshot?: string}} opts
 */
export async function render(url, opts = {}) {
  const { js = true, width = 1440, height = 900, screenshot, fullPage = true,
          media = [], script, deviceScaleFactor = 1, fontSize, tab = 0,
          probe, format = 'png', quality, touch = false } = opts;
  const chrome = await launch();
  try {
    const browser = await open(chrome.wsUrl);
    const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
    const page = await open(`ws://127.0.0.1:${chrome.port}/devtools/page/${targetId}`);

    await page.send('Page.enable');
    await page.send('DOM.enable');
    await page.send('Emulation.setDeviceMetricsOverride',
      { width, height, deviceScaleFactor, mobile: touch || width < 600 });
    // A phone is not just a narrow window. Without this the page still reports
    // a fine pointer that hovers, and anything gated on touch cannot be tested
    // at all — `(hover: hover) and (pointer: fine)` is not a media feature the
    // emulated-media call can override.
    if (touch) {
      await page.send('Emulation.setTouchEmulationEnabled',
        { enabled: true, maxTouchPoints: 5 });
      await page.send('Emulation.setEmitTouchEventsForMouse',
        { enabled: true, configuration: 'mobile' }).catch(() => {});
    }
    if (media.length) {
      await page.send('Emulation.setEmulatedMedia', { features: media });
    }
    if (!js) await page.send('Emulation.setScriptExecutionDisabled', { value: true });
    // The browser's own text-size setting, not a zoom: this is what a reader who
    // sets their font size to Very Large actually gets, and it scales rem units
    // and rem media queries the same way their browser would.
    if (fontSize) {
      await page.send('Page.setFontSizes',
        { fontSizes: { standard: fontSize, fixed: fontSize } });
    }

    const loaded = page.once('Page.loadEventFired');
    await page.send('Page.navigate', { url });
    await loaded;

    // Real Tab presses, so :focus-visible matches the way it does for a keyboard
    // user and the browser scrolls focus into view on its own. With `probe`, every
    // stop along the way is recorded, not just where the walk ended up.
    const trace = [];
    for (let i = 0; i < tab; i++) {
      const key = { windowsVirtualKeyCode: 9, nativeVirtualKeyCode: 9,
                    key: 'Tab', code: 'Tab' };
      await page.send('Input.dispatchKeyEvent', { type: 'rawKeyDown', ...key });
      await page.send('Input.dispatchKeyEvent', { type: 'keyUp', ...key });
      if (probe) {
        const res = await page.send('Runtime.evaluate',
          { expression: probe, returnByValue: true, awaitPromise: true });
        if (res.exceptionDetails) {
          throw new Error(`tab probe failed: ${res.exceptionDetails.text}`);
        }
        trace.push(res.result.value);
      }
    }

    // DOM.* works with script execution disabled; Runtime.evaluate does not.
    const { root } = await page.send('DOM.getDocument', { depth: -1 });
    const { outerHTML } = await page.send('DOM.getOuterHTML', { nodeId: root.nodeId });

    let value;
    if (script) {
      const res = await page.send('Runtime.evaluate',
        { expression: script, returnByValue: true, awaitPromise: true });
      if (res.exceptionDetails) {
        throw new Error(`page script failed: ${res.exceptionDetails.text}`);
      }
      value = res.result.value;
    }

    let shot;
    if (screenshot) {
      // webp for the shipped crops: the hub carries no pictures of its own, so
      // the ones it gains have to be small enough not to be felt.
      const { data } = await page.send('Page.captureScreenshot',
        { format, captureBeyondViewport: fullPage,
          ...(quality === undefined ? {} : { quality }) });
      const { writeFile } = await import('node:fs/promises');
      await writeFile(screenshot, Buffer.from(data, 'base64'));
      shot = screenshot;
    }
    return { html: outerHTML, screenshot: shot, value, trace };
  } finally {
    await chrome.close();
  }
}
