/* Storage for the installed app.
   Everything is written to IndexedDB on the phone at once; a copy goes to data.json
   in a private GitHub repository. The app sees the same db interface as before. */
(function () {
  "use strict";
  var API = "https://api.github.com";
  var state = { docs: {}, gone: {} };
  var subs = [];

  /* ---------- language: English by default ---------- */
  window.LANG = function () { try { var l = localStorage.getItem("gym.lang"); return window.LANGS[l] ? l : "en"; } catch (e) { return "en"; } };
  window.L = function (en, ru) {
    var lang = window.LANG();
    if (lang === "en") return en;
    if (lang === "ru") return ru;
    var nums = String(en).match(/\d+/g) || [], t = window.I18N[lang][String(en).replace(/\d+/g, "#")];
    if (t === undefined) { console.warn("No translation:", en); return en; }
    return t.replace(/#/g, function () { return nums.shift(); });
  };
  document.documentElement.lang = window.LANG();

  function copy(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }

  /* ---------- phone ---------- */
  var idb = new Promise(function (ok, no) {
    var r = indexedDB.open("gym", 1);
    r.onupgradeneeded = function () { r.result.createObjectStore("kv"); };
    r.onsuccess = function () { ok(r.result); };
    r.onerror = function () { no(r.error); };
  });
  var ready = idb.then(function (d) {
    return new Promise(function (ok, no) {
      var r = d.transaction("kv").objectStore("kv").get("state");
      r.onsuccess = function () { if (r.result) state = r.result; ok(); };
      r.onerror = function () { no(r.error); };
    });
  });
  function persist() {
    return idb.then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction("kv", "readwrite");
        t.objectStore("kv").put(state, "state");
        t.oncomplete = ok;
        t.onerror = t.onabort = function () { no(t.error); };
      });
    });
  }
  function notify() { subs.forEach(function (f) { f(); }); }

  function write(path, data) {
    return ready.then(function () {
      if (data) { state.docs[path] = copy(data); delete state.gone[path]; }
      else { delete state.docs[path]; state.gone[path] = Date.now(); }
      return persist();
    }).then(function () { notify(); later(4000); });
  }

  /* ---------- same interface as the artifact database ---------- */
  function subscribe(fire, error) {
    subs.push(fire);
    ready.then(fire, error);
  }
  function docSnap(path, id) {
    var d = copy(state.docs[path]);
    return { id: id, exists: !!d, data: function () { return d; }, metadata: { fromCache: false } };
  }
  function querySnap(name) {
    var docs = Object.keys(state.docs)
      .filter(function (k) { return k.indexOf(name + "/") === 0; })
      .map(function (k) { return docSnap(k, k.slice(name.length + 1)); });
    return { docs: docs, size: docs.length, metadata: { fromCache: false } };
  }
  var db = {
    doc: function (path) {
      return {
        set: function (v) { return write(path, v); },
        delete: function () { return write(path, null); },
        onSnapshot: function (cb, err) { subscribe(function () { cb(docSnap(path, path.split("/").pop())); }, err); }
      };
    },
    collection: function (name) {
      var q = {
        where: function () { return q; }, orderBy: function () { return q; }, limit: function () { return q; },
        get: function () { return ready.then(function () { return querySnap(name); }); },
        onSnapshot: function (cb, err) { subscribe(function () { cb(querySnap(name)); }, err); }
      };
      return q;
    }
  };

  var downloads = {
    save: function (o) {
      var file = new File([o.data], o.filename, { type: "text/csv" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file] }).catch(function (e) {
          if (e.name === "AbortError") e = { code: "declined", message: "cancel" };
          throw e;
        });
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(file);
      a.download = o.filename;
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 10000);
      return Promise.resolve();
    }
  };

  window.claude = {
    use: function (n) { return Promise.resolve(n === "db" ? db : n === "downloads" ? downloads : null); }
  };

  /* ---------- GitHub backup ---------- */
  function owner() { try { return localStorage.getItem("gym.owner") || (config() || {}).repo || ""; } catch (e) { return ""; } }
  var GUIDE = [
    "# Workout log",
    "",
    "This private repository belongs to one user of the gym tracker https://lucky4kaa.github.io/gym/. The app on the phone writes `data.json`. You are the user's training coach.",
    "",
    "## Reading",
    "",
    "When the user finishes a workout or asks about training, read the latest `data.json` first; the phone updates it at any time.",
    "",
    "`{ \"docs\": { \"workouts/<id>\": {...}, \"meta/plan\": {...}, \"coach/<date>\": {...} }, \"gone\": {...} }`",
    "",
    "- A workout has `date`, `day`, `status` (`active` or `done`) and `exercises[].sets[]` with `w` (kg), `r` (reps), `done`; an exercise can have `note` and `replaced`. `duration` is the workout time in seconds.",
    "- `meta/plan` is the plan in use: `days[].exercises[]` with `sets`, `min`, `max` reps and `rest` seconds. Exercise names are in English. A Day can have a `title`, the plan a `name` and an `id`.",
    "- `plans/<id>` are the user's other plans, `single/<id>` (`title`, `exercises`) are workouts outside any plan. A workout has `title`, `plan` (the id of its plan) or `single`.",
    "",
    "## Writing",
    "",
    "- You may write only `docs[\"coach/YYYY-MM-DD\"]`: calendar notes and one-off changes. Do not edit `workouts/*` or `meta/plan` unless the user asks.",
    "- Read the file right before writing. If the write is rejected, read again and redo it. Never force-push. If you cannot write, tell the user the changes in the chat.",
    "- Record: `{ date, day, note, changes: [...], updatedAt }`. `date` equals the key; `updatedAt` is the current time in ms, raise it on every edit.",
    "- With `day` (the number of the Day in `meta/plan`, from 1) the changes apply to one finished workout of that Day, from 3 days before `date` to 6 days after, and Home and the calendar show that Day on `date` instead of its usual weekday (up to 3 days away). If `meta/plan` has an `id`, copy it to `plan`. Without `day` it is only a note.",
    "- `changes[]`: `name` (exactly as in `meta/plan`), then any of `skip`, `sets`, `min`, `max`, `rest`, `w` (kg), `r`, `replace`, `tip` (short text). Names for `replace`: https://raw.githubusercontent.com/lucky4kaa/gym/main/exercises.js",
    "- To remove a record, delete it from `docs` and put the current time in ms in `gone` under the same key.",
    "",
    "## Coaching",
    "",
    "- Reply in the user's language. Before the first advice ask about goal, experience, injuries and health conditions.",
    "- You cannot diagnose. Pain that is sharp or does not go away needs a doctor.",
    ""
  ].join("\n");
  function config() {
    try { return JSON.parse(localStorage.getItem("gym.sync")); } catch (e) { return null; }
  }
  var timer = null, running = null, again = false, note = null, failed = false;

  function said() { return note ? L(note[0], note[1]) : ""; }
  function report(en, ru, isError) {
    note = en ? [en, ru] : null; failed = !!isError;
    if (window.gymSync.onchange) window.gymSync.onchange();
  }
  function call(cfg, path, opts) {
    opts = opts || {};
    return fetch(API + "/repos/" + cfg.repo + path, {
      method: opts.method || "GET",
      cache: "no-store",
      headers: {
        Authorization: "Bearer " + cfg.token,
        Accept: opts.accept || "application/vnd.github+json"
      },
      body: opts.body
    });
  }
  function fail(res) { var e = new Error("github " + res.status); e.status = res.status; return e; }
  function toBase64(text) {
    var b = new TextEncoder().encode(text), s = "";
    for (var i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
    return btoa(s);
  }
  function fromBase64(b64) {
    var s = atob(b64.replace(/\s/g, ""));
    return new TextDecoder().decode(Uint8Array.from(s, function (c) { return c.charCodeAt(0); }));
  }

  /* For each record the latest change wins; a deletion is a change too. */
  function merge(a, b) {
    var out = { docs: {}, gone: {} }, keys = {};
    [a.docs, a.gone, b.docs, b.gone].forEach(function (m) { Object.keys(m).forEach(function (k) { keys[k] = 1; }); });
    Object.keys(keys).sort().forEach(function (k) {
      var x = a.docs[k], y = b.docs[k];
      var doc = !x ? y : !y ? x : (y.updatedAt || 0) > (x.updatedAt || 0) ? y : x;
      var gone = Math.max(a.gone[k] || 0, b.gone[k] || 0);
      if (doc && (doc.updatedAt || 0) > gone) out.docs[k] = doc;
      else if (gone) out.gone[k] = gone;
    });
    return out;
  }
  function stable(o) {
    if (Array.isArray(o)) return "[" + o.map(stable).join(",") + "]";
    if (o && typeof o === "object") return "{" + Object.keys(o).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(o[k]); }).join(",") + "}";
    return JSON.stringify(o);
  }

  function pull(cfg) {
    return call(cfg, "/contents/data.json", { accept: "application/vnd.github.object+json" }).then(function (res) {
      if (res.status === 404) return { sha: null, data: { docs: {}, gone: {} } };
      if (!res.ok) throw fail(res);
      return res.json().then(function (f) {
        var text = f.content && f.encoding === "base64"
          ? Promise.resolve(fromBase64(f.content))
          : call(cfg, "/contents/data.json", { accept: "application/vnd.github.raw+json" }).then(function (r) {
              if (!r.ok) throw fail(r);
              return r.text();
            });
        return text.then(function (t) {
          var d = JSON.parse(t);
          if (!d || !d.docs) throw new Error("bad file");
          return { sha: f.sha, data: { docs: d.docs, gone: d.gone || {} } };
        });
      });
    });
  }

  function once(cfg, tries) {
    return ready.then(function () { return pull(cfg); }).then(function (remote) {
      var merged = merge(state, remote.data);
      var local = stable(merged) === stable(state) ? Promise.resolve() : (state = merged, persist().then(notify));
      return local.then(function () {
        if (stable(merged) === stable(remote.data)) return;
        var body = { message: "Workouts", content: toBase64(JSON.stringify(merged)) };
        if (remote.sha) body.sha = remote.sha;
        return call(cfg, "/contents/data.json", { method: "PUT", body: JSON.stringify(body) }).then(function (res) {
          if (res.ok) return;
          if ((res.status === 409 || res.status === 422) && tries < 3) return once(cfg, tries + 1);
          throw fail(res);
        });
      });
    });
  }

  function sync() {
    clearTimeout(timer);
    var cfg = config();
    if (!cfg) return Promise.resolve();
    if (running) { again = true; return running; }
    report("Saving backup…", "Отправляю копию…");
    running = once(cfg, 0).then(function () {
      running = null;
      var t = new Date();
      var hm = ("0" + t.getHours()).slice(-2) + ":" + ("0" + t.getMinutes()).slice(-2);
      report("Backed up to GitHub at " + hm, "Копия в GitHub сохранена в " + hm);
      if (again) { again = false; later(1000); }
    }, function (e) {
      running = null; again = false;
      var denied = e.status === 401 || e.status === 403 || e.status === 404;
      var msg = denied ? ["GitHub rejected the token. Set up the backup again.", "GitHub не принял токен. Настрой копию заново."]
        : e.message === "bad file" ? ["The backup file on GitHub is damaged. Leaving it as is.", "Файл копии в GitHub повреждён, не трогаю его."]
        : ["Backup not sent. Workouts are on the phone, will retry.", "Копия не отправлена. Тренировки на телефоне, повторю позже."];
      report(msg[0], msg[1], true);
      if (!denied) later(30000);
      throw e;
    });
    return running;
  }
  function quiet() { sync().catch(function () {}); }
  function later(ms) { clearTimeout(timer); if (config()) timer = setTimeout(quiet, ms); }

  window.gymSync = {
    onchange: null,
    repo: function () { var c = config(); return c ? c.repo : ""; },
    status: function () { return said() || (config() ? L("GitHub backup is on", "Копия в GitHub подключена") : L("Not signed in: history is only on this phone", "Вход не выполнен: история только на этом телефоне")); },
    warning: function () { return !config() ? L("Not signed in, history is not backed up", "Вход не выполнен, копии истории нет") : failed ? said() : ""; },
    /* Connect to private repositories only. */
    connect: function (repo, token) {
      var cfg = { repo: repo.trim().replace(/^https:\/\/github\.com\//, "").replace(/\/+$/, ""), token: token.trim() };
      if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo) || !cfg.token) return Promise.reject(new Error(L("Fill in both fields: name/repository and token.", "Заполни оба поля: имя/репозиторий и токен.")));
      return call(cfg, "").then(function (res) {
        if (!res.ok) throw new Error(L("GitHub could not open this repository. Check the name and token.", "GitHub не открыл этот репозиторий. Проверь название и токен."));
        return res.json();
      }, function () { throw new Error(L("Cannot reach GitHub.", "Нет связи с GitHub.")); }).then(function (info) {
        if (!info.private) throw new Error(L("This repository is public. Choose a private one.", "Этот репозиторий открытый. Выбери закрытый (Private)."));
        cfg.repo = info.full_name || cfg.repo;
        /* One account per phone at a time, otherwise two people's workouts would be merged. */
        var own = owner();
        if (own && own.toLowerCase() !== cfg.repo.toLowerCase()) throw new Error(L("This phone holds the data of {r}. Sign out first.", "На телефоне данные аккаунта {r}. Сначала выйди из него.").replace("{r}", own));
        localStorage.setItem("gym.owner", cfg.repo);
        localStorage.setItem("gym.sync", JSON.stringify(cfg));
        return sync().catch(function () { throw new Error(said()); });
      });
    },
    /* Send everything, then remove this person's data, token and links from the phone. */
    signOut: function () {
      if (!config()) return Promise.reject(new Error(L("Sign in first.", "Сначала войди.")));
      return sync().then(sync).then(function () {
        clearTimeout(timer);
        state = { docs: {}, gone: {} };
        return persist();
      }).then(function () {
        Object.keys(localStorage).forEach(function (k) { if (k.indexOf("gym.") === 0 && k !== "gym.lang" && k !== "gym.visit") localStorage.removeItem(k); });
      });
    },
    /* Instructions for the person's own AI, in their own repository. Existing files are left alone. */
    prepareAI: function () {
      var cfg = config();
      if (!cfg) return Promise.reject(new Error(L("Sign in to your account first (step 2).", "Сначала войди в аккаунт (шаг 2).")));
      var add = function (name, text) {
        return call(cfg, "/contents/" + name).then(function (res) {
          if (res.ok) return;
          if (res.status !== 404) throw fail(res);
          return call(cfg, "/contents/" + name, { method: "PUT", body: JSON.stringify({ message: "Add instructions for the AI coach", content: toBase64(text) }) }).then(function (r) { if (!r.ok) throw fail(r); });
        });
      };
      return add("CLAUDE.md", GUIDE).then(function () { return add("AGENTS.md", GUIDE); }).catch(function () {
        throw new Error(L("Could not write to your repository. Check the internet and the token.", "Не удалось записать в твой репозиторий. Проверь интернет и токен."));
      });
    }
  };

  window.addEventListener("online", quiet);
  document.addEventListener("visibilitychange", quiet);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
  later(500);
})();
