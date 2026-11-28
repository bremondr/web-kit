#!/usr/bin/env node
// Screenshots of a built ux-design-loop page, for the version log.
//
// node shoot.mjs <wireframe|workflow|prototype> <built.html> <out-dir> [--state state.json] [--comments comments.json] [--prefix v3]
//
// --state     the saved doc as read from the artifact db (wireframe/main or workflow/main), so the picture shows the user's positions and decisions.
// --comments  [{ "n": 1, "view": "<tab id | page id | omit>", "target": "<block id | feature key | omit>", "author": "", "text": "", "change": "what was done" }]
// --prefix    file name prefix (default: the page kind)
//
// Per view (a wireframe tab, a prototype page, the workflow map) it writes two files: <prefix>-<view>.png (plain) and
// <prefix>-<view>-comments.png (numbered pins on the targets, and a side list of the comments and what changed).
// Needs Playwright with Chromium (`require('playwright')` resolves, or NODE_PATH points at it).
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const flag = (name) => { const i = args.indexOf('--' + name); if (i < 0) return null; const v = args[i + 1]; args.splice(i, 2); return v; };
const statePath = flag('state'), commentsPath = flag('comments'), prefixArg = flag('prefix');
const [kind, page, outDir] = args;
if (!['wireframe', 'workflow', 'prototype'].includes(kind) || !page || !outDir) {
  console.error(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 12).map((l) => l.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(2);
}
const prefix = prefixArg || kind;
const comments = commentsPath ? JSON.parse(readFileSync(commentsPath, 'utf8')) : [];
const stateText = statePath ? readFileSync(statePath, 'utf8') : null;
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1480, height: 900 }, deviceScaleFactor: 1 });
const p = await ctx.newPage();
const errors = [];
p.on('pageerror', (e) => errors.push(e.message));

// The pages keep state in localStorage under a key made from the db doc path; seed it so the picture shows the saved state.
const html = readFileSync(page, 'utf8');
const dm = html.match(/window\.UXL_DATA = (\{.*?\});\n/s);
const data = dm ? JSON.parse(dm[1].replace(/<\\\//g, '</')) : {};
const titleOf = {};  // wireframe block id -> title (the blocks carry no id in the page)
for (const t of data.tabs || []) for (const b of t.blocks || []) titleOf[b.id] = b.title;
if (stateText) {
  const doc = (data.storage && data.storage.doc) || `${kind}/main`;
  const key = (kind === 'wireframe' ? 'uxl-wf-' : 'uxl-wfl-') + doc;
  await p.addInitScript(([k, v]) => { try { localStorage.setItem(k, v); } catch (e) {} }, [key, stateText]);
}
await p.goto('file://' + resolve(page));
await p.waitForTimeout(300);

// views to shoot: [id, label, how to open it]
let views;
if (kind === 'wireframe') {
  views = await p.$$eval('#tabs .tab', (b) => b.map((x) => x.dataset.tab));
} else if (kind === 'prototype') {
  views = await p.evaluate(async () => {
    const btns = [...document.querySelectorAll('#pages button')];
    return btns.map((b) => b.textContent.trim());
  });
} else views = ['map'];

async function openView(v) {
  if (kind === 'wireframe') await p.click(`#tabs .tab[data-tab="${v}"]`);
  else if (kind === 'prototype') await p.locator('#pages button', { hasText: v }).first().click();
  await p.waitForTimeout(150);
}

const area = kind === 'workflow' ? '#flowbox' : '#stagebox';
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'view';
const written = [];

for (const v of views) {
  await openView(v);
  const base = `${prefix}-${slug(v)}`;
  const box = p.locator(area);
  await box.screenshot({ path: resolve(outDir, base + '.png') });
  written.push(base + '.png');

  const mine = comments.filter((c) => (c.view ? slug(c.view) === slug(v) : v === views[0]));
  if (!mine.length) continue;
  // Numbered pins on the targets, and a side list. Added to the page only for the picture.
  await p.evaluate(({ list, area }) => {
    const host = document.querySelector(area);
    host.style.position = 'relative';
    list.forEach((c) => {
      if (!c.target) return;
      const t = document.querySelector(`[data-id="${CSS.escape(c.target)}"]`) || document.querySelector(`[data-k="${CSS.escape(c.target)}"]`)
        || (c.title && [...document.querySelectorAll('.blk:not([hidden])')].find((n) => n.querySelector('.bh .t')?.textContent === c.title));
      if (!t || t.hidden) return;
      const hr = host.getBoundingClientRect(), tr = t.getBoundingClientRect();
      const pin = document.createElement('div');
      pin.textContent = c.n;
      pin.setAttribute('data-shoot', '1');
      pin.style.cssText = `position:absolute;z-index:999;left:${tr.left - hr.left + host.scrollLeft - 8}px;top:${tr.top - hr.top + host.scrollTop - 8}px;width:22px;height:22px;border-radius:50%;background:#d6361f;color:#fff;font:600 12px/22px sans-serif;text-align:center;box-shadow:0 0 0 2px #fff`;
      host.appendChild(pin);
    });
  }, { list: mine.map((c) => ({ ...c, title: titleOf[c.target] })), area });
  const listHtml = mine.map((c) => `<li><b>${c.n}</b> ${esc(c.author ? c.author + ': ' : '')}${esc(c.text)}${c.change ? `<div class="chg">→ ${esc(c.change)}</div>` : ''}</li>`).join('');
  const shot = await box.screenshot();
  const side = await ctx.newPage();
  await side.setViewportSize({ width: 1480, height: 400 });
  await side.setContent(`<style>body{margin:0;display:flex;gap:16px;align-items:flex-start;font:14px/1.4 sans-serif;color:#1d2320;background:#fff;padding:12px}img{max-width:1040px;height:auto;border:1px solid #bbb}ol{margin:0;padding:0;list-style:none;width:380px}li{margin:0 0 12px}li b{display:inline-block;width:22px;height:22px;border-radius:50%;background:#d6361f;color:#fff;text-align:center;line-height:22px;font-size:12px;margin-right:6px}.chg{margin:3px 0 0 28px;color:#2f7d5b}</style><img src="data:image/png;base64,${shot.toString('base64')}"><ol>${listHtml}</ol>`);
  await side.screenshot({ path: resolve(outDir, base + '-comments.png'), fullPage: true });
  await side.close();
  await p.evaluate(() => document.querySelectorAll('[data-shoot]').forEach((n) => n.remove()));
  written.push(base + '-comments.png');
}

function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
await browser.close();
if (errors.length) console.error('page errors:', errors.join('; '));
console.log(written.map((f) => resolve(outDir, f)).join('\n'));
