#!/usr/bin/env python3
"""Rebuild a sponsor's data.json from their "Sponsor Performance" Google Sheet.

Input: the sheet's month tabs ("Jan 2026", "Feb 2026", ...) as displayed values, in either form:
  1. a JSON object {"Jan 2026": [[row], [row], ...], ...}  (rows as returned by Sheets get_values), or
  2. a Sheets API spreadsheets.get response with includeGridData and
     sheets.properties.title + sheets.data.rowData.values.formattedValue.

Usage:
  python3 scripts/sheet_to_data.py <sheet_values.json> <sponsor_folder> [--report-date YYYY-MM-DD]

Only these parts of each month tab are read:
  - the episode table (header row starting "Release date", rows until the TOTAL row)
  - "Sponsor social posts" (header row starting "Date", rows until TOTAL / "None this month")
  - "Sponsor email" (header row starting "Send date", rows until a blank row or the "Captured" note)
Totals are always recomputed from the rows; the sheet's own TOTAL rows are ignored.
The "Contract deliverables" section is never read, so it never reaches the sponsor page.
"""
import argparse, datetime, json, re, sys
from pathlib import Path

MONTHS = {m: i for i, m in enumerate(["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], 1)}
TAB = re.compile(r"^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{4})$")


def load_tabs(path):
    raw = json.loads(Path(path).read_text())
    if isinstance(raw, dict) and "content" in raw:
        raw = raw["content"]
    if isinstance(raw, dict) and "sheets" in raw:
        tabs = {}
        for sh in raw["sheets"]:
            title = sh["properties"]["title"]
            rows = []
            for block in sh.get("data", []):
                for rd in block.get("rowData", []):
                    rows.append([c.get("formattedValue", "") for c in rd.get("values", [])])
            tabs[title] = rows
        return tabs
    return raw


def cell(row, i):
    return row[i].strip() if i < len(row) and row[i] is not None else ""


def num(s):
    s = s.strip()
    if s in ("", "—", "-", "n/a", "N/A"):
        return None
    pct = s.endswith("%")
    s2 = s.rstrip("%").replace(",", "")
    try:
        v = float(s2)
    except ValueError:
        raise ValueError(f"not a number: {s!r}")
    if pct:
        return round(v / 100, 6)
    return int(v) if v == int(v) else v


def iso(md, year):
    mon, day = md.split()
    return datetime.date(year, MONTHS[mon[:3]], int(day)).isoformat()


def find(rows, first, start=0):
    for i in range(start, len(rows)):
        if cell(rows[i], 0) == first:
            return i
    return None


def parse_month(title, rows):
    year = int(TAB.match(title).group(2))
    out = {"episodes": [], "social": [], "newsletter": []}

    h = find(rows, "Release date")
    if h is None:
        raise ValueError(f"{title}: episode header row ('Release date') not found")
    for r in rows[h + 1:]:
        if not cell(r, 0):
            break
        out["episodes"].append({
            "date": iso(cell(r, 0), year), "ep": cell(r, 1), "title": cell(r, 2), "read": cell(r, 3),
            "yt": num(cell(r, 4)), "fb": num(cell(r, 8)), "audio": num(cell(r, 12)), "total": num(cell(r, 13)),
            "front": num(cell(r, 14)), "mid": num(cell(r, 15)),
        })

    s = find(rows, "Date", h + 1)
    if s is not None:
        for r in rows[s + 1:]:
            post = cell(r, 2)
            if not cell(r, 0) or post in ("TOTAL", "None this month"):
                break
            acct = cell(r, 3)
            plat = "Facebook" if acct.endswith("Facebook") else "Instagram" if acct.endswith("Instagram") else "Facebook + Instagram (crossposted)"
            out["social"].append({
                "date": iso(cell(r, 0), year), "kind": "Reel" if post.startswith("Reel") else "Story",
                "title": post.split(":", 1)[1].strip() if ":" in post else post, "platform": plat,
                "views": num(cell(r, 4)), "interactions": num(cell(r, 5)), "clicks": num(cell(r, 6)),
            })

    e = find(rows, "Send date", h + 1)
    if e is not None:
        for r in rows[e + 1:]:
            a = cell(r, 0)
            if not a or a.startswith("Captured"):
                break
            out["newsletter"].append({
                "date": iso(a, year), "title": cell(r, 2), "delivered": num(cell(r, 4)), "opens": num(cell(r, 5)),
                "openRate": num(cell(r, 6)), "clicks": num(cell(r, 7)), "uniqueClicks": num(cell(r, 8)),
            })

    # sanity checks: every episode total must equal its platform sum
    for ep in out["episodes"]:
        parts = sum(v or 0 for v in (ep["yt"], ep["fb"], ep["audio"]))
        if parts != ep["total"]:
            raise ValueError(f"{title} {ep['date']}: YouTube + Facebook + audio = {parts}, but the row total is {ep['total']}")
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("values")
    ap.add_argument("folder")
    ap.add_argument("--report-date", default=datetime.date.today().isoformat())
    a = ap.parse_args()

    tabs = load_tabs(a.values)
    keys = sorted((int(m.group(2)), MONTHS[m.group(1)], t) for t in tabs if (m := TAB.match(t)))
    if not keys:
        sys.exit("No month tabs (like 'Nov 2026') found in the input.")
    dest = Path(a.folder) / "data.json"
    data = json.loads(dest.read_text()) if dest.exists() else {}
    data["months"] = [dict(key=f"{y}-{m:02d}", **parse_month(t, tabs[t])) for y, m, t in keys]
    y, m, _ = keys[-1]
    nxt = datetime.date(y + (m == 12), m % 12 + 1, 1)
    data["dataThrough"] = (nxt - datetime.timedelta(days=1)).isoformat()
    data["reportDate"] = a.report_date
    dest.write_text(json.dumps(data, indent=1, ensure_ascii=False) + "\n")
    print(f"Wrote {dest}: {len(keys)} months, through {data['dataThrough']}")


if __name__ == "__main__":
    main()
