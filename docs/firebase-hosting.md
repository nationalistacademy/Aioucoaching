# Firebase Hosting: separate CMS and LMS sites

Project: `aioucoaching-5c106`

The repository keeps Supabase as the application backend. Firebase Hosting serves the existing static frontends only:
- CMS source: `cms/` (CMS Supabase project remains unchanged)
- LMS source: `lms/` (LMS Supabase project remains unchanged)

## 1. Sign in and select the Firebase project

From the repository root, with Firebase CLI installed:

```bash
npm install -g firebase-tools
firebase login
firebase use aioucoaching-5c106
firebase projects:list
```

## 2. Create the two Hosting sites

In Firebase Console > Hosting, check whether these site IDs already exist. Create only the missing sites. Site IDs must be globally unique.

Suggested IDs:

- `aioucoaching-cms`
- `aioucoaching-lms`

CLI alternative (run only for sites that do not already exist):

```bash
firebase hosting:sites:create aioucoaching-cms --project aioucoaching-5c106
firebase hosting:sites:create aioucoaching-lms --project aioucoaching-5c106
```

A Firebase project must have a default Hosting site before its first Hosting deployment. If Hosting has not yet created a default site, create it first:

```bash
firebase hosting:sites:create aioucoaching-5c106 --project aioucoaching-5c106
```

Do not delete the default site.

## 3. Map the deploy targets

Run from the repository root:

```bash
firebase target:apply hosting cms aioucoaching-cms --project aioucoaching-5c106
firebase target:apply hosting lms aioucoaching-lms --project aioucoaching-5c106
```

These commands write the actual site mappings into `.firebaserc`. If Firebase reports that a suggested site ID is unavailable, create an available site ID in the Console and substitute that exact ID in the matching command.

## 4. Deploy separately

```bash
firebase deploy --only hosting:cms --project aioucoaching-5c106
firebase deploy --only hosting:lms --project aioucoaching-5c106
```

The LMS root path `/` is configured to open `signin-signup.html`. Other LMS HTML pages remain available as separate paths.

## 5. Important safety notes

- Do not deploy Firestore or Firebase Storage rules as part of a Hosting-only release.
- Do not move authentication, academic records, roles, RLS, or private student documents from Supabase as part of this hosting change.
- Keep Firebase Admin/service-account credentials out of the repository and browser files.
- The Firebase Web SDK config is not a hosting credential. Do not paste service-account JSON, private keys, or access tokens into chat or source control.
- Vercel projects remain available for development/preview until the Firebase sites have been deployed and separately verified.
