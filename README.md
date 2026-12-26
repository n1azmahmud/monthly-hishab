# Monthly hishab

Personal monthly money tracker: salary, bazar, other costs, DPS, loans and bills.

- `public/` is the page. No build step.
- `netlify/functions/` holds login and data. Records are stored in Netlify Blobs (store `hishab`).
- `HISHAB_PASSWORD` (16+ characters) must be set in the Netlify site's environment variables. Changing it signs out every device after a redeploy.

Records are never in this repository.
