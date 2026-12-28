/* Хранение для установленного приложения.
   Всё пишется сразу в IndexedDB на телефоне, копия уходит в файл data.json
   в личном репозитории GitHub. Приложение видит тот же интерфейс db, что и раньше. */
(function () {
  "use strict";
  var API = "https://api.github.com";
  var state = { docs: {}, gone: {} };
  var subs = [];

  /* ---------- язык: английский по умолчанию ---------- */
  window.LANG = function () { try { return localStorage.getItem("gym.lang") === "ru" ? "ru" : "en"; } catch (e) { return "en"; } };
  window.L = function (en, ru) { return window.LANG() === "ru" ? ru : en; };
  document.documentElement.lang = window.LANG();

  function copy(o) { return o === undefined ? undefined : JSON.parse(JSON.stringify(o)); }

  /* ---------- телефон ---------- */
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

  /* ---------- тот же интерфейс, что у базы артефакта ---------- */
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

  /* ---------- копия в GitHub ---------- */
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

  /* Для каждой записи побеждает самое позднее изменение, удаление тоже изменение. */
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
        var body = { message: "Тренировки", content: toBase64(JSON.stringify(merged)) };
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
    status: function () { return said() || (config() ? L("GitHub backup is on", "Копия в GitHub подключена") : L("Backup is off: history is only on this phone", "Копия не подключена: история только на этом телефоне")); },
    warning: function () { return !config() ? L("History backup is off", "Копия истории не подключена") : failed ? said() : ""; },
    /* Подключаемся только к закрытому репозиторию. */
    connect: function (repo, token) {
      var cfg = { repo: repo.trim().replace(/^https:\/\/github\.com\//, "").replace(/\/+$/, ""), token: token.trim() };
      if (!/^[\w.-]+\/[\w.-]+$/.test(cfg.repo) || !cfg.token) return Promise.reject(new Error(L("Fill in both fields: name/repository and token.", "Заполни оба поля: имя/репозиторий и токен.")));
      return call(cfg, "").then(function (res) {
        if (!res.ok) throw new Error(L("GitHub could not open this repository. Check the name and token.", "GitHub не открыл этот репозиторий. Проверь название и токен."));
        return res.json();
      }, function () { throw new Error(L("Cannot reach GitHub.", "Нет связи с GitHub.")); }).then(function (info) {
        if (!info.private) throw new Error(L("This repository is public. Choose a private one.", "Этот репозиторий открытый. Выбери закрытый (Private)."));
        localStorage.setItem("gym.sync", JSON.stringify(cfg));
        return sync().catch(function () { throw new Error(said()); });
      });
    },
    disconnect: function () { localStorage.removeItem("gym.sync"); clearTimeout(timer); report(); }
  };

  window.addEventListener("online", quiet);
  document.addEventListener("visibilitychange", quiet);
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js");
  later(500);
})();
