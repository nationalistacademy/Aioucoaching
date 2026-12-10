# Blogger deploy — sab kuch ek jagah

Ye page poora kaam ek jagah rakhta hai: theme, pages, tools, menu aur Search Console.
Live URL status neeche October 2026 ke pichhle audit ka snapshot hai; is change mein live Blogger URLs dobara verify nahi kiye gaye.

---

## 0. Pehle ye samajh lein: live blog purani theme par chal raha hai

Repo ki theme me SEO layer mojood hai, magar live HTML me wo nahi hai. Live homepage par ye
missing mile:

| Cheez | Live homepage | Repo theme (`theme/Blogger XML/aioucoaching.xml`) |
| --- | --- | --- |
| `<meta name='robots'>` | missing | `index,follow` + search/archive par `noindex` |
| `<meta name='description'>` | missing (len 0) | `data:view.description ?: theme description` |
| `<link rel='canonical'>` | missing | present |
| `og:title` / `og:description` / `twitter:card` | missing | present |
| Organization JSON-LD | 0 blocks | present |
| adsbygoogle refs | 3 | — |

**Sab se bara faida theme upload se milega.** Uske baad hi GEO quick-answer styling, crystal glass
hover aur shop cart icon bhi live honge.

---

## 1. Theme upload (5 minute)

### 1a. Do theme files — sirf ek live rehti hai

| File | Layout | Kab upload karein |
| --- | --- | --- |
| `theme/Blogger XML/aioucoaching.xml` | JetTheme-derived theme + Answer Sheet layer. Sidebar aur standard header. | Default. Ye live theme hai. |
| `theme/Blogger XML/aioucoaching-app-v1.xml` | App-style theme v1.4 Motion: promo bar, full-width top nav, collapsible side menu, 3-slide hero carousel, stats dashboard, card grid, footer with social icons only, 16-colour theme picker (saved in `localStorage['aio-accent']`), translate panel, scroll-reveal motion, mobile bottom bar, dark mode, inline SVG icons. Motion stops for `prefers-reduced-motion`. Sidebar me **Premium Plus** card (widget `HTML11`), aur homepage par post list ke neeche wahi card wide form me. | Sirf jab app-style layout chahiye ho. |

Blogger par ek waqt me ek hi theme live hoti hai. Doosri theme upload karne se pehli replace ho jati hai,
isi liye neeche step 1 me backup zaroori hai. Dono files me ek hi widget set (Header, Blog, LinkList,
Label, PopularPosts, BlogArchive, HTML) hai, to switch karne par content safe rehta hai.

1. Blogger → **Theme** → right side **Backup** → purani theme download kar lein (safety).
2. **Edit HTML** → poora code select → jo theme file chahiye us ka poora content paste → **Save**.
   - Default: `theme/Blogger XML/aioucoaching.xml`
   - App-style: `theme/Blogger XML/aioucoaching-app-v1.xml`
3. **Customise → Advanced → Description** — agar khali ho to bhar dein (theme me default description
   bhi set hai, ~150 chars).
4. Homepage khol kar check karein: page source me `name='robots'`, `og:title`, `canonical`,
   `application/ld+json` — chaaron nazar aane chahiye.

> Theme upload ke baad hi **cart icon** aur nav ke “All Tools” item live honge
> (menu me `/p/tools.html` link set hai).

### 1a-1. App theme ka Premium Plus card

App-style theme me ek upgrade card do jagah par hai:

- **Sidebar:** widget `HTML11` (title `Premium Plus [bare]`), `About AIOU Coaching` ke baad.
- **Homepage:** post list ke neeche wide card, `b:if cond='data:view.isHomepage'` ke andar. Sirf homepage par aata hai.

Card ki styling skin block me `.ppc*` classes par hai. Price abhi placeholder `Rs —` hai, aur CTA
`/p/contact.html` par jata hai. Publish se pehle theme me price, features aur CTA link badal dein.
Card marks, results ya admission ka wada nahi karta. `aioucoaching.xml` me ye card nahi hai.

### 1b. Live theme ka theme-colour picker

Repository wali live theme (`theme/Blogger XML/aioucoaching.xml`) me header par palette button hai,
dark-mode button ke bilkul baad.

- 16 rang + **Custom colour** + **Reset to default**.
- Chuna hua rang `localStorage['aio-accent']` me save hota hai; reset us key ko hata deta hai.
- Rang head script se body se pehle lagta hai, is liye reload par flash nahi hota.
- Dark mode me rang halka hota hai (`color-mix`); purane browsers ke liye plain accent fallback hai.
- Koi rang na chune to default orange `#f67938` bilkul waisa hi rehta hai.
- 320px tak header row (logo + icons + menu) screen ke andar rehta hai, aur panel viewport ke andar fix hota hai.
- Picker apne `#Colour` token par chalta hai, `#Dark` par nahi. Dark-mode title badalne se picker nahi hatta.
  Picker band karna ho to LinkList10 ke title me `#Colour` likh dein.

Preview (repo): `node _app-live-preview/build.js` → `_app-preview/live-colour.html`.
Ye change abhi sirf repository me hai; Blogger par upload nahi hua.

---

## 2. Pages banayein — **Page body**

Canonical source folder: repository-root `p/`. File names match the Blogger `/p/<slug>.html` page slug. See [`../p/README.md`](../p/README.md) and [`BLOGGER-HTML-CODING-RULES.md`](BLOGGER-HTML-CODING-RULES.md).

Har file ke liye: Blogger → **Pages** → New page → right **HTML view** → paste → **Publish**.
Page ka URL waisa hi rakhein jo neeche table me hai.

| Page | URL | File to paste | Abhi live? |
| --- | --- | --- | --- |
| AIOU Tool Kit (all tools) | `/p/aiou-tool-kit.html` | `p/aiou-tool-kit.html` | ❌ 404 — **ye pehle banayein** |
| Programmes directory | `/p/programmes.html` | `p/programmes.html` | ⚠️ frozen legacy snapshot — generator removed; verified programme portal is `site/portal/programmes.html` |
| About | `/p/about.html` | `p/about.html` | ✅ 200 (already) |
| Contact | `/p/contact.html` | `p/contact.html` | ✅ 200 |
| FAQs | `/p/faqs.html` | `p/faqs.html` | ✅ 200 |
| How it works | `/p/how-it-works.html` | `p/how-it-works.html` | ✅ 200 |
| Privacy | `/p/privacy.html` | `p/privacy.html` | ✅ 200 |
| Terms | `/p/terms.html` | `p/terms.html` | ✅ 200 |
| Disclaimer | `/p/disclaimer.html` | `p/disclaimer.html` | ✅ 200 |
| DMCA | `/p/dmca.html` | `p/dmca.html` | ✅ 200 |

---

## 3. Tools — live URLs aur jo baqi hain

Live blog par abhi sirf 4 tool pages hain:

| Tool | Live URL | Status |
| --- | --- | --- |
| Guess Paper Generator | `/p/aiou-guess-paper-generator.html` | ✅ 200 |
| BS & BBA Guess Paper | `/p/aiou-bsbba-guess-paper-generator.html` | ✅ 200 |
| Assignment Cover Page | `/p/aiou-assignment-cover-page-generator.html` | ✅ 200 |
| Assignment Cover Sheet | `/p/aiou-assignment-cover-sheet-generator.html` | ✅ 200 |
| Mashqi Form | — | ❌ page hi nahi |
| AI Studio, Assignment Writer, Humanizer, Diagram, Front Page, Bulk ZIP | — | ❌ pages nahi |

**Live tools page ka bug:** `/p/tools.html` par “Open Mashqi Form Tool” button
`/p/aiou-assignment-cover-sheet-generator.html` par jata hai — wo page **Assignment Cover Sheet**
hai (page par “mashqi” ka zikr 0 baar hai). Fix: ya Mashqi Form page banayein, ya button ka
label/link theek karein.

**Tools page update karne ka tareeqa:** Blogger → Pages → `tools.html` → HTML view → repo ki
`p/tools.html` paste karein. Is me links ab verified URLs par hain, Mashqi button par
“jald aa raha hai” likha hai, aur crystal glass hover bhi shamil hai.

> Chhote purane naam (`/p/guess-paper-generator.html`, `/p/bs-bba-guess-paper.html`,
> `/p/assignment-cover-page.html`, `/p/mashqi-form.html`) **404** hain — kabhi istemal na karein.

---

## 4. Menu (theme ke andar hi set hai)

`theme/Blogger XML/aioucoaching.xml` me menu widget theek kar diya gaya hai:

| Menu item | Link | Note |
| --- | --- | --- |
| AIOUN | `/` | pehle `#` tha (dead) |
| Guess Paper | `/p/aiou-guess-paper-generator.html` | pehle `#` tha |
| **All Tools** | `/p/tools.html` | naya item — sab tools ek jagah |
| Original Books | `#` | koi page nahi — ya page banayein ya item hataayein |
| Home, Programmes, Admissions, Solved Assignments, Academic Calendar, FAQs, Contact | live `/p/...` | ✅ sab 200 |

---

## 5. Search Console (ek dafa)

1. `https://search.google.com/search-console` → URL prefix property add karein.
2. Verify: Blogger → Settings → Search Console me verification meta tag paste karein.
3. **Sitemaps** → `sitemap.xml` submit karein (Blogger khud banata hai; live hai).
4. Naye post/page ke liye **URL Inspection → Request indexing**.

Detail: [`../google-search/README.md`](../google-search/README.md).

---

## 6. Naya post likhna

Canonical source folder: repository-root `post/`. New post source folders may use `post/<topic>/post.html`; Blogger still controls the public permalink.

`post/post-template.html` copy karein → Blogger → Posts → HTML view → paste → apna content
bharein. Is template mein quick-answer block aur theme-friendly body structure hai. FAQ/Article schema ya AdSense code tabhi add karein jab theme output aur exact approved configuration verify ho.
Qawaid: [`../post/README.md`](../post/README.md).

---

## 7. Deploy ke baad ka checklist

- [ ] Theme upload hui; homepage source me robots / og / canonical / ld+json mojood
- [ ] `/p/aiou-tool-kit.html` page publish hui aur 200 de raha hai
- [ ] Menu me “All Tools” nazar aa raha hai
- [ ] Tools page update hui (Mashqi button theek, purane 404 links nahi)
- [ ] Search Console verified + sitemap submitted
- [ ] Worker deploy hua aur studio me ID save kar ke “🔌 Sab IDs test karein” chalaya
- [ ] Ek post template se publish kiya

---

## 8. Theme me kya theek hua (is round me)

| Masla | Wajah | Fix |
| --- | --- | --- |
| Mobile menu button kaam nahi karta tha | JetTheme ki JS `<script src='…main.js'/>` **self-closing** tag se load ho rahi thi — browser uske baad ka poora script ignore kar deta hai | tag band kiya (`></script>`) |
| Menu open/close control nahi hota tha | sirf CSS checkbox par bharosa tha | apna JS: open/close, dobara click par band, Escape, bahar click, link click par band, `aria-expanded` |
| Search bar khulta nahi tha | dropdown mobile par off-screen/`.d-block-check` par depend karta tha | `#search-header.search-open` state + position/size CSS + auto-focus input |
| Mobile menu me kuch items dead (`#`) | LinkList me `#sub-start`, `#sub-end`, `#` placeholders | "Tools" → `/p/tools.html`, "Blog" → `/`, "Original Books" → `/search/label/Books` |
| Share buttons nahi thay | `postShareButtons` includable khaali thi | WhatsApp, Facebook, X, Telegram, LinkedIn + copy-link (inline SVG icons, post ke neeche) |
| Comments nahi dikhte thay | `comments` includable khaali thi | comment list + Blogger comment form (`data:post.commentSrc`) + legacy counts |

Share bar aur comments dono sirf **post** par aate hain, page par nahi. Theme upload ke baad ek post
khol kar check karein: share icons, "Comments" heading aur comment box.
