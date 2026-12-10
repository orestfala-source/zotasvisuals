



function debuggerPresent() {
  try {
    const args = (process.argv || [])
      .concat((process.execArgv || []))
      .concat(Object.keys(process.env).map((k) => `${k}=${process.env[k]}`))
      .join(' ').toLowerCase();
    if (/--inspect|--remote-debugging|--debug-brk|\bdebug\b|electron_run_as_node/.test(args)) return 'args';
    const inspector = require('inspector');
    if (typeof inspector.url === 'function' && inspector.url()) return 'inspector';
    if (Number(process.debugPort) > 0 && inspector.url && inspector.url()) return 'port';
  } catch {}
  return null;
}


function checkStartup(app) {
  const dbg = debuggerPresent();
  if (dbg) return { fatal: true, detail: dbg };
  return { fatal: false };
}


function watch(app) {
  setInterval(() => {
    const dbg = debuggerPresent();
    if (dbg) { try { app.quit(); } catch {} }
  }, 5000).unref?.();
}

module.exports = { checkStartup, watch, debuggerPresent };
