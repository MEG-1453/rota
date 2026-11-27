#!/usr/bin/env node
/*
 * Rota — yerel sunucu
 * Bağımlılık yok: yalnızca Node.js (18+) yeterli.
 *   node server.js            -> http://127.0.0.1:4321
 *   PORT=5000 node server.js  -> farklı port
 * Veriler data/rota.json dosyasında tutulur (ilk açılışta data/ornek.json kopyalanır).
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
function loadData() {
  try {
    const raw = JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
    if (raw && typeof raw.nodes === "object" && raw.nodes) return raw;
  } catch (_) {
    /* first run or unreadable file: fall through */
  }
  let nodes = {};
  try {
    nodes = JSON.parse(fs.readFileSync(SAMPLE_FILE, "utf8")).nodes || {};
  } catch (_) {
    nodes = {};
  }
  // Sample items carry "offsetDays": their dates are placed relative to the first run.
  for (const doc of Object.values(nodes)) {
    if (!doc.date && Number.isFinite(doc.offsetDays)) {
      const d = new Date();
      d.setDate(d.getDate() + doc.offsetDays);
      doc.date = d.toISOString().slice(0, 10);
    }
    delete doc.offsetDays;
  }
  const data = { version: 1, nodes };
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

/* ---------- live updates (Server-Sent Events) ---------- */
const clients = new Set();
function broadcast() {
  for (const res of clients) res.write("event: change\ndata: {}\n\n");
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

function serveStatic(req, res, pathname) {
  const rel = pathname === "/" ? "index.html" : decodeURIComponent(pathname).replace(/^\/+/, "");
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) return send(res, 403, { error: "forbidden" });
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

  if (pathname === "/api/nodes" && req.method === "GET") {
    return send(res, 200, Object.entries(data.nodes).map(([id, doc]) => ({ id, ...doc })));
  }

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

  const m = pathname.match(/^\/api\/nodes\/([^/]+)$/);
  if (m) {
    const id = decodeURIComponent(m[1]);
    if (!ID_RE.test(id)) return send(res, 400, { error: "invalid_id" });
    try {
      if (req.method === "PUT") {
        data.nodes[id] = await readBody(req);
      } else if (req.method === "PATCH") {
        if (!data.nodes[id]) return send(res, 400, { error: "not_found" });
        data.nodes[id] = { ...data.nodes[id], ...(await readBody(req)) };
      } else if (req.method === "DELETE") {
        delete data.nodes[id];
      } else {
        return send(res, 405, { error: "method_not_allowed" });
      }
    } catch (_) {
      return send(res, 400, { error: "invalid_body" });
    }
    saveData(data);
    broadcast();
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
