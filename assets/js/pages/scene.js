/* =========================================================
   نُضْج: جولة في الملحمة (صفحة المتجر)
   غرفتان على مسار واحد:
   1) الحيطة والثلاجة: القطع معلّقة على خطّافات وفي ثلاجة العرض، والشيف واقف
      يعلّق على ما تمرّ عليه، ولو تأخرت يرمي نكتة أو اقتراح.
   2) خشبة التقطيع: الجزار يستلم القطعة، تختار التقطيع والوزن والتتبيل،
      يقطّعها ويلفّها بورق الجزّار وتنزل في السلة.
   ========================================================= */
(function () {
  "use strict";
  const host = document.getElementById("scene");
  const D = window.NUDJ, U = window.NUDJ_UI, S = window.NUDJ_STORE, A = window.NUDJ_APP;
  if (!host || !D || !U || !S) return;
  const L = D.L || (a => a), R = D.R || "", esc = U.esc;
  const EN = D.lang === "en";
  const reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const rnd = a => a[Math.floor(Math.random() * a.length)];
  const fill = (s, o) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] != null ? o[k] : "");

  const animals = D.activeAnimals().filter(a => D.cutsOf(a.k).some(p => p.sold !== "piece"));
  if (!animals.length) return;
  const st = { a: animals[0].k, room: "wall", p: null, o: {}, busy: false, idleN: 0 };

  /* ---------------- الكلام ---------------- */
  const LINES = {
    hello: [
      L("حيّاك! خذ راحتك وتفرّج، وأي قطعة تشدّك أشرح لك عنها.", "Welcome in! Take your time, and I'll tell you about anything that catches your eye."),
      L("هلا والله. اللي على الحيطة بالعظم، واللي في الثلاجة جاهز للتقطيع.", "Hey there. Bone-in on the wall, the rest is chilling in the case.")
    ],
    jokes: [
      L("خذ راحتك، اللحم ما راح يطير. بس الريش عليها طلب اليوم.", "No rush, the meat isn't going anywhere. The rack is popular today though."),
      L("محتار بين قطعتين؟ خذ الثنتين. أمزح… يمكن.", "Torn between two cuts? Take both. Kidding… mostly."),
      L("الشيف يقول إنه جاهز، وأنا أقول لا تستعجل. الطبخة الزينة تبدأ من اختيار زين.", "The chef says he's ready. I say take your time, a good meal starts with a good pick."),
      L("افتح الثلاجة وقلّب براحتك، اسحب يمين ويسار. محد يحاسبك على الفرجة.", "Open the case and browse, swipe left and right. Looking is free."),
      L("اللي يطبخ الموزة على عجل، يأكلها على مهل.", "Rush a shank and you'll be chewing all night."),
      L("الستيك يرتاح خمس دقايق قبل التقطيع. مثلك الحين وأنت تختار.", "A steak rests five minutes before slicing. Just like you, browsing right now."),
      L("السؤال اللي يحيّر الكل: كم كيلو للشخص؟ تقريباً ثلث كيلو في المشاوي، والباقي على حسب الشهية.", "The big question: how much per person? About a third of a kilo for a BBQ. The rest depends on appetite."),
      L("التندرلوين أطرى قطعة في الذبيحة… وأغلاها. الطراوة لها ثمن.", "Tenderloin: the most tender cut… and the priciest. Tenderness has a price."),
      L("الرقبة أرخص قطعة وأغنى مرق. سرّ يعرفه أهل الطبخ، لا تعلّم أحد.", "Neck is the cheapest cut and makes the richest broth. Kitchen secret, keep it between us.")
    ],
    sugg: [
      L("جرّب {name}: {short}.", "Try the {name}: {short}."),
      L("لو ناوي على {use}، {name} اختيار ما يخيّب.", "Cooking {use}? The {name} won't let you down."),
      L("شايف {name}؟ {short}. وسعرها {price}.", "See the {name}? {short}. {price}.")
    ],
    hover: [
      L("{name}: {short}.", "{name}: {short}."),
      L("{name}… {short}. تنفع لـ {uses}.", "{name}… {short}. Good for {uses}.")
    ],
    pickChef: [
      L("كفو! الشيف يكمّل معك التقطيع والتتبيل.", "Great pick! The chef will sort out the cut and marinade with you."),
      L("ذوقك حلو! تعال للشيف، يجهّزها لك على كيف طبختك.", "Good taste! Head to the chef, he'll prep it for your dish.")
    ],
    butcherHi: [
      L("{name}؟ اختيار موفّق. كيف تبي أجهّزها لك؟", "{name}? Great choice. How should I prep it?"),
      L("وريني… {name}! علّمني وش التقطيع والوزن، وأبشر.", "Let me see… {name}! Tell me the cut and weight and it's done.")
    ],
    prep: [
      L("{prep}، تمام. {d}.", "{prep}, got it. {d}."),
      L("أبشر، {prep}. {d}.", "Sure thing, {prep}. {d}.")
    ],
    kg: [
      L("{kg} تكفي تقريباً {n}.", "{kg} feeds about {n}."),
      L("{kg}؟ زين، هذي تكفي {n} تقريباً.", "{kg}? Nice, that's roughly {n}.")
    ],
    mar: [
      L("تتبيلة {n}؟ ذوقك عالي.", "{n} marinade? You know what you're doing."),
      L("{n}… هذي التتبيلة اللي أحبها شخصياً.", "{n}… my personal favourite.")
    ],
    marNone: [L("بدون تتبيل؟ تبي تتبّلها على كيفك. أحترم ذوقك.", "Plain? You like to be in control. Respect.")],
    skew: [L("أسيّخها لك وتجيك جاهزة على الجمر.", "I'll skewer it so it goes straight on the coals.")],
    size: [L("{l}، حوالي {kg} كجم بعد التجهيز.", "{l}, about {kg} kg after prep.")],
    style: [L("{n}: {d}.", "{n}: {d}.")],
    butcherIdle: [
      L("السكين جاهزة، وأنا جاهز… باقي أنت.", "The knife's ready, I'm ready… just waiting on you."),
      L("لا تشيل هم التقطيع، مجاني على أي شكل تبيه.", "Don't worry about the cutting, it's free, any style."),
      L("خذ وقتك، بس ترى القطعة تبي تروح البيت.", "Take your time, but this cut wants to go home.")
    ],
    chopping: [L("دقيقة… طق، طق، طق.", "One sec… chop, chop, chop.")],
    done: [
      L("جاهزة وملفوفة بورق الجزّار، ونزلت في سلتك.", "Done, wrapped in butcher paper and in your cart."),
      L("تفضّل! صارت في السلة. تبي قطعة ثانية؟", "Here you go! It's in your cart. Fancy another cut?")
    ],
    back: [
      L("هلا بك مرة ثانية. وش نختار هالمرة؟", "Back again? The wall's waiting. What's next?"),
      L("زين، نكمّل؟ عندي لك اقتراح لو تبي.", "Nice. Shall we keep going? I've got ideas.")
    ]
  };

  /* ---------------- المنتجات ---------------- */
  const pool = () => D.live(D.cutsOf(st.a)).filter(p => p.sold === "kg" || p.sold === "carcass");
  const hangs = p => p.sold === "carcass" || p.bone;
  const curT = n => U.cur(n).replace(/<[^>]+>/g, "");
  const price = p => p.sold === "carcass" ? L("من ", "from ") + curT(Math.min.apply(null, p.sizes.map(s => s.p))) : curT(p.price) + " / " + L("كجم", "kg");
  const usesTxt = p => (p.uses || []).map(u => (D.USES[u] || {}).n).filter(Boolean).slice(0, 2).join(L(" و", " and "));
  const vars = p => ({ name: p.name, short: (p.short || "").replace(/[.،]$/, ""), price: price(p), uses: usesTxt(p) || L("أي طبخة", "anything"), use: ((D.USES[(p.uses || [])[0]] || {}).n) || L("طبخة", "a cook") });
  const imgOf = p => p.img || (p.gallery && p.gallery[0]) || "";
  const pic = (p, cls) => { const s = imgOf(p); return s ? `<img class="${cls}" src="${esc(s)}" alt="" loading="lazy" decoding="async">` : `<span class="${cls} is-ph"></span>`; };
  const people = kg => { const n = Math.max(1, Math.round(kg / 0.35)); return n === 1 ? L("شخص واحد", "one person") : n === 2 ? L("شخصين", "two people") : EN ? n + " people" : n + (n <= 10 ? " أشخاص" : " شخص"); };

  /* ---------------- الهيكل ---------------- */
  const hook = '<svg class="sc-hook" viewBox="0 0 24 60" aria-hidden="true"><path d="M12 2v6M12 8c6 0 7 9 0 9s-6 9 0 13c6 4 6 12 0 13" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  const cast = (k, on) => `<figure class="sc-ch sc-ch--${k}${on ? " is-on" : ""}" data-ch="${k}" aria-hidden="true"><img src="${R}assets/img/site/${k}-pose.webp" alt="" decoding="async"></figure>`;
  const RTL = document.documentElement.dir === "rtl";
  const arrow = d => `<button type="button" class="sc-arrow sc-arrow--${d > 0 ? "next" : "prev"}" data-slide="${d}" aria-label="${d > 0 ? L("التالي", "Next") : L("السابق", "Previous")}">${U.icon((d > 0) === RTL ? "chevL" : "chevR", "", 2.4)}</button>`;

  host.innerHTML = `
  <div class="sc-head">
    <div><span class="kicker"><b>●</b> ${L("جولة في الملحمة", "Inside the butcher shop")}</span>
      <h2>${L("اختر من الثلاجة، والشيف يجهّزها لك", "Pick from the case, the chef preps it for you")}</h2></div>
    <div class="sc-head__r">
      <div class="chips-row chips-row--sm sc-animals" role="radiogroup" aria-label="${L("الماشية", "Animal")}">${animals.map((a, i) => `<button type="button" role="radio" aria-checked="${i === 0}" data-sc-a="${a.k}">${esc(a.n)}</button>`).join("")}</div>
      <a class="seeall" href="#grid">${L("أو تصفّح القائمة", "Or browse the list")}</a>
    </div>
  </div>
  <div class="sc-stage tone-dark" data-room="wall">
    <div class="sc-track">
      <section class="sc-room sc-room--wall" aria-label="${L("الحيطة وثلاجة العرض", "The wall and the display case")}">
        <div class="sc-lights" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="sc-wall"><div class="sc-rail" aria-hidden="true"></div><div class="sc-hooks" data-hooks></div></div>
        <div class="sc-case" data-open="false">
          <div class="sc-case__in">${arrow(-1)}<div class="sc-case__row" data-case></div>${arrow(1)}</div>
          <button type="button" class="sc-doors" data-fridge aria-label="${L("افتح الثلاجة", "Open the case")}"><i class="sc-glass"><b></b></i></button>
          <div class="sc-case__base"><span aria-hidden="true">${L("ثلاجة العرض", "Display case")} · 2°C</span><button type="button" class="sc-case__btn" data-fridge data-fridge-lbl>${L("افتح", "Open")}</button></div>
        </div>
      </section>
      <section class="sc-room sc-room--block" aria-label="${L("خشبة التقطيع", "The cutting block")}" data-block></section>
    </div>
    <div class="sc-host">
      <div class="sc-bub" role="status" aria-live="polite"><p data-say></p><div class="sc-bub__act" data-act></div></div>
      <div class="sc-cast">${cast("butcher", true)}${cast("chef", false)}</div>
    </div>
  </div>`;

  const stage = host.querySelector(".sc-stage");
  const $ = s => host.querySelector(s), $$ = s => Array.from(host.querySelectorAll(s));

  /* ---------------- الحيطة والثلاجة ---------------- */
  function renderWall() {
    const list = pool(), wall = list.filter(hangs).slice(0, 6);
    /* لو القطع بالعظم قليلة نكمّل الحيطة من الثلاجة، ونخلّي في الثلاجة 4 على الأقل */
    list.filter(p => !hangs(p)).forEach(p => { if (wall.length < 4 && list.length - wall.length > 4) wall.push(p); });
    const rest = list.filter(p => wall.indexOf(p) < 0);
    $("[data-hooks]").innerHTML = wall.map((p, i) => `<button type="button" class="sc-hang" data-id="${p.id}" style="--i:${i};--sw:${(1.2 + Math.random() * 1.6).toFixed(2)}deg;--dl:${(-Math.random() * 3).toFixed(2)}s" aria-label="${esc(p.name + "، " + price(p))}">
      ${hook}<span class="sc-hang__meat">${pic(p, "sc-hang__img")}</span>
      <span class="sc-tag"><b>${esc(p.name)}</b><i class="num">${esc(price(p))}</i></span></button>`).join("");
    const row = $("[data-case]");
    row.innerHTML = rest.map((p, i) => `<button type="button" class="sc-tray" data-id="${p.id}" style="--i:${i}" aria-label="${esc(p.name + "، " + price(p))}">
      <span class="sc-tray__in">${pic(p, "sc-tray__img")}<span class="sc-flag"><b>${esc(p.name)}</b><i class="num">${esc(price(p))}</i></span></span></button>`).join("");
    row.scrollLeft = 0;
    fit(); flow();
  }

  /* ---------------- الثلاجة: أبواب تنفتح وتنقفل + سلايدر بالسحب والأسهم ---------------- */
  const caseEl = () => $(".sc-case");
  const isOpen = () => caseEl().dataset.open === "true";
  function fridge(open) {
    const c = caseEl(); if (!c || isOpen() === open) return;
    c.dataset.open = open ? "true" : "false";
    if (open) { c.classList.remove("is-shown"); void c.offsetWidth; c.classList.add("is-shown"); }
    const lbl = $("[data-fridge-lbl]"); if (lbl) lbl.textContent = open ? L("اقفل", "Close") : L("افتح", "Open");
    $(".sc-doors").setAttribute("aria-label", open ? L("اقفل الثلاجة", "Close the case") : L("افتح الثلاجة", "Open the case"));
    $(".sc-doors").tabIndex = open ? -1 : 0;
    setTimeout(flow, 60);
  }
  /* تغيير المعروض: الأبواب تنقفل، تتبدّل البضاعة، وتنفتح */
  function restock(cb) {
    if (!isOpen() || reduce) { cb(); fridge(true); return; }
    fridge(false); setTimeout(() => { cb(); fridge(true); }, 520);
  }
  /* حركة ديناميكية: القطعة في النص أكبر، واللي على الأطراف تميل وتصغر */
  let flowR = 0;
  function flow() {
    cancelAnimationFrame(flowR);
    flowR = requestAnimationFrame(() => {
      const row = $("[data-case]"); if (!row) return;
      const r = row.getBoundingClientRect(), mid = r.left + r.width / 2, half = Math.max(160, r.width / 2);
      row.querySelectorAll(".sc-tray").forEach(t => {
        const b = t.getBoundingClientRect(), d = Math.max(-1, Math.min(1, (b.left + b.width / 2 - mid) / half));
        t.style.setProperty("--d", d.toFixed(3)); t.style.setProperty("--ad", Math.abs(d).toFixed(3));
      });
      const max = row.scrollWidth - row.clientWidth, x = Math.abs(row.scrollLeft);
      $(".sc-arrow--prev").disabled = x < 4; $(".sc-arrow--next").disabled = x > max - 4;
      caseEl().classList.toggle("is-scroll", max > 4);
    });
  }
  function slide(dir) {
    const row = $("[data-case]"), t = row.querySelector(".sc-tray"); if (!t) return;
    const step = (t.offsetWidth + 14) * 2 * dir * (RTL ? -1 : 1);
    row.scrollBy({ left: step, behavior: reduce ? "auto" : "smooth" });
  }
  (function drag() {
    const row = $("[data-case]"); let x0 = 0, s0 = 0, on = false, moved = 0;
    row.addEventListener("scroll", flow, { passive: true });
    row.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button) return; on = true; moved = 0; x0 = e.clientX; s0 = row.scrollLeft; row.classList.add("is-drag"); });
    window.addEventListener("pointermove", e => { if (!on) return; const dx = e.clientX - x0; moved = Math.max(moved, Math.abs(dx)); row.scrollLeft = s0 - dx; });
    window.addEventListener("pointerup", () => { if (!on) return; on = false; row.classList.remove("is-drag"); });
    row.addEventListener("click", e => { if (moved > 6) { e.stopPropagation(); e.preventDefault(); moved = 0; } }, true);
    row.addEventListener("dragstart", e => e.preventDefault());
  })();

  /* ---------------- خشبة التقطيع ---------------- */
  function renderBlock() {
    const p = st.p, o = st.o;
    const chips = (name, items, cur) => `<div class="sc-opt"><span class="sc-opt__l">${name}</span><div class="sc-chips">${items.map(it => `<button type="button" class="sc-chip" aria-pressed="${it.k === cur}" data-set="${it.set}" data-v="${it.k}">${esc(it.n)}${it.x ? `<small>${esc(it.x)}</small>` : ""}</button>`).join("")}</div></div>`;
    let opts = "";
    if (p.sold === "kg") {
      opts += chips(L("التقطيع", "Cut"), p.preps.map(k => ({ k, n: D.PREPS[k].n, set: "prep" })), o.prep);
      opts += `<div class="sc-opt"><span class="sc-opt__l">${L("الوزن", "Weight")}</span><div class="sc-kg"><button type="button" data-kg="-1" aria-label="${L("أقل", "Less")}">−</button><output class="num" data-kgout>${U.kgTxt(o.kg)}</output><button type="button" data-kg="1" aria-label="${L("أكثر", "More")}">+</button><small data-ppl>${L("يكفي ", "Feeds ")}${people(o.kg)}</small></div></div>`;
      opts += chips(L("التتبيل", "Marinade"), D.MARINADES.map(m => ({ k: m.k, n: m.n, x: m.p ? "+" + m.p : "", set: "marinade" })), o.marinade);
      if (D.PREPS[o.prep] && D.PREPS[o.prep].skew) opts += `<label class="sc-check"><input type="checkbox" data-skewer${o.skewer ? " checked" : ""}> ${esc(D.SERVICES.skewer.n)} <small>+${D.SERVICES.skewer.p} / ${L("كجم", "kg")}</small></label>`;
    } else {
      opts += chips(L("الحجم", "Size"), p.sizes.map(s => ({ k: s.k, n: s.l, x: s.kg + " " + L("كجم", "kg"), set: "size" })), o.size);
      if (p.parts) opts += chips(L("الجزء", "Part"), p.parts.map(x => ({ k: x.k, n: x.l, set: "part" })), o.part);
      opts += chips(L("التقطيع", "Cutting"), D.STYLES.map(s => ({ k: s.k, n: s.n, set: "style" })), o.style);
    }
    $("[data-block]").innerHTML = `
      <div class="sc-board" data-board>
        <div class="sc-board__wood" aria-hidden="true"></div>
        <div class="sc-board__meat">${pic(p, "sc-board__img")}<span class="sc-cuts" aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
        <div class="sc-paper" aria-hidden="true"><span class="sc-paper__seal">${U.mark("")}</span><span class="sc-paper__t">${esc(p.name)}</span></div>
        <svg class="sc-cleaver" viewBox="0 0 120 70" aria-hidden="true"><rect x="4" y="6" width="74" height="46" rx="4" fill="#c9cfd4"/><rect x="4" y="44" width="74" height="8" fill="#9aa3aa"/><circle cx="66" cy="16" r="4" fill="#5a646c"/><rect x="78" y="20" width="38" height="12" rx="5" fill="#6b3b22"/></svg>
      </div>
      <div class="sc-order">
        <span class="sc-order__code num">${esc(p.code || "")}</span>
        <h3>${esc(p.name)}</h3>
        <p class="sc-order__p num">${esc(price(p))}</p>
        ${opts}
        <div class="sc-total"><span>${L("الإجمالي", "Total")}</span><b class="num" data-total></b></div>
        <div class="sc-btns">
          <button type="button" class="btn btn--ember" data-chop>${L("قطّعها وأضفها للسلة", "Cut it & add to cart")}</button>
          <button type="button" class="btn btn--line" data-sc-back>${L("رجوع للحيطة", "Back to the wall")}</button>
        </div>
      </div>`;
    total(); if (st.room === "block") fit();
  }
  function line() { const p = st.p, o = st.o; return p.sold === "kg" ? { id: p.id, kg: o.kg, opts: { prep: o.prep, marinade: o.marinade, skewer: o.skewer } } : { id: p.id, qty: 1, opts: { size: o.size, part: o.part, style: o.style } }; }
  function total() { const t = $("[data-total]"); if (t) { try { t.textContent = curT(S.cart.linePrice(line())); } catch (e) { t.textContent = ""; } } }

  /* ---------------- الشخصيات والفقاعة ---------------- */
  let typeT = 0, who = "butcher";
  function speaker(k) {
    if (k === who) return; who = k;
    $$(".sc-ch").forEach(f => f.classList.toggle("is-on", f.dataset.ch === k));
    stage.dataset.who = k;
  }
  function say(text, act) {
    /* الشخصية ثابتة، النص بس اللي يتغير */
    const p = $("[data-say]"), a = $("[data-act]");
    clearInterval(typeT);
    a.innerHTML = act || "";
    const bub = $(".sc-bub"); bub.classList.remove("pop"); void bub.offsetWidth; bub.classList.add("pop");
    if (reduce) { p.textContent = text; return; }
    let i = 0; p.textContent = "";
    typeT = setInterval(() => { i += 2; p.textContent = text.slice(0, i); if (i >= text.length) clearInterval(typeT); }, 28);
  }

  /* ---------------- الخمول: نكتة أو اقتراح ---------------- */
  let idleT = 0, seen = false;
  function poke() { clearTimeout(idleT); if (!seen || document.hidden || st.busy) return; idleT = setTimeout(idle, st.idleN > 6 ? 20000 : 9000); }
  function idle() {
    st.idleN++;
    if (st.room === "block") { say(rnd(LINES.butcherIdle)); poke(); return; }
    /* الاقتراح من اللي ظاهر بس: السلايدر ما يتحرك لحاله أبداً */
    const all = $$(".sc-hang, .sc-tray"), rowR = $("[data-case]").getBoundingClientRect();
    const items = all.filter(x => {
      if (!x.classList.contains("sc-tray")) return true;
      if (!isOpen()) return false;
      const b = x.getBoundingClientRect(); return b.left >= rowR.left - 4 && b.right <= rowR.right + 4;
    });
    if (st.idleN % 2 === 0 && items.length) {
      const b = rnd(items), p = D.byId(b.dataset.id);
      all.forEach(x => x.classList.remove("is-sugg")); b.classList.add("is-sugg");
      setTimeout(() => b.classList.remove("is-sugg"), 4500);
      say(fill(rnd(LINES.sugg), vars(p)));
    } else {
      say(rnd(LINES.jokes), st.idleN === 3 ? `<button type="button" class="sc-mini" data-advisor="open">${L("خلّ المستشار يحسبها لي", "Let the advisor plan it")}</button>` : "");
    }
    poke();
  }

  /* ---------------- الانتقال بين الغرفتين ---------------- */
  function fit() {
    const room = $(st.room === "wall" ? ".sc-room--wall" : ".sc-room--block");
    if (window.innerWidth < 760) stage.style.height = room.scrollHeight + "px"; else stage.style.height = "";
  }
  function pick(id, el) {
    const p = D.byId(id); if (!p || st.busy) return;
    st.p = p;
    st.o = p.sold === "kg" ? { prep: p.prepDef, kg: p.def || 1, marinade: "none", skewer: false } : { size: (U.sizeOf(p) || {}).k, part: p.parts ? p.parts[0].k : "", style: "fridge" };
    st.busy = true; st.idleN = 0;
    if (el) el.classList.add("is-taken");
    say(rnd(LINES.pickChef));
    setTimeout(() => {
      renderBlock();
      st.room = "block"; stage.dataset.room = "block"; fit();
      speaker("chef"); fridge(false);
      setTimeout(() => { say(fill(rnd(LINES.butcherHi), { name: p.name })); st.busy = false; poke(); }, reduce ? 0 : 520);
      if (el) el.classList.remove("is-taken");
      scrollStage();
    }, reduce ? 0 : 650);
  }
  function back(msg) {
    st.room = "wall"; stage.dataset.room = "wall"; st.idleN = 0;
    speaker("butcher"); fit();
    setTimeout(() => { say(msg || rnd(LINES.back)); fridge(true); }, reduce ? 0 : 650);
    scrollStage(); poke();
  }
  function scrollStage() { const r = stage.getBoundingClientRect(); if (r.top < 60 || r.top > window.innerHeight * .4) stage.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" }); }

  function chop() {
    if (st.busy) return;
    const p = st.p, l = line();
    st.busy = true; clearTimeout(idleT);
    const b = $("[data-board]");
    say(rnd(LINES.chopping));
    b.classList.add("is-chopping");
    setTimeout(() => {
      b.classList.add("is-wrapped");
      const key = S.cart.add(p.id, { kg: l.kg, qty: l.qty, opts: l.opts, src: "scene" });
      if (!key) { st.busy = false; A && A.toast(L("نفدت كمية ", "Sold out: ") + p.name, { icon: "info" }); return; }
      A && A.bump && A.bump();
      A && A.toast(L("أُضيف ", "Added ") + p.name + (p.sold === "kg" ? " · " + U.kgTxt(l.kg) : ""), { icon: "cart", action: { label: L("السلة", "Cart"), href: R + "cart.html" } });
      say(rnd(LINES.done), `<button type="button" class="sc-mini" data-sc-back>${L("أختار قطعة ثانية", "Pick another cut")}</button><a class="sc-mini sc-mini--line" href="${R}cart.html">${L("روح للسلة", "Go to cart")}</a>`);
      const btn = $("[data-chop]"); if (btn) { btn.disabled = true; btn.textContent = L("أُضيفت للسلة ✓", "Added to cart ✓"); }
      st.busy = false;
    }, reduce ? 200 : 1700);
  }

  /* ---------------- الأحداث ---------------- */
  let hovT = 0, lastHov = "";
  host.addEventListener("pointerover", e => {
    const b = e.target.closest(".sc-hang, .sc-tray"); if (!b || st.room !== "wall" || st.busy || e.pointerType === "touch") return;
    if (b.dataset.id === lastHov) return; lastHov = b.dataset.id;
    clearTimeout(hovT); hovT = setTimeout(() => { st.idleN = 0; say(fill(rnd(LINES.hover), vars(D.byId(b.dataset.id)))); poke(); }, 280);
  });
  host.addEventListener("focusin", e => {
    const b = e.target.closest(".sc-hang, .sc-tray"); if (!b || st.room !== "wall" || b.dataset.id === lastHov) return;
    lastHov = b.dataset.id; say(fill(rnd(LINES.hover), vars(D.byId(b.dataset.id))));
  });
  host.addEventListener("click", e => {
    const t = e.target;
    const a = t.closest("[data-sc-a]");
    if (a) {
      st.a = a.dataset.scA; $$("[data-sc-a]").forEach(x => x.setAttribute("aria-checked", x === a ? "true" : "false"));
      if (st.room !== "wall") back(); restock(renderWall);
      say(fill(L("هذي قطعيات ال{n}. وش يشدّك؟", "Here's the {n}. What catches your eye?"), { n: EN ? a.textContent.toLowerCase() : a.textContent })); poke(); return;
    }
    if (t.closest("[data-fridge]")) { const o = !isOpen(); fridge(o); if (o) say(L("تفضّل، الثلاجة مفتوحة. اسحب أو استخدم الأسهم.", "There you go, the case is open. Drag or use the arrows.")); st.idleN = 0; poke(); return; }
    const sl = t.closest("[data-slide]"); if (sl) { slide(+sl.dataset.slide); st.idleN = 0; poke(); return; }
    const it = t.closest(".sc-hang, .sc-tray"); if (it) { if (it.classList.contains("sc-tray") && !isOpen()) { fridge(true); return; } pick(it.dataset.id, it); return; }
    if (t.closest("[data-sc-back]")) { back(); return; }
    if (t.closest("[data-chop]")) { chop(); return; }
    const c = t.closest("[data-set]");
    if (c && st.p) {
      const k = c.dataset.set, v = c.dataset.v; st.o[k] = v;
      if (k === "prep" && !(D.PREPS[v] && D.PREPS[v].skew)) st.o.skewer = false;
      renderBlock();
      const p = st.p;
      if (k === "prep") say(fill(rnd(LINES.prep), { prep: D.PREPS[v].n, d: D.PREPS[v].d }));
      else if (k === "marinade") say(v === "none" ? rnd(LINES.marNone) : fill(rnd(LINES.mar), { n: D.marinade(v).n }));
      else if (k === "size") { const s = U.sizeOf(p, v); say(fill(rnd(LINES.size), { l: s.l, kg: s.kg })); }
      else if (k === "style") { const s = D.style(v); say(fill(rnd(LINES.style), { n: s.n, d: s.d })); }
      else if (k === "part") { const x = p.parts.find(y => y.k === v); say(x.l + ": " + x.d + "."); }
      st.idleN = 0; poke(); return;
    }
    const kb = t.closest("[data-kg]");
    if (kb && st.p) {
      const p = st.p, step = p.step || 0.5, min = p.min || 0.5;
      st.o.kg = Math.max(min, Math.min(50, Math.round((st.o.kg + step * +kb.dataset.kg) * 100) / 100));
      $("[data-kgout]").textContent = U.kgTxt(st.o.kg);
      $("[data-ppl]").textContent = L("يكفي ", "Feeds ") + people(st.o.kg);
      total();
      clearTimeout(hovT); hovT = setTimeout(() => say(fill(rnd(LINES.kg), { kg: U.kgTxt(st.o.kg), n: people(st.o.kg) })), 500);
      st.idleN = 0; poke();
    }
  });
  host.addEventListener("change", e => {
    if (e.target.matches("[data-skewer]")) { st.o.skewer = e.target.checked; total(); if (st.o.skewer) say(rnd(LINES.skew)); }
  });
  document.addEventListener("visibilitychange", poke);
  window.addEventListener("resize", () => { fit(); flow(); });

  /* الشخصية العائمة تختفي ما دام المشهد ظاهر، عشان ما يصير عندنا شيفين */
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(es => es.forEach(en => {
      const on = en.isIntersecting && en.intersectionRatio > .25;
      document.documentElement.classList.toggle("scene-in", on);
      if (on && !seen) { seen = true; say(rnd(LINES.hello)); setTimeout(() => fridge(true), reduce ? 0 : 900); }
      seen = seen && true; if (on) poke(); else clearTimeout(idleT);
    }), { threshold: [0, .25, .5] }).observe(stage);
  } else { seen = true; say(rnd(LINES.hello)); fridge(true); poke(); }

  renderWall();
})();
