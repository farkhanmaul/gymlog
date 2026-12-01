const key = 'hevy/workouts-v1.json';
const maxBytes = 3_000_000;

function validWorkout(workout){
  return typeof workout?.title === 'string' && typeof workout.date === 'string' &&
    Number.isFinite(Date.parse(workout.date)) && Number.isInteger(workout.min) &&
    workout.min >= 0 && Array.isArray(workout.ex) && workout.ex.every(exercise =>
      typeof exercise?.name === 'string' && Array.isArray(exercise.s) &&
      exercise.s.every(set => Array.isArray(set) && set.length === 5 &&
        typeof set[2] === 'string' && [0,1,3,4].every(i => set[i] === null || Number.isFinite(set[i]))));
}

function noStore(body,init={}){
  const headers = new Headers(init.headers);
  headers.set('Cache-Control','private, no-store');
  headers.set('X-Content-Type-Options','nosniff');
  return new Response(body,{...init,headers});
}

function json(data,status=200){
  return noStore(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8'}});
}

async function readSnapshot(bucket){
  const object = await bucket.get(key);
  return object ? object.json() : initialSnapshot;
}

async function writeSnapshot(request,bucket){
  if(!request.body) return json({error:'Snapshot required'},400);
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let raw = '';
  while(true){
    const {value,done} = await reader.read();
    if(done) break;
    bytes += value.length;
    if(bytes > maxBytes){
      await reader.cancel();
      return json({error:'Snapshot too large'},413);
    }
    raw += decoder.decode(value,{stream:true});
  }
  raw += decoder.decode();
  let snapshot;
  try { snapshot = JSON.parse(raw); }
  catch { return json({error:'Invalid JSON'},400); }
  if(typeof snapshot?.syncedAt !== 'string' || !Number.isFinite(Date.parse(snapshot.syncedAt)) ||
      !Array.isArray(snapshot.workouts) || !snapshot.workouts.length || !snapshot.workouts.every(validWorkout)){
    return json({error:'Invalid workout snapshot'},400);
  }
  // The owner-only Sites dispatch authenticates service requests before forwarding.
  // Conditional storage prevents overlapping runs from overwriting a newer snapshot.
  const existing = await bucket.get(key);
  const previous = existing ? await existing.json() : initialSnapshot;
  if(Date.parse(snapshot.syncedAt) < Date.parse(previous.syncedAt)) return json({error:'Stale snapshot'},409);
  const onlyIf = existing ? {etagMatches:existing.etag} : {etagDoesNotMatch:'*'};
  const saved = await bucket.put(key,raw,{onlyIf,httpMetadata:{contentType:'application/json'}});
  if(!saved) return json({error:'Snapshot changed during update'},409);
  return json({syncedAt:snapshot.syncedAt,count:snapshot.workouts.length});
}

export default {
  async fetch(request,env){
    const {pathname} = new URL(request.url);
    if(pathname === '/api/hevy-snapshot'){
      if(request.method === 'PUT') return writeSnapshot(request,env.BUCKET);
      if(request.method === 'GET') return json(await readSnapshot(env.BUCKET));
      return json({error:'Method not allowed'},405);
    }
    if(request.method !== 'GET') return json({error:'Method not allowed'},405);
    if(pathname === '/data.js'){
      const {workouts,syncedAt} = await readSnapshot(env.BUCKET);
      return noStore('const workoutData = '+JSON.stringify(workouts)+';const workoutSyncedAt = '+JSON.stringify(syncedAt)+';',
        {headers:{'Content-Type':'text/javascript; charset=utf-8'}});
    }
    if(!Object.hasOwn(assets,pathname)) return json({error:'Not found'},404);
    const [type,body] = assets[pathname];
    return noStore(body,{headers:{'Content-Type':type+'; charset=utf-8'}});
  }
};
