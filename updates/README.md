# Weekly updates

Everything you change during the season is in this folder. D2 is in `d2`, D3 is in `d3`, and both share `news`.

| After or before a game | File or folder (`d2` shown; D3 is the same under `d3`) |
|---|---|
| Final score, puck drop time, highlights link | `d2/games-2026-27.csv` |
| Skater and goalie stats | `d2/skaters-2026-27.csv`, `d2/goalies-2026-27.csv` |
| Box score and recap | `d2/game-reports/<game id>.md` |
| Game notes PDF | `d2/game-notes/YYYY-MM-DD-opponent.pdf` |
| Photos | `d2/photos/YYYY-MM-DD-opponent/` |
| News article (both teams) | `news/YYYY-MM-DD-title.md` |
| Roster changes | `d2/roster-2026-27.csv` |
| Sponsors (app) | `sponsors.csv` |

Commit your changes and the site and app pick them up. Column layouts and examples are in `UPLOAD-GUIDE.md` at the top of the repository.

## Stats shortcut

From the top of the repository: `./update-stats.sh d2`, `d3` or `all` (add `--push` to commit and push).
