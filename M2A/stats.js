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
let statsSeasons = [];
const statsSeason = id => ({ id, label: id, skaters: `../updates/d3/skaters-${id}.csv`, goalies: `../updates/d3/goalies-${id}.csv` });

const tables = document.querySelectorAll('.stats-table');
const loadedRows = new Map();

// Smooths in fetched rows that arrive after the page-navigation transition has already settled.
function withViewTransition(update) {
  if (document.startViewTransition) document.startViewTransition(update);
  else update();
}

function parseCsv(csv) {
  return csv.trim().split(/\r?\n/).map(line => {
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
  });
}

function renderRows(table, rows) {
  const body = table.querySelector('tbody');
  const cols = table.querySelectorAll('thead th').length;
  body.innerHTML = rows.map(row => `<tr>${row.slice(0, cols).map((value, index) => `<td${index === 1 ? ' class="stats-player"' : ''}>${value || '--'}</td>`).join('')}</tr>`).join('');
}

function numericValue(value) {
  const number = Number.parseFloat(String(value).replace('%', ''));
  return Number.isNaN(number) ? null : number;
}

function sortRows(rows, sortKey) {
  const parts = sortKey.split(':');
  const field = parts[0];
  const columnIndex = field === 'stat' ? Number(parts[1]) : ({ number: 0, name: 1, position: 2 }[field]);
  const direction = field === 'stat' ? parts[2] : parts[1];
  const multiplier = direction === 'desc' ? -1 : 1;
  return [...rows].sort((first, second) => {
    let firstValue = first[columnIndex];
    let secondValue = second[columnIndex];
    if (field === 'name') {
      firstValue = firstValue.trim().split(/\s+/).pop().toLowerCase();
      secondValue = secondValue.trim().split(/\s+/).pop().toLowerCase();
    } else if (field === 'number' || field === 'stat') {
      firstValue = numericValue(firstValue);
      secondValue = numericValue(secondValue);
      if (firstValue === null && secondValue === null) return 0;
      if (firstValue === null) return 1;
      if (secondValue === null) return -1;
    } else {
      firstValue = firstValue.toLowerCase();
      secondValue = secondValue.toLowerCase();
    }
    return (firstValue > secondValue ? 1 : firstValue < secondValue ? -1 : 0) * multiplier;
  });
}

function addHeaderSorting(table, rows) {
  const headers = [...table.querySelectorAll('thead th')];
  const isGoalieTable = table.closest('.stats-section').querySelector('h2').textContent.trim().toLowerCase() === 'goalies';
  headers.forEach((header, columnIndex) => {
    if (isGoalieTable && columnIndex === 2) {
      header.classList.add('stats-static');
      header.setAttribute('aria-label', 'Position');
      return;
    }
    header.classList.add('stats-sortable');
    header.setAttribute('tabindex', '0');
    header.setAttribute('role', 'button');
    header.setAttribute('aria-label', `Sort by ${header.textContent.trim()}`);
    header.dataset.sortDirection = columnIndex === 0 ? 'asc' : '';
    const sort = direction => {
      headers.forEach(cell => { cell.removeAttribute('aria-sort'); cell.dataset.sortDirection = ''; });
      header.dataset.sortDirection = direction;
      header.setAttribute('aria-sort', direction === 'asc' ? 'ascending' : 'descending');
      renderRows(table, sortRows(loadedRows.get(table), columnIndex === 0 ? `number:${direction}` : columnIndex === 1 ? `name:${direction}` : columnIndex === 2 ? `position:${direction}` : `stat:${columnIndex}:${direction}`));
    };
    header.addEventListener('click', () => sort(header.dataset.sortDirection === 'asc' ? 'desc' : 'asc'));
    header.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); header.click(); }
    });
  });
  headers[0].setAttribute('aria-sort', 'ascending');
}

async function loadTable(table, path) {
  let rows = [];
  try {
    const response = await fetch(path, { cache: 'no-store' });
    if (!response.ok) throw new Error(`Unable to load ${path}`);
    rows = parseCsv(await response.text()).slice(1).filter(row => row.length > 1 && row[1]);
  } catch (error) {
    console.info(`${path} is not available.`);
  }
  loadedRows.set(table, rows);
  withViewTransition(() => {
    renderRows(table, sortRows(rows, 'number:asc'));
    if (!rows.length) table.querySelector('tbody').innerHTML = `<tr><td colspan="${table.querySelectorAll('thead th').length}">No stats yet this season.</td></tr>`;
    table.querySelectorAll('thead th').forEach((cell, index) => { cell.removeAttribute('aria-sort'); cell.dataset.sortDirection = index ? '' : 'asc'; });
    if (!table.dataset.sortingReady) { table.dataset.sortingReady = 'true'; addHeaderSorting(table, rows); }
  });
}

function loadSeason(season) {
  document.querySelectorAll('[data-season-text]').forEach(el => { el.textContent = season.label; });
  loadTable(tables[0], season.skaters);
  loadTable(tables[1], season.goalies);
}

function initSeasonSelect() {
  const select = document.querySelector('#stats-season-select');
  if (!select) return;
  select.innerHTML = statsSeasons.map(season => `<option value="${season.id}">${season.label}</option>`).join('');
  select.addEventListener('change', () => {
    const season = statsSeasons.find(item => item.id === select.value) || statsSeasons[0];
    loadSeason(season);
  });
}

loadSeasonIds().then(ids => {
  statsSeasons = ids.map(statsSeason);
  initSeasonSelect();
  loadSeason(statsSeasons[0]);
});
