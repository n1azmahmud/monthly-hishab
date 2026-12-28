# Monthly hishab

Personal money notepad: type outgoing and incoming money, one line each, with automatic categories and a monthly budget.

The words that decide each category are in the `WORDS` list in `public/index.html`.

- `public/` is the page. No build step.
- `netlify/functions/` holds login and data. Records are stored in Netlify Blobs (store `hishab`).
- `HISHAB_PASSWORD` (16+ characters) must be set in the Netlify site's environment variables. Changing it signs out every device after a redeploy.

Records are never in this repository.
