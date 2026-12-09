# KCS Sponsor Reports

Monthly sponsor performance reports for The Kirk Cameron Show, prepared by The Podcast Upload.
Each sponsor has its own folder and link, for example:

- Christian Healthcare Ministries: https://uploadpodcastnow-cpu.github.io/kcs-sponsor-reports/chm/

The root page does not list or link to any sponsor.

## Layout

| Path | What it is |
|---|---|
| `assets/report.css`, `assets/report.js` | Shared design and page logic for every sponsor |
| `<sponsor>/index.html` | The sponsor's page (the same file for every sponsor) |
| `<sponsor>/data.json` | The sponsor's numbers, the only file that changes each month |
| `<sponsor>/logo.png` | The sponsor's logo, shown top right |
| `scripts/sheet_to_data.py` | Rebuilds a sponsor's `data.json` from their Sponsor Performance Google Sheet |

## Monthly update

Each month's numbers are captured around the 10th of the following month into the sponsor's
Google Sheet (one tab per month, e.g. `Dec 2026`). A scheduled task in Claude then:

1. reads every month tab of the sheet,
2. runs `python3 scripts/sheet_to_data.py <sheet_values.json> chm`,
3. commits and pushes `chm/data.json`.

GitHub Pages republishes the page within a minute or two.

Only the episode table, the "Sponsor social posts" table and the "Sponsor email" table of each month
tab are read. Totals are recomputed from the rows. The "Contract deliverables" section is never read,
so contracted-vs-delivered stays internal.

## Adding a sponsor

1. Copy `chm/` to a new folder named after the sponsor (for example `adf/`).
2. Replace `logo.png`, and set `sponsor` and `shortName` in `data.json`.
3. Build `data.json` from that sponsor's sheet with `scripts/sheet_to_data.py`.
