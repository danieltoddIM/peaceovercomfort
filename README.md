# Peace Over Comfort website

Website source for `danieltoddIM/peaceovercomfort`, based on the publisher's Next.js design, with downloadable reader companions and the existing Peace Over Comfort Klaviyo signup integration.

## Pages

| Page | Path | Purpose |
| --- | --- | --- |
| Sales | `/` | Book information, Amazon purchase steps and reader signup |
| Reader extras signup | `/bookresources` | Introduces the two companion PDFs and 12 songs, then collects reader details |
| Reader extras | `/bookthankyou` | Downloads the Bible Study and Verses to Carry, followed by the original music playlist |
| Book QR code | `/qr-code` | Downloads the existing official QR image as SVG or PNG |

`/qr` and `/welcome` redirect to `/bookthankyou`, keeping previously printed QR links and reader bookmarks working with their existing direct access. `/extras` redirects to `/bookresources`. These are temporary redirects during migration. Old HTML links and retired cover/voting URLs are also preserved as redirects. The homepage retains `#book` and `#updates` targets for earlier links, including the TikTok signup link. The `#updates` target now leads to the publisher's order/signup section.

## Reader companions

The two final PDFs are in `public/downloads/`:

- `peace-over-comfort-bible-study.pdf`: 32 pages, six weeks, with leader notes for a small group.
- `peace-over-comfort-verses-to-carry.pdf`: 14 pages, including the self-paced Remember Me approach.

The download links use these stable paths. Replace a PDF at the same path when publishing a later approved edition. Keep private author review notes out of `public/`.

## Forms

First name, last name and email stay required. The sales page's Amazon order number stays optional. The publisher's order instructions, examples, purchase links and visible email-consent notices are retained.

`components/FunnelScripts.js` validates the form and calls `components/klaviyo-client.js` directly from the browser. The helper uses the existing public company and list IDs, so no private API key or additional environment variable is needed. A supplied order number is recorded, without claiming that a purchase was verified.

Only an accepted HTTP 202 response opens the extras automatically. A failed request shows a useful message and allows retry. It also offers a direct extras link so a reader is not blocked by a connection problem. An accepted request does not itself confirm list membership, double opt-in or email delivery.

The former `/api/subscribe` placeholder has been retired and returns HTTP 410. Do not restore its old unconditional success response. See `docs/KLAVIYO-INTEGRATION.md` for the request contract, account identifiers and live verification steps.

## Editing

`content/*.js` contains the publisher's page markup and original styles, plus the reader extras additions. The added navigation, download cards and footer styles are in `app/reader-extras.css`; signup feedback styles are in `app/signup-feedback.css`.

The original `scripts/convert-designs.py` remains available, but running it replaces `content/*.js`. Update the design source to include these additions before regenerating, or carry the additions forward explicitly. The checked-in content modules are the source for this release.

## Run and verify

Use a current Node version supported by the hosting provider and this project's Next.js version.

```bash
npm ci
npm test
npm run build
npm run dev
```

The test suite uses mocked provider responses and does not send real subscriber requests. Before merging to production, use a Vercel branch preview to check the pages and downloads, then submit with an email address you control and confirm the resulting profile/list details in Klaviyo. Existing double-opt-in settings and flows are controlled by the Klaviyo account.

## Own-repository migration

The complete application belongs at the root of `danieltoddIM/peaceovercomfort` on a new review branch. `vercel.json` explicitly selects Next.js, `npm ci`, `npm run build`, and `.next` so this branch does not inherit a static HTML build configuration. Keep the production branch as `main`; review the branch preview before merging.

The older root-level `index.html`, `styles.css`, `assets/`, `welcome/`, and cover-review files can remain in Git during review. Next.js serves the new `app/` routes and `public/` assets, so the old root HTML is not the new homepage. No deletion is required to try this branch. The QR download utility was ported into `app/qr-code` and its existing image bytes are in `public/qr-code`.

`NEXT_PUBLIC_SITE_URL` can override the public address used by link-preview metadata; otherwise the supplied Vercel production-domain behavior is preserved.

Vercel configuration reference: https://vercel.com/docs/project-configuration/vercel-json

