// GameSheet box score pull for the D3 team. Run with the browser javascript tool on any gamesheetstats.com page in Chrome,
// after Kyle has cleared any "Verify you are human" check (never click it). It loads each finished game's Box Score and
// Lineups tabs in a hidden same-origin frame (no /api/ calls), then puts a "Save box scores" button on the page. Clicking
// it saves one file, ~/Downloads/gs-boxscores.json, for: python3 scripts/box_scores.py d3 ~/Downloads/gs-boxscores.json
// It runs in the background: poll window.__gs until it says done.
window.__gs = { state: 'starting', done: 0, total: 0, errors: [] };
(async () => {
  const CFG = { season: 15206, vtId: 523705 };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const load = async (path, ready) => {
    const f = document.createElement('iframe');
    f.style.cssText = 'position:fixed;left:-9999px;top:0;width:1200px;height:900px';
    f.src = path; document.body.appendChild(f);
    for (let i = 0; i < 80; i++) {
      await wait(250);
      try { const d = f.contentDocument; if (d && d.body && ready(d)) { await wait(700); return { f, d }; } } catch (e) {}
    }
    f.remove(); throw new Error('timed out: ' + path);
  };
  const lines = d => (d.querySelector('main') || d.body).innerText.split(/[\n\t]+/).map(s => s.trim()).filter(Boolean);
  const tables = d => [...d.querySelectorAll('table')].map(t => ({
    head: [...t.querySelectorAll('thead th')].map(h => h.innerText.replace(/[↑↓]/g, '').trim()),
    rows: [...t.querySelectorAll('tbody tr')].map(r => [...r.cells].map(c => c.innerText.replace(/\s+/g, ' ').trim()))
  })).filter((t, i, all) => all.findIndex(x => JSON.stringify(x) === JSON.stringify(t)) === i);

  const schedule = await load(`/seasons/${CFG.season}/teams/${CFG.vtId}/schedule`, d => d.querySelectorAll('a[href*="/games/"]').length > 0);
  await wait(1500);
  const ids = [...new Set([...schedule.d.querySelectorAll('a[href*="/games/"]')].map(a => (a.getAttribute('href').match(/games\/(\d+)/) || [])[1]).filter(Boolean))];
  schedule.f.remove();
  window.__gs.total = ids.length; window.__gs.state = 'pulling';
  const games = [];
  for (const id of ids) {
    try {
      const box = await load(`/seasons/${CFG.season}/games/${id}?tab=box-score`, d => /BACK TO GAMES/i.test(d.body.innerText) && /GOALS BY PERIOD|PREVIEW/i.test(d.body.innerText));
      const boxLines = lines(box.d); box.f.remove();
      if (boxLines.some(l => /^FINAL/i.test(l))) {
        const lineup = await load(`/seasons/${CFG.season}/games/${id}?tab=lineups`, d => d.querySelectorAll('tbody tr').length > 5);
        games.push({ id, box: boxLines, tables: tables(lineup.d) }); lineup.f.remove();
      }
    } catch (e) { window.__gs.errors.push(String(e.message || e)); }
    window.__gs.done++;
  }
  const text = JSON.stringify({ made: new Date().toISOString(), games });
  document.getElementById('gs-box-btn')?.remove();
  const a = document.createElement('a');
  a.id = 'gs-box-btn';
  a.textContent = 'Save box scores';
  a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  a.download = 'gs-boxscores.json';
  a.style.cssText = 'position:fixed;top:70px;left:20px;z-index:2147483647;padding:18px 28px;background:#861F41;color:#fff;font:600 18px sans-serif;border-radius:8px;text-decoration:none';
  document.body.appendChild(a);
  Object.assign(window.__gs, { state: 'done', finals: games.length, kb: Math.round(text.length / 1024) });
})().catch(e => { window.__gs.state = 'failed: ' + (e.message || e); });
'started'
