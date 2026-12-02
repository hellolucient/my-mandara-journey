# Mandara journeys

Owner workspace for Mandara journey wall cards. Spa managers send Word profile files; Trent imports them, reviews each card in the existing editor, then prints or exports PDFs. The A5 landscape card layout is unchanged: three photographs, name, resort, tenure, quote, story, and timeline with the green rule frame.

## Sign in

- Open the deployed site (or `npm run dev` locally).
- **First visit:** choose a single owner password (at least 8 characters). In production you can instead set `MANDARA_OWNER_PASSWORD` or `MANDARA_OWNER_PASSWORD_HASH` on the host so the password is not stored in the database.
- **Later visits:** sign in with that password only. There are no manager accounts or Logins screen.

The site is `noindex` and everything sits behind the password.

## Import profiles

1. **Desk → Import** (or **Import profiles** on the home list).
2. Upload one or many `.docx` files. Optional: attach loose images if profiles did not embed photos.
3. Each file becomes a card. Missing fields stay blank and are **flagged** on the edit screen. The app never invents content; if there is no story, it may offer a **draft from the timeline**, clearly marked.
4. Download **`/templates/mandara-profile-template.docx`** (also linked in the nav) and send it to spa managers so future profiles match the importer.

Regenerate the template after editing labels:

```bash
npm run template
```

Sample fake profiles for testing:

```bash
npm run samples
# fixtures/sample-profiles/*.docx
```

## Review, print, export

1. **Edit** any card — same editor as before, including dragging photos to crop.
2. **Open card** → **Print A5 card** (A5 landscape, background graphics on).
3. **Download PNG** or **Download PDF** on the card page.
4. **Export** → pick cards → **Open print view** (batch print / Save as PDF) or **Download combined PDF**.

## Run locally

```bash
npm install
npm run dev
```

Stories use Postgres when `DATABASE_URL` is set (Cursor / Vercel hosting). Otherwise a local PGlite file under `data/` is created on first run (not committed).

```bash
npm run build   # runs migrations when DATABASE_URL is set
```

## Deployment (simplest path)

This app is already wired for **Cursor app hosting with Postgres** (`cursor-app.json`). Deploy from the main hosting flow and set:

| Variable | Purpose |
|----------|---------|
| `DATABASE_URL` | Provided by hosted Postgres |
| `MANDARA_OWNER_PASSWORD` | *(recommended)* Owner sign-in password |
| or `MANDARA_OWNER_PASSWORD_HASH` | Pre-hashed password from `hashPassword` logic |
| `MANDARA_SHOW_REVIEW_NOTES` | Set `0` / `false` to hide on-card review overlays (story length, quote badge). Default on. Or set `site_config.show_review_notes` |

If neither password env var is set, the **first browser visit** sets the password in `site_config` (fine for a quick trial; prefer env for production).

## Card spec

One sheet **210 × 148 mm (A5 landscape)**. In print, enable **background graphics** so cream paper and photos print correctly.