# Privacy and data map — AIOU Coaching

**Status:** Draft internal inventory; not a public privacy notice or legal advice.  
**Last updated:** 2026-12-03

> Important: this document is a set of audit prompts, not a verified description of production systems. Every item marked **[OWNER TO VERIFY]** must be checked against deployed code, provider dashboards, contracts and actual data flows before being published or relied on. Do not infer that a provider is live merely because its name appears here.

## 1. Responsibility and contact

- Public brand: **AIOU Coaching**
- Operating/legal entity: **Nationalist Academy** — **[OWNER TO VERIFY exact legal entity/name]**
- Privacy contact: **[OWNER TO ADD verified contact address]**
- Support WhatsApp number: **[OWNER TO VERIFY intended number and privacy-contact suitability]**

AIOU Coaching is independent and is not affiliated with, endorsed by, or an official representative of Allama Iqbal Open University.

## 2. Data inventory — verification required

| Data category | Possible source | Storage / destination | Retention | Access | Status |
|---|---|---|---|---|---|
| Name, email, phone, programme, roll number | Student portal forms, if enabled | Supabase or another configured backend — **[VERIFY]** | **[OWNER TO DEFINE]** | **[VERIFY roles/RLS]** | Unverified |
| Password | Authentication flow, if enabled | Auth provider; confirm hashing/handling with provider | Provider/account policy — **[VERIFY]** | **[VERIFY]** | Unverified |
| Assignment/report drafts | Browser-based tools | Browser storage or server/provider depending on tool — **[AUDIT EACH TOOL]** | **[VERIFY]** | **[VERIFY]** | Unverified |
| AI assistant prompts/files | AI Studio or connected AI features, if enabled | Configured AI provider — **[VERIFY endpoint and terms]** | Provider policy — **[VERIFY]** | Provider and authorized project users — **[VERIFY]** | Unverified |
| WhatsApp messages/payment proofs | WhatsApp support, if used | Device/cloud backups and Meta services — **[VERIFY]** | **[OWNER TO DEFINE]** | **[VERIFY]** | Unverified |
| Contact form submissions | Blogger or hosted form | Configured form provider/inbox — **[VERIFY]** | **[OWNER TO DEFINE]** | **[VERIFY]** | Unverified |
| Cookies, analytics and ad events | Blogger, Google Analytics/AdSense if enabled | Relevant Google services — **[VERIFY enabled services]** | Provider policy — **[VERIFY]** | Provider; site owner as permitted | Unverified |
| Hosting/CDN request logs | Hosting providers actually in use | Vercel/Firebase/other — **[VERIFY production topology]** | Provider defaults/contract — **[VERIFY]** | Provider and authorized admins | Unverified |

Never commit student personal data, CNIC images, passwords, service-account JSON, API keys, private messages or student submissions to this repository.

## 3. Third-party services to audit

| Provider/service | Potential purpose | Required verification |
|---|---|---|
| Google Blogger | Public-site hosting | Confirm cookies, logs and enabled integrations |
| Google AdSense | Advertising, only if enabled | Confirm activation, consent requirements and policy compliance |
| Supabase | Database/auth, if deployed | Identify production project, region, tables, RLS and retention |
| Firebase | Hosting/functions/database, if deployed | Identify production project, enabled products, rules and logs |
| Vercel | Hosting/deployment, if deployed | Confirm project, plan, logs and applicable usage terms |
| AI provider (e.g. Gemini) | AI features, if enabled | Confirm endpoint, data handling, retention and opt-in consent |
| WhatsApp/Meta | Support messaging, if used | Confirm account type, backups, access and retention |

Do not state that any provider is a processor or receives student data until actual production use is confirmed.

## 4. Cookies and browser storage

- Inspect Blogger pages for cookies and embedded third-party resources.
- Confirm whether analytics or AdSense are enabled; do not describe them as active unless verified.
- Audit each tool for `localStorage`, `sessionStorage`, IndexedDB, uploads and network requests.
- Record the exact data stored, purpose, clearing mechanism and whether it leaves the device.

## 5. Minors and academic integrity

Matric and Intermediate learners may be under 18. **[OWNER TO DEFINE age-handling approach after legal review.]**

- Avoid collecting CNIC, date of birth or guardian information unless necessary and lawfully handled.
- Do not profile minors for marketing.
- Tools should support learning, outlining, practice, citation and revision of students' own work.
- Similarity/citation pre-checks must not be described as official reports.
- Clearly explain any AI processing before a student submits content.

## 6. Data rights and operational procedure

Before publishing a privacy notice, define and test:
- How a learner can request access, correction, export or deletion.
- How identity is checked without collecting excessive data.
- Which systems, backups and processors must be included in a deletion request.
- A realistic response target: **[OWNER TO SET]**.
- A contact channel monitored by the responsible operator.

Do not promise deletion from backups or third-party systems until provider capabilities and timelines are confirmed.

## 7. Security controls — evidence required

The following are audit checks, not claims that controls already exist:
- Secrets stored in provider secret managers/environment configuration, never Git.
- Example configuration files contain placeholders only.
- Database access policies and row-level security tested for every relevant table.
- Hosting/cache rules exclude authenticated and private routes.
- Least-privilege access, MFA where available, backups and incident procedures documented.

## 8. Open gaps before public privacy/AdSense review

1. Confirm legal operator identity and monitored privacy contact.
2. Map the actual production architecture and enabled providers.
3. Audit each tool's browser storage, uploads and outbound network requests.
4. Confirm whether AdSense/analytics are enabled and assess consent requirements for relevant regions.
5. Define retention periods for messages, forms, logs and student records.
6. Publish and test a data access/deletion workflow.
7. Define age handling for potentially under-18 learners.
8. Add clear per-session consent before sending user content to AI providers.
9. Reconcile the public Privacy Policy with the verified data map.

**Do not submit AdSense or publish this draft as a factual privacy policy until these checks are complete and the policy has been reviewed for applicable law and Google Publisher Policies.**

## Change log

| Date | Change |
|---|---|
| 2026-12-03 | Initial draft audit map added in PR-1. Production data flows and provider use remain unverified. |
