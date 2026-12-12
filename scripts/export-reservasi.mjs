// Ekspor halaman /reservasi (SSR HTML + CSS di-inline) menjadi satu file HTML mandiri.
import { writeFile, readFile } from "node:fs/promises";

const ORIGIN = "http://localhost:3000";
const OUT_ROOT = "C:/Users/dripw/Documents/sistem_reservasi_online bali pondok spa/reservasi-index.html";
const OUT_PUBLIC = "C:/Users/dripw/Documents/sistem_reservasi_online bali pondok spa/apps/web/public/reservasi-index.html";

const res = await fetch(`${ORIGIN}/reservasi`, { headers: { accept: "text/html" } });
if (!res.ok) throw new Error(`fetch /reservasi -> ${res.status}`);
let html = await res.text();

// 1. Kumpulkan stylesheet external
const cssHrefs = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="(\/_next\/static\/css\/[^"]+\.css)"[^>]*>/g)].map((m) => m[1]);

// 2. Inline tiap stylesheet (CSS-nya sendiri di-rewrite agar font/media tetap termuat)
let inlined = 0;
for (const href of cssHrefs) {
  const cssRes = await fetch(`${ORIGIN}${href}`);
  if (!cssRes.ok) throw new Error(`fetch css ${href} -> ${cssRes.status}`);
  let css = await cssRes.text();
  css = css.replaceAll("url(/_next/", `url(${ORIGIN}/_next/`);
  css = css.replaceAll('url("/_next/', `url("${ORIGIN}/_next/`);
  css = css.replaceAll("url('/_next/", `url('${ORIGIN}/_next/`);
  html = html.replace(new RegExp(`<link[^>]+href="${href.replace(/[/.]/g, "\\$&")}"[^>]*>`), `<style data-inlined-from="${href}">${css}</style>`);
  inlined += 1;
}

// 3. Sisanya (script, preload, gambar, link navigasi) diarahkan ke origin aktif
html = html.replaceAll('="/', `="${ORIGIN}/`);
html = html.replaceAll('="/_next/', `="${ORIGIN}/_next/`); // no-op aman
html = html.replaceAll("='/", `='${ORIGIN}/`);

// 4. Catat metadata ekspor di komentar awal
const stamp = new Date().toISOString();
html = html.replace("<!DOCTYPE html>", `<!DOCTYPE html>\n<!--\n  Ekspor statis dari ${ORIGIN}/reservasi\n  Diambil: ${stamp}\n  CSS di-inline (${inlined} stylesheet); aset & skrip menuju ${ORIGIN} (server lokal harus berjalan).\n-->`);

await writeFile(OUT_ROOT, html, "utf8");
await writeFile(OUT_PUBLIC, html, "utf8");

const size = Buffer.byteLength(html);
console.log(JSON.stringify({ ok: true, inlinedCss: inlined, bytes: size, out: [OUT_ROOT, OUT_PUBLIC] }, null, 2));
