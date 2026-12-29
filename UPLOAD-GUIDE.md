# Virginia Tech Hockey Content Upload Guide

Use this guide to update the website through GitHub. The site reads these files and folders automatically after your changes are committed.

## Before You Start

1. Open the repository on GitHub: `kyledbeene/vticehockey`.
2. Open the folder or file described in the section you are updating.
3. Add or edit the content.
4. Click **Commit changes**.
5. Wait for GitHub Pages to deploy, then refresh the website.

Keep existing file names, column headers, and formats exactly as shown. Use lowercase letters and hyphens in new file and folder names.

## Photos

Create one folder inside `photos` for each game. Name the folder with the game's date and opponent:

```text
photos/2026-09-12-unc/
```

Add the image files inside that folder. Supported formats are JPG, JPEG, PNG, GIF, and WEBP.

Example:

```text
photos/
└── 2026-09-12-unc/
    ├── team-arrival.jpg
    ├── first-period.png
    └── celebration.webp
```

Upload the folder and its images to GitHub. The Photos page creates the album automatically and displays the images in the folder. Do not put images directly in `photos` without a game folder.

## Game Notes

Export the game notes from Adobe as a PDF and add the PDF to the `game-notes` folder. Name it with the game date and opponent in lowercase hyphenated form:

```text
game-notes/2026-09-11-nc-state.pdf
```

The date must use `YYYY-MM-DD`, followed by the opponent name. For example:

```text
game-notes/
├── 2026-09-11-nc-state.pdf
└── 2026-09-12-unc.pdf
```

After the PDF is committed, the Game Notes page finds it automatically, sorts notes newest first, and opens it in the shared viewer. Use a PDF rather than an image or Word document.

## Scores

Edit `games-2026-27.csv`. Do not edit the score cards in `scores.html`; those cards are fallback markup only.

Keep this header unchanged:

```csv
id,date,location,opponent,vt_score,opp_score,note,time,highlights
```

Find the game row and replace `TBD` with the final scores:

```csv
2026-09-11-nc-state,2026-09-11,Away,NC State D1,4,2,,19:30,
```

The columns are:

```text
id, date, location, opponent, Virginia Tech score, opponent score, note, puck drop time, highlights link
```

`note`, `time` and `highlights` may be left empty, but keep their commas. D3 has its own file, `M2A/games-2026-27.csv`.

Use `TBD` for a game that has not been played. Keep the existing `id`, date, location, and opponent unless the schedule itself needs to change. The Scores page, homepage result card, and Game Report matchup all use this file.

## Roster

Edit `roster-2026-27.csv`. Keep this header unchanged:

```csv
group,number,name,year,height,weight,shot,hometown
```

The `group` column must be `forwards`, `defensemen`, or `goalies`. Write height as feet and inches without a quote mark, for example `6'1` (the page adds the inch mark for you). Rows display in the order they are saved, so keep players grouped together and sorted however you want them to appear.

## Game Reports

Add one Markdown file to `game-reports` for each completed game. The file name must exactly match the game's `id` in `games.csv`, followed by `.md`.

Example file:

```text
game-reports/2026-09-11-nc-state.md
```

Use this format:

```markdown
---
title: Hokies open the season against NC State
summary: Virginia Tech starts the season with a strong road performance.
date: 2026-09-11
---

Write the complete game recap here.

## Scoring summary

Add scoring details here.
```

The report page gets the matchup and score from `games-2026-27.csv`, and gets the title, summary, date, and recap from the Markdown file. Update the score in `games-2026-27.csv` separately; do not put the score in the report file as a replacement for the CSV score.

## The VT Hockey app

The app reads this website's files, so posting here updates the app too. No app update is needed for new scores, times, highlights, reports or articles.

### Which file do I edit?

| To change | File for D2 | File for D3 |
|---|---|---|
| Game date, puck drop time, opponent, final score, highlights link | `games-2026-27.csv` | `M2A/games-2026-27.csv` |
| Box score and recap (one file per game) | `game-reports/<game id>.md` | `M2A/game-reports/<game id>.md` |
| Skater and goalie stats | `stats/skaters-2026-27.csv`, `stats/goalies-2026-27.csv` | `M2A/stats/skaters-2026-27.csv`, `M2A/stats/goalies-2026-27.csv` |
| Sponsor banners (both teams) | `sponsors.csv` | |

The **game id** is the first item on a game's line, for example `2027-01-15-ohio`.

### The games file, column by column

```csv
id,date,location,opponent,vt_score,opp_score,note,time,highlights
2027-01-15-ohio,1/15/27,Home,Ohio,TBD,TBD,,19:30,
```

| Column | What to put there |
|---|---|
| `id` | Starts with the game date as `YYYY-MM-DD`. **The app takes the game's date from here**, so if a game moves, change the id as well as `date` (and rename its report file). |
| `date` | The game date, written the same way as the other lines in that file. |
| `location` | `Home` or `Away`. |
| `opponent` | Team name. If it contains a comma, put it in quotes. |
| `vt_score`, `opp_score` | `TBD` until the game is over, then the numbers. |
| `note` | Optional, such as `OT loss`. Shows on the game page. |
| `time` | **Puck drop time goes here**, in 24-hour Eastern time. |
| `highlights` | YouTube link, added after the game. |

Every line needs all nine columns. Leave an empty one blank but keep its comma.

### Adding a game time

1. Open `games-2026-27.csv` (D2) or `M2A/games-2026-27.csv` (D3).
2. Find the game's line.
3. Type the time in the second-to-last spot, just before the last comma.

| Puck drop | Type |
|---|---|
| 12:00 noon | `12:00` |
| 4:00 PM | `16:00` |
| 6:30 PM | `18:30` |
| 7:30 PM | `19:30` |
| 10:15 PM | `22:15` |

Before: `2027-01-22-tbd,2027-01-22,Home,TBD,TBD,TBD,,,`

After: `2027-01-22-tbd,2027-01-22,Home,TBD,TBD,TBD,,19:30,`

4. Commit the change.

**Why the time matters:** game reminders are sent an hour before it (10 AM if it is empty), and the app only looks for live scores from 30 minutes before it until 4 hours after (9 AM to midnight if it is empty). A game that is missing, or has the wrong date or time, may not show as live.

### Game day

Before the game:

1. Check the game is in the games file with the right date and time.
2. Open OBS and the scoreboard page, and set the scoreboard to 0-0.
3. On the broadcast computer, open Terminal and run:

```bash
cd ~/Desktop/vt-hockey-app/server && npm run obs
```

If both teams play that day, add `-- d2` or `-- d3` to the end, and restart it with the other one for the second game.

During the game:

- Keep score on the scoreboard as usual. It is only read while OBS is **streaming**.
- A score alert goes out after the score has not changed for 3 minutes. The score in the app updates sooner, so fix mistakes quickly.
- The app also shows the clock, shots and power plays.

After the game, set the period to **FINAL** and leave Terminal open until it says it sent the final. Then press Control+C.

**If OBS is not working:** in the app, tap the gear, then **Scorekeeper sign in**, pick the game and tap **Start game**. Tap each goal, then **Final**.

**To practise without sending anything** (change the date to one with a game on the schedule):

```bash
cd ~/Desktop/vt-hockey-app/server && GAME_DATE=2027-01-15 npm run obs -- d2 --dry-run
```

### After a game

1. **Final score:** replace both `TBD`s in the games file. The live score does not fill this in.
2. **Highlights:** paste the YouTube link at the very end of the game's line. It must start with `https://` and be a youtube.com or youtu.be link. Until then the app says "Highlights coming soon."

```csv
2027-01-15-ohio,1/15/27,Home,Ohio,5,2,,19:30,https://youtu.be/VIDEO_ID
```

3. **Box score and recap:** create a file named with the game id, such as `game-reports/2027-01-15-ohio.md` (D3: in `M2A/game-reports/`). Until it exists the app says "Box score coming soon."

```markdown
---
title: Hokies beat Ohio
summary: Virginia Tech takes the opener.
date: 2027-01-15
---

Write the recap here.

## Box score

| Team | 1st | 2nd | 3rd | Final |
|---|---|---|---|---|
| VT | 2 | 2 | 1 | 5 |
| Ohio | 0 | 1 | 1 | 2 |

## Scoring summary

- 1st, 12:04: VT goal
```

The website's D3 report page still reads `game-reports`, not `M2A/game-reports`, so a D3 report currently shows in the app but not on the website.

### Sponsors

To show a sponsor in the app, add `sponsors.csv` to the main folder. Images are paths in this repository or full web addresses, and links must start with `http`.

```csv
name,image,link
Example Pizza,sponsors/example.png,https://example.com
```

### New season

The app's file names are set in the app itself (`src/data.ts` and `server/obs-bridge.mjs`), so they need updating there too, followed by a new app release.

### One-time setup

- [x] Create a Cloudflare account and deploy the score server.
- [x] Set the scorekeeper passcode and OBS password on the broadcast computer.
- [x] Practise with the OBS helper.
- [ ] Create an Expo account and an Apple Developer membership for the iPhone app and its alerts.
- [ ] Set up Google Firebase and Google Play for Android.
- [ ] Create a Google AdMob account if you still want automatic ads.

The full setup steps are in `server/README.md` in the app's project folder.

## Articles

Add one Markdown file to the `news` folder. Use a date-based name with lowercase hyphens:

```text
news/2026-09-12-season-opener.md
```

Put the article information at the top between the two `---` lines:

```markdown
---
title: Hokies open the season with a win
category: GAME RECAP
author: Your Name
summary: Virginia Tech begins the season with a convincing road win.
date: 2026-09-12
---

Write the full article here.

Add paragraphs, headings, links, and other Markdown as needed.
```

The `title`, `category`, `summary`, and `date` fields appear in the News page and cards. Add an optional `author` field to display a byline on the full article page. You may also add an optional direct image URL:

```yaml
image: https://example.com/photo.jpg
```

The article date controls newest-first ordering. Files such as `ARTICLE-FORMAT.txt` are instructions only and will not appear as articles.

After adding or editing a news Markdown file, regenerate the static news index from the site root:

```text
python3 generate-news-index.py
```

Commit both the Markdown file and `news/news-index.json`. The home carousel and News page read this same-site index, so they do not depend on the GitHub API rate limit. Article pages load Markdown from the raw GitHub CDN.

## Stats

Update the two CSV files in the `stats` folder:

```text
stats/skaters-2026-27.csv
stats/goalies-2026-27.csv
```

You can edit them directly in GitHub or open them in Excel or Google Sheets. Keep the first row, column names, and column order unchanged. Edit the matching player's row and use `--` when a statistic is not available yet.

Skater header and example row:

```csv
#,Player,Pos,GP,G,A,PTS,Pt/G,PPG,SHG,GWG,SOG,W,PIM,SH%
7,Jordan Example,F,12,8,11,19,1.58,2,0,1,42,0,6,19.0
```

Goalie header and example row:

```csv
#,Player,Pos,GP,W,L,OTL,SOL,GA,GAA,SVS,SV%,SO,Min,SOW
30,Taylor Example,G,12,8,3,1,0,24,2.00,301,0.926,2,720,0
```

After committing the files, refresh the Stats page. The page loads the latest CSV values automatically.

## Starting a New Season

Scores, Roster, and Stats each have a Season dropdown and read from a CSV file named for that season, so a new season does not overwrite the old one:

1. Duplicate the current CSV file(s) and rename the copies with the new season, for example `games-2027-28.csv`, `roster-2027-28.csv`, `stats/skaters-2027-28.csv`, `stats/goalies-2027-28.csv`. Fill in the new data.
2. Add a new entry to the top of the season list at the top of `scores.js`, `roster.js`, and `stats.js`, pointing to the new file name(s). The top entry becomes the default season shown on page load.
3. Update the filename referenced in `scores-home.js` and `game-report.js` to the new season's games file, since the homepage cards and the game report page do not have a dropdown and always show the current season.
4. Replace `schedule.jpg` with the new schedule graphic.
5. Photos need no renaming — just add new dated album folders as usual and the Season filter picks up the year automatically.

## Quick Checklist

- Photos are inside a dated game folder under `photos`.
- Scores are updated in the current season's `games-YYYY-YY.csv`, not in static HTML.
- Report file names exactly match the corresponding game IDs.
- Article files include valid front matter and a date.
- Stats headers and column order are unchanged.
- Roster header and `group` values (`forwards`, `defensemen`, `goalies`) are unchanged.
- Changes are committed to GitHub before refreshing the site.
