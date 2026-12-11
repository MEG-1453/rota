/*
 * Rota, yerel sürüm: sayfanın veri katmanını yerel sunucuya (server.js) bağlar.
 * Sayfa verilere claude.use("db") ile ulaşır; burada aynı arayüzü fetch ile sağlıyoruz:
 *   db.collection(ad).onSnapshot(cb, hata)   -> GET  /api/c/<ad>  (+ /api/events ile canlı yenileme)
 *   db.collection(ad).doc(id).set(veri)      -> PUT    /api/c/<ad>/<id>
 *   db.collection(ad).doc(id).update(alanlar)-> PATCH  /api/c/<ad>/<id>
 *   db.collection(ad).doc(id).delete()       -> DELETE /api/c/<ad>/<id>
 * Yapay zekâ danışmanı (sample) yerelde yoktur; sayfa onu kendiliğinden kapatır.
 */
(function () {
  "use strict";
  if (window.claude && typeof window.claude.use === "function") return; // claude.ai içinde çalışıyorsa dokunma

  const listeners = new Set(); // { name, cb, err }
  let events = null;

  async function call(method, url, body) {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? {} : { "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!res.ok) {
      const e = new Error("http_" + res.status);
      e.code = res.status === 404 ? "not_found" : "server_error";
      throw e;
    }
    return res.status === 204 ? null : res.json();
  }

  async function pull(l) {
    try {
      const list = await call("GET", "/api/c/" + l.name);
      l.cb({
        metadata: { fromCache: false },
        docs: list.map(({ id, ...data }) => ({ id, data: () => data })),
      });
    } catch (e) {
      if (l.err) l.err(e);
    }
  }

  function startEvents() {
    if (events || !("EventSource" in window)) return;
    events = new EventSource("/api/events");
    events.addEventListener("change", (ev) => {
      let name = "";
      try { name = JSON.parse(ev.data).collection || ""; } catch (_) { /* yoksa hepsini yenile */ }
      for (const l of listeners) if (!name || l.name === name) pull(l);
    });
  }

  function collection(name) {
    const base = "/api/c/" + encodeURIComponent(name);
    return {
      doc(id) {
        const url = base + "/" + encodeURIComponent(id);
        return {
          set: (data) => call("PUT", url, data),
          update: (fields) => call("PATCH", url, fields),
          delete: () => call("DELETE", url),
        };
      },
      onSnapshot(cb, err) {
        const l = { name, cb, err };
        listeners.add(l);
        startEvents();
        pull(l);
        return () => listeners.delete(l);
      },
    };
  }

  const db = { collection };
  window.claude = {
    use: async (name) => (name === "db" ? db : null),
  };
})();
