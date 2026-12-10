
const fs = require('fs');
const net = require('net');
const dns = require('dns').promises;
const path = require('path');


function readNbt(buf) {
  let o = 0;
  const u8 = () => buf.readUInt8(o++);
  const i16 = () => { const v = buf.readInt16BE(o); o += 2; return v; };
  const i32 = () => { const v = buf.readInt32BE(o); o += 4; return v; };
  const str = () => { const n = buf.readUInt16BE(o); o += 2; const s = buf.toString('utf8', o, o + n); o += n; return s; };
  function payload(t) {
    switch (t) {
      case 1: return buf.readInt8(o++);
      case 2: return i16();
      case 3: return i32();
      case 4: o += 8; return 0;
      case 5: o += 4; return 0;
      case 6: o += 8; return 0;
      case 7: { const n = i32(); o += n; return null; }
      case 8: return str();
      case 9: { const et = u8(); const n = i32(); const a = []; for (let i = 0; i < n; i++) a.push(payload(et)); return a; }
      case 10: { const c = {}; for (;;) { const tt = u8(); if (tt === 0) break; const name = str(); c[name] = payload(tt); } return c; }
      case 11: { const n = i32(); o += n * 4; return null; }
      case 12: { const n = i32(); o += n * 8; return null; }
      default: throw new Error('nbt');
    }
  }
  const t = u8(); str();
  return payload(t);
}

function list(gameDir) {
  try {
    const root = readNbt(fs.readFileSync(path.join(gameDir, 'servers.dat')));
    return (root.servers || [])
      .filter((s) => s && s.ip)
      .map((s) => ({ name: s.name || s.ip, ip: s.ip, icon: s.icon ? `data:image/png;base64,${s.icon}` : '' }));
  } catch {
    return [];
  }
}


function varint(n) {
  const out = [];
  n >>>= 0;
  do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; out.push(b); } while (n);
  return Buffer.from(out);
}
function packet(id, data) {
  const body = Buffer.concat([varint(id), data]);
  return Buffer.concat([varint(body.length), body]);
}
function readVarint(buf, o) {
  let n = 0, shift = 0, b;
  do {
    if (o >= buf.length) return null;
    b = buf[o++]; n |= (b & 0x7f) << shift; shift += 7;
  } while (b & 0x80 && shift < 35);
  return [n, o];
}

async function resolve(ip) {
  let [host, port] = ip.split(':');
  port = Number(port) || 25565;
  if (!ip.includes(':')) {
    try {
      const srv = await dns.resolveSrv(`_minecraft._tcp.${host}`);
      if (srv && srv[0]) { host = srv[0].name; port = srv[0].port; }
    } catch {}
  }
  return { host, port };
}

async function ping(ip, timeout = 3000) {
  const { host, port } = await resolve(ip);
  return new Promise((res) => {
    const sock = net.connect({ host, port });
    let buf = Buffer.alloc(0);
    const done = (v) => { try { sock.destroy(); } catch {} res(v); };
    const timer = setTimeout(() => done(null), timeout);
    sock.on('connect', () => {
      const h = Buffer.from(host, 'utf8');
      const p = Buffer.alloc(2); p.writeUInt16BE(port);
      sock.write(packet(0, Buffer.concat([varint(767), varint(h.length), h, p, varint(1)])));
      sock.write(packet(0, Buffer.alloc(0)));
    });
    sock.on('data', (d) => {
      buf = Buffer.concat([buf, d]);
      const len = readVarint(buf, 0); if (!len) return;
      if (buf.length < len[1] + len[0]) return;
      const id = readVarint(buf, len[1]); if (!id) return;
      const sl = readVarint(buf, id[1]); if (!sl) return;
      try {
        const j = JSON.parse(buf.toString('utf8', sl[1], sl[1] + sl[0]));
        clearTimeout(timer);
        done({ online: j.players ? j.players.online : 0, max: j.players ? j.players.max : 0 });
      } catch { clearTimeout(timer); done(null); }
    });
    sock.on('error', () => { clearTimeout(timer); done(null); });
  });
}

module.exports = { list, ping };
