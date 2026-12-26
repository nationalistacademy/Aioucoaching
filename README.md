<div align="center">

# AIOU Coaching

**Free study-support tools, academic resources, Blogger experiences, and dedicated student and academy portals.**

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20PWA%20%7C%20Blogger-orange)
![Frontend](https://img.shields.io/badge/Frontend-HTML%20%7C%20CSS%20%7C%20JavaScript-blue)
![Services](https://img.shields.io/badge/Services-Supabase%20%7C%20Firebase%20%7C%20Cloudflare-6c8ebf)

[Website](https://aioucoaching.blogspot.com/) · [Study App](app/index.html) · [Study Tools](index.html) · [Academic Library](academic-library/index.html) · [AI Studio](tools/studio.html) · [All Pages](site-directory.html)

</div>

> [!IMPORTANT]
> **AIOU Coaching is independent and is not affiliated with, endorsed by, or officially connected to Allama Iqbal Open University (AIOU).** These resources are unofficial study aids. Always confirm admissions, course codes, schedules, results, fees, and academic rules through official AIOU channels.

---

## Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Project Architecture](#project-architecture)
- [Repository Structure](#repository-structure)
- [Quick Start](#quick-start)
- [Deployment](#deployment)
- [Security and Privacy](#security-and-privacy)
- [Quality Checks](#quality-checks)
- [Contributing](#contributing)
- [License](#license)

---

## Overview

**AIOU Coaching** is a collection of lightweight digital resources for distance-learning students. The repository brings together browser-based study utilities, an installable study app, programme-wise academic guidance, Blogger resources, and separately maintained web applications.

The project is designed around a few principles:

- **Student-first:** make common study tasks easier to find and use.
- **Lightweight:** keep public study tools simple and accessible on mobile devices.
- **Clear boundaries:** distinguish local browser tools from account-backed services.
- **Privacy and security:** keep credentials and privileged operations out of public client code.
- **Independent guidance:** direct students to official AIOU sources for decisions and current academic information.

---

## Features

| Area | What it offers |
| --- | --- |
| **Study App** | Installable, offline-capable PWA with study tools, library navigation, and saved items. |
| **Study Tools** | Browser-based utilities for assignments, reports, planning, documents, and other study tasks. |
| **Academic Library** | Programme-wise study guidance and course/book navigation, from Matric through higher programmes. |
| **AI Studio** | Experimental AI-assisted study utilities. Check each tool's own privacy and usage notes. |
| **Blogger Resources** | Blogger page and post sources, theme resources, publishing guidance, and PWA integration notes. |
| **Student LMS** | A dedicated Supabase-backed student application with its own authentication and data policies. |
| **Coaching Management System** | A separate academy operations application with a dedicated Supabase project. |
| **Firebase Starter** | A non-LMS Firebase starter and Cloud Functions for supported companion features. |
| **Cloudflare Worker** | Worker-based service integration documented separately from the Blogger theme and LMS. |

Most standalone study tools work in the browser. Some features may save information locally; account-backed features have separate service and access rules. Check the relevant tool or application documentation before entering personal information.

---

## Project Architecture

The repository contains multiple surfaces. They are related under the AIOU Coaching brand, but they are **not one shared backend**.

| Surface | Main location | Responsibility |
| --- | --- | --- |
| Public study website | Root HTML pages | Public information and browser-based study tools. |
| Installable Study App | `app/` | PWA experience for everyday study use. |
| Academic Library | `academic-library/` | Programme and course guidance. |
| Blogger publishing sources | `p/`, `post/`, `theme/` | Source files intended for manual Blogger publication. |
| Student LMS | `lms/` | Student-facing application with its own Supabase configuration. |
| Coaching Management System | `cms/` | Separate academy operations application and dedicated Supabase project. |
| Firebase companion | `firebase/`, `functions/` | Non-LMS Firebase starter and Cloud Functions. |
| Cloudflare Worker | `worker/` | Worker source and related integration resources. |

**Important:** the Student LMS and Coaching Management System use separate application and database boundaries. The Firebase starter is not a replacement for either Supabase-backed application. Do not combine their credentials, schemas, or authorization rules.

---

## Repository Structure

The following is a high-level guide to the main project areas. Open each folder's README for its current setup and implementation details.

```text
.
├── app/                    # Installable study PWA
├── academic-library/       # Programme-wise academic library
├── tools/                  # Standalone study tools and AI Studio
├── lms/                    # Separate student LMS application
├── cms/                    # Separate Coaching Management System
├── firebase/               # Firebase non-LMS starter
├── functions/              # Firebase Cloud Functions
├── worker/                 # Cloudflare Worker resources
├── p/                      # Blogger Page HTML source fragments
├── post/                   # Blogger Post source files
├── theme/                  # Blogger theme source
├── docs/                   # Architecture, deployment, and project guides
├── tests/                  # Browser and application checks
├── index.html              # Public study tools landing page
├── site-directory.html     # Directory of public HTML pages
├── package.json            # Repository QA scripts and dependencies
├── LICENSE                 # MIT License
└── README.md
```

---

## Quick Start

### 1. Clone the repository

```bash
git clone https://github.com/nationalistacademy/Aioucoaching.git
cd Aioucoaching
```

### 2. Run the static website locally

With Python installed:

```bash
python -m http.server 8000
```

Open:

- Public website: http://localhost:8000/
- Study App: http://localhost:8000/app/index.html
- Academic Library: http://localhost:8000/academic-library/index.html
- Site Directory: http://localhost:8000/site-directory.html

The static pages do not require a frontend build step to preview. Some separately maintained applications have their own setup instructions.

### 3. Run repository checks

Install the repository's Node.js dependencies:

```bash
npm install
```

The root package includes Playwright-based browser checks. See [Quality Checks](#quality-checks) and the relevant application guide before running service-specific tests.

---

## Deployment

Deployment is managed per application. A commit or preview URL does not by itself prove that a production deployment, DNS change, Blogger publication, or backend configuration has completed.

| Target | Documentation |
| --- | --- |
| Blogger theme and page publishing | [Blogger deployment guide](docs/BLOGGER-DEPLOY.md) |
| Blogger, PWA, Cloudflare, and Firebase | [Integration guide](docs/BLOGGER-PWA-CLOUDFLARE-FIREBASE.md) |
| Student LMS | [LMS setup and security](lms/README.md) |
| Coaching Management System | [CMS setup](cms/README.md) |
| Firebase starter | [Firebase guide](firebase/README.md) |
| Application boundaries | [Application architecture](docs/APP-ARCHITECTURE.md) |
| Vercel project mapping | [Vercel project mapping](docs/VERCEL-PROJECT-MAPPING.md) |

**Blogger publishing:** source files in this repository are not published automatically. Back up the Blogger theme before editing it, use the Blogger HTML editor carefully, and verify the published page on desktop and mobile.

**PWA and Cloudflare:** follow the documented origin, service-worker, and routing checks. Do not assume that connecting a domain automatically configures Worker routes or same-origin caching.

---

## Security and Privacy

- Never commit `.env` files, passwords, service-account JSON, private API keys, Cloudflare tokens, or database credentials.
- Use only browser-safe public/publishable keys in client-side applications.
- Keep Supabase Row Level Security (RLS) enabled and test policies independently of frontend visibility.
- Do not use frontend role checks as the sole authorization control.
- Never store passwords or privileged credentials in `localStorage`.
- Keep Student LMS and Coaching Management System data, credentials, and Supabase projects separate.
- Exclude authenticated and private application routes from public service-worker caching.
- Do not add real student records, private documents, or personal contact information to public repository files.
- Report suspected vulnerabilities privately to the repository maintainers rather than publishing exploit details in an issue.

Read the security and setup documentation in the relevant application folder before changing authentication, database policies, or deployment configuration.

---

## Quality Checks

GitHub Actions are the source of truth for automated checks. Review the latest run before describing a workflow as passed:

- [Browser QA](https://github.com/nationalistacademy/Aioucoaching/actions/workflows/browser-qa.yml)
- [GitHub Pages deployment](https://github.com/nationalistacademy/Aioucoaching/actions/workflows/deploy-pages.yml)
- [LMS security end-to-end tests](https://github.com/nationalistacademy/Aioucoaching/actions/workflows/lms-security-e2e.yml)

A successful test run does not automatically certify production configuration or third-party provider settings.

---

## Contributing

Contributions that improve accessibility, reliability, documentation, and student usability are welcome.

1. Fork the repository.
2. Create a focused feature branch:
   ```bash
   git checkout -b feature/short-description
   ```
3. Keep changes scoped and preserve existing application boundaries.
4. Run the relevant checks and review the changed files.
5. Open a Pull Request explaining the purpose, implementation, test evidence, and any deployment or configuration requirements.

Please keep public study tools lightweight, mobile-friendly, accessible, and free of hard-coded secrets. Do not make production database, authentication, DNS, or deployment changes as part of an unrelated code contribution.

---

## License

This project is released under the [MIT License](LICENSE).

---

<div align="center">

**سب کے لیے تعلیم** · *Education for everyone*

[Website](https://aioucoaching.blogspot.com/) · [GitHub Repository](https://github.com/nationalistacademy/Aioucoaching)

</div>
