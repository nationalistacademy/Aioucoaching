# AIOU Coaching PHP platform — local foundation

This folder is the first, additive PHP foundation for the planned platform migration. It does not replace or delete the existing Blogger sources, CMS, LMS, Supabase projects, student records, or current deployments.

## Requirements

- Docker Desktop or Docker Engine with the Compose plugin
- Git
- A modern browser

The local stack uses PHP 8.3 with Apache and MariaDB 11.4. No paid builder, paid API, or hosted service is required for local development.

## Start locally

1. Open a terminal in `php-app/`.
2. Copy `.env.example` to `.env`.
3. Change both database passwords in `.env` to long random local-only values.
4. Start the containers:

   ```bash
   docker compose up --build -d
   ```

5. Open http://localhost:8080.
6. Check the app and database health at http://localhost:8080/health.

Stop the stack:

```bash
docker compose down
```

Stop and delete the local database volume (destructive; local data only):

```bash
docker compose down -v
```

## Local architecture

- `public/`: only web-accessible directory
- `src/`: PHP application classes
- `views/`: server-rendered views
- `compose.yaml`: local PHP + MariaDB services
- `Database.php`: PDO connection using environment variables and prepared-statement defaults

The `/health` endpoint checks a real MariaDB connection. It does not expose credentials or exception details.

## Migration boundaries

- Existing Blogger XML/pages/posts/tools remain untouched during this foundation phase.
- Existing CMS and LMS remain in their current hosting and database projects.
- No production database, authentication, enrollment, quiz, score, or student data has been modified.
- Do not point this local starter at production databases.
- Future work must map and migrate existing functionality incrementally, with tests and reviewable pull requests.

## Next engineering phases

1. Inventory Blogger theme, public pages, posts, standalone tools and all existing app routes.
2. Define a PHP domain model and API contract without changing production data.
3. Build identity and role boundaries; plan safe integration with the separate existing CMS/LMS data stores.
4. Migrate public website and student tools in tested groups.
5. Migrate CMS and LMS modules behind feature flags and verified data contracts.
6. Build the Expo React Native mobile client against the PHP API.
7. Run security, accessibility, responsive, Urdu/English and RTL/LTR QA before any cutover.

No production deployment is performed by this starter.
