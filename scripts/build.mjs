import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
const read = path => readFile(path,'utf8');
function sections(text){
  const groups = [];
  for(const line of text.trim().split('\n')){
    if(line.startsWith('[')){
      groups.push({title:line.slice(1,-1),rows:[]});
    }else{
      const split = line.indexOf(' | ');
      if(split < 0 || !groups.length) throw new Error('Invalid section row: '+line);
      groups.at(-1).rows.push([line.slice(0,split),line.slice(split+3)]);
    }
  }
  return groups;
}
const goals = sections(await read('src/goals.txt'));
const days = sections(await read('src/program.txt'));
if(goals.length !== 16 || days.length !== 4) throw new Error('Incomplete goals or program');
const assets = {
  '/':['text/html',await read('src/index.html')],
  '/style.css':['text/css',await read('src/style.css')],
  '/app.js':['text/javascript',await read('src/app.js')],
  '/plan.js':['text/javascript','const goalData = '+JSON.stringify(goals)+';const programData = '+JSON.stringify(days)+';\n'+await read('src/plan.js')]
};
const snapshot = JSON.parse(await read('src/snapshot.json'));
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/index.js','const assets = '+JSON.stringify(assets)+';\nconst initialSnapshot = '+JSON.stringify(snapshot)+';\n'+await read('src/worker.mjs'));
