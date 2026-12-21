'use strict';
(() => {
const D=window.SICTIAM_DATA,$=id=>document.getElementById(id);
if(!D||!Array.isArray(D.communes)){ $('loadError').hidden=false;return; }
const STATUS={delivery:'Traité',treatment:'Traité',pending:'En cours',review:'À vérifier',planned:'À traiter'};
function displayStatus(c) {
  if (c.code === '06023') return 'pending';
  if (c.code === '06090') return 'treatment';
  return c.status === 'pending' ? 'review' : c.status;
}
const nf=new Intl.NumberFormat('fr-FR',{maximumFractionDigits:0}),datefmt=new Intl.DateTimeFormat('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'});
const normal=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const valid=v=>typeof v==='number'&&Number.isFinite(v);
const metre=m=>valid(m)?nf.format(m)+' mL':'—';
const dossiersByInsee = {
  '06007':'06260222', '06023':'06260739', '06049':'06260737',
  '06050':'06260738', '06070':'06260573', '06090':'06260178',
  '06099':'06260574', '06101':'06260066', '06106':'06251059',
  '06150':'06260011'
};
const dossier=c=>{
  const raw=String(c.dossier || c.dossier_id || dossiersByInsee[c.code] || '').replace(/[^0-9]/g,'');
  return /^06\d{5,6}$/.test(raw)?raw.replace(/^(..)(..)(.{3,4})$/,'$1-$2-$3'):'';
};
const state={code:null,filter:'all',search:'',view:'detail'};
const byCode=new Map(D.communes.map(c=>[c.code,c]));
const metric=(c,category,kind)=>c.metrics[category]?.[kind]||null;
function lengthProgress(commune) {
  const reference = metric(commune, 'base', 'figurative')?.m;
  if (!valid(reference) || reference <= 0) return null;
  const measured = metric(commune, 'treated', 'georef')?.m;
  const knownUntreated = ['pending', 'planned'].includes(commune.status);
  if (!valid(measured) && !knownUntreated) return null;
  const treated = valid(measured) ? measured : 0;
  return {treated, pct: Math.min(100, 100 * treated / reference), remaining: Math.max(0, reference - treated)};
}

function node(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
function badge(c){const b=node('span','badge '+displayStatus(c),STATUS[displayStatus(c)]);if(['delivery','treatment'].includes(displayStatus(c)))b.title='Données traitées disponibles ; clôture non confirmée';return b;}
function filtered() {
  const query = normal(state.search);
  return D.communes.filter(c => {
    const treated = ['delivery','treatment'].includes(displayStatus(c));
    const matchesStatus = state.filter === 'all' ||
      (state.filter === 'treated' && treated) ||
      (state.filter === 'todo' && !treated);
    return matchesStatus && normal(c.name + ' ' + c.code + ' ' + dossier(c)).includes(query);
  });
}
function showView(view){state.view=view;$('detailView').hidden=view!=='detail';$('overviewView').hidden=view!=='overview';$('navDetail').classList.toggle('active',view==='detail');$('navOverview').classList.toggle('active',view==='overview');if(view==='overview')renderOverview();}
function renderList(){const list=$('communeList');list.replaceChildren();const rows=filtered();$('communeCount').textContent=rows.length;if(!rows.length)list.append(node('p','empty-state','Aucune commune trouvée.'));for(const c of rows){const b=node('button','commune-item'+(state.code===c.code?' active':''));b.type='button';b.dataset.code=c.code;b.setAttribute('aria-pressed',String(state.code===c.code));b.setAttribute('aria-label',c.name+' ('+c.code+'), '+STATUS[displayStatus(c)]);b.append(node('i','status-dot '+displayStatus(c)));const text=node('span');text.append(node('strong','',c.name+' ('+c.code+')'),node('small','',STATUS[displayStatus(c)]));b.append(text);list.append(b);}if(state.view==='overview')renderOverview();}
function valueCard(id,m){const el=$(id);el.replaceChildren();if(m&&valid(m.m)){el.append(document.createTextNode(nf.format(m.m)),node('span','unit','mL'));}else el.textContent='—';}
function dataRow(label,value){const row=node('div','source-row');row.append(node('span','source-label',label),node('strong','',value));return row;}
function select(code,focusMap=false){const c=byCode.get(code);if(!c)return;state.code=code;showView('detail');renderList();$('communeName').replaceChildren(c.name+' ',node('span','commune-insee','('+c.code+')'));$('statusBadge').className='badge '+displayStatus(c);$('statusBadge').textContent=STATUS[displayStatus(c)];$('statusBadge').title=['delivery','treatment'].includes(displayStatus(c))?'Données traitées disponibles ; clôture non confirmée':'';const number=dossier(c);$('communeMeta').hidden=!number;$('communeMeta').textContent=number?'N° dossier : '+number:'';
const base=metric(c,'base','figurative'),done=metric(c,'treated','georef');valueCard('baseValue',base);const progress = lengthProgress(c);
valueCard('treatedValue', valid(done?.m) ? done : (progress ? {m: progress.treated} : null));
$('remainingValue').textContent = progress ? metre(progress.remaining) : 'À confirmer';
$('progressRing').style.setProperty('--progress', progress ? progress.pct + '%' : '0%');
$('progressText').textContent = progress
  ? new Intl.NumberFormat('fr-FR',{maximumFractionDigits:1}).format(progress.pct) + ' %'
  : 'Sans donnée';
$('progressRing').setAttribute('aria-label', progress ? 'Avancement '+$('progressText').textContent : 'Données insuffisantes pour calculer l’avancement');
$('progressRing').setAttribute('role','img');
const caution = $('metricCaution');
caution.textContent = progress
  ? 'Avancement calculé sur le linéaire souterrain de référence du client.' + (base?.partial || done?.partial ? ' Certains tronçons ne peuvent pas être mesurés.' : '')
  : 'Données insuffisantes pour calculer le pourcentage.';
const details=$('sourceCards');details.replaceChildren();
const pending=metric(c,'pending','all'),all=metric(c,'treated','all');
if(valid(all?.m))details.append(dataRow('Total des câbles traités (tous types)',metre(all.m)+(all.partial?' (mesure incomplète)':'')));
if(valid(pending?.m))details.append(dataRow('Total des câbles à traiter (tous types)',metre(pending.m)+(pending.partial?' (mesure incomplète)':'')));
if(c.schedule)details.append(dataRow('Programmation',c.schedule));
if(!details.children.length)details.append(dataRow('Câbles traités','—'));
$('armoireCount').textContent=c.armoires.length?nf.format(c.armoires.length):'—';
$('pendingCount').textContent=c.pending_armoires.length?nf.format(c.pending_armoires.length):'—';
const notes=$('communeNotes');notes.replaceChildren();
if(c.status==='review')notes.append(node('p','note-warning','Périmètre du traitement à vérifier.'));
if((all?.partial||pending?.partial)&&!(base?.partial||done?.partial))notes.append(node('p','note-warning','Certains câbles ne peuvent pas être mesurés.'));
if(!c.base_available)notes.append(node('p','','Métrage de référence non disponible.'));
$('notesPanel').hidden=!notes.children.length;
renderDaily(c);highlightMap(focusMap);$('liveStatus').textContent='Fiche de '+c.name+' affichée.';try{history.replaceState(null,'','#commune='+code);}catch{} }

function renderDaily(commune) {
  const chart = $('dailyChart');
  const detail = $('dailyDetail');
  const rows = commune.daily_survey || [];
  const undated = commune.undated_survey_m || 0;
  chart.replaceChildren();
  chart.hidden = !rows.length;
  detail.hidden = !rows.length;
  const total = rows.reduce((sum, row) => sum + row.m, 0);
  $('dailyCoverage').textContent = rows.length
    ? metre(total) + ' associés à une date' + (undated ? ' · ' + metre(undated) + ' sans date fiable' : '')
    : 'Aucune journée de relevé identifiable.' + (undated ? ' Linéaire sans date fiable : ' + metre(undated) + '.' : '');
  if (!rows.length) return;
  const peak = Math.max(...rows.map(row => row.m));
  const selectDay = (row, label, button) => {
    chart.querySelectorAll('button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    detail.textContent = label + ' · ' + metre(row.m) + ' de câble relevé';
  };
  for (const [index, row] of rows.entries()) {
    const label = datefmt.format(new Date(row.date + 'T12:00:00'));
    const button = node('button', 'daily-bar');
    button.type = 'button';
    button.title = label + ' · ' + metre(row.m);
    button.setAttribute('aria-label', button.title);
    button.setAttribute('aria-pressed', 'false');
    const fill = node('span', 'daily-fill');
    fill.style.setProperty('--bar-height', (119 * row.m / peak) + 'px');
    const tick = node('span', 'daily-tick', label.slice(0, 5));
    button.append(fill, tick);
    button.addEventListener('click', () => selectDay(row, label, button));
    chart.append(button);
    if (index === rows.length - 1) selectDay(row, label, button);
  }
  chart.scrollLeft = chart.scrollWidth;
}
function renderOverview(){const body=$('overviewBody');body.replaceChildren();for(const c of filtered()){const tr=node('tr'),name=node('td','name-cell');name.textContent=c.name;const status=node('td');status.append(badge(c));const b=metric(c,'base','figurative'),t=metric(c,'treated','georef');tr.append(name,node('td','dossier-cell',dossier(c)||'—'),status,node('td','numeric',metre(b?.m)+(b?.partial?' *':'')),node('td','numeric',metre(t?.m)+(t?.partial?' *':'')),node('td','numeric',c.armoires.length?nf.format(c.armoires.length):'—'));const action=node('td'),button=node('button','table-open','Consulter');button.type='button';button.dataset.code=c.code;button.setAttribute('aria-label','Consulter '+c.name);action.append(button);tr.append(action);body.append(tr);}if(!body.children.length){const tr=node('tr'),td=node('td','empty-state','Aucune commune ne correspond au filtre.');td.colSpan=7;tr.append(td);body.append(tr);}}
// Fond administratif vectoriel local : aucune requête de tuile ni géométrie de réseau.
const svg=$('communeMap'),paths=$('mapPaths'),NS='http://www.w3.org/2000/svg',projected=new Map(),W=1200,H=1000;let allBox,view,drag=null,wasDrag=false;
function mercator(p){return [p[0]*Math.PI/180,-Math.log(Math.tan(Math.PI/4+p[1]*Math.PI/360))];}
function eachPoint(g,fn){if(g.type==='Polygon')g.coordinates.forEach(r=>r.forEach(fn));else if(g.type==='MultiPolygon')g.coordinates.forEach(p=>p.forEach(r=>r.forEach(fn)));}
function bounds(points){return {x:Math.min(...points.map(p=>p[0])),y:Math.min(...points.map(p=>p[1])),right:Math.max(...points.map(p=>p[0])),bottom:Math.max(...points.map(p=>p[1]))};}
function setView(v){const maxW=allBox.w*1.25;v.w=Math.max(allBox.w/24,Math.min(maxW,v.w));v.h=v.w*H/W;v.x=Math.max(-allBox.w*.5,Math.min(allBox.w*1.5-v.w,v.x));v.y=Math.max(-allBox.h*.5,Math.min(allBox.h*1.5-v.h,v.y));view=v;svg.setAttribute('viewBox',[v.x,v.y,v.w,v.h].join(' '));}
function buildMap(){const points=[];D.boundaries.features.forEach(f=>eachPoint(f.geometry,p=>points.push(mercator(p))));const b=bounds(points),scale=Math.min((W-70)/(b.right-b.x),(H-70)/(b.bottom-b.y)),offsetX=(W-(b.right-b.x)*scale)/2,offsetY=(H-(b.bottom-b.y)*scale)/2;const project=p=>{const [x,y]=mercator(p);return [(x-b.x)*scale+offsetX,(y-b.y)*scale+offsetY];};
for(const f of D.boundaries.features){const polygons=f.geometry.type==='Polygon'?[f.geometry.coordinates]:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[],polyPoints=[];const d=polygons.map(poly=>poly.map(ring=>ring.map((p,i)=>{const a=project(p);polyPoints.push(a);return (i?'L':'M')+a.map(v=>v.toFixed(2)).join(',');}).join('')+'Z').join('')).join('');const path=document.createElementNS(NS,'path'),c=byCode.get(f.properties.code);path.setAttribute('d',d);path.setAttribute('class','map-region'+(c?' tracked '+displayStatus(c):''));path.setAttribute('fill-rule','evenodd');if(c){path.dataset.code=c.code;path.setAttribute('tabindex','0');path.setAttribute('role','button');path.setAttribute('aria-label',c.name+', '+STATUS[displayStatus(c)]);path.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();select(c.code,true);}});}const title=document.createElementNS(NS,'title');title.textContent=f.properties.name+(c?' · '+STATUS[displayStatus(c)]:' · Hors suivi SICTIAM');path.append(title);paths.append(path);if(c)projected.set(c.code,{path,bounds:bounds(polyPoints)});}allBox={x:0,y:0,w:W,h:H};setView({...allBox});}
function highlightMap(focus){for(const [code,item] of projected){const active=code===state.code;item.path.classList.toggle('selected',active);if(active){item.path.setAttribute('aria-pressed','true');paths.append(item.path);}else item.path.setAttribute('aria-pressed','false');}const c=byCode.get(state.code);$('mapLabel').textContent=c.name+(dossier(c)?' · '+dossier(c):'');if(focus)focusMap();}
function focusMap(){const item=projected.get(state.code);if(!item)return;const b=item.bounds,w=Math.min(W,Math.max(110,(b.right-b.x)*2.1,(b.bottom-b.y)*2.1*W/H));setView({x:(b.x+b.right-w)/2,y:(b.y+b.bottom-w*H/W)/2,w,h:w*H/W});}
function zoom(factor){const w=view.w*factor;setView({x:view.x+(view.w-w)/2,y:view.y+(view.h-w*H/W)/2,w,h:w*H/W});}
svg.addEventListener('pointerdown',e=>{if(e.button!==0)return;drag={x:e.clientX,y:e.clientY,view:{...view}};wasDrag=false;svg.setPointerCapture(e.pointerId);});svg.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.abs(dx)+Math.abs(dy)>5)wasDrag=true;const box=svg.getBoundingClientRect(),s=Math.min(box.width/drag.view.w,box.height/drag.view.h);setView({...drag.view,x:drag.view.x-dx/s,y:drag.view.y-dy/s});});svg.addEventListener('pointerup',e=>{if(drag&&!wasDrag){const rect=svg.getBoundingClientRect(),s=Math.min(rect.width/view.w,rect.height/view.h),x=(e.clientX-rect.left-(rect.width-view.w*s)/2)/s+view.x,y=(e.clientY-rect.top-(rect.height-view.h*s)/2)/s+view.y;const hit=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-code]');if(hit?.dataset.code&&byCode.has(hit.dataset.code))select(hit.dataset.code,true);else{for(const [code,item] of projected){const point=svg.createSVGPoint();point.x=x;point.y=y;if(item.path.isPointInFill?.(point)){select(code,true);break;}}}}drag=null;});svg.addEventListener('pointercancel',()=>{drag=null;});svg.addEventListener('wheel',e=>{if(!e.ctrlKey&&!e.metaKey)return;e.preventDefault();zoom(e.deltaY>0?1.18:.85);},{passive:false});
$('mapGeneral').addEventListener('click',()=>setView({...allBox}));$('mapFocus').addEventListener('click',focusMap);$('zoomIn').addEventListener('click',()=>zoom(.75));$('zoomOut').addEventListener('click',()=>zoom(1.33));
function csvCell(value){let text=String(value??'');if(/^[=+@\-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"';}
function download(rows,name){const header=['INSEE','Commune','Numero_dossier','Etat','Reference_souterrain_figuratif_m','Reference_partielle','Souterrain_georeference_traite_m','Traite_partiel','Cables_traites_tous_types_m','A_traiter_tous_types_m','Armoires_identifiees','Reste_a_traiter_m','Programmation'];const out=[header,...rows.map(c=>{const b=metric(c,'base','figurative'),t=metric(c,'treated','georef');return [c.code,c.name,dossier(c),STATUS[displayStatus(c)],b?.m,b?.partial?'Oui':'Non',t?.m,t?.partial?'Oui':'Non',metric(c,'treated','all')?.m,metric(c,'pending','all')?.m,c.armoires.join(', '),lengthProgress(c)?.remaining,c.schedule];})].map(row=>row.map(csvCell).join(';')).join('\r\n');const blob=new Blob(['\ufeff'+out],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);}
$('exportCommune').addEventListener('click',()=>download([byCode.get(state.code)],'SICTIAM_'+state.code+'.csv'));$('exportAll').addEventListener('click',()=>download(filtered(),'SICTIAM_communes.csv'));
$('communeList').addEventListener('click',e=>{const b=e.target.closest('button[data-code]');if(b)select(b.dataset.code,true);});$('overviewBody').addEventListener('click',e=>{const b=e.target.closest('button[data-code]');if(b){select(b.dataset.code,true);$('detailView').scrollIntoView({block:'start'});}});$('search').addEventListener('input',e=>{state.search=e.target.value;renderList();});document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{state.filter=b.dataset.filter;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});renderList();}));$('navDetail').addEventListener('click',()=>showView('detail'));$('navOverview').addEventListener('click',()=>showView('overview'));document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();showView('overview');});
$('statTotal').textContent=D.communes.length;$('statData').textContent=D.communes.filter(c=>['delivery','treatment'].includes(displayStatus(c))).length;$('statDelivery').textContent=D.communes.filter(c=>displayStatus(c)==='pending').length;$('statPlanned').textContent=D.communes.filter(c=>c.status==='planned').length;$('snapshotLabel').textContent='Mise à jour : '+datefmt.format(new Date(D.snapshot_at));
buildMap();const hash=/commune=(\d{5})/.exec(location.hash);select(hash&&byCode.has(hash[1])?hash[1]:'06099',false);
})();
