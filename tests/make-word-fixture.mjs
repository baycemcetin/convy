// Writes tests/fixtures/word.pdf (PDF → Word fixture) with Chromium's PDF printer: headings, paragraphs, Turkish letters, bold and
// italic, bullet and numbered lists, a picture, a bordered table and a second page. Text is original (CC0). Usage: node tests/make-word-fixture.mjs
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const b = await chromium.launch(), p = await b.newPage();
await p.setContent(`<!doctype html><html lang="tr"><meta charset="utf-8"><style>
body{font:11pt/1.4 "Liberation Sans",Arial,sans-serif;margin:0} h1{font-size:24pt} h2{font-size:17pt} h3{font-size:13.5pt}
table{border-collapse:collapse} td{border:1px solid #000;padding:4px 8px} .pb{break-before:page}</style>
<h1>Lighthouse Keeper Notes</h1>
<p>The northern light was lit at dusk and checked every <b>four hours</b> through the night. A short <i>italic remark</i> follows in the same paragraph, so the run breaks are kept inside one paragraph.</p>
<h2>Türkçe bölüm</h2>
<p>Kâğıt fener ışığında okundu: IĞDIR, İzmir, ğüşıöç ve ĞÜŞİÖÇ harfleri doğru kalmalı. Bu paragraf iki satırdan uzun olsun diye biraz daha cümle ekliyoruz; satır sonları paragrafı bölmemeli.</p>
<h3>Supplies</h3>
<ul><li>Lamp oil, two barrels</li><li>Spare wicks<ul><li>cotton, long</li></ul></li><li>Logbook and pencils</li></ul>
<ol><li>Trim the wick.</li><li>Clean the lens.</li><li>Write the log entry.</li></ol>
<p><img id="pic" alt="" width="160" height="80"></p>
<table><tr><td>Night</td><td>Hours</td><td>Oil</td></tr><tr><td>Monday</td><td>11</td><td>3 l</td></tr><tr><td>Tuesday</td><td>12</td><td>4 l</td></tr></table>
<h2 class="pb">Second page</h2>
<p>The second page closes the log with a final sentence about the weather, calm and clear until morning.</p>`);
// a raster picture (an SVG <img> would be printed as vector paths, not as an image)
await p.evaluate(() => new Promise((ok) => { const c = document.createElement('canvas'); c.width = 160; c.height = 80; const x = c.getContext('2d');
  x.fillStyle = 'red'; x.fillRect(0, 0, 160, 40); x.fillStyle = 'blue'; x.fillRect(0, 40, 160, 40); const i = document.getElementById('pic'); i.onload = ok; i.src = c.toDataURL('image/png'); }));
writeFileSync(new URL('./fixtures/word.pdf', import.meta.url), await p.pdf({ format: 'A4', margin: { top: '20mm', bottom: '20mm', left: '20mm', right: '20mm' } }));
await b.close();
