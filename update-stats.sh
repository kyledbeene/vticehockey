#!/bin/zsh
# Usage: ./update-stats.sh [d2|d3|all] [--push]
# Pulls stats, shows what changed, and with --push commits and pushes just the stat CSVs and D2 box scores.
cd "$(dirname "$0")"
mode=${1:-all}; [[ $mode == --push ]] && mode=all
python3 scripts/update_stats.py $mode || exit 1
# D2 box scores come from the same ACHA feed. D3 box scores need the GameSheet pull (see the update-hockey-stats skill).
[[ $mode == d3 ]] || python3 scripts/box_scores.py d2 || exit 1
git --no-pager diff --stat -- updates/*/skaters-*.csv updates/*/goalies-*.csv
if [[ " $* " == *" --push "* ]]; then
  git add updates/*/skaters-*.csv updates/*/goalies-*.csv updates/d2/box-scores
  git diff --cached --quiet && { echo "No changes to commit."; exit 0; }
  git commit -m "Update stats $(date +%Y-%m-%d)" && git push
fi
