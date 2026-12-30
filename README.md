# Virginia Tech Club Hockey

 A dependency-free responsive homepage for Virginia Tech Club Hockey. It includes the team identity, primary navigation, featured article carousel, upcoming game, latest result, and watch sections.

## Weekly updates

The files you change during the season are all in `updates/`. Start with `updates/README.md`.

## Run locally

Open `index.html` directly in a browser, or serve the folder with any static file server. No package installation is required.

Replace the typographic VT crest in `index.html` with the official team logo asset when one is available. The roster page uses a single-page 2024-25 roster PDF recreated from the supplied final page; replace `roster.pdf` with the original extracted page when the source PDF is added to the project.

## Search indexing

`robots.txt` points search engines to `sitemap.xml`. When adding or removing a public page, update the sitemap and give the page its own descriptive title, meta description, and canonical URL. When publishing a news article, also add its `article.html?article=...` URL to the sitemap. News article metadata is set by `article.js` from each article's front matter and content. Submit the sitemap in Google Search Console after verifying the domain; rankings depend on ongoing useful content, links, and search performance, not metadata alone.

## Roster

Update `updates/d2/roster-2026-27.csv` directly in GitHub or open it in Excel or Google Sheets. Keep the header row (`group,number,name,year,height,weight,shot,hometown`) unchanged. The `group` column must be `forwards`, `defensemen`, or `goalies`. Write height as feet and inches without a quote mark, for example `6'1` (the page adds the inch mark automatically). The Roster page loads this file automatically and lists players in the row order you save them in.

## GitHub news

The News page reads Markdown articles from the `updates/news` folder in GitHub. The homepage carousel uses the three newest articles by date automatically.

To publish an article:

1. Copy `updates/news/ARTICLE-TEMPLATE.txt` and rename the copy with lowercase hyphens, for example `2026-09-12-season-opener.md`.
2. Replace the `title`, `category`, `summary`, and `date` values at the top.
3. Write the full article below the closing `---` line using Markdown.
4. Add an optional `image:` field with a direct image URL.
5. Upload or commit the new `.md` file to the repository's `updates/news` folder.
6. Wait about a minute: a GitHub Action (`.github/workflows/news-index.yml`) rebuilds `updates/news/news-index.json`, makes the article's own page in `stories/` (and `M2A/stories/`) so a shared link previews properly, and updates `sitemap.xml`. Share the address the News page opens. Check the Actions tab if it doesn't appear.
7. Refresh the website. The News page caches the list for 5 minutes, so a hard refresh may be needed.

The News page reads `updates/news/news-index.json`, not the `.md` files directly. If the Action is ever unavailable, run `python3 generate-news-index.py` locally and commit the changed `updates/news/news-index.json` and `sitemap.xml`.

Use `updates/news/ARTICLE-FORMAT.txt` for the field reference. The article date controls the newest-first order. The template and format reference are `.txt` files, so they will not appear as news cards.

## Game notes

Export the notes from Adobe as a PDF and upload the file to the `updates/d2/game-notes` folder in GitHub. Name it `YYYY-MM-DD-opponent.pdf`, such as `2026-09-11-nc-state.pdf`. About a minute after the upload, the Game Notes page shows a tile, sorted newest first, and opens the selected PDF in a shared viewer with an `All game notes` link.

## Game photos

Create one folder per game inside `updates/d2/photos` and name it `YYYY-MM-DD-opponent`, such as `2026-09-12-unc`. Put all JPG, JPEG, PNG, GIF, or WEBP images for that game inside the folder. Upload the folder to GitHub. About a minute after the upload, the Photos page shows the album tile, and the album page displays every image in the folder.

## Stats

Update `updates/d2/skaters-2026-27.csv` and `updates/d2/goalies-2026-27.csv` directly in GitHub or open them in Excel or Google Sheets. Keep the first-row headers and their order unchanged, then edit the values in each player's row. The Stats page loads the CSV files automatically after they are committed. See `stats/README.txt` for the column order.

## Game reports

Add one Markdown file to `updates/d2/game-reports` for each completed game. Name it with the exact game ID from `scores.html`, such as `2026-09-11-nc-state.md`. The shared report page loads the title, summary, and recap from that file automatically. Update the score values in `updates/d2/games-2026-27.csv` separately; the report matchup and homepage score cards read those values automatically. See `updates/d2/game-reports/REPORT-TEMPLATE.txt` for the format.

## Scores and schedule

Update every game in `updates/d2/games-2026-27.csv`. Keep the header row unchanged and edit `vt_score` and `opp_score` when a result is final. Use `TBD` for games that have not been played. The Scores page, homepage result cards, and Game Report matchup all load this one file automatically. 

## Starting a new season

`season.json` lists the seasons, newest first. The website, the stats script and the VT Hockey app all read it, so one command moves everything over:

```bash
python3 scripts/new_season.py 2027-28 --acha-season ID --dry-run
```

Run it again without `--dry-run`. `ID` is the ACHA's number for the new season; if it is not published yet, leave `--acha-season` off and add it to `season.json` later. Add `--keep-roster` to start from last season's rosters.

It creates empty games, roster and stats files for both teams and leaves old seasons alone (they stay in each Season dropdown). Then:

1. Add the games to `updates/d2/games-2027-28.csv` and `updates/d3/games-2027-28.csv`. Game pages take the opponent and Home/Away/Neutral from these files.
2. Fill in both roster files.
3. Replace `schedule.jpg` and `M2A/schedule.jpg`.
4. For a new opponent, put its logo in `school-logos` (and `M2A/school-logos`) and add it to `opponentLogoMap` in `scores.js` and `game-report.js`. Without one, its initials show.
5. Photos need no changes: the year comes from each album's folder name.

Commit and push everything together.

## Auto-updating stats

Run `python3 scripts/update_stats.py d2` after a D2 game to pull the latest numbers from the ACHA stats feed into the D2 files in `updates/d2`. For D3, export the player and goalie tables from GameSheet (they save to Downloads as `player-stats*.csv` and `goalie-stats*.csv`), then run `python3 scripts/update_stats.py d3` to merge them into the D3 files in `updates/d3`. Use `all` for both and `--dry-run` to preview. Existing names, positions and row order are kept; only the stat columns change. Then review with `git diff` and commit.

## VT Hockey app

The app reads this site's files. For the extra steps it needs (game times, highlights, box scores, sponsors and game day), see "The VT Hockey app" in `UPLOAD-GUIDE.md`.
