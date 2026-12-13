# توّه (Tawwah, formerly NUDJ / نُضْج): Store handoff

Read this first to continue the project from another account or session. Last updated: 2026-12-12 (commit `35c1f57`).

## Where things are

- **Local folder:** `D:\Work\Claude Ai\00 Clients\QISMA\Websites\Store (ex-Nodj)`
- **GitHub repo:** https://github.com/Mohamed-sr-Designer/nudj (branch `main`)
- **Live site (GitHub Pages):** https://mohamed-sr-designer.github.io/nudj/ (English: `/nudj/en/`)
- **Deploy:** `git push origin main`. GitHub Pages publishes within a minute or two.
- `README.md` explains the product, the advisor and the data model in detail (in Arabic). Note: README still says «ضأن» in places, but the site now says «نعيمي».
- `REPOSITIONING.md` is an older-phase document, kept for reference only.
- `فكرة جديدة/` is an older copy of the site. Don't edit it.

## What the site is

A Saudi online butcher shop where the meat advisor comes first. The customer tells the advisor the occasion and how many people. The advisor works out every cut in grams, with the cutting, marinade, charcoal and spices, and the whole plan goes to the cart in one tap. Desktop gets a full website; under 900px it works like an iOS-style app (PWA).

## How to run and build

```
node build.js        # builds AR pages (root) + EN pages (en/) from src/ + assets/js/data.js + en.js
node serve.js        # local server on http://localhost:4774 (mimics GitHub Pages, no cache)
```

In the Claude desktop app, the preview server is named **`wireframe`** (port 4774).

**Always run `node build.js` after editing `src/` or the data files.** The root `.html` files are generated output, so commit them with the source.

## Code map

| File | What it holds |
|---|---|
| `assets/js/data.js` | All Arabic data and copy: animals, products, prices, `COPY` (site text), `HOME` (home sections: order, on/off, tone), `HELP` (FAQ), `ADVISOR` rules |
| `assets/js/en.js` | English versions (`name_en` etc. next to each Arabic field) |
| `src/shell.js`, `assets/js/templates.js` | Header, nav (الرئيسية / المتجر / المستشار), footer, logo aria label |
| `src/pages/home.js` | Home sections; `SECTIONS[k](num)` renders each key in `D.HOME` |
| `src/pages/shop.js` + `assets/js/pages/scene.js` | Shop page + the interactive butcher shop scene |
| `assets/js/advisor.js` + `nlu.js` | Advisor chat + free-text understanding (Saudi/Egyptian/English, typos, numbers in words) |
| `assets/js/companion.js` | Floating advisor character/bubble |
| `assets/js/ui.js` | Shared helpers (`icon`, `mark`, `logo`, `brand`) |
| `assets/css/style.css` | All styles (scene styles, `.feat__*` home features block at the end) |
| `assets/js/pages/admin.js` | Admin panel (edits COPY/HOME; overrides saved via `cms.js` / `content.js`) |
| `assets/img/site/butcher-pose.webp`, `chef-pose.webp` | The two scene characters |

Globals: `NUDJ` (data, aliased `D`) and `NUDJ_UI` (helpers, aliased `U`). UI strings in code use `L("عربي", "English")`.

## Current state (all done and pushed)

1. **Brand:** the store is now «توّه» / Tawwah: name, colors (`#A3282B`, `#241614`, `#F4ECDF`), fonts (Baloo Bhaijaan 2, Tajawal) and coupon `TAWWAH10`. Repo and URL keep the old name `nudj`. The round logo is two CSS masks in `assets/img/brand/`: `logo-accent.png` (red parts) and `logo-word.png` (everything else), drawn by `ui.js` `logo()`. No English text sits beside it. `mark.png` is the cleaver W. Since 2026-12-13 the site uses the final logos: Arabic on Arabic pages, the English TAWAH logo on /en (`html[lang=en]` swaps to `logo-*-en.png`), and the footer uses ring-less versions (`logo-*-noring*.png`, 137px wide). All six animals are open for sale; the ticker, SEO text and herd titles name only نعيمي · حاشي · بقر. The advisor meat picker lists every open animal.
2. **Home page (advisor first, 5 sections):** hero «مو بس ملحمة أونلاين. / مستشارك في اللحم.» → «وش يميّزنا» (4 cards: المستشار، الملحمة التفاعلية، خريطة القطعيات، التقطيع مجاني) → occasions → how it works → 3 FAQs. Sections marquee, herd, uses, cutband, services and carcass are switched **off** in `HOME`, not deleted, and can be turned back on from the admin panel.
3. **Shop scene (`shop.html#scene`):**
   - The **butcher** comes first, at the wall and the fridge. The **chef** comes second, at the cutting block.
   - Characters are **static**: no talking or lip animation, only the speech bubble text changes.
   - The fridge has a **glass pane that slides up and down** to open and close (not split doors), and a horizontal slider you can drag with the mouse or move with the arrows.
   - When the customer is idle, the characters tell jokes and make suggestions. Suggestions pick **only items already visible**, so the slider never moves on its own (this was a client bug report).
   - The back button uses `data-sc-back` (not `data-back`, which the global back handler catches and sends to the home page).
   - The scene title doesn't use the word «حيطة». The back button says «رجوع للثلاجة». Scene and companion texts and timings are editable in the admin (`SCENE`, `COMPANION` in `data.js`).
4. **Lamb is called «نعيمي»** everywhere on the Arabic side (client request). Search still accepts ضان/ضاني/خروف/غنم.
5. **Saudi dialect:** all Arabic copy is Saudi (client request: the site is for the Saudi market). Formal and Egyptian phrasing was removed.

## Client rules (keep these)

- **Saudi market, Saudi dialect** in all Arabic text («وش»، «تبغى»، «أبشر»، «كفو»، «محد»…). No Egyptian («عايز»، «ده»، «إزاي»، «اختار») and no stiff formal Arabic («هل أستطيع»، «يمكنك»).
- Lamb = **«نعيمي»**, never «ضأن».
- **No em dashes or en dashes (— –)** in site copy. Grep `[—–]` before pushing.
- Characters stay static; don't add talking or flash animations.
- Use only material the client sends (logos, references). Don't bring back assets from older rounds.
- Site-edit requests mean the site only. Don't produce PDFs unless asked.
- Commit, then push to `main` when asked. The client reviews on the live URL.

## Open points

- The English side still says "lamb". Nobody has asked for "Naimi" in English.
- `README.md` text still uses «ضأن» and needs the same rename if it will be shared.
- The logo strip will show hashi, but the store still lists it as «قريباً».
