const views = ['ringkasan','program','target'];
function showView(){
  const hash = location.hash.slice(1);
  const key = views.includes(hash) ? hash : 'ringkasan';
  for(const id of views){
    $(id).hidden = id !== key;
    const link = document.querySelector('nav a[href="#'+id+'"]');
    if(id === key) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  }
  if(key === 'ringkasan') drawChart();
}
window.addEventListener('hashchange',showView);
showView();

const dayButtons = programData.map(({title},i) => {
  const button = element('button',title.split(' | ')[0]);
  button.type = 'button';
  button.addEventListener('click',() => showDay(i));
  $('days').append(button);
  return button;
});
function showDay(index){
  const day = programData[index];
  const [name,theme] = day.title.split(' | ');
  dayButtons.forEach((button,i) => button.setAttribute('aria-pressed',String(index===i)));
  const table = element('table');
  const head = table.createTHead().insertRow();
  for(const label of ['Pilihan gerakan','Set × repetisi / durasi']){
    const cell = element('th',label);
    cell.scope = 'col';
    head.append(cell);
  }
  const body = table.createTBody();
  const notes = [];
  for(const [name,value] of day.rows){
    if(name.startsWith('!')){
      const note = element('p',null,'plan-note');
      note.append(element('strong',name.slice(1)),document.createTextNode(value));
      notes.push(note);
    }else{
      const row = body.insertRow();
      row.insertCell().textContent = name;
      row.insertCell().textContent = value;
    }
  }
  $('day').replaceChildren(element('h2',name+' · '+theme),table,...notes);
}
showDay(0);
goalData.forEach(({title}) => $('goal-category').add(new Option(title,title)));
function showGoals(){
  const category = $('goal-category').value;
  const query = $('goal-query').value.trim().toLocaleLowerCase('id-ID');
  const panels = [];
  for(const {title,rows} of goalData){
    if(category && title!==category) continue;
    const matchesTitle = title.toLocaleLowerCase('id-ID').includes(query);
    const matches = matchesTitle ? rows : rows.filter(row => row.join(' ').toLocaleLowerCase('id-ID').includes(query));
    if(!matches.length) continue;
    const panel = element('details',null,'card goal');
    panel.open = !!category || !!query || panels.length===0;
    const list = element('dl');
    for(const [name,value] of matches){
      const row = element('div');
      row.append(element('dt',name),element('dd',value));
      list.append(row);
    }
    panel.append(element('summary',title),list);
    panels.push(panel);
  }
  $('goals').replaceChildren(...(panels.length ? panels : [element('p','Tidak ada target yang cocok.')]));
}
$('goal-category').addEventListener('change',showGoals);
$('goal-query').addEventListener('input',showGoals);
showGoals();
