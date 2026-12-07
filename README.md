# Comparatif de sites de paris sportifs (France)

Static French-language affiliate site comparing ANJ-licensed sports betting operators. No dependencies.

```bash
npm run build     # generates dist/
npm run preview   # builds and serves http://localhost:8080
```

Deploy the `dist/` folder to any static host. Configure the host to serve `404.html` for unknown URLs.

## Where things live

| File | Purpose |
| --- | --- |
| `site.config.json` | Brand, domain, contact e-mail, publisher details (legal notice), Google tag IDs, content review date |
| `data/operators.json` | Operators: official URL, `affiliateUrl`, products, description, optional `offer` + `offerVerifiedOn`, optional `rating` |
| `pages/` | Page content (HTML fragments; first line holds title and meta description) |
| `blocklist.mjs` | Downloads and parses the ANJ blocklist; matches operators against it |
| `build.mjs` | Layout, operator cards and operator pages, sitemap, pre-launch warnings |
| `assets/` | CSS, and JS for the 18+ gate, cookie consent (Google Consent Mode v2) and mobile menu |

## Before launch

The build prints a warning for each of the first three items until it is done.

1. **Publisher details** – the site is published by an individual; fill every `À COMPLÉTER` field under `publisher` in `site.config.json`. They feed the legal notice, privacy policy and contact page, which French law (LCEN) and Google both require to be real.
2. **Domain and e-mail** – replace `example.fr`.
3. **Affiliate links** – set `affiliateUrl` for each operator. Until then the button points to the operator's official site and is not labelled "Lien partenaire". Link directly; do not use cloaked redirects.
4. **Operator list** – re-check every operator against the [ANJ list](https://anj.fr/offre-de-jeu-et-marche/operateurs-agrees) and remove any that is no longer licensed.
5. **Welcome offers** – `offer` is empty on purpose. Add an amount only after checking it on the operator's site, and set `offerVerifiedOn` (YYYY-MM-DD); the date is displayed. An out-of-date amount is a misrepresentation issue for Google Ads.
6. **Ratings** – `rating` is empty on purpose. Add scores only if you have actually assessed the operators against the criteria on the method page.
7. **Google tags** – set `googleAnalyticsId` / `googleAdsId`. Tags load only after the visitor accepts cookies.
8. **Legal review** – have the legal pages checked by a French lawyer.

## ANJ blocklist sync

Every build downloads the ANJ's public blocklist of illegal gambling sites (`blocklist.mjs`) and removes any operator in `data/operators.json` whose domain, official URL or affiliate URL is on it. The date of the last check is shown on the method page.

- The build **fails** if the list cannot be downloaded or its format changes, so an unchecked version is never published; the previous deployment stays live.
- `SKIP_BLOCKLIST=1 npm run build` skips the check for offline local previews only. Never deploy that build.
- **Daily run:** `.github/workflows/daily-rebuild.yml` triggers a Vercel rebuild every day. It needs the repository on GitHub, connected to the Vercel project, with a Vercel Deploy Hook URL (Project → Settings → Git → Deploy Hooks) saved as the GitHub secret `VERCEL_DEPLOY_HOOK_URL`. GitHub pauses scheduled workflows after 60 days without repository activity; re-enable it from the Actions tab if that happens.

## Location check

Operator buttons are rendered disabled in the HTML. `assets/app.js` asks `/api/geo` (a Vercel function reading Vercel's `x-vercel-ip-country` header) and turns them into links only for visitors in France or its overseas departments. Anywhere else, or if the country cannot be determined, they stay disabled with a notice. Page content is identical for everyone and nothing redirects.

- Works only on Vercel. On any other host the buttons stay disabled.
- Local preview: open `http://localhost:8080/?geo=FR` to see the French version. The override works on localhost only.

## Google Ads

- **Certification is mandatory.** Gambling-related ads, including comparison/affiliate sites, cannot run in France until the Google Ads account is certified for "online gambling-promoting content". Apply from inside the Google Ads account, and target France only.
- **Licensed operators only.** Every promoted operator must hold an ANJ licence. No online casino content: it is illegal in France and not eligible on Google Ads.
- **No gambling on the site, no owned operators.** The site must not take bets or link to gambling services owned by its publisher.
- **Warning on the landing page.** The official French prevention message and the 18+ notice are on every page (footer band and top bar). Use the same message in image ads.
- **Never target minors.** Exclude under-18 and "unknown" age groups in campaign settings.
- **Ad copy.** No promise of winnings, no "free money", no presenting betting as a source of income, no bonus amount that is not shown on the landing page.

## Content rules to keep when editing

- Do not suggest betting is a way to earn money, solve financial problems or gain social status (also prohibited by French advertising rules for gambling).
- Keep the affiliate disclosure visible on the home page and keep partner links marked `rel="sponsored nofollow"`.
- Keep the operator order neutral (alphabetical), or update the method page if the ordering changes.
