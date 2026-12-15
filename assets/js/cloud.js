/* =========================================================
   توّه، الربط بقاعدة البيانات (Supabase)
   - لو CONFIG.backend فاضي: ما يعمل شي، والموقع يشتغل زي نسخة العرض (كل شي في المتصفح).
   - الطلبات: كل طلب يتسجّل محلياً كالعادة، ويتبعت كمان للقاعدة. لو النت قطع يتحفظ
     في صندوق انتظار ويتبعت أول ما يرجع.
   - الزيارات: track.js يبعت الجلسة (مجمّعة) كل كم ثانية.
   - لوحة التحكم: دخول الأدمن بالإيميل وكلمة المرور، وبعدها تقرأ الطلبات والزيارات
     من القاعدة بدل المتصفح.
   المفتاح العام (anon) آمن يكون في الكود: الحماية في قواعد القاعدة (schema.sql).
   ========================================================= */
window.NUDJ_CLOUD = (function () {
  "use strict";
  const D = window.NUDJ, S = window.NUDJ_STORE;
  const B = (D && D.CONFIG && D.CONFIG.backend) || {};
  const URL0 = String(B.url || "").replace(/\/+$/, ""), KEY = String(B.key || "");
  const on = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(URL0) && KEY.length > 20;
  const OUT = "nudj_outbox", TOK = "nudj_adm_tok";
  const ls = { get(k, fb) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? fb : v; } catch (e) { return fb; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };

  async function call(path, opts) {
    opts = opts || {};
    const h = { apikey: KEY, "Content-Type": "application/json", Authorization: "Bearer " + (opts.token || KEY) };
    if (opts.prefer) h.Prefer = opts.prefer;
    const r = await fetch(URL0 + path, { method: opts.method || "GET", headers: h, body: opts.body ? JSON.stringify(opts.body) : undefined, keepalive: !!opts.keepalive });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (!r.ok) { const err = new Error((j && (j.message || j.error_description || j.msg)) || ("HTTP " + r.status)); err.status = r.status; throw err; }
    return j;
  }
  const rpc = (fn, args, token, keepalive) => call("/rest/v1/rpc/" + fn, { method: "POST", body: args, token, keepalive });

  /* ---------------- الطلبات: صندوق انتظار يتبعت ويُعاد المحاولة ---------------- */
  let flushing = false;
  async function flush() {
    if (!on || flushing || !navigator.onLine) return;
    flushing = true;
    try {
      let box = ls.get(OUT, []);
      while (box.length) {
        try { await rpc("place_order", { o: box[0] }); }
        catch (e) { if (!e.status || e.status >= 500 || e.status === 429) break; } /* خطأ في البيانات نفسها: نتخطاه عشان ما يعلّق الباقي */
        box = ls.get(OUT, []); box.shift(); ls.set(OUT, box);
      }
    } finally { flushing = false; }
  }
  if (on && S && S.orders && S.orders.create) {
    const c0 = S.orders.create;
    S.orders.create = function () {
      const o = c0.apply(this, arguments);
      if (o) { const box = ls.get(OUT, []); box.push(o); ls.set(OUT, box.slice(-50)); flush(); }
      return o;
    };
    window.addEventListener("online", flush);
    setTimeout(flush, 1500);
  }

  /* ---------------- الزيارات ---------------- */
  let tTimer = 0, last = null;
  function track(vid, s) {
    if (!on || !s) return;
    last = { vid, s };
    clearTimeout(tTimer);
    tTimer = setTimeout(send, 4000);
  }
  function send(keepalive) {
    if (!last) return; const x = last; last = null;
    rpc("track", { sid: x.s.id, vid: x.vid, s: x.s }, null, keepalive).catch(() => { });
  }
  window.addEventListener("pagehide", () => { if (last) { clearTimeout(tTimer); send(true); } });

  /* ---------------- الزبون: حالة طلبه وإلغاؤه ---------------- */
  const phoneOf = o => (o && ((o.user && o.user.phone) || (o.address && o.address.phone))) || "";
  async function orderStatus(o) {
    if (!on || !o || !phoneOf(o)) return null;
    const r = await rpc("order_status", { p_id: o.id, p_phone: phoneOf(o) });
    return r && r[0] || null;
  }
  if (on && S && S.orders && S.orders.cancel) {
    const x0 = S.orders.cancel;
    S.orders.cancel = function (id) {
      const o = S.orders.get(id), ok = x0.apply(this, arguments);
      if (ok && phoneOf(o)) rpc("cancel_order", { p_id: id, p_phone: phoneOf(o) }).catch(() => { });
      return ok;
    };
  }

  /* ---------------- الأدمن ---------------- */
  const tok = () => { try { return JSON.parse(sessionStorage.getItem(TOK)) || null; } catch (e) { return null; } };
  const setTok = t => { try { t ? sessionStorage.setItem(TOK, JSON.stringify(t)) : sessionStorage.removeItem(TOK); } catch (e) { } };
  function keep(j) { setTok({ a: j.access_token, r: j.refresh_token, exp: Date.now() + (j.expires_in || 3600) * 1000 - 60e3, email: j.user && j.user.email }); }
  async function token() {
    const t = tok(); if (!t) return null;
    if (Date.now() < t.exp) return t.a;
    try { keep(await call("/auth/v1/token?grant_type=refresh_token", { method: "POST", body: { refresh_token: t.r } })); return tok().a; }
    catch (e) { setTok(null); return null; }
  }
  const admin = {
    cache: { orders: null, sessions: null, at: 0 },
    signedIn: () => !!tok(),
    email: () => (tok() || {}).email || "",
    async login(email, password) {
      keep(await call("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } }));
      const ok = await rpc("is_admin", {}, await token());
      if (!ok) { setTok(null); const e = new Error("هذا الحساب مو أدمن"); e.status = 403; throw e; }
      return true;
    },
    logout() { setTok(null); admin.cache = { orders: null, sessions: null, at: 0 }; },
    /* يقرأ الطلبات (آخر 3000) والجلسات (آخر 400 يوم) في الذاكرة، ولوحة التحكم تحسب منها */
    async load() {
      const t = await token(); if (!t) throw Object.assign(new Error("انتهت الجلسة"), { status: 401 });
      const since = new Date(Date.now() - 400 * 864e5).toISOString();
      const [ord, ses] = await Promise.all([
        call("/rest/v1/orders?select=id,status,log,data&order=created_at.desc&limit=3000", { token: t }),
        call("/rest/v1/sessions?select=vid,data&started_at=gte." + encodeURIComponent(since) + "&order=started_at.asc&limit=50000", { token: t })
      ]);
      admin.cache.orders = (ord || []).map(r => Object.assign({}, r.data, { id: r.id, status: r.status, log: r.log }));
      admin.cache.sessions = (ses || []).map(r => Object.assign({}, r.data, { vid: r.vid }));
      admin.cache.at = Date.now();
      return admin.cache;
    },
    /* نحدّث الشاشة فوراً، ونرجّع الحالة القديمة لو القاعدة رفضت */
    setStatus(id, st) {
      const o = (admin.cache.orders || []).find(x => x.id === id); if (!o) return false;
      const prev = { status: o.status, log: o.log };
      o.status = st; o.log = (o.log || []).concat([{ s: st, t: Date.now() }]);
      token().then(t => { if (!t) throw new Error("انتهت الجلسة"); return rpc("set_order_status", { p_id: id, p_status: st }, t); })
        .catch(e => { Object.assign(o, prev); window.dispatchEvent(new CustomEvent("nudj:cloud-error", { detail: e.message || "تعذّر الحفظ" })); });
      return true;
    }
  };

  return { on, track, orderStatus, admin, flush };
})();
