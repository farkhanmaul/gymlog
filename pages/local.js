const input = document.querySelector('#file');
const status = document.querySelector('#status');
input.onchange = async () => {
  if (!input.files.length) return;
  try {
    const data = JSON.parse(await input.files[0].text());
    if (!Array.isArray(data.workouts) || !data.workouts.length || !data.workouts.every(w =>
      typeof w.title === 'string' && Number.isFinite(Date.parse(w.date)) && Number.isFinite(w.min) &&
      Array.isArray(w.ex) && w.ex.every(e => typeof e.name === 'string' && Array.isArray(e.s) && e.s.every(Array.isArray)))) {
      throw new Error('Invalid snapshot');
    }
    document.querySelector('#dashboard').hidden = false;
    renderDashboard(data.workouts, Number.isFinite(Date.parse(data.syncedAt)) ? data.syncedAt : null);
    status.textContent = data.workouts.length + ' sesi dimuat.';
  } catch {
    status.textContent = 'File tidak terbaca. Pilih snapshot JSON Gym Log yang berisi sesi latihan.';
  }
};
const notes = document.querySelector('#notes');
notes.onchange = async () => {
  const blocks = await Promise.all(Array.from(notes.files, async file => {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    const body = document.createElement('pre');
    summary.textContent = file.name;
    body.textContent = await file.text();
    details.append(summary, body);
    return details;
  }));
  document.querySelector('#reference-content').replaceChildren(...blocks);
};
