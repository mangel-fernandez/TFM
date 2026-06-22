/**
 * Exporta harness-agentes-infografia.html → PNG
 * Uso: npm run infografia
 */
import puppeteer from 'puppeteer';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';
import os from 'os';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const htmlPath = path.join(__dirname, 'harness-agentes-infografia.html');
const outPath = path.join(__dirname, 'harness-agentes-infografia.png');
const fileUrl = `file:///${htmlPath.replace(/\\/g, '/')}`;

function findChrome() {
  const roots = [
    process.env.PUPPETEER_EXECUTABLE_PATH,
    path.join(process.env.LOCALAPPDATA || '', 'Temp', 'cursor-sandbox-cache'),
    path.join(os.tmpdir(), 'cursor-sandbox-cache'),
  ].filter(Boolean);

  function walk(dir, depth = 0) {
    if (depth > 12 || !fs.existsSync(dir)) return null;
    try {
      for (const name of fs.readdirSync(dir)) {
        const p = path.join(dir, name);
        if (name === 'chrome.exe') return p;
        if (fs.statSync(p).isDirectory()) {
          const found = walk(p, depth + 1);
          if (found) return found;
        }
      }
    } catch { /* ignore */ }
    return null;
  }

  for (const root of roots) {
    const exe = root.endsWith('.exe') ? root : walk(root);
    if (exe && fs.existsSync(exe)) return exe;
  }
  return null;
}

const launchOpts = {
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
};
const chromePath = findChrome();
if (chromePath) launchOpts.executablePath = chromePath;

const browser = await puppeteer.launch(launchOpts);
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1500, height: 1100, deviceScaleFactor: 2 });
  await page.goto(fileUrl, { waitUntil: 'load', timeout: 30000 });
  await page.evaluate(() => document.fonts.ready);
  const el = await page.$('#poster');
  if (!el) throw new Error('No se encontró #poster');
  await el.screenshot({ path: outPath, type: 'png' });
  console.log('PNG generado:', outPath);
} finally {
  await browser.close();
}
