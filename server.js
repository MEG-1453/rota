#!/usr/bin/env node
/*
 * Rota — yerel sunucu
 * Bağımlılık yok: yalnızca Node.js (18+) yeterli.
 *   node server.js            -> http://127.0.0.1:4321
 *   PORT=5000 node server.js  -> farklı port
 * Veriler data/rota.json dosyasında tutulur (ilk açılışta data/ornek.json kopyalanır).
 * ayarlar.json sayfaya her açılışta aktarılır (başlık, alanlar, hedef tarihi, konular…).
 */
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const PUBLIC = path.join(ROOT, "public");
const DATA_DIR = path.join(ROOT, "data");
const DATA_FILE = path.join(DATA_DIR, "rota.json");
const SAMPLE_FILE = path.join(DATA_DIR, "ornek.json");
const CONFIG_FILE = path.join(ROOT, "ayarlar.json");
const PORT = Number(process.env.PORT) || 4321;
const HOST = process.env.HOST || "127.0.0.1";
const ID_RE = /^[A-Za-z0-9_.~:@+-]{1,120}$/;
const COL_RE = /^[a-z]{1,24}$/;
const MAX_BODY = 1024 * 1024;

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
};

/* ---------- storage ---------- */
const pad = (n) => String(n).padStart(2, "0");
const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());

// Sample items carry relative dates so they look fresh on the first run:
//   "offsetDays": 14     -> date 14 days from today
//   step "mOffset": 2    -> the step waits until the month two months from now
function fromSample() {
  let nodes = {};
  try {
    nodes = JSON.parse(fs.readFileSync(SAMPLE_FILE, "utf8")).nodes || {};
  } catch (_) {
    nodes = {};
  }
  const now = new Date();
  for (const doc of Object.values(nodes)) {
    if (!doc.date && Number.isFinite(doc.offsetDays)) {
      const d = new Date(now);
      d.setDate(d.getDate() + doc.offsetDays);
      doc.date = ymd(d);
    }
    delete doc.offsetDays;
    for (const s of Array.isArray(doc.steps) ? doc.steps : []) {
      if (Number.isFinite(s.mOffset)) {
        const d = new Date(now.getFullYear(), now.getMonth() + s.mOffset, 1);
        s.m = d.getFullYear() + "-" + pad(d.getMonth() + 1);
      }
      delete s.mOffset;
    }
  }
  return nodes;
}

function loadData() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (raw && raw.collections && typeof raw.collections === "object") return raw;
    // Version 1 kept only work items under "nodes": move them over (old file kept as rota.v1.bak).
    if (raw && raw.nodes && typeof raw.nodes === "object") {
      const data = { version: 2, collections: { nodes: raw.nodes } };
      fs.copyFileSync(DATA_FILE, path.join(DATA_DIR, "rota.v1.bak"));
      saveData(data);
      return data;
    }
  } catch (_) {
    /* first run or unreadable file: fall through */
  }
  const data = { version: 2, collections: { nodes: fromSample() } };
  saveData(data);
  return data;
}

function saveData(data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DATA_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, DATA_FILE);
}

function loadConfig() {
  try {
    return JSON.parse(fs.readFileSync(CONFIG_FILE, "utf8"));
  } catch (_) {
    return {};
  }
}

let data = loadData();
const col = (name) => (data.collections[name] = data.collections[name] || {});

/* ---------- live updates (Server-Sent Events) ---------- */
const clients = new Set();
function broadcast(collection) {
  const msg = "event: change\ndata: " + JSON.stringify({ collection }) + "\n\n";
  for (const res of clients) res.write(msg);
}

/* ---------- helpers ---------- */
function send(res, status, body, type = "application/json; charset=utf-8") {
  res.writeHead(status, { "Content-Type": type, "Cache-Control": "no-store" });
  res.end(body === undefined ? "" : typeof body === "string" ? body : JSON.stringify(body));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(new Error("too_large"));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        const obj = JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
        if (!obj || typeof obj !== "object" || Array.isArray(obj)) throw new Error("bad");
        resolve(obj);
      } catch (e) {
        reject(e);
      }
    });
    req.on("error", reject);
  });
}

// index.html gets ayarlar.json inlined, so the page has its settings before it draws anything.
function serveIndex(res) {
  fs.readFile(path.join(PUBLIC, "index.html"), "utf8", (err, html) => {
    if (err) return send(res, 404, { error: "not_found" });
    const cfg = JSON.stringify(loadConfig()).replace(/</g, "\\u003c");
    send(res, 200, html.replace("/*ROTA_CONFIG*/{}", () => cfg), MIME[".html"]);
  });
}

function serveStatic(req, res, pathname) {
  if (pathname === "/" || pathname === "/index.html") return serveIndex(res);
  const rel = decodeURIComponent(pathname).replace(/^\/+/, "");
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC + path.sep)) return send(res, 403, { error: "forbidden" });
  fs.readFile(file, (err, buf) => {
    if (err) return send(res, 404, { error: "not_found" });
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(buf);
  });
}

/* ---------- routes ---------- */
const server = http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://localhost");

  if (pathname === "/api/config" && req.method === "GET") return send(res, 200, loadConfig());

  if (pathname === "/api/export" && req.method === "GET") {
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="rota-yedek.json"',
    });
    return res.end(JSON.stringify(data, null, 2));
  }

  if (pathname === "/api/events" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-store", Connection: "keep-alive" });
    res.write(": baglandi\n\n");
    clients.add(res);
    const ping = setInterval(() => res.write(": ping\n\n"), 25000);
    req.on("close", () => {
      clearInterval(ping);
      clients.delete(res);
    });
    return;
  }

  // GET /api/c/<collection>  -> every document in it
  const list = pathname.match(/^\/api\/c\/([^/]+)$/);
  if (list && req.method === "GET") {
    const name = decodeURIComponent(list[1]);
    if (!COL_RE.test(name)) return send(res, 400, { error: "invalid_collection" });
    return send(res, 200, Object.entries(data.collections[name] || {}).map(([id, doc]) => ({ id, ...doc })));
  }

  // PUT / PATCH / DELETE /api/c/<collection>/<id>
  const one = pathname.match(/^\/api\/c\/([^/]+)\/([^/]+)$/);
  if (one) {
    const name = decodeURIComponent(one[1]);
    const id = decodeURIComponent(one[2]);
    if (!COL_RE.test(name)) return send(res, 400, { error: "invalid_collection" });
    if (!ID_RE.test(id)) return send(res, 400, { error: "invalid_id" });
    const docs = col(name);
    try {
      if (req.method === "PUT") {
        docs[id] = await readBody(req);
      } else if (req.method === "PATCH") {
        if (!docs[id]) return send(res, 404, { error: "not_found" });
        docs[id] = { ...docs[id], ...(await readBody(req)) };
      } else if (req.method === "DELETE") {
        delete docs[id];
      } else {
        return send(res, 405, { error: "method_not_allowed" });
      }
    } catch (_) {
      return send(res, 400, { error: "invalid_body" });
    }
    saveData(data);
    broadcast(name);
    return send(res, 204);
  }

  if (req.method === "GET") return serveStatic(req, res, pathname);
  send(res, 404, { error: "not_found" });
});

server.on("error", (err) => {
  if (err.code === "EADDRINUSE") {
    console.log(`Rota zaten çalışıyor: http://${HOST}:${PORT}`);
    process.exit(0);
  }
  throw err;
});

server.listen(PORT, HOST, () => {
  console.log(`Rota çalışıyor: http://${HOST}:${PORT}`);
  console.log("Kapatmak için bu pencerede Ctrl+C.");
});
