// Seasons are listed in season.json (newest first). See "Starting a new season" in the README.
async function loadSeasonIds() {
  try {
    const response = await fetch('../season.json', { cache: 'no-store' });
    const { seasons } = await response.json();
    if (seasons.length) return seasons;
  } catch (error) {
    console.info('season.json is not available.');
  }
  return ['2026-27'];
}
let rosterSeasons = [];
const rosterSeason = id => ({ id, label: id, file: `../updates/d3/roster-${id}.csv` });

const rosterColumns = ['#', 'Name', 'Year', 'Height', 'Weight', 'Shot / Catch', 'Hometown'];
const yearAbbreviations = { Freshman: 'FR', Sophomore: 'SO', Junior: 'JR', Senior: 'SR', '5th': '5TH' };

// RFC4180-style parser: a field is only treated as quoted if it starts with a quote character.
function parseRosterCsv(csv) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  const text = csv.replace(/\r\n/g, '\n');
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (inQuotes) {
      if (char === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += char;
    } else if (char === '"' && field === '') {
      inQuotes = true;
    } else if (char === ',') {
      row.push(field); field = '';
    } else if (char === '\n') {
      row.push(field); rows.push(row); row = []; field = '';
    } else field += char;
  }
  if (field !== '' || row.length) { row.push(field); rows.push(row); }
  return rows.filter(cells => cells.some(cell => cell !== ''));
}

function renderRosterGroups(rosterGroups) {
  document.querySelectorAll('.roster-section').forEach(section => {
    const group = section.dataset.group;
    const players = rosterGroups[group] || [];
    const handLabel = group === 'goalies' ? 'Glove' : 'Shoots';
    const columns = rosterColumns.map(column => column === 'Shot / Catch' ? handLabel : column);
    section.innerHTML = `<h3>${section.dataset.title}</h3><div class="roster-table roster-table-head">${columns.map(column => `<span>${column}</span>`).join('')}</div>${players.map(player => `<div class="roster-table"><span>${player[0]}</span><strong>${player[1]}</strong><span>${yearAbbreviations[player[2]] || player[2]}</span><span>${player[3]}"</span><span>${player[4]}</span><span>${player[5]}</span><span>${player[6]}</span></div>`).join('')}`;
  });
}

function updateSeasonText(season) {
  document.querySelectorAll('[data-season-text]').forEach(el => { el.textContent = season.label; });
  const sheet = document.querySelector('.roster-sheet');
  if (sheet) sheet.setAttribute('aria-label', `${season.label} Virginia Tech Hokies roster`);
}

async function loadRoster(season) {
  try {
    const response = await fetch(season.file, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Unable to load ${season.file}`);
    const rows = parseRosterCsv(await response.text()).slice(1).filter(row => row.length > 2 && row[2]);
        const rosterGroups = {};
    rows.forEach(([group, number, name, year, height, weight, shot, hometown]) => {
      if (!rosterGroups[group]) rosterGroups[group] = [];
      rosterGroups[group].push([number, name, year, height, weight, shot, hometown]);
    });
    renderRosterGroups(rosterGroups);
  } catch (error) {
    renderRosterGroups({});
    console.info(`${season.file} is not available.`);
  }
  updateSeasonText(season);
}

function initSeasonSelect() {
  const select = document.querySelector('#roster-season-select');
  if (!select) return;
  select.innerHTML = rosterSeasons.map(season => `<option value="${season.id}">${season.label}</option>`).join('');
  select.addEventListener('change', () => {
    const season = rosterSeasons.find(item => item.id === select.value) || rosterSeasons[0];
    loadRoster(season);
  });
}

loadSeasonIds().then(ids => {
  rosterSeasons = ids.map(rosterSeason);
  initSeasonSelect();
  loadRoster(rosterSeasons[0]);
});
