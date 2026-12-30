import { DurableObject } from "cloudflare:workers";
import { newKeys, send } from "./webpush.js";

/* Only real push services: the server must not send requests to arbitrary addresses. */
const HOSTS = /(^|\.)(push\.apple\.com|fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const MAX = 20 * 60 * 1000;

/* One object per phone holds at most one planned signal. The object "keys" holds the signing keys. */
export class Rest extends DurableObject {
  async keys() {
    return this.ctx.blockConcurrencyWhile(async () => {
      let k = await this.ctx.storage.get("keys");
      if (!k) { k = await newKeys(); await this.ctx.storage.put("keys", k); }
      return k;
    });
  }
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
    if (req.method !== "POST" || (path !== "/rest" && path !== "/last")) return say({ error: "not found" }, 404);
    if (req.headers.get("Origin") !== env.ORIGIN) return say({ error: "origin" }, 403);
    const raw = await req.text();
    let b = null; try { b = raw.length < 4000 ? JSON.parse(raw) : null; } catch {}
    if (!check(b)) return say({ error: "bad request" }, 400);
    if (path === "/last") return say({ last: await env.REST.get(env.REST.idFromName("phone:" + b.sub.endpoint)).last() });
    /* The phone sends the time left, not the clock time: its clock may be wrong. */
    await env.REST.get(env.REST.idFromName("phone:" + b.sub.endpoint)).plan({ n: b.n, at: b.in ? Date.now() + b.in : 0, sub: { endpoint: b.sub.endpoint, keys: b.sub.keys && { p256dh: b.sub.keys.p256dh, auth: b.sub.keys.auth } }, title: b.title, body: b.body });
    return say({ ok: true });
  }
};
