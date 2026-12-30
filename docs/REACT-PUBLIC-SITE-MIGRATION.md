# React public-site migration — Blogger URL and content map

**Branch:** `feat/react-everywhere-foundation`  
**React app:** `frontend/`  
**Status:** Initial page routes implemented in a parallel preview. Not a production cutover.

## URL preservation strategy

The React router now uses browser history routes and registers the existing Blogger Page paths under `/p/<slug>.html`. The frontend Vercel rewrite sends route requests to the React entry document so refreshes on nested paths can resolve.

This preserves route names inside the React preview; it does **not** move the Blogger domain, create Blogger redirects, publish pages, or guarantee search-engine continuity. The existing Blogger origin remains live and authoritative until the owner separately approves a verified domain cutover and redirect plan.

## Blogger Page inventory

| Existing Blogger URL | Source | React route | Migration state / notes |
|---|---|---|---|
| `/p/about.html` | `p/about.html` | Same path | Core about and independence content ported. |
| `/p/contact.html` | `p/contact.html` | Same path | Published WhatsApp/email contacts ported. Form intentionally omitted pending verification of its external form processor and data handling. |
| `/p/disclaimer.html` | `p/disclaimer.html` | Same path | Independence, educational-use, accuracy and no-guarantee statements ported in concise form. |
| `/p/dmca.html` | `p/dmca.html` | Same path | Notice requirements and contact route ported. |
| `/p/faqs.html` | `p/faqs.html` | Same path | Curated FAQs ported. Unverified pricing, refund, service-level, satisfaction and dated 2026 claims are excluded. |
| `/p/how-it-works.html` | `p/how-it-works.html` | Same path | Educational resource workflow ported. Commercial prices and unsupported delivery promises are excluded. |
| `/p/privacy.html` | `p/privacy.html` | Same path | Deliberately held as review-required. Source claims about analytics, advertising, forms, payments, communications, retention and security need verification against current live systems. Existing Blogger page remains linked. |
| `/p/terms.html` | `p/terms.html` | Same path | Deliberately held as review-required because source contains an undated `[DATE]` placeholder. Existing Blogger page remains linked. |
| `/p/programmes.html` | `p/programmes.html` + `site/portal/programmes.html` | Same path | Frozen legacy 255-programme list not copied. Uses current verification-first portal status: 0 of 10 entries verified; links to official AIOU prospectus. |
| `/p/tools.html` | `p/tools.html` + React tool catalog | Same path | React catalogue uses known Blogger links for four documented published tools; other entries point to the existing Blogger tools directory rather than guessing unpublished URLs. |
| `/p/aiou-tool-kit.html` | `p/aiou-tool-kit.html` | Same path | Alias to React tools directory. |
| `/p/student-login.html` | `p/student-login.html` | Same path | No login form or backend connection ported. Route directs students to the existing Blogger portal; auth, project ownership and access controls remain outside this public migration. |
| `/p/home.html` | Referenced by legacy FAQ | Same path | Compatibility route; links back to the existing Blogger homepage. |

`p/tool-template.html` is a reusable authoring template, not a published page. It is not a route.

## Blogger Posts

The repository's `post/` directory currently contains only `README.md` and `post-template.html`; it has no individual post body sources or verified public post permalinks. Blogger controls post permalinks. No post content has been invented or migrated. A complete post migration requires a Blogger export or a reviewed post URL/content inventory.

## Tool destination mapping

The source catalog includes 20 tools. Four individual Blogger tool URLs are explicitly listed in `docs/BLOGGER-DEPLOY.md` and are used for those matching tools. Other tool cards route to the existing Blogger `/p/tools.html` directory because a published individual destination was not confirmed in the source inventory. This avoids generating broken or guessed links.

## SEO and release controls

- The React preview is marked `noindex,nofollow`; route metadata updates title and description for page navigation.
- Canonical URLs in preview use the preview origin. Production canonical domain, Open Graph images, JSON-LD, sitemap and robots policy remain pending final hosting/domain decision.
- No redirects, Blogger theme edits, Blogger publication, DNS changes, deployment or domain cutover were performed.
- Existing Blogger pages, posts, XML theme, static tools, Study App, LMS and CMS remain untouched.
- Terms and Privacy require factual/legal owner review before being treated as replacements.
- Post content and Blogger homepage fragment `index.html` remain separate source inventory work.

## QA still required

1. Run frontend dependency installation and `npm run build`.
2. Browser-test each legacy path, refresh/deep-link behaviour, mobile widths, keyboard navigation and external links.
3. Confirm each contact channel is current and authorised for publication.
4. Reconcile Blogger Pages/Posts export with this repository inventory.
5. Complete content, privacy, terms, structured-data and redirect review before indexing or cutover.
