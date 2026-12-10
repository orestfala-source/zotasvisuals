

const fs = require('fs');
const path = require('path');

let file = null;
function target() {
  if (file) return file;
  try {
    const { app } = require('electron');
    file = path.join(app.getPath('userData'), 'launcher.log');
  } catch {
    file = path.join(require('os').tmpdir(), 'zontas-launcher.log');
  }
  return file;
}

function log(...parts) {
  try {
    const f = target();
    const line = new Date().toISOString() + ' ' + parts.map((p) => (p && p.stack) ? p.stack : (typeof p === 'object' ? JSON.stringify(p) : String(p))).join(' ') + '\n';
    try {
      if (fs.existsSync(f) && fs.statSync(f).size > 200 * 1024) {
        const tail = fs.readFileSync(f, 'utf8').slice(-100 * 1024);
        fs.writeFileSync(f, tail);
      }
    } catch {}
    fs.appendFileSync(f, line);
  } catch {}
}

module.exports = { log };
