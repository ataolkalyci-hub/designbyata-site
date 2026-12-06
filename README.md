# DesignByAta — designbyata.com

One-page portfolio site for DesignByAta (Ataol Kalayci): brand identity, social media design, video & motion, and web design.

## Live site
- https://designbyata.com (primary)
- https://www.designbyata.com redirects to the apex domain.

## Hosting & deployment
- Hosted on GitHub Pages from this repository: source = branch `main`, folder `/ (root)`.
- There is NO build step — the static files at the repo root are served as-is.
- Every push to `main` auto-deploys; the live site updates within about a minute.
- The `CNAME` file at the repo root contains `designbyata.com`. NEVER delete, rename, or edit it — GitHub Pages breaks without it.
- DNS is at Namecheap and already points to GitHub Pages (A records to GitHub Pages IPs, www CNAME to ataolkalyci-hub.github.io). Do not change DNS for routine site work.
- The old Netlify copy (designbyata.netlify.app) is retired — do not deploy there.

## Files
- `index.html` — page structure
- `styles.css` — all styling
- `content.js` — ALL editable site text in one CONTENT object (edit this to change copy)
- `script.js` — rendering + interactions
- `CNAME` — custom domain (do not touch)

## Rules
- Vanilla HTML/CSS/JS only: no npm, no bundler, no frameworks — anything needing a build breaks the deploy.
- Never commit passwords, secret API keys, tokens, or .env files. This repo is public and bots scan public repos.
