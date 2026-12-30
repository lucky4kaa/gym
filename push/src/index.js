import { DurableObject } from "cloudflare:workers";
import { newKeys, send } from "./webpush.js";

/* Only real push services: the server must not send requests to arbitrary addresses. */
const HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX = 20 * 60 * 1000;
/* The log for finding lost signals: steps of the last day without push addresses. Readable only with the key behind this hash. */
const LOG_HASH = "92572a78528ec18d9a879e5e60179f282e32b7d0bf7a372674baddf88c6489cb";
/* The number of users is readable only with the key behind this hash. */
const STATS_HASH = "97bb41617c8dc675337b950118e1d6870ce7240939512646b9fef2b6dcd9a0b2";
const day = shift => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels" }).format(Date.now() - shift * 864e5);
const hex = async t => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)))].map(x => x.toString(16).padStart(2, "0")).join("");
async function note(env, endpoint, step, more) {
  try { await env.REST.get(env.REST.idFromName("log")).add({ t: Date.now(), phone: (await hex(endpoint)).slice(0, 6), host: new URL(endpoint).hostname, step, ...more }); } catch (e) { console.log(String(e)); }
}

/* One object per phone holds at most one planned signal. The object "keys" holds the signing keys. */
export class Rest extends DurableObject {
  async keys() {
    return this.ctx.blockConcurrencyWhile(async () => {
      let k = await this.ctx.storage.get("keys");
      if (!k) { k = await newKeys(); await this.ctx.storage.put("keys", k); }
      return k;
    });
  }
  async add(line) {
    const old = (await this.ctx.storage.get("log")) || [];
    await this.ctx.storage.put("log", old.filter(x => x.t > Date.now() - 864e5).concat(line).slice(-60));
    await this.ctx.storage.setAlarm(Date.now() + 864e5);
  }
  async log() { return (await this.ctx.storage.get("log")) || []; }
  async plan(job) {
    /* Requests can arrive out of order: the newest one wins. */
    if (job.n <= ((await this.ctx.storage.get("n")) || 0)) return;
    await this.ctx.storage.put("n", job.n);
    if (job.at) { await this.ctx.storage.put("job", job); await this.ctx.storage.setAlarm(job.at); }
    else {
      await this.ctx.storage.delete("job");
      await this.ctx.storage.setAlarm(Date.now() + MAX);
    }
  }
  /* Anonymous counter (object "stats"): a random number of a phone, its first and its last day. Nothing else is known or stored. */
  async hit(id, off) {
    const k = "u:" + id;
    if (off) { await this.ctx.storage.delete(k); return; }
    const old = await this.ctx.storage.get(k), now = day(0);
    if (old && old.l === now) return;
    if (!old && (await this.ctx.storage.list({ prefix: "u:" })).size >= 20000) return;
    await this.ctx.storage.put(k, { f: old ? old.f : now, l: now });
  }
  async stats() {
    const all = [...(await this.ctx.storage.list({ prefix: "u:" })).values()], since = (f, n) => all.filter(x => x[f] >= day(n - 1)).length;
    return { today: since("l", 1), week: since("l", 7), month: since("l", 30), total: all.length, fresh: since("f", 7) };
  }
  /* How the last signal went, so that the app can explain a missing notification. */
  async last() { return (await this.ctx.storage.get("last")) || null; }
  async alarm() {
    const job = await this.ctx.storage.get("job");
    if (!job) { await this.ctx.storage.deleteAll(); return; }
    await this.ctx.storage.delete("job");
    const keys = await this.env.REST.get(this.env.REST.idFromName("keys")).keys();
    let last;
    try {
      const res = await send(job.sub, JSON.stringify({ title: job.title, body: job.body, at: job.at }), keys, this.env.ORIGIN);
      last = { n: job.n, code: res.status, text: (await res.text()).slice(0, 200) };
    } catch (e) { last = { n: job.n, code: 0, text: String(e).slice(0, 200) }; }
    await this.ctx.storage.put("last", last);
    await note(this.env, job.sub.endpoint, "sent", { code: last.code, text: last.text, late: Date.now() - job.at });
    /* Another rest may have been planned while this one was being sent. */
    if (!(await this.ctx.storage.get("job"))) await this.ctx.storage.setAlarm(Date.now() + MAX);
  }
}

function check(b) {
  const text = (v, max) => typeof v === "string" && v.length <= max;
  if (!b || !b.sub || !text(b.sub.endpoint, 1000) || !Number.isFinite(b.n) || b.n > Date.now() + 5 * 60000) return false;
  let url; try { url = new URL(b.sub.endpoint); } catch { return false; }
  if (url.protocol !== "https:" || url.port || !HOSTS.test(url.hostname)) return false;
  if (!b.in) return true;
  return Number.isFinite(b.in) && b.in > 0 && b.in <= MAX && b.sub.keys && /^[\w-]{87}$/.test(b.sub.keys.p256dh) && /^[\w-]{22}$/.test(b.sub.keys.auth) && text(b.title, 80) && text(b.body, 120);
}

export default {
  async fetch(req, env) {
    const cors = { "Access-Control-Allow-Origin": env.ORIGIN, "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", Vary: "Origin" };
    const say = (o, status = 200) => Response.json(o, { status, headers: cors });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    const path = new URL(req.url).pathname;
    if (req.method === "GET" && path === "/key") return say({ key: (await env.REST.get(env.REST.idFromName("keys")).keys()).pub });
    if (req.method !== "POST" || !["/rest", "/last", "/got", "/log", "/hit", "/stats"].includes(path)) return say({ error: "not found" }, 404);
    if (req.headers.get("Origin") !== env.ORIGIN) return say({ error: "origin" }, 403);
    const raw = await req.text();
    let b = null; try { b = raw.length < 4000 ? JSON.parse(raw) : null; } catch {}
    if (path === "/log") return b && typeof b.key === "string" && (await hex(b.key)) === LOG_HASH ? say({ log: await env.REST.get(env.REST.idFromName("log")).log() }) : say({ error: "key" }, 403);
    const stats = () => env.REST.get(env.REST.idFromName("stats"));
    if (path === "/stats") return b && typeof b.key === "string" && (await hex(b.key)) === STATS_HASH ? say(await stats().stats()) : say({ error: "key" }, 403);
    if (path === "/hit") {
      if (!b || !/^[0-9a-f]{32}$/.test(b.id)) return say({ error: "bad request" }, 400);
      await stats().hit(b.id, b.off === true);
      return say({ ok: true });
    }
    if (!check(b)) return say({ error: "bad request" }, 400);
    if (path === "/got") { await note(env, b.sub.endpoint, "got", { text: String(b.text || "").slice(0, 100) }); return say({ ok: true }); }
    if (path === "/last") return say({ last: await env.REST.get(env.REST.idFromName("phone:" + b.sub.endpoint)).last() });
    /* The phone sends the time left, not the clock time: its clock may be wrong. */
    await env.REST.get(env.REST.idFromName("phone:" + b.sub.endpoint)).plan({ n: b.n, at: b.in ? Date.now() + b.in : 0, sub: { endpoint: b.sub.endpoint, keys: b.sub.keys && { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }, title: b.title, body: b.body });
    await note(env, b.sub.endpoint, b.in ? "plan" : "cancel", { in: b.in || 0 });
    return say({ ok: true });
  }
};
