// Box score on the game report page, for both teams. The data is in updates/<d2|d3>/box-scores/<game id>.json
// (written by scripts/box_scores.py); the highlights link comes from the highlights column of the games file.
(() => {
  const script = document.currentScript;
  const folder = script.dataset.dir;
  const gameId = new URLSearchParams(window.location.search).get('game') || '';
  const target = document.querySelector('#box-score');
  if (!target || !/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/i.test(gameId)) return;

  const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sum = list => list.reduce((total, n) => total + n, 0);
  const periodName = p => ({ 1: '1st', 2: '2nd', 3: '3rd' }[p] || p);
  const table = (head, rows, extra = '') => `<div class="box-table-wrap"><table class="box-table ${extra}"><thead><tr>${head.map(h => `<th scope="col">${escape(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const section = (title, body, note = '') => `<section class="box-section"><div class="box-section-header"><h2>${title}</h2><small>${note}</small></div>${body}</section>`;
  const player = p => `${p.num !== '' ? `<span class="box-num">#${escape(p.num)}</span> ` : ''}${escape(p.name)}`;

  function render(box, opponent) {
    const teams = { vt: 'Virginia Tech', opp: opponent || 'Opponent' };
    const order = box.vtHome ? ['opp', 'vt'] : ['vt', 'opp'];
    const tag = side => `<span class="box-team ${side}">${escape(teams[side])}</span>`;
    const byPeriod = (values, total) => table(['Team', ...box.periods.map(periodName), total],
      order.map(side => [tag(side), ...box.periods.map((p, i) => values[side][i] ?? 0), `<b>${sum(values[side])}</b>`]), 'box-lines');

    const plays = (list, empty, row) => box.periods.filter(p => p !== 'SO').map(p => {
      const items = list.filter(item => item.period === p);
      const heading = p === 'OT' || /OT/.test(p) ? p : `${periodName(p)} period`;
      return `<h3>${heading}</h3>${items.length ? `<ul class="box-plays">${items.map(row).join('')}</ul>` : `<p class="box-none">${empty}</p>`}`;
    }).join('');

    const goals = plays(box.goals, 'No goals', g => `<li class="${g.team}"><span class="box-time">${escape(g.time)}</span><div><strong>${player(g)}</strong> ${g.tags.map(t => `<em>${escape(t)}</em>`).join('')}<span class="box-assists">${g.assists.length ? `Assists: ${g.assists.map(player).join(', ')}` : 'Unassisted'}</span></div>${tag(g.team)}</li>`);
    const penalties = plays(box.penalties, 'No penalties', p => `<li class="${p.team}"><span class="box-time">${escape(p.time)}</span><div><strong>${player(p)}</strong><span class="box-assists">${escape(p.call)}, ${escape(p.minutes)} min</span></div>${tag(p.team)}</li>`);

    const special = table(['Team', 'Power play', 'Penalty minutes'],
      order.map(side => [tag(side), `${box.powerPlay[side][0]} / ${box.powerPlay[side][1]}`, box.pim[side]]), 'box-lines');
    const goalies = table(['Goalie', 'Team', 'Result', 'Min', 'SA', 'GA', 'SV', 'SV%'],
      order.flatMap(side => (box.goalies[side] || []).map(g => [player(g), tag(side), escape(g.result) || '–', escape(g.toi), g.sa, g.ga, g.sv, g.sa ? (g.sv / g.sa).toFixed(3).replace(/^0/, '') : '–'])), 'box-players');
    const skaters = order.map(side => `<h3>${escape(teams[side])}</h3>${table(['Player', 'Pos', 'G', 'A', 'PTS', 'PIM'],
      (box.skaters[side] || []).map(s => [player(s), escape(s.pos), s.g, s.a, `<b>${s.pts}</b>`, s.pim]), 'box-players')}`).join('');

    const where = [box.status, box.venue, box.attendance ? `Attendance ${box.attendance}` : ''].filter(Boolean).map(escape).join(' · ');
    const clock = box.clock === 'remaining' ? 'Times show time left in the period' : 'Times show time elapsed in the period';
    target.innerHTML = `<p class="box-meta">${where}</p>`
      + `<div class="box-pair">${section('Goals', byPeriod(box.score, 'T'))}${section('Shots', byPeriod(box.shots, 'T'))}</div>`
      + section('Scoring summary', goals, clock)
      + section('Penalties', special + penalties)
      + section('Goaltending', goalies)
      + section('Player stats', skaters)
      + `<p class="box-source">Official scoring from ${escape(box.source)}.</p>`;
    document.querySelector('.report-page').classList.add('has-box');
    const intro = document.querySelector('.report-page .page-intro');
    if (intro) intro.textContent = 'Final score, box score and game-day notes.';
  }

  // The games file is the same one the score cards use.
  async function gameRow() {
    const [year, month] = gameId.split('-').map(Number);
    const first = month >= 8 ? year : year - 1;
    const response = await fetch(`${folder}/games-${first}-${String((first + 1) % 100).padStart(2, '0')}.csv`, { cache: 'no-store' });
    if (!response.ok) return {};
    const [head, ...rows] = (await response.text()).trim().split(/\r?\n/).map(line => line.match(/("[^"]*"|[^,]*)(,|$)/g).map(f => f.replace(/,$/, '').replace(/^"|"$/g, '').trim()));
    const row = rows.find(fields => fields[0] === gameId);
    return row ? Object.fromEntries(head.map((name, i) => [name, row[i] || ''])) : {};
  }

  (async () => {
    const row = await gameRow().catch(() => ({}));
    // Highlights are posted for home games only.
    if (/^home$/i.test(row.location || '') && /^https?:\/\//i.test(row.highlights || '')) {
      document.querySelector('.report-score-card').insertAdjacentHTML('afterend',
        `<a class="box-highlights" href="${escape(row.highlights)}" target="_blank" rel="noopener noreferrer">▶ Watch highlights</a>`);
    }
    const response = await fetch(`${folder}/box-scores/${gameId}.json`, { cache: 'no-cache' });
    if (response.ok) render(await response.json(), row.opponent);
  })().catch(error => console.info('No box score yet.', error));
})();
