import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const source = readFileSync(path.join(root, 'DESIGN_DOCUMENTATION.md'), 'utf8');
const htmlPath = path.join(root, 'exports', 'design_documentation.html');
const pdfPath = path.join(root, 'DESIGN_DOCUMENTATION.pdf');
const edge = process.env.EDGE_PATH
  ?? 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function inline(value) {
  return escapeHtml(value)
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function renderMarkdown(markdown) {
  const lines = markdown.split(/\r?\n/);
  const out = [];
  let paragraph = [];
  let list = null;
  let table = false;
  let code = null;
  let codeLines = [];

  const flushParagraph = () => {
    if (paragraph.length) out.push('<p>' + inline(paragraph.join(' ')) + '</p>');
    paragraph = [];
  };
  const closeList = () => {
    if (list) out.push(list === 'ul' ? '</ul>' : '</ol>');
    list = null;
  };
  const closeTable = () => {
    if (table) out.push('</tbody></table>');
    table = false;
  };

  for (const line of lines) {
    if (line.startsWith('```')) {
      flushParagraph(); closeList(); closeTable();
      if (code === null) { code = line.slice(3).trim(); codeLines = []; }
      else {
        if (code === 'mermaid') {
          const arrows = codeLines.filter((row) => row.includes('-->') || row.includes('---'));
          out.push('<div class="diagram"><strong>Diagram</strong><p>' +
            arrows.map((row) => inline(row.trim())).join('<br>') + '</p></div>');
        } else {
          out.push('<pre><code>' + escapeHtml(codeLines.join('\n')) + '</code></pre>');
        }
        code = null;
      }
      continue;
    }
    if (code !== null) { codeLines.push(line); continue; }

    if (/^\|.*\|$/.test(line.trim())) {
      flushParagraph(); closeList();
      const cells = line.trim().slice(1, -1).split('|').map((cell) => cell.trim());
      if (/^:?-{3,}:?$/.test(cells[0] ?? '')) continue;
      if (!table) {
        out.push('<table><thead><tr>' + cells.map((cell) => '<th>' + inline(cell) + '</th>').join('') + '</tr></thead><tbody>');
        table = true;
      } else {
        out.push('<tr>' + cells.map((cell) => '<td>' + inline(cell) + '</td>').join('') + '</tr>');
      }
      continue;
    }
    closeTable();

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph(); closeList();
      const level = heading[1].length;
      out.push('<h' + level + '>' + inline(heading[2]) + '</h' + level + '>');
      continue;
    }
    const listItem = line.match(/^\s*(?:[-*+]\s+|\d+\.\s+)(.*)$/);
    if (listItem) {
      flushParagraph();
      const nextList = /^\s*\d+\.\s+/.test(line) ? 'ol' : 'ul';
      if (list !== nextList) { closeList(); out.push('<' + nextList + '>'); list = nextList; }
      out.push('<li>' + inline(listItem[1]) + '</li>');
      continue;
    }
    if (/^>\s?/.test(line)) {
      flushParagraph(); closeList();
      out.push('<blockquote>' + inline(line.replace(/^>\s?/, '')) + '</blockquote>');
      continue;
    }
    if (/^\s*---+\s*$/.test(line)) {
      flushParagraph(); closeList(); out.push('<hr>'); continue;
    }
    if (!line.trim()) { flushParagraph(); closeList(); continue; }
    paragraph.push(line.trim());
  }
  flushParagraph(); closeList(); closeTable();
  return out.join('\n');
}

const page = `<!doctype html>
<html><head><meta charset="utf-8"><title>HRRMS Design Documentation</title>
<style>
@page { size: A4; margin: 17mm 16mm 19mm; }
body { font: 10pt/1.48 Arial, sans-serif; color: #202938; }
h1 { font-size: 25pt; color: #123b5d; border-bottom: 2px solid #25a7a1; padding-bottom: 9px; }
h2 { font-size: 17pt; color: #164c70; margin-top: 24px; page-break-after: avoid; }
h3 { font-size: 12pt; color: #176e77; page-break-after: avoid; }
p { margin: 6px 0 10px; }
table { border-collapse: collapse; width: 100%; margin: 10px 0 16px; font-size: 8.6pt; page-break-inside: auto; }
tr { page-break-inside: avoid; } th { background: #e8f2f5; color: #123b5d; }
th, td { border: 1px solid #b8c7cf; padding: 5px 6px; text-align: left; vertical-align: top; }
li { margin: 3px 0; }
code, pre { font-family: Consolas, monospace; font-size: 8.3pt; }
code { background: #f1f4f6; padding: 1px 3px; }
pre { white-space: pre-wrap; background: #f3f6f8; border-left: 3px solid #25a7a1; padding: 9px; page-break-inside: avoid; }
blockquote, .diagram { margin: 10px 0; padding: 9px 12px; border-left: 4px solid #25a7a1; background: #eef7f6; }
a { color: #126c83; text-decoration: none; }
hr { border: 0; border-top: 1px solid #cbd5db; margin: 14px 0; }
</style></head><body>${renderMarkdown(source)}</body></html>`;

writeFileSync(htmlPath, page, 'utf8');
const result = spawnSync(edge, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--disable-extensions',
  '--no-pdf-header-footer', `--print-to-pdf=${pdfPath}`, pathToFileURL(htmlPath).href,
], { stdio: 'inherit', windowsHide: true });
if (result.error) throw result.error;
if (result.status !== 0) throw new Error(`Edge PDF export failed with exit code ${result.status}`);
console.log(`Created ${pdfPath}`);
