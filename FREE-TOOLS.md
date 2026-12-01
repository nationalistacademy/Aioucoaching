# AIOU Coaching — Top 10 FREE Tools

> **Ye sab tools 0 Rupay me shuru kar sakte hain - Source: github.com/ripienaar/free-for-dev**

**Beginner note (Urdu + English):** Neeche diye gaye tools ke free plans se project start ho sakta hai. Lekin free ka matlab unlimited nahi hota — usage limits, account eligibility, region availability aur provider ki policies apply hoti hain. Limits change ho sakti hain; account banane se pehle official pricing page zaroor check karein.

**Last checked:** 2 December 2026. Prices are USD where applicable; taxes, domain registration and optional paid add-ons are not included.

<!-- Urdu: Ye guide beginners ke liye hai. English: Keep provider links and quotas updated when plans change. -->

| # | Tool | Kya hai? / What is it? | AIOU Coaching me kis kaam aayega? | Free limit / Free plan note | Official website |
|---:|---|---|---|---|---|
| 1 | **Vercel** | Frontend aur web apps deploy/host karne ka platform. | Coaching portal ka Next.js/React frontend, preview deployments aur GitHub se automatic deployment. | **Hobby: $0.** Includes monthly usage quotas (for example, 1M Function Invocations and 100 GB Fast Data Transfer on current pricing). **Important:** Hobby is for personal, non-commercial use; coaching/business production use ke liye Vercel terms check karein, paid plan may be required. | [vercel.com](https://vercel.com/) · [Hobby plan limits](https://vercel.com/docs/plans/hobby) |
| 2 | **Supabase** | Managed PostgreSQL database plus authentication, APIs and file storage. | Students profiles, login/signup, courses, notes metadata, MCQ results aur admission enquiries store karna. | **Free: 500 MB database/project, 1 GB file storage, 50,000 monthly active users, 5 GB egress; max 2 active projects.** Free projects pause after 1 week of inactivity. | [supabase.com](https://supabase.com/) · [Pricing](https://supabase.com/pricing) |
| 3 | **Gemini API (gemini-3.8-flash)** | Google ka generative AI model/API. Use the official [gemini-api-cli](https://github.com/google-gemini/gemini-api-cli) command-line tool. | Urdu + English notes, MCQs, student assignment par learning feedback, lesson drafts aur WhatsApp content generate karna. | Google AI API pricing page par eligible models ke liye **Free tier input/output tokens** available hain, lekin access aur request limits model/region/account ke mutabiq vary karte hain. **No unlimited quota guarantee.** Free-tier requests ka content Google product improvement ke liye use ho sakta hai; student PDFs/personal data bhejne se pehle privacy terms aur consent zaroor check karein. | [ai.google.dev](https://ai.google.dev/gemini-api/docs/pricing) · [Gemini API CLI](https://github.com/google-gemini/gemini-api-cli) |
| 4 | **Cloudflare** | DNS, CDN, SSL/TLS aur website security network. | Domain DNS manage karna, HTTPS enable karna, CDN caching aur DDoS protection. | **Free plan: $0** with DNS, Universal SSL, CDN and unmetered DDoS protection. New Free zones generally have a **200 DNS-record per-zone quota**. A registered domain name itself is not free. | [cloudflare.com](https://www.cloudflare.com/) · [Free plan](https://www.cloudflare.com/plans/free/) |
| 5 | **GitHub** | Git repositories aur version-control hosting service. | Source code, Blogger theme backups, AI agents, documentation, issue tracking aur collaboration. | **GitHub Free:** unlimited public/private repositories; private repositories include **2,000 GitHub Actions minutes/month** and **500 MB Packages storage**. Public repository Actions are free. Other product-specific limits apply. | [github.com](https://github.com/) · [Plans & pricing](https://github.com/pricing) |
| 6 | **MongoDB Atlas** | Managed cloud NoSQL document database. | Supabase ka alternative agar student/course data ko JSON-like documents mein store karna ho. Dono databases ek saath use karna zaroori nahi. | **M0 Free cluster: 512 MB storage**, shared RAM/CPU. Small prototypes and learning ke liye; production workloads and backups/scale needs carefully assess karein. | [mongodb.com/atlas](https://www.mongodb.com/atlas) · [Pricing](https://www.mongodb.com/pricing) |
| 7 | **Brevo / Resend** | Transactional email services and email APIs. | Admission status alerts, password reset emails, workshop reminders aur student notifications. | **Brevo Free: 300 emails/day**, up to 100,000 stored contacts; free emails include Brevo branding. **Resend Free: 3,000 emails/month, max 100/day.** Sender/domain verification and anti-spam rules apply. | [brevo.com](https://www.brevo.com/) · [Brevo limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) · [resend.com](https://resend.com/) · [Resend pricing](https://resend.com/pricing) |
| 8 | **Formspree** | Hosted form endpoint; backend code likhe baghair HTML forms receive karta hai. | Blogger ya static website ke Contact Us, admission enquiry aur feedback forms. | **Free: 50 submissions/month**, submissions ka 30-day archive; free plan is intended for testing/development. File upload storage is not included on Free. | [formspree.io](https://formspree.io/) · [Plans](https://formspree.io/plans/) |
| 9 | **Netlify** | Static sites aur frontend applications deploy/host karne ka platform. | Vercel ka alternative; documentation, landing pages, student resources aur frontend previews host karna. | **Free: 300 credits/month** with a hard limit. Deploys, bandwidth, requests and compute credits consume karte hain; credits finish hon to projects next billing cycle tak pause ho sakte hain. | [netlify.com](https://www.netlify.com/) · [Pricing](https://www.netlify.com/pricing/) |
| 10 | **Hugging Face** | Open-source AI/ML models, datasets and Spaces community/platform. | Open models explore karna, Urdu NLP experiments, AI demos aur educational prototypes banana. | **Free Hub account** with limited resources. Spaces ka default CPU Basic hardware is **2 vCPU, 16 GB RAM and 50 GB non-persistent disk**; compute availability/quotas can change. Paid GPU hardware and higher resources cost extra. | [huggingface.co](https://huggingface.co/) · [Pricing](https://huggingface.co/pricing) · [Spaces overview](https://huggingface.co/docs/hub/spaces-overview) |

## Beginner ke liye recommended starting stack

AIOU Coaching ke initial portal ke liye pehle simple stack rakhein:

1. **GitHub** — code aur version history.
2. **Supabase** — students, login, courses aur structured data.
3. **Gemini API + gemini-api-cli** — notes, MCQs aur learning feedback.
4. **Cloudflare** — domain DNS, SSL aur basic security (custom domain purchase separate cost ho sakti hai).
5. **One hosting provider** — Vercel *or* Netlify; dono ko ek saath use karna zaroori nahi.
6. **Brevo or Resend** — email notifications; start with one provider.

**Important hosting note:** Vercel Hobby is restricted to personal, non-commercial use. Agar AIOU Coaching ko business/coaching service ke taur par operate karna hai, Hobby plan ko production ke liye automatically suitable na samjhein — provider ki current terms verify karein.

**Database note:** Supabase aur MongoDB Atlas alternatives hain. Start mein ek database choose karein; unnecessary duplicate infrastructure se maintenance mushkil hoti hai.

**Privacy & student data:** CNIC, phone numbers, passwords, assignments aur student records sensitive hain. API keys ko `.env`/secret manager mein rakhein, public repository mein nahi. AI tools ko student files dene se pehle consent, data minimization aur provider ki data-use policy review karein.

<!-- Urdu: Free quota khatam ho sakta hai. English: Check official plan pages before relying on a limit for production. -->
