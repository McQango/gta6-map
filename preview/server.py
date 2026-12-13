"""Optional single-worker PNG renderer for a locally served production build."""
import base64
import os
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import parse_qsl, urlencode, urlsplit

from playwright.sync_api import sync_playwright

SITE = "http://127.0.0.1:4173/gta6-map/"
LIMIT = 8192


class Preview(BaseHTTPRequestHandler):
    def log_message(self, *args):
        # Omit query strings, including user-supplied names and coordinates.
        pass

    def do_GET(self):
        if len(self.path) > LIMIT:
            return self.send_error(414)
        path = urlsplit(self.path)
        if path.path != "/map.png" or path.netloc or path.scheme:
            return self.send_error(404)
        params = parse_qsl(path.query, keep_blank_values=True)
        mode = dict(params).get("preview", "view")
        if mode not in {"view", "crop", "full"}:
            return self.send_error(400)
        params = [(k, v) for k, v in params if k != "preview"]
        params.append(("preview", mode))
        page = self.server.browser.new_page(
            viewport={"width": 960, "height": 640}, service_workers="block"
        )
        try:
            page.route("**/*", lambda r: r.continue_() if r.request.url.startswith(SITE)
                       else r.abort())
            page.goto(SITE + "?" + urlencode(params), wait_until="domcontentloaded", timeout=15000)
            encoded = page.locator("#map-preview").evaluate(
                """async img => {
                  await img.decode();
                  const blob = await (await fetch(img.src)).blob();
                  return new Promise((resolve,reject)=>{
                    const reader=new FileReader();
                    reader.onload=()=>resolve(reader.result.split(',')[1]);
                    reader.onerror=reject;
                    reader.readAsDataURL(blob);
                  });
                }""", timeout=15000)
            data = base64.b64decode(encoded, validate=True)
            if not data.startswith(b"\x89PNG\r\n\x1a\n"):
                return self.send_error(502)
        except Exception:
            return self.send_error(502, "Could not render local map")
        finally:
            page.close()
        self.send_response(200)
        self.send_header("Content-Type", "image/png")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)


if __name__ == "__main__":
    with sync_playwright() as runtime, HTTPServer(("127.0.0.1", 8787), Preview) as server:
        server.browser = runtime.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            server.serve_forever()
        finally:
            server.browser.close()
