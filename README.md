<div align="center">

# Openfoto

**Curated, invite-only open photography gallery. Where many see places, we see stories.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://openfoto.vercel.app/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4%20Compiled-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Static Site](https://img.shields.io/badge/Build-Zero%20Runtime-111827?style=flat-square)](#)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

**English** · [Español](docs/README.es.md)

</div>

---

**Live gallery:** [openfoto.vercel.app](https://openfoto.vercel.app/)

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Homepage: collection cards and editorial strips generated from the data array. |
| `collections.html` | All published photography collections with narrative, technique, and inspiration. |
| `creators.html` | Contributing photographers directory with contact links and collections. |
| `us.html` | About the project and how invite-only publishing works. |
| `invitacion.html` | Photographer submission form, accessible only via a unique invite link (`?token=…`). |
| `panel.html` | Curator dashboard (**local-only**, never deployed publicly): invite generation, review, and approval. |

## Local-Only Curator Panel

The curator dashboard lives in the repository but is **blocked in production**:

- `vercel.json` redirects `/panel.html` (and `/panel`) to the homepage in production.
- It is unlinked from all public pages and carries `noindex`.
- Runs locally over HTTP (`python3 -m http.server`) or directly via `file://` (with an in-memory fallback if storage is restricted).

## Invite-Only Publishing Workflow

1. **Generate an invite (local):** Open `panel.html` locally, click *Generate invite*, and send the unique link to the photographer.
2. **Submit collection:** The photographer fills in their bio, story, technique, inspiration, and up to 6 photos (optimized client-side).
3. **Review (local):** Submissions appear as pending in `panel.html`; approving previews them in Collections and Creators locally.
4. **Publish permanently:** Export the JSON from the panel, append it to the `fotografos` array in `src/data.js`, and commit to publish for everyone.

## Zero-Database Architecture

- `src/data.js` — Canonical dataset of published photographers, collections, and images. Editing this file publishes to the site.
- `src/store.js` — Browser local storage layer backing curator invites, pending submissions, and approvals.

## Structure

```text
Openfoto/
├── index.html / collections.html / creators.html / us.html
├── invitacion.html          # Invite-only submission form
├── panel.html               # Local curator dashboard
├── vercel.json              # Redirects /panel.html in production
└── src/
    ├── data.js              # Published photographers & collections
    ├── store.js             # Local storage persistence
    ├── main.js              # Shared UI: navigation, modals, cards
    ├── styles.css           # Tailwind v4 source styles
    ├── stylesTW.css         # Pre-compiled CSS (zero CDN dependency)
    └── img/                 # Optimized photography (max 1600px) & favicon
```

## Running Locally

No build step required — open `index.html` directly or serve locally:

```bash
git clone https://github.com/Lott-Campuzano/Openfoto.git
cd Openfoto
python3 -m http.server 8080
```

## License

MIT © 2026 [Lott Campuzano](https://github.com/Lott-Campuzano)
