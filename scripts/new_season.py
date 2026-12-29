#!/usr/bin/env python3
"""Set up the next season for both teams.

  python3 scripts/new_season.py 2027-28 --acha-season 80 --dry-run   # preview
  python3 scripts/new_season.py 2027-28 --acha-season 80             # do it

Creates empty games, roster and stats files, puts the season first in season.json (which the
website, the app and the stats script all read) and updates the season in page descriptions.
Old seasons' files are never changed. Leave out --acha-season if the ACHA has not published
its id yet; add it to season.json later.

  --keep-roster         start each roster as a copy of last season's, to edit instead of retype
  --gamesheet-season N  GameSheet's id for the new D3 season (the number in the team page address)
"""
import argparse, json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CONFIG = ROOT / "season.json"

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("season")
    ap.add_argument("--acha-season", type=int)
    ap.add_argument("--gamesheet-season", type=int)
    ap.add_argument("--keep-roster", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    config = json.loads(CONFIG.read_text())
    old, new = config["seasons"][0], args.season
    m = re.fullmatch(r"(20\d\d)-(\d\d)", new)
    if not m or int(m[2]) != (int(m[1]) + 1) % 100:
        sys.exit(f"Write the season like 2027-28 (got {new!r}).")
    if new <= old:
        sys.exit(f"{new} is not after the current season, {old}.")

    # Work out every file before writing any, so a problem leaves nothing half done.
    files = {}
    for team in ("updates/d2/", "updates/d3/"):
        for name in ("games-{}.csv", "roster-{}.csv", "skaters-{}.csv", "goalies-{}.csv"):
            source, target = ROOT / (team + name.format(old)), ROOT / (team + name.format(new))
            if target.exists():
                sys.exit(f"{target.relative_to(ROOT)} already exists. Nothing was changed.")
            data = source.read_bytes()
            if not (args.keep_roster and name.startswith("roster")):
                data = data.splitlines(keepends=True)[0]      # header row only
            files[target] = data

    config["seasons"].insert(0, new)
    config["acha"]["season"] = args.acha_season
    if args.gamesheet_season:
        config["gamesheet"]["season"] = args.gamesheet_season

    pages = {}
    for page in [*ROOT.glob("*.html"), *ROOT.glob("M2A/*.html")]:
        text = page.read_bytes()
        # Only descriptions and season labels; game ids and news dates stay as they are.
        updated = re.sub(rb'<meta [^>]*(?:name="description"|property="og:description")[^>]*>|<span data-season-text>[^<]*</span>',
                         lambda match: match[0].replace(old.encode(), new.encode()), text)
        if updated != text:
            pages[page] = updated

    for path in files:
        print(f"create  {path.relative_to(ROOT)}")
    for path in pages:
        print(f"update  {path.relative_to(ROOT)}")
    print(f"update  season.json ({new} is now current)")
    if args.dry_run:
        print("Dry run, nothing written.")
        return

    for path, data in {**files, **pages}.items():
        path.write_bytes(data)
    CONFIG.write_text(json.dumps(config, indent=2) + "\n")

    print(f"""
Still to do by hand:
  1. Add the games to updates/d2/games-{new}.csv and updates/d3/games-{new}.csv.
  2. Fill in updates/d2/roster-{new}.csv and updates/d3/roster-{new}.csv.
  3. Replace schedule.jpg and M2A/schedule.jpg.
  4. Add logos for new opponents (see "Starting a new season" in README.md).{'' if args.acha_season else chr(10) + '  5. Put the new ACHA season id in season.json before updating D2 stats.'}
Then check the pages, commit and push.""")

if __name__ == "__main__":
    main()
