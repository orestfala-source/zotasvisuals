const os = require('os');
const crypto = require('crypto');
const { execSync } = require('child_process');

let cached = null;

function machineGuid() {
  if (process.platform !== 'win32') return '';
  try {
    const out = execSync('reg query "HKLM\\SOFTWARE\\Microsoft\\Cryptography" /v MachineGuid', {
      encoding: 'utf8', windowsHide: true
    });
    const m = out.match(/MachineGuid\s+REG_SZ\s+([\w-]+)/i);
    return m ? m[1] : '';
  } catch {
    return '';
  }
}


function getHwid() {
  if (cached) return cached;
  const parts = [
    machineGuid(),
    os.hostname(),
    os.platform(),
    os.arch(),
    (os.cpus()[0] || {}).model || '',
    String(Math.round(os.totalmem() / 1024 ** 3))
  ];
  cached = crypto.createHash('sha256').update(parts.join('|')).digest('hex');
  return cached;
}

module.exports = { getHwid };
