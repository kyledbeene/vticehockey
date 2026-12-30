#!/usr/bin/env python3
"""Write box scores for finished games to updates/<d2|d3>/box-scores/<game id>.json.

    python3 scripts/box_scores.py d2              # from the ACHA feed
    python3 scripts/box_scores.py d3 FILE.json    # from a GameSheet pull (scripts/gamesheet_boxscores.js)

The website's game report page and the app read these files. Only games already in the games CSV are written.
"""
import csv
import json
import re
import sys
import urllib.request
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIG = json.loads((ROOT / "season.json").read_text())
SEASON = CONFIG["seasons"][0]
FEED = "https://lscluster.hockeytech.com/feed/index.php?key=e6867b36742a0c9d&client_code=acha&fmt=json"


def fetch(query):
    request = urllib.request.Request(FEED + query, headers={"User-Agent": "Mozilla/5.0"})
    text = urllib.request.urlopen(request, timeout=30).read().decode().strip()
    return json.loads(text[1:-1] if text.startswith("(") else text)


def games(team):
    with open(ROOT / "updates" / team / f"games-{SEASON}.csv", newline="", encoding="utf-8-sig") as f:
        return list(csv.DictReader(f))


def iso_date(value):
    for pattern in ("%Y-%m-%d", "%m/%d/%y", "%b %d, %Y"):
        try:
            return datetime.strptime(value.strip(), pattern).date().isoformat()
        except ValueError:
            pass
    return value


def number(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0


def save(team, row, box):
    """Returns True when the file changed."""
    folder = ROOT / "updates" / team / "box-scores"
    folder.mkdir(exist_ok=True)
    path = folder / f"{row['id']}.json"
    text = json.dumps({"id": row["id"], **box}, indent=1, ensure_ascii=False) + "\n"
    score = (str(sum(box["score"]["vt"])), str(sum(box["score"]["opp"])))
    if score != (row["vt_score"], row["opp_score"]):
        print(f"  note: {row['id']} games file says {row['vt_score']}-{row['opp_score']}, box score adds to {score[0]}-{score[1]}")
    if path.exists() and path.read_text(encoding="utf-8") == text:
        return False
    path.write_text(text, encoding="utf-8")
    return True


# ---- D2: ACHA feed ------------------------------------------------------------

def person(p):
    p = p or {}
    return {"num": str(p.get("jerseyNumber") or ""), "name": f"{p.get('firstName', '')} {p.get('lastName', '')}".strip()}


def acha_box(summary):
    team_id = CONFIG["acha"]["team"]
    home, away = summary["homeTeam"], summary["visitingTeam"]
    vt_home = home["info"]["id"] == team_id
    sides = {"vt": (home, "home") if vt_home else (away, "visiting"), "opp": (away, "visiting") if vt_home else (home, "home")}
    side_of = lambda tid: "vt" if number(tid) == team_id else "opp"
    periods = summary["periods"]
    box = {
        "source": "ACHA", "status": summary["details"]["status"], "venue": summary["details"].get("venue") or "",
        "attendance": summary["details"].get("attendance") or 0, "vtHome": vt_home,
        "periods": [p["info"]["shortName"] or p["info"]["longName"] for p in periods],
        "score": {s: [number(p["stats"][key + "Goals"]) for p in periods] for s, (_, key) in sides.items()},
        "shots": {s: [number(p["stats"][key + "Shots"]) for p in periods] for s, (_, key) in sides.items()},
        "powerPlay": {s: [t["stats"]["powerPlayGoals"], t["stats"]["powerPlayOpportunities"]] for s, (t, _) in sides.items()},
        "pim": {s: t["stats"]["penaltyMinuteCount"] for s, (t, _) in sides.items()},
        "goals": [], "penalties": [], "goalies": {}, "skaters": {},
    }
    for label, period in zip(box["periods"], periods):
        for goal in period.get("goals") or []:
            flags = goal.get("properties") or {}
            tags = [tag for tag, key in (("PP", "isPowerPlay"), ("SH", "isShortHanded"), ("EN", "isEmptyNet"), ("PS", "isPenaltyShot"))
                    if flags.get(key) == "1"]
            box["goals"].append({"period": label, "time": goal.get("time") or "", "team": side_of(goal["team"]["id"]),
                                 **person(goal.get("scoredBy")), "assists": [person(a) for a in goal.get("assists") or []], "tags": tags})
        for pen in period.get("penalties") or []:
            who = person(pen.get("takenBy"))
            if pen.get("isBench") or not who["name"]:
                who = {"num": "", "name": "Bench"}
            box["penalties"].append({"period": label, "time": pen.get("time") or "", "team": side_of(pen["againstTeam"]["id"]),
                                     **who, "minutes": pen.get("minutes"), "call": pen.get("description") or ""})
    for side, (team, _) in sides.items():
        box["goalies"][side] = [{**person(g["info"]), "toi": g["stats"].get("timeOnIce") or "", "sa": g["stats"]["shotsAgainst"],
                                 "ga": g["stats"]["goalsAgainst"], "sv": g["stats"]["saves"], "result": g.get("result") or ""}
                                for g in team.get("goalieLog") or []]
        skaters = [{**person(s["info"]), "pos": s["info"].get("position") or "", "g": s["stats"]["goals"], "a": s["stats"]["assists"],
                    "pts": s["stats"]["points"], "pim": s["stats"]["penaltyMinutes"]} for s in team.get("skaters") or []]
        box["skaters"][side] = sorted(skaters, key=lambda s: number(s["num"]))
    return box


def d2():
    finals = {}
    query = f"&feed=modulekit&view=schedule&season_id={CONFIG['acha']['season']}&team_id={CONFIG['acha']['team']}"
    for game in fetch(query)["SiteKit"]["Schedule"]:
        if game["game_status"].startswith("Final"):
            finals.setdefault(game["date_played"], []).append(game["game_id"])
    changed = missing = 0
    for row in games("d2"):
        if row["vt_score"] in ("", "TBD"):
            continue
        ids = finals.get(iso_date(row["date"]), [])
        if len(ids) != 1:
            print(f"  skipped {row['id']}: {len(ids)} ACHA games on that date")
            missing += 1
            continue
        summary = fetch(f"&feed=statviewfeed&view=gameSummary&game_id={ids[0]}&lang=en")
        changed += save("d2", row, acha_box(summary))
    print(f"D2: {changed} box score file(s) written, {missing} skipped")


# ---- D3: GameSheet pull (scripts/gamesheet_boxscores.js) ------------------------

VT_GAMESHEET_NAME = "VIRGINIA TECH"
PERIOD = re.compile(r"^(1ST|2ND|3RD|\d*OT|SO)$")
CLOCK = re.compile(r"^\d{1,2}:\d{2}$")
SCORER = re.compile(r"^#(\d*)\s+(.+?)(?:\s+\((\d+|W|L|T|OTL|SOL)\))?$")


def proper(name):
    """GameSheet shows names in capitals."""
    def word(w):
        if w in ("II", "III", "IV"):
            return w
        w = "-".join("'".join(part.capitalize() for part in piece.split("'")) for piece in w.split("-"))
        return "Mc" + w[2:].capitalize() if w.startswith("Mc") and len(w) > 2 else w
    return " ".join(word(w) for w in name.split())


def period_label(value):
    return {"1ST": "1", "2ND": "2", "3RD": "3"}.get(value, "OT" if value == "1OT" else value)


def between(lines, start, end):
    i = lines.index(start) + 1
    return lines[i:lines.index(end, i) if end else len(lines)]


def by_period(lines, start, end, teams):
    """(period labels, {side: [values]}) from the Scoring or Shots table."""
    block = between(lines, start, end)
    n = block.index("TOTAL")
    values = {}
    for name, side in teams.items():
        i = block.index(name, n)
        values[side] = [number(v) for v in block[i + 1:i + 1 + n]]
    return [period_label(p) for p in block[:n]], values


def events(block, teams):
    """Split the goals or penalties list into (period, time, [other lines], side)."""
    period, current = "", None
    for line in block:
        if PERIOD.match(line):
            period = period_label(line)
        elif CLOCK.match(line):
            current = (line, [])
        elif current and line in teams:
            yield period, current[0], current[1], teams[line]
            current = None
        elif current:
            current[1].append(line)


def gamesheet_box(game):
    lines = game["box"]
    header = lines[:lines.index("SCORING")]
    status = next(l for l in header if l.startswith("FINAL"))
    visitor_at = next(i for i, l in enumerate(header) if l.endswith("VISITOR"))
    home_at = next(i for i, l in enumerate(header) if l.startswith("HOME "))
    visitor, home = header[visitor_at + 1], header[home_at + 1]
    vt_home = home == VT_GAMESHEET_NAME
    teams = {VT_GAMESHEET_NAME: "vt", (visitor if vt_home else home): "opp"}
    periods, score = by_period(lines, "SCORING", "SHOTS", teams)
    _, shots = by_period(lines, "SHOTS", "GOALTENDING", teams)
    box = {
        "source": "GameSheet", "status": "Final" + status[5:].replace("(", "").replace(")", ""),
        "venue": lines[4], "attendance": 0, "vtHome": vt_home, "clock": "remaining",
        "periods": periods, "score": score, "shots": shots, "powerPlay": {}, "pim": {},
        "goals": [], "penalties": [], "goalies": {}, "skaters": {},
    }
    summary = between(lines, "PENALTIES", "GOALS BY PERIOD")
    for name, side in teams.items():
        i = summary.index(name)
        box["powerPlay"][side] = [number(v) for v in summary[i + 1].split("/")]
        box["pim"][side] = number(summary[i + 2])
    for period, time, rest, side in events(between(lines, "GOALS BY PERIOD", "PENALTIES BY PERIOD"), teams):
        people = [{"num": m[1], "name": proper(m[2])} for m in (SCORER.match(l) for l in rest) if m]
        tags = [l for l in rest if l in ("PP", "SH", "EN", "PS")]
        box["goals"].append({"period": period, "time": time, "team": side, **(people[0] if people else {"num": "", "name": ""}),
                             "assists": people[1:], "tags": tags})
    for period, time, rest, side in events(between(lines, "PENALTIES BY PERIOD", None), teams):
        call, _, minutes = rest[-1].rpartition(", ")
        who = SCORER.match(rest[0]) if len(rest) > 1 else None
        person_ = {"num": who[1], "name": proper(who[2])} if who else {"num": "", "name": proper(rest[0]) if len(rest) > 1 else "Bench"}
        box["penalties"].append({"period": period, "time": time, "team": side, **person_,
                                 "minutes": number(minutes.split()[0]), "call": call.title()})
    minutes_played = {}
    goaltending = between(lines, "GOALTENDING", "PENALTIES")
    for i, line in enumerate(goaltending):
        m = SCORER.match(line)
        if m and i + 1 < len(goaltending):
            minutes_played[(m[1], m[2])] = (goaltending[i + 1], m[3] if m[3] in ("W", "L", "T", "OTL", "SOL") else "")
    # Lineup tables come in the order visitor skaters, home skaters, visitor goalies, home goalies.
    order = ["opp", "vt"] if vt_home else ["vt", "opp"]
    skater_tables = [t for t in game["tables"] if "Player" in t["head"]]
    goalie_tables = [t for t in game["tables"] if "Goalie" in t["head"]]
    for side, table in zip(order, skater_tables):
        col = {h: i for i, h in enumerate(table["head"])}
        box["skaters"][side] = [{"num": r[col["#"]], "name": proper(r[col["Player"]]),
                                 "pos": "" if r[col["Pos."]] == "_" else r[col["Pos."]], "g": number(r[col["G"]]),
                                 "a": number(r[col["A"]]), "pts": number(r[col["PTS"]]), "pim": number(r[col["PIM"]])}
                                for r in table["rows"]]
    for side, table in zip(order, goalie_tables):
        col = {h: i for i, h in enumerate(table["head"])}
        box["goalies"][side] = [
            {"num": r[col["#"]], "name": proper(r[col["Goalie"]]), "toi": minutes_played[(r[col["#"]], r[col["Goalie"]])][0],
             "sa": number(r[col["SA"]]), "ga": number(r[col["GA"]]), "sv": number(r[col["SV"]]),
             "result": minutes_played[(r[col["#"]], r[col["Goalie"]])][1]}
            for r in table["rows"] if (r[col["#"]], r[col["Goalie"]]) in minutes_played]
    return box


def d3(path):
    rows = {iso_date(r["date"]): r for r in games("d3") if r["vt_score"] not in ("", "TBD")}
    changed = 0
    for game in json.loads(Path(path).expanduser().read_text(encoding="utf-8"))["games"]:
        date = next((iso_date(l.rsplit(",", 1)[0]) for l in game["box"] if re.match(r"^[A-Z][a-z]{2} \d{1,2}, \d{4}", l)), "")
        row = rows.pop(date, None)
        if not row:
            print(f"  skipped GameSheet game {game['id']} on {date}: no finished game with that date in the games file")
            continue
        box = gamesheet_box(game)
        if not sum(box["score"]["vt"]) and not sum(box["score"]["opp"]):
            print(f"  skipped {row['id']}: GameSheet has no goals for it ({row['note'] or 'not entered'})")
            continue
        changed += save("d3", row, box)
    for row in rows.values():
        print(f"  no GameSheet box score for {row['id']}")
    print(f"D3: {changed} box score file(s) written")


if __name__ == "__main__":
    if sys.argv[1:] == ["d2"]:
        d2()
    elif len(sys.argv) == 3 and sys.argv[1] == "d3":
        d3(sys.argv[2])
    else:
        sys.exit(__doc__)
