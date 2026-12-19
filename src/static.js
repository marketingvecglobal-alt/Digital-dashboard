// Tệp tĩnh công khai (logo, favicon, ảnh chia sẻ, manifest, robots). Không chứa số liệu.

import f0 from "../public/favicon.ico";
import f1 from "../public/favicon-32.png";
import f2 from "../public/apple-touch-icon.png";
import f3 from "../public/icon-192.png";
import f4 from "../public/icon-512.png";
import f5 from "../public/logo-vec.png";
import f6 from "../public/og.png";
import f7 from "../public/robots.txt";
import f8 from "../public/site.webmanifest";
const FILES = {
  "/favicon.ico": [f0, "image/x-icon"],
  "/favicon-32.png": [f1, "image/png"],
  "/apple-touch-icon.png": [f2, "image/png"],
  "/icon-192.png": [f3, "image/png"],
  "/icon-512.png": [f4, "image/png"],
  "/logo-vec.png": [f5, "image/png"],
  "/og.png": [f6, "image/png"],
  "/robots.txt": [f7, "text/plain; charset=utf-8"],
  "/site.webmanifest": [f8, "application/manifest+json"],
};
export function staticFile(pathname) {
  const f = FILES[pathname];
  if (!f) return null;
  return new Response(f[0], { headers: { "Content-Type": f[1], "Cache-Control": "public, max-age=86400" } });
}
