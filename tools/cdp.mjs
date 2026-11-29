// Evaluates JavaScript in the game's WebView on an emulator or phone, through Chrome's DevTools protocol over adb.
//   node tools/cdp.mjs <serial> "<expression>"     prints the result as JSON (awaits promises)
// The debug build (dev.wishpuff.game.dev) has WebView debugging on. Nothing here opens a browser.
import { execFileSync } from 'node:child_process';

const ADB = `${process.env.ANDROID_SDK_ROOT ?? process.env.LOCALAPPDATA + '/Android/Sdk'}/platform-tools/adb.exe`;
const [serial, ...rest] = process.argv.slice(2);
const expr = rest.join(' ');
const sh = (...a) => execFileSync(ADB, ['-s', serial, ...a], { encoding: 'utf8' });
setTimeout(() => { console.log('ERROR timeout'); process.exit(2); }, 20000).unref();
// the game's own WebView (other apps' WebViews have sockets too): match the app's pid
let pid = '';
try {
  pid = sh('shell', 'pidof', process.env.WP_APP ?? 'dev.wishpuff.game.dev').trim().split(/\s+/)[0];
} catch {
  /* not running */
}
const socks = sh('shell', 'cat', '/proc/net/unix').split(/\r?\n/).map((l) => l.trim().split(' ').pop()).filter((s) => s && s.startsWith('@webview_devtools_remote_'));
const mine = socks.find((s) => s === `@webview_devtools_remote_${pid}`);
if (!pid || !mine) {
  console.log('ERROR no debuggable WebView for the app (is it running?)');
  process.exit(1);
}
const port = 9333 + (Number(serial.replace(/\D/g, '')) % 100);
execFileSync(ADB, ['-s', serial, 'forward', `tcp:${port}`, `localabstract:${mine.slice(1)}`]);
const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
const page = pages.find((p) => p.type === 'page') ?? pages[0];
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
const reply = await new Promise((resolve) => {
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id === 1) resolve(d);
  };
  ws.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression: expr, awaitPromise: true, returnByValue: true } }));
});
ws.close();
const r = reply.result;
if (r?.exceptionDetails) console.log('ERROR', JSON.stringify(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
else console.log(JSON.stringify(r?.result?.value ?? r?.result?.description ?? null));
process.exit(0);
