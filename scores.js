const scoreGrid = document.querySelector('.score-grid');
// Smooths in fetched cards that arrive after the page-navigation transition has already settled.
function withViewTransition(update) {
  if (document.startViewTransition) document.startViewTransition(update);
  else update();
}
// Seasons are listed in season.json (newest first). See "Starting a new season" in the README.
async function loadSeasonIds() {
  try {
    const response = await fetch('season.json', { cache: 'no-store' });
    const { seasons } = await response.json();
    if (seasons.length) return seasons;
  } catch (error) {
    console.info('season.json is not available.');
  }
  return ['2026-27'];
}
let gameSeasons = [];
const gamesSeason = id => ({ id, label: id, file: `updates/d2/games-${id}.csv` });
const opponentLogoMap = {
  'nc-state-d1': 'school-logos/ncstate.png',
  'unc-d1': 'school-logos/unc.png',
  lindenwood: 'school-logos/lindenwood.png',
  siena: 'school-logos/siena.png',
  'weber-state': 'school-logos/weberst.png',
  liberty: 'school-logos/libertyaway.png',
  'liberty-d1': 'school-logos/libertyaway.png',
  'wake-forest': 'school-logos/wakeforest.png',
  uncw: 'school-logos/uncw.png',
  hpu: 'school-logos/highpoint.png',
  'acchl-fall-classic': 'school-logos/acchl.png',
  'south-carolina': 'school-logos/acha.png',
  wvu: 'school-logos/westvirginia.png',
  ohio: 'school-logos/ohio.png',
  'miami-oh': 'school-logos/miami.png',
  maryland: 'school-logos/maryland.png',
  'acchl-playoffs': 'school-logos/acchl.png',
  'acha-se-regionals': 'school-logos/acha.png',
  'acha-regionals': 'school-logos/acha.png'
};

function parseCsv(csv) {
  return csv.trim().split(/\r?\n/).slice(1).map(line => {
    const fields = [];
    let field = '';
    let quoted = false;
    for (const character of line) {
      if (character === '"') quoted = !quoted;
      else if (character === ',' && !quoted) { fields.push(field.trim()); field = ''; }
      else field += character;
    }
    fields.push(field.trim());
    return fields;
  }).filter(row => row[0]);
}
function escapeHtml(value) { return String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character])); }
function formatDate(value) {
  const date = String(value || '').includes('/')
    ? (() => { const [month, day, year] = String(value).split('/').map(Number); return new Date(2000 + year, month - 1, day, 12); })()
    : new Date(`${value}T12:00:00`);
  return date.toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}).toUpperCase();
}
function opponentMark(opponent) { return opponent.split(/\s+/).map(word => word[0]).join('').slice(0, 4).toUpperCase(); }
function normalizeOpponentKey(value) {
  return String(value || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}
function opponentLogo(game, index) {
  if (!game || !game.opponent) return 'school-logos/libertyaway.png';
  const slug = normalizeOpponentKey(game.opponent);
  if (slug === 'liberty' || slug === 'liberty-d1') {
    const location = String(game.location || '').toLowerCase();
    return location.includes('home') ? 'school-logos/libertyhome.png' : 'school-logos/libertyaway.png';
  }
  if (opponentLogoMap[slug]) return opponentLogoMap[slug];
  return '';
}
function scoreLogoMarkup(game, logoPath) {
  const initials = opponentMark(game.opponent || 'OPP');
  const logo = logoPath ? `<img loading="lazy" decoding="async" class="opponent-logo" src="${logoPath}" alt="${escapeHtml(game.opponent)} logo" onerror="this.style.display='none'; this.parentElement.querySelector('.opponent-mark-overlay').style.display='flex';" />` : '';
  return `<div class="score-logo opponent-logo-box">${logo}<span class="opponent-mark-overlay"${logo ? '' : ' style="display:flex"'}>${initials}</span></div>`;
}
function gameCard(game, index) {
  const locationClass = game.location.toLowerCase();
  const pendingClass = !game.vt_score || !game.opp_score || game.vt_score.toUpperCase() === 'TBD' || game.opp_score.toUpperCase() === 'TBD' ? ' pending' : '';
  const logoPath = opponentLogo(game, index);
  return `<a class="score-card ${locationClass}${pendingClass}" href="game-report.html?game=${encodeURIComponent(game.id)}"><div class="score-card-header"><small>${formatDate(game.date)}</small><small class="score-location">${escapeHtml(game.location)}</small></div><div class="score-matchup"><div class="score-team"><div class="score-logo"><div class="crest"><span>VT</span><i></i></div></div><strong>Virginia Tech</strong><b>${escapeHtml(game.vt_score || 'TBD')}</b></div><span class="score-vs">VS</span><div class="score-team">${scoreLogoMarkup(game, logoPath)}<strong>${escapeHtml(game.opponent)}</strong><b>${escapeHtml(game.opp_score || 'TBD')}</b></div></div><div class="score-card-footer">${game.note ? `<em class="score-note">${escapeHtml(game.note)}</em>` : ''}Game report <span>↗</span></div></a>`;
}
async function loadGames(season) {
  try {
    const response = await fetch(season.file, {cache:'no-store'});
    if (!response.ok) throw new Error('Games file unavailable');
    const games = parseCsv(await response.text()).map(row => ({id:row[0], date:row[1], location:row[2], opponent:row[3], vt_score:row[4], opp_score:row[5], note:row[6] || ''}));
    const cards = games.map((game, index) => gameCard(game, index)).join('');
    withViewTransition(() => { scoreGrid.innerHTML = cards || '<p>The schedule is coming soon.</p>'; });
  } catch (error) {
    scoreGrid.innerHTML = '<p>Scores are not available right now. Please refresh in a moment.</p>';
  }
  document.querySelectorAll('[data-season-text]').forEach(el => { el.textContent = season.label; });
}

function initSeasonSelect() {
  const select = document.querySelector('#scores-season-select');
  if (!select) return;
  select.innerHTML = gameSeasons.map(season => `<option value="${season.id}">${season.label}</option>`).join('');
  select.addEventListener('change', () => {
    const season = gameSeasons.find(item => item.id === select.value) || gameSeasons[0];
    loadGames(season);
  });
}

loadSeasonIds().then(ids => {
  gameSeasons = ids.map(gamesSeason);
  initSeasonSelect();
  loadGames(gameSeasons[0]);
});
