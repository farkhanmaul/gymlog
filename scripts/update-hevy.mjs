// Send URL, a fresh Sites service token and the complete Hevy pages via stdin.
import {readFile} from 'node:fs/promises';
const {url,token,pages,syncedAt=new Date().toISOString()} = JSON.parse(await readFile('/dev/stdin','utf8'));
const endpoint = new URL('/api/hevy-snapshot',url);
if(endpoint.origin !== 'https://gym-log-hevy-mx06ry75.gleamingatlas32.chatgpt.site') throw new Error('Unexpected Site origin');
if(!token || !Array.isArray(pages) || !pages.length) throw new Error('Missing update inputs');
const expectedPages = pages[0].page_count;
if(expectedPages !== pages.length || pages.some((page,i) => page.page !== i+1 || page.page_count !== expectedPages || !Array.isArray(page.workouts))){
  throw new Error('Incomplete or inconsistent Hevy pages');
}
const all = pages.flatMap(page => page.workouts);
if(!all.length || new Set(all.map(w => w.id)).size !== all.length) throw new Error('Empty or duplicate workout records');
const workouts = all.map(w => ({
  title:w.title,date:w.start_time,min:Math.round((Date.parse(w.end_time)-Date.parse(w.start_time))/60000),
  ex:w.exercises.map(e => ({name:e.title,s:e.sets.map(s => [s.weight_kg,s.reps,s.type,s.duration_seconds,s.distance_meters])}))
}));
const headers = {'OAI-Sites-Authorization':'Bearer '+token};
const snapshot = {syncedAt,workouts};
const response = await fetch(endpoint,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(snapshot),redirect:'error'});
if(!response.ok) throw new Error('Snapshot write failed: '+response.status);
const readback = await fetch(endpoint,{headers,redirect:'error'});
if(!readback.ok || JSON.stringify(await readback.json()) !== JSON.stringify(snapshot)) throw new Error('Snapshot readback mismatch');
console.log(JSON.stringify({count:workouts.length,syncedAt}));
