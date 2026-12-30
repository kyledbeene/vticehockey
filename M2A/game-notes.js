const repository = 'kyledbeene/vticehockey';
const directory = 'updates/d3/game-notes';
const grid = document.querySelector('.notes-grid');
function titleFromFilename(filename) { return filename.replace(/\.pdf$/i, '').replace(/^\d{4}-\d{2}-\d{2}-?/, '').replace(/[-_]/g, ' ').replace(/\b\w/g, letter => letter.toUpperCase()); }
function dateFromFilename(filename) { const match = filename.match(/^(\d{4})-(\d{2})-(\d{2})/); return match ? new Date(`${match[1]}-${match[2]}-${match[3]}T12:00:00`).toLocaleDateString('en-US', {month:'short', day:'numeric', year:'numeric'}).toUpperCase() : 'GAME NOTES'; }
function renderNotes(notes) { grid.innerHTML = notes.map(note => `<a class="note-card" href="note-viewer.html?note=${encodeURIComponent(note.name)}"><small>${dateFromFilename(note.name)}</small><small>PDF</small><h2>${titleFromFilename(note.name)}</h2><span class="text-link">Open game notes <span>↗</span></span></a>`).join(''); }
async function loadNotes() {
  try {
    const response = await fetch('../updates/site-files.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('Game notes list unavailable');
    const notes = (await response.json()).d3.gameNotes.map(name => ({ name })).sort((first, second) => second.name.localeCompare(first.name));
    if (notes.length) renderNotes(notes);
  } catch (error) { console.info('Game notes are not available yet; showing the upload prompt.'); }
}
loadNotes();
