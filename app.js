'use strict';
const $=(s,e=document)=>e.querySelector(s),uid=()=>Math.random().toString(36).slice(2,9);
const KEY='inkuru-pm-v1',ST=[['todo','To do'],['doing','In progress'],['review','In review'],['done','Done']];
const STAGES=['Pre-production','Production','Post-production','Delivery'],PR=['Low','Medium','High'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const day=(n=0)=>{const d=new Date();d.setDate(d.getDate()+n);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)};
const fmt=d=>d?new Date(d+'T00:00').toLocaleDateString(undefined,{day:'numeric',month:'short'}):'No date';
let view='dashboard',filter={project:'',who:''},dip;
let db=load();
function seed(){const a=uid(),b=uid(),p=uid();return{team:[{id:a,name:'Amina',role:'Producer'},{id:b,name:'Eric',role:'Video editor'}],
projects:[{id:p,name:'Sample documentary',client:'Your client',stage:'Production',deadline:day(30),notes:'Delete this sample when you are ready.'}],
tasks:[{id:uid(),title:'Finalize script',project:p,assignee:a,stage:'Pre-production',priority:'High',status:'done',due:day(-3),notes:''},
{id:uid(),title:'Shoot interviews',project:p,assignee:a,stage:'Production',priority:'High',status:'doing',due:day(3),notes:''},
{id:uid(),title:'Rough cut',project:p,assignee:b,stage:'Post-production',priority:'Medium',status:'todo',due:day(12),notes:''},
{id:uid(),title:'Book studio',project:p,assignee:'',stage:'Production',priority:'Low',status:'todo',due:day(-1),notes:''}]}}
function load(){try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.tasks)return d}catch(e){}return seed()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(db))}catch(e){toast('Could not save: storage is full or blocked')}render()}
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');setTimeout(()=>t.classList.remove('on'),2500)}
const who=id=>db.team.find(m=>m.id==id),pj=id=>db.projects.find(p=>p.id==id);
const ini=n=>n?n.split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase():'?';
const late=t=>t.status!='done'&&t.due&&t.due<day();
const prog=id=>{const t=db.tasks.filter(x=>x.project==id);return t.length?Math.round(100*t.filter(x=>x.status=='done').length/t.length):0};
const bar=n=>`<div class="bar ${n==100?'ok':''}" role="progressbar" aria-valuenow="${n}" aria-valuemin="0" aria-valuemax="100"><i style="width:${n}%"></i></div>`;
const card=t=>`<article class="card ${late(t)?'late':''}" draggable="true" data-id="${t.id}" data-a="editTask"><h4>${esc(t.title)}</h4><p class="m">${esc(pj(t.project)?.name)}</p>
<div class="tags"><span class="p ${t.priority}">${t.priority}</span><span>${esc(t.stage)}</span><span>${late(t)?'Overdue · ':''}${fmt(t.due)}</span></div>
<div class="foot"><span class="av" title="${esc(who(t.assignee)?.name||'Unassigned')}">${ini(who(t.assignee)?.name)}</span>${t.status!='done'?`<button class="ghost sm" data-a="adv" data-id="${t.id}">Move on</button>`:''}</div></article>`;
const views={
dashboard(){const o=db.tasks.filter(t=>t.status!='done'),od=o.filter(late),wk=o.filter(t=>t.due>=day()&&t.due<=day(7)),dn=db.tasks.length?Math.round(100*(db.tasks.length-o.length)/db.tasks.length):0;
const att=[...od,...wk].sort((a,b)=>a.due>b.due?1:-1);
return`<div class="top"><div><h1>Dashboard</h1><p class="m">Where every production stands today.</p></div><button class="pri" data-a="addTask">New task</button></div>
<div class="stats"><div class="stat"><b>${o.length}</b><span>Open tasks</span></div><div class="stat ${od.length?'bad':''}"><b>${od.length}</b><span>Overdue</span></div><div class="stat"><b>${wk.length}</b><span>Due in 7 days</span></div><div class="stat"><b>${dn}%</b><span>Complete</span></div></div>
<div class="cols"><section class="panel"><h2>Needs attention</h2>${att.length?att.map(t=>`<div class="item" data-a="editTask" data-id="${t.id}" style="cursor:pointer"><div><b>${esc(t.title)}</b><p class="m">${esc(pj(t.project)?.name)} · ${esc(who(t.assignee)?.name||'Unassigned')}</p></div><span class="${late(t)?'m':'m'}" style="${late(t)?'color:var(--bad)':''}">${late(t)?'Overdue ':''}${fmt(t.due)}</span></div>`).join(''):'<p class="empty">Nothing overdue or due this week.</p>'}</section>
<section class="panel"><h2>Project progress</h2>${db.projects.length?db.projects.map(p=>`<div class="item" style="display:block"><div class="row" style="justify-content:space-between"><b>${esc(p.name)}</b><span class="m">${prog(p.id)}% · ${esc(p.stage)}</span></div>${bar(prog(p.id))}</div>`).join(''):'<p class="empty">Add a project to start tracking.</p>'}</section></div>`},
board(){const f=db.tasks.filter(t=>(!filter.project||t.project==filter.project)&&(!filter.who||t.assignee==filter.who));
return`<div class="top"><h1>Task board</h1><div class="filters"><select data-f="project" aria-label="Filter by project"><option value="">All projects</option>${db.projects.map(p=>`<option value="${p.id}"${filter.project==p.id?' selected':''}>${esc(p.name)}</option>`).join('')}</select>
<select data-f="who" aria-label="Filter by person"><option value="">Everyone</option>${db.team.map(m=>`<option value="${m.id}"${filter.who==m.id?' selected':''}>${esc(m.name)}</option>`).join('')}</select><button class="pri" data-a="addTask">New task</button></div></div>
<div class="board">${ST.map(([k,l])=>{const c=f.filter(t=>t.status==k);return`<section class="col" data-col="${k}"><h3>${l}<span class="m">${c.length}</span></h3>${c.map(card).join('')}</section>`}).join('')}</div>`},
projects(){return`<div class="top"><h1>Projects</h1><button class="pri" data-a="addProj">New project</button></div>
<div class="grid">${db.projects.map(p=>{const n=db.tasks.filter(t=>t.project==p.id);return`<article class="card"><div class="row" style="justify-content:space-between"><h3>${esc(p.name)}</h3><button class="sm" data-a="editProj" data-id="${p.id}">Edit</button></div>
<p class="m">${esc(p.client||'No client')} · Due ${fmt(p.deadline)}</p><div class="tags"><span>${esc(p.stage)}</span><span>${n.length} tasks</span></div>${bar(prog(p.id))}<p class="m">${prog(p.id)}% complete</p>${p.notes?`<p>${esc(p.notes)}</p>`:''}</article>`}).join('')||'<p class="empty">No projects yet. Add your first production.</p>'}</div>`},
team(){return`<div class="top"><h1>Team</h1><button class="pri" data-a="addMember">Add member</button></div>
<div class="grid">${db.team.map(m=>{const o=db.tasks.filter(t=>t.assignee==m.id&&t.status!='done').length;return`<article class="card"><div class="row" style="justify-content:space-between"><div class="row"><span class="av">${ini(m.name)}</span><div><b>${esc(m.name)}</b><p class="m">${esc(m.role||'Team member')}</p></div></div><button class="sm" data-a="editMember" data-id="${m.id}">Edit</button></div>
<p class="m" style="margin-top:.8rem">${o} open task${o==1?'':'s'}</p>${bar(Math.min(100,o*20))}</article>`}).join('')||'<p class="empty">Add the people who work on your productions.</p>'}</div>
<section class="panel" style="margin-top:1.5rem"><h2>Your data</h2><p class="m">Everything is stored on this device. Export a backup regularly, or move your data to another device.</p><div class="row" style="justify-content:flex-start;margin-top:.8rem"><button data-a="export">Export backup</button><button data-a="import">Import backup</button><button class="danger" data-a="reset">Erase all data</button></div></section>`}};
function render(){$('#main').innerHTML=views[view]();document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.id==view))}
function modal(title,fields,v,onSave,onDel){const d=$('#dlg');
d.innerHTML=`<form id="f"><h2>${title}</h2>${fields.map(([k,l,t,o])=>`<label>${l}${t=='select'?`<select name="${k}">${o.map(([a,b])=>`<option value="${esc(a)}"${a==v[k]?' selected':''}>${esc(b)}</option>`).join('')}</select>`:t=='area'?`<textarea name="${k}" rows="3">${esc(v[k])}</textarea>`:`<input name="${k}" type="${t}" value="${esc(v[k])}"${k=='title'||k=='name'?' required':''}>`}</label>`).join('')}
<div class="row"><button type="button" data-x>Cancel</button>${onDel?'<button type="button" class="danger" data-del>Delete</button>':''}<button class="pri">Save</button></div></form>`;
const f=$('#f');f.onsubmit=e=>{e.preventDefault();onSave(Object.fromEntries(new FormData(f)));d.close()};
f.querySelector('[data-x]').onclick=()=>d.close();
if(onDel)f.querySelector('[data-del]').onclick=()=>{if(confirm('Delete this item?')){onDel();d.close()}};d.showModal()}
function upsert(c,id,v){if(id)Object.assign(db[c].find(x=>x.id==id),v);else db[c].push({id:uid(),...v});save()}
function remove(c,id){db[c]=db[c].filter(x=>x.id!=id);if(c=='projects')db.tasks=db.tasks.filter(t=>t.project!=id);if(c=='team')db.tasks.forEach(t=>{if(t.assignee==id)t.assignee=''});save()}
const A={
nav(id){view=id;render();scrollTo(0,0)},
addTask(){A.editTask()},
editTask(id){if(!db.projects.length)return toast('Add a project first');const t=db.tasks.find(x=>x.id==id)||{project:filter.project||db.projects[0].id,assignee:'',stage:STAGES[0],priority:'Medium',status:'todo'};
modal(id?'Edit task':'New task',[['title','Task','text'],['project','Project','select',db.projects.map(p=>[p.id,p.name])],['assignee','Assigned to','select',[['','Unassigned'],...db.team.map(m=>[m.id,m.name])]],['stage','Production stage','select',STAGES.map(s=>[s,s])],['priority','Priority','select',PR.map(s=>[s,s])],['status','Status','select',ST],['due','Due date','date'],['notes','Notes','area']],t,v=>upsert('tasks',id,v),id&&(()=>remove('tasks',id)))},
adv(id){const t=db.tasks.find(x=>x.id==id),i=ST.findIndex(s=>s[0]==t.status);t.status=ST[Math.min(i+1,3)][0];save()},
addProj(){A.editProj()},
editProj(id){modal(id?'Edit project':'New project',[['name','Project name','text'],['client','Client','text'],['stage','Current stage','select',STAGES.map(s=>[s,s])],['deadline','Deadline','date'],['notes','Notes','area']],db.projects.find(x=>x.id==id)||{stage:STAGES[0]},v=>upsert('projects',id,v),id&&(()=>remove('projects',id)))},
addMember(){A.editMember()},
editMember(id){modal(id?'Edit member':'New member',[['name','Name','text'],['role','Role','text']],db.team.find(x=>x.id==id)||{},v=>upsert('team',id,v),id&&(()=>remove('team',id)))},
export(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(db,null,1)],{type:'application/json'}));a.download=`inkuru-backup-${day()}.json`;a.click();URL.revokeObjectURL(a.href)},
import(){$('#imp').click()},
reset(){if(confirm('Erase all projects, tasks and team members on this device?')){db={team:[],projects:[],tasks:[]};save()}},
install(){if(dip){dip.prompt();dip=null;$('#install').hidden=true}}};
document.addEventListener('click',e=>{const a=e.target.closest('[data-a]');if(a)A[a.dataset.a](a.dataset.id)});
document.addEventListener('change',e=>{if(e.target.dataset.f){filter[e.target.dataset.f]=e.target.value;render()}});
$('#imp').onchange=e=>{const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!['team','projects','tasks'].every(k=>Array.isArray(d[k])))throw 0;db=d;save();toast('Backup imported')}catch{toast('That file is not a valid INKURU backup')}};if(e.target.files[0])r.readAsText(e.target.files[0]);e.target.value=''};
let drag;
document.addEventListener('dragstart',e=>{drag=e.target.closest?.('.card')?.dataset.id});
document.addEventListener('dragover',e=>{const c=e.target.closest?.('.col');if(c&&drag){e.preventDefault();document.querySelectorAll('.col.over').forEach(x=>x!==c&&x.classList.remove('over'));c.classList.add('over')}});
document.addEventListener('drop',e=>{const c=e.target.closest?.('.col');if(c&&drag){e.preventDefault();db.tasks.find(t=>t.id==drag).status=c.dataset.col;drag=null;save()}});
document.addEventListener('dragend',()=>{drag=null;document.querySelectorAll('.col.over').forEach(x=>x.classList.remove('over'))});
addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e;$('#install').hidden=false});
if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
render();
