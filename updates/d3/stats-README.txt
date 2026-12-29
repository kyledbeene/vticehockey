STATS UPDATE WORKFLOW

Edit updates/d3/skaters-2026-27.csv and updates/d3/goalies-2026-27.csv directly in GitHub. The Stats page loads these files automatically on each visit.

The first row is the column header. Keep the header names and order unchanged. Type a player's current value in the matching row. Use -- when a statistic is not available yet.

updates/d3/skaters-2026-27.csv columns:
#, Player, Pos, GP, G, A, PTS, Pt/G, PPG, SHG, GWG, PIM

updates/d3/goalies-2026-27.csv columns:
#, Player, Pos, GP, W, L, OTL, SOL, GA, GAA, SVS, SV%, SO, Min, SOW

CSV files can be opened and edited in Excel or Google Sheets. After committing changes to GitHub, refresh stats.html to see the updated rows.

NEW SEASON: run scripts/new_season.py from the top of the repository, which creates these files. See "Starting a new season" in the main README.md.
