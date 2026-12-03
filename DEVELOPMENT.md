# One Little Teacher — Safe Development Workflow

## Branches
- `main`: live production website. Do not commit work-in-progress changes here.
- `olt-development`: working branch for edits and testing.
- `brand-polish`: Netlify branch deployment is enabled; avoid for routine edits.

## Netlify configuration checked December 2, 2026
- Production branch: `main`
- Branch deploys: `brand-polish`
- Deploy previews: pull requests against production / branch deploy branches

Committing to `olt-development` without a pull request should not trigger a deploy under the settings observed, but always verify the Netlify Deploys screen and billing if settings change.

## Preview without Netlify deployment credits
1. Clone this repository to your computer using GitHub Desktop (File > Clone repository).
2. In GitHub Desktop, switch to the `olt-development` branch.
3. Open the local folder in VS Code.
4. Install the **Live Server** VS Code extension, then right-click `index.html` and select **Open with Live Server**. Alternatively run `python -m http.server 8000` from the repository folder and visit http://localhost:8000.
5. To test the selected game, open `http://localhost:8000/games/how-many-blew-away.html` (adjust port if Live Server chose another).
6. Make and test as many changes as needed locally. Avoid opening a pull request until ready for a billable preview/deployment.
7. Commit approved edits to `olt-development`, verify changes, then merge an approved batch to `main` when ready to publish.

## Test checklist
- Desktop and mobile layout; SmartBoard full-screen controls
- Start, gameplay, correct/incorrect feedback, restart and teacher controls
- Images, audio and any external dependencies load
- Existing product links and paid access remain intact

## Caution
Local preview may not reproduce Netlify functions, Supabase auth, Stripe checkout, redirects, or production environment variables. Those require separate safe checks. Never commit API keys or secrets.
