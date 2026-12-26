<div align="center">

# Openfoto

**An invite-only open photography gallery. No algorithm, no database, no sign-up walls.**  
*Where many see places, we see stories.*

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://openfoto.vercel.app/)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind%20CSS-v4%20Compiled-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![No Backend](https://img.shields.io/badge/Backend-None-111827?style=flat-square)](#)
[![License](https://img.shields.io/badge/License-MIT-22c55e?style=flat-square)](LICENSE)

**English** · [Español](docs/README.es.md)

</div>

---

**Live gallery:** [openfoto.vercel.app](https://openfoto.vercel.app/)

## Pages

| Page | What it does |
| --- | --- |
| `index.html` | Front page: collection cards and strips rendered from the data file |
| `collections.html` | Every published collection with its story, technique, and inspiration |
| `creators.html` | Contributing photographers, contact links, and their collections |
| `us.html` | About the project and how invites work |
| `invitacion.html` | Submission form that only opens with a valid invite link (`?token=…`) |
| `panel.html` | Local-only curator panel (never exposed in production) for invites and review |

## Local-only curator panel

`panel.html` lives in the repo, but production refuses to show it:

- `vercel.json` redirects `/panel.html` and `/panel` straight back to the homepage.
- No public page links to it, and it carries `noindex`.
- Works locally over HTTP (`python3 -m http.server`) or directly via `file://` (falls back to in-memory storage if the browser blocks local storage).

## How publishing works

Nobody can spam-upload on their own. The curator creates a one-off invite link and sends it to the photographer:

1. **Create an invite (local):** Open `panel.html` on your machine, hit *Generate invite*, and send the link.
2. **Submit:** The photographer adds their info, story, technique, inspiration, and up to 6 photos (resized right in their browser).
3. **Review (local):** Submissions land in `panel.html` for approval and local preview.
4. **Publish:** Export the JSON from the panel, paste it into the `fotografos` array in `src/data.js`, and push.

## Zero-database setup

- `src/data.js`: the published photographers, collections, and images. Editing this file *is* publishing.
- `src/store.js`: browser `localStorage` backing invites, pending submissions, and local approvals.

## Files

```text
Openfoto/
├── index.html / collections.html / creators.html / us.html
├── invitacion.html          # Invite-only submission form
├── panel.html               # Local curator panel
├── vercel.json              # Blocks /panel.html in production
└── src/
    ├── data.js              # Published photographers & collections
    ├── store.js             # Local browser storage
    ├── main.js              # Shared nav, modals, cards
    ├── styles.css           # Tailwind v4 source
    ├── stylesTW.css         # Pre-compiled CSS (no CDN needed)
    └── img/                 # Optimized photos (max 1600px) & favicon
```

## Run it locally

No build step required:

```bash
git clone https://github.com/Lott-Campuzano/Openfoto.git
cd Openfoto
python3 -m http.server 8080
```

## License

MIT © 2026 [Lott Campuzano](https://github.com/Lott-Campuzano)
