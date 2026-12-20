#!/usr/bin/env node
// Chat with Apollo-81K-Instruct on an emulated Apollo Guidance Computer (Block II).
//   node chat.mjs           as fast as this machine can run the AGC
//   node chat.mjs --real    true 1969 timing (~14 s per token)
// The AGC (rope.bin) does all of the work: tokenizing, the transformer, sampling, spelling the reply.
// This script only types your message into the AGC's uplink and prints what comes back on its downlink.
import fs from "fs"; import readline from "readline";
const dir = new URL(".", import.meta.url), REAL = process.argv.includes("--real");
const AGC_PER_SECOND = 1024000 / 12;   // memory cycles per second: 1 MCT = 11.72 us

let mem;
const wasi = { wasi_snapshot_preview1: {
  fd_write(fd, iov, n, nw) { const dv = new DataView(mem.buffer); let t = 0; for (let i = 0; i < n; i++) t += dv.getUint32(iov + 8 * i + 4, true); dv.setUint32(nw, t, true); return 0; },
  fd_read() { return 0; }, fd_close() { return 0; }, fd_seek() { return 70; } } };
const { instance } = await WebAssembly.instantiate(fs.readFileSync(new URL("agc.wasm", dir)), wasi);
const X = instance.exports; mem = X.memory; X._initialize?.();
const rope = fs.readFileSync(new URL("rope.bin", dir));
new Uint8Array(mem.buffer).set(rope, X.agc_rope_buf(rope.length));
if (X.agc_boot()) throw new Error("AGC failed to boot");
const buf = X.malloc(256);
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function turn(text) {
  const b = Buffer.from(text, "latin1").subarray(0, 255);
  new Uint8Array(mem.buffer).set(b, buf);
  if (X.agc_send(buf, b.length) < 0) return;
  const c0 = X.agc_cycles(), t0 = Date.now(); let first = true;
  process.stdout.write("AGC: ");
  while (!X.agc_turn_done()) {
    if (REAL) {   // pace: never ahead of 1969 wall-clock time
      const due = c0 + (Date.now() - t0) / 1000 * AGC_PER_SECOND - X.agc_cycles();
      if (due < 1000) { await sleep(20); continue; }
      X.agc_run(Math.min(due, 200000));
    } else X.agc_run(2000000);
    let s = Buffer.from(mem.buffer, X.agc_out_ptr(), X.agc_out_len()).toString("latin1"); X.agc_out_clear();
    if (first && s) { s = s.replace(/^ /, ""); first = !s; }
    process.stdout.write(s.replace(/[\r\n]/g, ""));
    if (!REAL) await sleep(0);
  }
  const secs = (X.agc_cycles() - c0) / AGC_PER_SECOND;
  process.stdout.write(`\n     (${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s of AGC time)\n\n`);
}

console.log(`Apollo-81K-Instruct on the Apollo Guidance Computer${REAL ? " (real time, ~14 s per token)" : ""}. Max 40 characters. Ctrl-D to quit.`);
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: process.stdin.isTTY });
rl.setPrompt("USER: "); if (process.stdin.isTTY) rl.prompt();
let busy = Promise.resolve(), closed = false;
rl.on("line", line => { busy = busy.then(async () => {
  if (!process.stdin.isTTY) process.stdout.write("USER: " + line + "\n");   // piped input: show what was sent
  if (line.trim()) await turn(line); if (!closed && process.stdin.isTTY) rl.prompt(); }); });
rl.on("close", () => { closed = true; busy.then(() => { process.stdout.write("\n"); process.exit(0); }); });
