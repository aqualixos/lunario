/* aplicação: workspaces, árvore de páginas, templates, busca, lixeira, configurações */
function mkPage(o={}){return{id:uid(),parent:null,title:'',icon:'📄',blocks:[B('text',{html:''})],look:{},updated:Date.now(),...o};}
const pagesOf=parent=>W().order.map(id=>W().pages[id]).filter(p=>p&&p.parent===parent&&!p.trashed);
function addPage(o={},open=true){const p=mkPage(o);W().pages[p.id]=p;W().order.push(p.id);if(p.parent)W().pages[p.parent].open=true;commit();if(open)openPage(p.id);else renderSide();return p;}
function openPage(id){const w=W();if(!w.pages[id])return;w.recent=[id,...(w.recent||[]).filter(x=>x!==id)].slice(0,5);S.view={name:'page',page:id};save();closeSide();renderSide();renderMain();$('.scroll').scrollTop=0;}
function view(name,o={}){S.view={name,...o};save();closeSide();renderSide();renderMain();$('.scroll').scrollTop=0;}
const descendants=id=>[id,...W().order.filter(x=>W().pages[x]?.parent===id).flatMap(descendants)];
function dupPage(id){const map={};const ids=descendants(id).filter(x=>!W().pages[x].trashed);ids.forEach(x=>map[x]=uid());
  ids.forEach(x=>{const c=clone(W().pages[x]);c.id=map[x];c.parent=x===id?c.parent:map[c.parent];if(x===id)c.title+=' (cópia)';c.blocks=c.blocks.map(freshIds);c.versions=[];W().pages[c.id]=c;W().order.push(c.id);});commit();openPage(map[id]);}
function trash(id){W().pages[id].trashed=Date.now();if(S.view.page===id)S.view={name:'home'};commit();renderApp();toast('Enviada para a lixeira');}
function movePage(id,parent,before){if(id===parent||(parent&&descendants(id).includes(parent)))return toast('Não dá para mover uma página para dentro dela mesma');
  const w=W();w.pages[id].parent=parent;w.order.splice(w.order.indexOf(id),1);const i=before?w.order.indexOf(before):w.order.length;w.order.splice(i<0?w.order.length:i,0,id);commit();renderApp();}
function pickPage(title,onPick,withRoot){const list=h('div',{class:'items'});const d=modal(title,list);
  if(withRoot)list.append(h('div',{},btn('⌂ Raiz do workspace',()=>{d.close();onPick(null);})));
  const walk=(parent,depth)=>pagesOf(parent).forEach(p=>{list.append(h('div',{style:`padding-left:${depth*18}px`},btn(`${p.icon} ${p.title||'Sem título'}`,()=>{d.close();onPick(p.id);})));walk(p.id,depth+1);});walk(null,0);}
function pageMenu(anchor,id){const p=W().pages[id];menu(anchor,[
  ['✎ Renomear',()=>form('Renomear',[['title','Título'],['icon','Ícone']],p,v=>{p.title=v.title;p.icon=v.icon;commit();renderApp();})],
  [p.fav?'☆ Tirar dos favoritos':'★ Favoritar',()=>{p.fav=!p.fav;commit();renderSide();}],
  ['＋ Subpágina',()=>addPage({parent:id})],['⧉ Duplicar',()=>dupPage(id)],
  ['↪ Mover para…',()=>pickPage('Mover para',to=>movePage(id,to),true)],
  ['★ Salvar como template',()=>saveTemplate(id)],['⇪ Compartilhar',()=>share(id)],['🗑 Excluir',()=>trash(id)]]);}
const bundle=id=>({pages:descendants(id).map(x=>W().pages[x]).filter(p=>!p.trashed).map(p=>({...p,versions:undefined})),root:id});
function saveTemplate(id){const p=W().pages[id];form('Salvar página como template',[['name','Nome']],{name:p.title},v=>{W().templates.push({id:uid(),name:v.name||'Página',kind:'page',data:clone(bundle(id))});commit();toast('Template salvo');});}
function insertBundle(b,parent=null){const map={};b.pages.forEach(p=>map[p.id]=uid());
  b.pages.forEach(p=>{const c=clone(p);c.id=map[p.id];c.parent=p.id===b.root?parent:map[p.parent];c.trashed=0;c.blocks=c.blocks.map(freshIds);W().pages[c.id]=c;W().order.push(c.id);});return map[b.root];}
function useTemplate(t){
  if(t.kind==='page'){const id=insertBundle(t.data);commit();openPage(id);}
  else if(t.kind==='workspace'){const w=clone(t.data);w.id=uid();w.name+=' (cópia)';S.ws[w.id]=w;switchWs(w.id);commit();}
  else pickPage('Inserir em qual página?',id=>{W().pages[id].blocks.push(freshIds(t.data));commit();openPage(id);});}
function share(id){const p=W().pages[id];modal('Compartilhar “'+(p.title||'Sem título')+'”',h('div',{class:'in',style:'padding:0'},
  h('p',{},'Seus scripts ficam privados neste navegador. Para mostrar a alguém, envie o arquivo: a pessoa importa no Lunário dela e ganha uma cópia editável.'),
  h('p',{class:'muted'},'Links públicos e acesso restrito precisam de um servidor com contas, que esta versão não tem.')),
  [btn('Exportar arquivo (com subpáginas)',()=>exportFile('page',bundle(id),p.title),'pri'),btn('Copiar como texto',()=>{const t=pageText(p);navigator.clipboard.writeText(t).then(()=>toast('Texto copiado'),()=>modal('Copie o texto',h('textarea',{value:t})));})]);}
function pageText(p){const out=[p.title];const walk=l=>l.forEach(b=>{if(b.html)out.push(({bullet:'• ',number:'• ',check:b.done?'[x] ':'[ ] '}[b.type]||'')+plain(b.html));if(b.rows)b.rows.forEach(r=>out.push(r.map(plain).join(' | ')));
  if(b.w){out.push(b.w.title,...JSON.stringify(b.w.data,(k,v)=>k==='img'||k==='items'&&typeof v?.[0]==='string'?undefined:v).match(/"[^"]{3,}"(?!:)/g)?.map(s=>s.slice(1,-1)).filter(s=>!/^(art|m):/.test(s))||[]);}
  if(b.blocks)walk(b.blocks);b.cols?.forEach(c=>walk(c.blocks));});walk(p.blocks);return out.join('\n');}
async function importFile(){const [f]=await pickFiles('.json,application/json');if(!f)return;
  try{const o=await unpack(await f.text());
    if(o.kind==='backup'){ask('Restaurar o backup substitui tudo o que está aqui. Continuar?',()=>{S=o.data;snap();save();renderApp();toast('Backup restaurado');},'Restaurar');return;}
    if(o.kind==='page'){const id=insertBundle(o.data);commit();openPage(id);}
    else if(o.kind==='workspace'){const w=o.data;w.id=uid();S.ws[w.id]=w;switchWs(w.id);commit();}
    else{W().templates.push({...o.data,id:uid()});commit();view('templates');}
    toast('Importado');
  }catch(e){console.error(e);toast('Este arquivo não é uma exportação válida do Lunário');}}

/* templates iniciais */
const H=(t,html,al='center')=>B(t,{html,style:{al}});
const P=(html='')=>B('text',{html});
const Wd=(k,title,data)=>{const b=newBlock('w:'+k);if(title)b.w.title=title;if(data)Object.assign(b.w.data,data);return b;};
const Cols=(...groups)=>B('columns',{cols:groups.map(g=>({w:1,blocks:g}))});
const Tb=(...labels)=>B('table',{rows:[['Campo','Na minha DR'],...labels.map(l=>[l,''])]});
const Ck=(...l)=>l.map(x=>B('check',{html:x}));
const Deco=()=>B('deco');
const items=(k,title,list)=>Wd(k,title,{items:list});
function script(title,sub,fields,sections,extra=[]){return[H('h1',title),H('sub',sub),Deco(),Cols([H('h2','Sobre mim','left'),Tb(...fields)],[Wd('photo','Meu eu na DR',{caption:'faceclaim'}),Wd('scriptprog')]),
  ...sections.flatMap(s=>[H('h2',s),P()]),...extra,H('h2','Segurança'),Tb('Safe word','Como volto','Passagem do tempo'),B('callout',{emoji:'🛡',html:'Na minha DR eu estou em segurança, sem dor e posso voltar quando quiser.'})];}
const BASE=['Nome','Idade','Aniversário','Aparência','Personalidade'];
const BUILTIN=[
 ['🌙','Script de DR',()=>script('Meu script','uma realidade feita por mim',BASE,['Minha história','Rotina','Pessoas que amo','Momentos que quero viver'])],
 ['🎤','Script de K-pop DR',()=>script('K-pop DR','debut, palco e bastidores',[...BASE,'Nome artístico','Posição no grupo','Empresa'],['O grupo','Era de debut','Dormitório','Fandom'],[Wd('moodboard','Conceito do comeback'),Wd('characters','Membros')])],
 ['⚔️','Script de Anime DR',()=>script('Anime DR','meu arco começa aqui',[...BASE,'Poder','Afiliação'],['Universo','Habilidades e limites','Arco principal','Aliados e rivais'])],
 ['🪄','Script de Hogwarts DR',()=>script('Hogwarts DR','a carta chegou',[...BASE,'Casa','Varinha','Patrono','Familiar'],['Minha família','Matérias favoritas','Salão comunal','Amizades'],[Wd('countdown','Embarque no expresso')])],
 ['🎓','Script de University DR',()=>script('University DR','campus, cafés e prazos',[...BASE,'Curso','Semestre','Moradia'],['A cidade','Meu quarto','Rotina de aulas','Turma'],[Wd('weekplan','Minha semana')])],
 ['🌟','Script de Celebrity DR',()=>script('Celebrity DR','luzes, set e vida privada',[...BASE,'Profissão','Projetos','Fama'],['Carreira','Agenda pública','Privacidade','Círculo íntimo'],[Wd('agenda','Compromissos')])],
 ['✨','Script de Reality Shifting',()=>script('Reality Shifting','método, intenção e confiança',['Nome','DR de destino','Método','Data da tentativa'],['Intenção','Cena do despertar','Sentidos (o que vejo, ouço, sinto)'],[Cols([Wd('method')],[Wd('affirm')])])],
 ['🧝','Perfil de personagem',()=>[H('h1','Nome do personagem'),Cols([Wd('photo','Retrato'),Wd('moodboard','Vibe')],[Tb(...BASE,'Voz','Gostos','Medos'),H('h3','História','left'),P()])]],
 ['💞','Ficha de relacionamento',()=>[H('h1','Nós dois'),Deco(),Cols([Wd('photo','Eu')],[Wd('photo','Você',{items:['art:7']})]),Tb('Como nos conhecemos','Apelidos','Música nossa','Data especial'),Wd('progress','Proximidade',{label:'Vínculo',value:80}),H('h2','Memórias'),P()]],
 ['🌳','Árvore genealógica',()=>[H('h1','Árvore genealógica'),H('h3','Avós'),Cols(...['Avó materna','Avô materno','Avó paterna','Avô paterno'].map(x=>[H('card',x)])),H('deco','│'),H('h3','Pais'),Cols([H('card','Mãe')],[H('card','Pai')]),H('deco','│'),H('h3','Eu e irmãos'),Cols([H('card','Eu')],[H('card','Irmã ou irmão')])]],
 ['🕰','Cronologia',()=>[H('h1','Cronologia'),items('agenda','Linha do tempo',[{t:'Nascimento',date:'2006-04-12'},{t:'Mudança de cidade',date:'2018-01-20'},{t:'Onde o script começa',date:'2027-02-01'}])]],
 ['🎀','Moodboard',()=>[H('h1','Moodboard'),Wd('moodboard')]],
 ['🏠','Dashboard pessoal',dashboard],
 ['📱','Redes sociais fictícias',()=>[H('h1','Planejamento das redes'),Tb('Meu username','Estética do perfil','Primeiro post','Quem me segue'),B('callout',{emoji:'📱',html:'Abra “Redes sociais” na barra lateral para montar os perfis.'})]],
 ['📔','Diário de shifting',()=>[H('h1','Diário de shifting'),Cols([Wd('experiences')],[Wd('calendar'),Wd('habit'),Wd('counter')])]],
];
function dashboard(){return[H('h1','Olá, shifter.','left'),H('sub','cada dia é uma nova oportunidade','left'),
  B('columns',{cols:[{w:3,blocks:[Wd('calendar')]},{w:2,blocks:[Wd('drcurrent'),Wd('todo','Hoje'),Wd('affirm')]}]}),
  Cols([Wd('scriptprog')],[Wd('countdown')],[Wd('drlist','Minhas DRs')]),Wd('moodboard')];}
function mkWorkspace(name,icon,theme='nuvem',demo){const w={id:uid(),name,icon,theme:{preset:theme},pages:{},order:[],templates:[],profiles:[],recent:[]};
  const add=(o)=>{const p=mkPage(o);w.pages[p.id]=p;w.order.push(p.id);return p;};
  if(demo){const d=add({title:'Painel',icon:'🏠',blocks:dashboard(),fav:true,look:{width:1100}});
    const dr=add({title:'University DR',icon:'🎓',blocks:BUILTIN[4][2](),cover:'art:2',look:{theme:'coquette'}});
    add({title:'Diário de shifting',icon:'📔',parent:dr.id,blocks:BUILTIN[14][2]()});
    w.profiles=Object.keys(NETS).map(n=>mkProfile(n));}
  else add({title:'Início',icon:'🏠',blocks:[H('h1',name),Deco(),P()]});
  return w;}
function switchWs(id){S.current=id;S.view={name:'home'};save();renderApp();const p=pagesOf(null)[0];if(p)openPage(p.id);}
function wsForm(w){form(w?'Workspace':'Novo workspace',[['name','Nome'],['icon','Ícone'],['preset','Tema','select',Object.entries(THEMES).map(([k,t])=>[k,t.name])]],w?{name:w.name,icon:w.icon,preset:w.theme.preset}:{icon:'🪐',preset:'nuvem'},v=>{
  if(w){w.name=v.name||w.name;w.icon=v.icon;if(v.preset!==w.theme.preset)w.theme={preset:v.preset};commit();renderApp();}
  else{const n=mkWorkspace(v.name||'Nova DR',v.icon,v.preset);S.ws[n.id]=n;commit();switchWs(n.id);}},
  close=>w&&Object.keys(S.ws).length>1?[btn('Excluir workspace',()=>{close();ask(`Excluir “${w.name}” e tudo dentro dele?`,()=>{delete S.ws[w.id];S.current=Object.keys(S.ws)[0];commit();switchWs(S.current);});})]:[]);}

/* sidebar */
const closeSide=()=>{if(innerWidth<=760)$('.app').classList.add('closed');};
function treeRow(p,depth){const kids=pagesOf(p.id);
  const row=h('div',{class:'tree-row'+(S.view.page===p.id?' on':''),style:`padding-left:${depth*13}px`,draggable:true,
    ondragstart:e=>{e.dataTransfer.setData('text/page',p.id);e.stopPropagation();},
    ondragover:e=>{if(!e.dataTransfer.types.includes('text/page'))return;e.preventDefault();const top=e.offsetY<8;row.classList.toggle('drop-before',top);row.classList.toggle('drop',!top);},
    ondragleave:()=>row.classList.remove('drop','drop-before'),
    ondrop:e=>{e.preventDefault();const id=e.dataTransfer.getData('text/page'),top=row.classList.contains('drop-before');row.classList.remove('drop','drop-before');if(id&&id!==p.id)top?movePage(id,p.parent,p.id):movePage(id,p.id);}},
    btn(kids.length?(p.open?'▾':'▸'):'·',()=>{p.open=!p.open;save();renderSide();},'ico','Expandir'),
    h('div',{class:'t',role:'button',tabIndex:0,onclick:()=>openPage(p.id),onkeydown:e=>e.key==='Enter'&&openPage(p.id)},`${p.icon} ${p.title||'Sem título'}`),
    btn('⋯',e=>pageMenu(e.currentTarget,p.id),'ico','Opções da página'),btn('+',()=>addPage({parent:p.id}),'ico','Nova subpágina'));
  return[row,p.open&&kids.map(k=>treeRow(k,depth+1))];}
function renderSide(){const s=$('.side');if(!s)return;const w=W(),top=s.scrollTop;s.textContent='';
  const nav=(l,name,fn)=>btn(l,fn||(()=>view(name)),'nav'+(S.view.name===name?' on':''));
  const flat=p=>btn(`${p.icon} ${p.title||'Sem título'}`,()=>openPage(p.id),'nav');
  const favs=w.order.map(i=>w.pages[i]).filter(p=>p.fav&&!p.trashed),rec=(w.recent||[]).map(i=>w.pages[i]).filter(p=>p&&!p.trashed).slice(0,3);
  s.append(h('div',{class:'row'},h('div',{class:'logo grow'},'☾ Lunário'),btn('«',()=>$('.app').classList.add('closed'),'ico','Recolher barra lateral')),
    h('div',{class:'row'},h('select',{class:'grow','aria-label':'Workspace',onchange:e=>e.target.value==='+'?(e.target.value=S.current,wsForm()):switchWs(e.target.value)},Object.values(S.ws).map(x=>h('option',{value:x.id,selected:x.id===S.current},`${x.icon} ${x.name}`)),h('option',{value:'+'},'＋ Novo workspace…')),btn('⚙',()=>wsForm(w),'ico','Editar workspace')),
    nav('🔍 Pesquisar','search',search),nav('📚 Templates','templates'),nav('🧩 Widgets','widgets'),nav('📱 Redes sociais','social'),nav('🎨 Personalizar','settings'),nav('🗑 Lixeira','trash'),
    ...(favs.length?[h('h4',{},'Favoritos'),...favs.map(flat)]:[]),...(rec.length?[h('h4',{},'Recentes'),...rec.map(flat)]:[]),
    h('h4',{},'Páginas'),...pagesOf(null).flatMap(p=>treeRow(p,0)).flat(9).filter(Boolean),
    h('div',{class:'row wrap'},btn('+ Página',()=>addPage()),btn('+ Pasta',()=>addPage({icon:'📁',title:'Nova pasta',folder:true,blocks:[]}))));
  s.scrollTop=top;}

/* área principal */
function toolbar(){const bar=$('.bar');bar.textContent='';const p=S.view.name==='page'&&PAGE();
  bar.append(btn('☰',()=>$('.app').classList.toggle('closed'),'ico','Menu'));
  if(p){const cur=()=>{const id=document.activeElement?.closest?.('.page .blk')?.dataset.id||toolbar.last;return id&&find(id);};
    const add=nb=>{const f=cur();if(f)f.list.splice(f.i+1,0,nb);else p.blocks.push(nb);changed(nb.id);};
    const align=a=>{const f=cur();if(!f)return toast('Toque num bloco antes de alinhar');f.b.style={...f.b.style,al:a};changed(f.b.id);};
    const keep=b=>{b.onpointerdown=e=>e.preventDefault();return b;};
    bar.append(keep(btn('+ Bloco',e=>insertMenu(e.currentTarget,add),'pri')),
      keep(btn('▥ Colunas',e=>menu(e.currentTarget,[2,3,4,5].map(n=>[`${n} colunas`,()=>add(columns(n))])))),
      keep(btn('🧩 Widget',e=>menu(e.currentTarget,Object.entries(WCATS).flatMap(([c,k])=>[c,...k.map(k=>[`${WIDGETS[k].icon} ${WIDGETS[k].name}`,()=>add(newBlock('w:'+k))])])))),
      keep(btn('⇤',()=>align('left'),'ico','Alinhar à esquerda')),keep(btn('↔',()=>align('center'),'ico','Centralizar')),keep(btn('⇥',()=>align('right'),'ico','Alinhar à direita')),keep(btn('≡',()=>align('justify'),'ico','Justificar')),
      btn('🎨 Página',pageSettings),btn('⋯',e=>{const a=e.currentTarget;menu(a,[['Opções da página…',()=>pageMenu(a,p.id)],['🕘 Histórico de versões',history]]);},'ico','Mais opções'));}
  bar.append(h('span',{class:'sp'}),btn('↶',()=>undo(true),'ico','Desfazer'),btn('↷',()=>undo(false),'ico','Refazer'),h('span',{id:'status',class:'muted','aria-live':'polite'},'Salvo'));}
function pageSettings(){const p=PAGE();form('Aparência da página',[['icon','Ícone'],['cover','Capa','image'],['theme','Tema desta página','select',[['','O do workspace'],...Object.entries(THEMES).map(([k,t])=>[k,t.name])]],['width','Largura do conteúdo (px)','number'],['margin','Margem lateral (px)','number'],['gap','Espaço entre blocos (px)','number'],['font','Fonte','select',[['','Do tema'],...FONTS]],['size','Tamanho do texto (px)','number'],['lh','Altura da linha','number'],['bg','Cor de fundo','color'],['ink','Cor do texto','color'],['bgImage','Imagem de fundo','image']],
  {width:860,...p.look,icon:p.icon,cover:p.cover},v=>{const {icon,cover,...look}=v;Object.assign(p,{icon,cover,look});commit();renderApp();});}
function history(){const p=PAGE(),list=h('div',{class:'items'});const d=modal('Histórico de versões',list);
  if(!p.versions?.length)list.append(h('p',{},'Ainda não há versões. Elas são guardadas enquanto você edita.'));
  (p.versions||[]).forEach(v=>list.append(h('div',{},h('span',{class:'grow'},new Date(v.t).toLocaleString('pt-BR'),h('div',{class:'muted'},`${v.blocks.length} blocos`)),btn('Restaurar',()=>{d.close();const now=clone(p.blocks);p.blocks=clone(v.blocks);p.versions.unshift({t:Date.now(),title:p.title,blocks:now});changed();toast('Versão restaurada');}))));}
function renderPage(){
  const p=PAGE(),sc=$('.scroll'),top=sc.scrollTop,L=p.look||{};sc.textContent='';
  applyTheme($('.main'),L.theme?{preset:L.theme}:W().theme);
  sc.style.cssText=(L.bg?`background-color:${L.bg};`:'')+(L.ink?`color:${L.ink};`:'')+(L.bgImage&&src(L.bgImage)?`background-image:url("${src(L.bgImage)}");background-size:cover;background-attachment:local;`:'');
  const wrap=h('div',{class:'page',style:`max-width:${+L.width||860}px;`+(L.margin?`padding-inline:${Math.max(28,+L.margin)}px;`:'')+(L.gap?`--gap:${+L.gap}px;`:'')+(L.font?`font-family:'${L.font}',sans-serif;`:'')+(L.size?`font-size:${+L.size}px;`:'')+(L.lh?`line-height:${+L.lh};`:'')});
  if(p.cover&&src(p.cover))wrap.append(h('div',{class:'cover',style:`background-image:url("${src(p.cover)}")`}));
  const title=h('div',{class:'ptitle',contentEditable:'true','data-ph':'Sem título',style:`text-align:${p.titleAlign||'left'}`,oninput:e=>{p.title=e.target.textContent;commit(true);clearTimeout(title.t);title.t=setTimeout(renderSide,400);},onkeydown:e=>{if(e.key==='Enter'){e.preventDefault();const nb=B('text',{html:''});p.blocks.unshift(nb);changed(nb.id);}}},p.title);
  wrap.append(h('div',{class:'picon',onclick:pageSettings,role:'button',title:'Aparência da página'},p.icon),title,
    h('div',{class:'mini',style:'margin:-12px 0 14px;justify-content:flex-end'},btn('Alinhar título',e=>menu(e.currentTarget,[['Esquerda','left'],['Centro','center'],['Direita','right']].map(([l,a])=>[l,()=>{p.titleAlign=a;commit();renderPage();}])),'ico')));
  if(p.folder&&pagesOf(p.id).length)wrap.append(h('div',{class:'lib',style:'margin-bottom:16px'},pagesOf(p.id).map(c=>h('div',{class:'card'},btn(`${c.icon} ${c.title||'Sem título'}`,()=>openPage(c.id))))));
  wrap.append(renderBlocks(p.blocks),h('div',{style:'min-height:80px;cursor:text',onclick:()=>{const last=p.blocks[p.blocks.length-1];if(last&&last.type==='text'&&!last.html){$(`[data-b="${last.id}"]`)?.focus();return;}const nb=B('text',{html:''});p.blocks.push(nb);changed(nb.id);}}));
  sc.append(wrap);sc.scrollTop=top;
  if(focusId){const t=sc.querySelector(`[data-b="${focusId}"]`);focusId=null;if(t){t.focus({preventScroll:false});const r=document.createRange();r.selectNodeContents(t);r.collapse(false);const s=getSelection();s.removeAllRanges();s.addRange(r);}}
}
function renderMain(){
  toolbar();const sc=$('.scroll'),v=S.view;
  if(v.name==='page'&&PAGE()&&!PAGE().trashed)return renderPage();
  applyTheme($('.main'),W().theme);
  const prevScreen=$('.phone .screen'),key=[v.net,v.profile,v.tab,v.sub,v.post].join(),keep=prevScreen&&renderMain.key===key?[prevScreen.scrollTop,$('.phone .snap')?.scrollTop]:null,outer=renderMain.key===key?sc.scrollTop:0;renderMain.key=key;
  sc.textContent='';sc.style.cssText='';
  if(v.name==='social'){sc.append(renderSocial());if(keep){$('.phone .screen').scrollTop=keep[0];if($('.phone .snap'))$('.phone .snap').scrollTop=keep[1]||0;}sc.scrollTop=outer;return;}
  const page=h('div',{class:'page',style:'max-width:900px;padding-top:24px'});sc.append(page);
  const head=(t,sub)=>page.append(h('h1',{class:'ptitle'},t),sub?h('p',{},sub):'');
  if(v.name==='templates'){head('Templates','Use um modelo pronto ou um que você salvou.');
    page.append(h('div',{class:'row wrap'},btn('Importar arquivo',importFile),btn('Salvar este workspace como template',()=>{const w=clone(W());w.templates=[];W().templates.push({id:uid(),name:w.name,kind:'workspace',data:w});commit();renderMain();})),
      h('h3',{},'Iniciais'),h('div',{class:'lib'},BUILTIN.map(([ic,n,fn])=>h('div',{class:'card'},h('span',{style:'font-size:28px'},ic),h('b',{},n),btn('Usar',()=>{const p=addPage({title:n.replace('Script de ',''),icon:ic,blocks:fn()});},'pri')))),
      h('h3',{},'Meus templates'),h('div',{class:'lib'},W().templates.map(t=>h('div',{class:'card'},h('b',{},t.name),h('span',{class:'muted'},{page:'página',block:'bloco ou widget',workspace:'workspace'}[t.kind]),h('div',{class:'row wrap'},btn('Usar',()=>useTemplate(t),'pri'),btn('⧉',()=>{W().templates.push({...clone(t),id:uid(),name:t.name+' (cópia)'});commit();renderMain();},'ico','Duplicar'),btn('⇪',()=>exportFile('template',t,t.name),'ico','Exportar'),btn('🗑',()=>ask('Excluir este template?',()=>{W().templates.splice(W().templates.indexOf(t),1);commit();renderMain();}),'ico','Excluir'))))),!W().templates.length&&h('p',{class:'muted'},'Salve uma página, bloco ou widget pelo menu ⠿ ou ⋯.'));
  }else if(v.name==='widgets'){head('Widgets','Escolha um widget e a página onde ele entra. Dentro da página, use ⚙ para personalizar e ⠿ para mover.');
    for(const [c,keys] of Object.entries(WCATS))page.append(h('h3',{},c),h('div',{class:'lib'},keys.map(k=>h('div',{class:'card'},h('span',{style:'font-size:28px'},WIDGETS[k].icon),h('b',{},WIDGETS[k].name),btn('Inserir',()=>pickPage('Inserir em qual página?',id=>{W().pages[id].blocks.push(newBlock('w:'+k));commit();openPage(id);}))))));
  }else if(v.name==='trash'){head('Lixeira');const list=W().order.map(i=>W().pages[i]).filter(p=>p.trashed);
    const purge=ids=>{for(const id of ids){delete W().pages[id];W().order.splice(W().order.indexOf(id),1);}commit();renderApp();};
    page.append(h('div',{class:'items'},list.map(p=>h('div',{},h('span',{class:'grow'},`${p.icon} ${p.title||'Sem título'}`),btn('Restaurar',()=>{p.trashed=0;if(p.parent&&(!W().pages[p.parent]||W().pages[p.parent].trashed))p.parent=null;commit();renderApp();}),btn('Apagar de vez',()=>ask('Apagar esta página e as subpáginas para sempre?',()=>purge(descendants(p.id))))))),list.length?'':h('p',{},'A lixeira está vazia.'));
  }else if(v.name==='settings')settingsView(page,head);
  else{head(W().name,'Crie uma página pela barra lateral ou escolha um template.');page.append(h('div',{class:'row wrap'},btn('+ Nova página',()=>addPage(),'pri'),btn('Ver templates',()=>view('templates'))));}
}
function settingsView(page,head){head('Personalizar','Vale para o workspace “'+W().name+'”. Cada página, bloco e widget também tem ajustes próprios.');
  const t=W().theme;
  page.append(h('h3',{},'Temas'),h('div',{class:'lib'},Object.entries(THEMES).map(([k,x])=>h('button',{type:'button','aria-pressed':t.preset===k,style:`background:${x.bg};color:${x.ink};border:${t.preset===k?3:1}px solid ${x.strong};border-radius:${x.radius}px;padding:14px;font-family:'${x.head}',sans-serif`,onclick:()=>{W().theme={preset:k};commit();renderApp();}},x.name,h('div',{class:'row center',style:'margin-top:8px'},[x.side,x.accent,x.strong].map(c=>h('span',{style:`width:20px;height:20px;border-radius:50%;background:${c};border:1px solid ${x.line}`})))))),
    h('h3',{},'Tema personalizado'),h('div',{class:'row wrap'},
      btn('Editar cores, fontes e detalhes',()=>{const c=themeOf(t);form('Tema personalizado',[['bg','Fundo','color'],['side','Barra lateral','color'],['card','Cards','color'],['panel','Painéis','color'],['ink','Texto','color'],['soft','Texto secundário','color'],['line','Bordas','color'],['accent','Destaque suave','color'],['strong','Destaque forte','color'],['onStrong','Texto sobre destaque','color'],['font','Fonte do texto','select',FONTS],['head','Fonte dos títulos','select',FONTS],['radius','Arredondamento','number'],['bw','Espessura das bordas','number'],['shadow','Sombra (0 a 30)','number'],['spacing','Espaço entre blocos','number'],['opacity','Opacidade dos painéis (%)','number'],['texture','Textura','select',Object.keys(TEXTURES)],['cursor','Cursor (um emoji)'],['bgImage','Imagem de fundo','image']],{opacity:100,spacing:6,...c},v=>{const base=THEMES[t.preset],custom={};for(const k in v)if(v[k]!==''&&String(v[k])!==String(base[k]??''))custom[k]=v[k];t.custom=custom;commit();renderApp();});},'pri'),
      btn('Voltar ao tema original',()=>{delete t.custom;commit();renderApp();}),
      btn('Enviar fonte (.ttf, .otf, .woff2)',async()=>{const [f]=await pickFiles('.ttf,.otf,.woff,.woff2');if(!f)return;const name=f.name.replace(/\.\w+$/,'').replace(/[^\p{L}\p{N} ]/gu,' ').trim();const ref=await putMedia(f);(S.fonts=S.fonts||[]).push({name,ref});await loadFonts();commit();toast(FONTS.includes(name)?'Fonte adicionada: '+name:'Não consegui ler esta fonte');}),
      btn(S.noanim?'Ativar animações':'Desativar animações',()=>{S.noanim=!S.noanim;commit();renderApp();})),
    h('h3',{},'Backup'),h('p',{},'Tudo é salvo automaticamente neste navegador. Limpar os dados do navegador apaga o que está aqui, então baixe um backup de vez em quando.'),
    h('div',{class:'row wrap'},btn('Baixar backup completo',()=>exportFile('backup',S,'backup lunario '+today()),'pri'),btn('Restaurar ou importar arquivo',importFile),btn('Exportar este workspace',()=>exportFile('workspace',W(),W().name))),
    h('h3',{},'Atalhos'),h('p',{class:'muted',style:'white-space:pre-line'},'/ inserir bloco · Ctrl/⌘+K pesquisar · Ctrl/⌘+Z desfazer · Ctrl/⌘+Shift+Z refazer · Ctrl/⌘+\\ barra lateral · Tab recuo · Shift+Enter quebra de linha\n# título · - lista · 1. numerada · [] checklist · > citação (seguidos de espaço)'));
}
function search(){const out=h('div',{class:'items'});
  const run=q=>{out.textContent='';q=q.trim().toLowerCase();if(!q)return;let n=0;
    for(const w of Object.values(S.ws)){const goWs=()=>{if(S.current!==w.id){S.current=w.id;renderApp();}};
      for(const p of Object.values(w.pages)){if(p.trashed||n>40)continue;const text=pageText(p),i=text.toLowerCase().indexOf(q);if(i<0)continue;n++;
        out.append(h('div',{},h('div',{class:'grow'},btn(`${p.icon} ${p.title||'Sem título'}`,()=>{d.close();goWs();openPage(p.id);}),h('div',{class:'muted'},`${w.name} · …${text.slice(Math.max(0,i-30),i+60).replace(/\n/g,' ')}`))));}
      for(const pr of w.profiles)if((pr.name+pr.user+pr.bio+pr.posts.map(x=>x.caption+x.title).join()).toLowerCase().includes(q)){n++;out.append(h('div',{},btn(`${NETS[pr.platform].glyph} @${pr.user} · ${w.name}`,()=>{d.close();goWs();view('social',{net:pr.platform,profile:pr.id,tab:'profile'});})));}}
    if(!n)out.append(h('p',{},'Nada encontrado.'));};
  const input=h('input',{type:'search',placeholder:'Páginas, textos e perfis…',oninput:e=>run(e.target.value)});
  const d=modal('Pesquisar',h('div',{class:'in',style:'padding:0'},input,out));input.focus();}

function renderApp(){
  if(!S.ws[S.current])S.current=Object.keys(S.ws)[0];
  let app=$('.app');
  if(!app){app=h('div',{class:'app'+(innerWidth<=760?' closed':'')},h('aside',{class:'side'}),h('main',{class:'main'},h('div',{class:'bar'}),h('div',{class:'scroll'})));document.body.append(app);}
  applyTheme(app,W().theme);applyTheme(document.body,W().theme);document.body.classList.toggle('noanim',!!S.noanim);
  renderSide();renderMain();
}
addEventListener('keydown',e=>{const mod=e.ctrlKey||e.metaKey;if(e.key==='Escape')closeMenu();if(!mod)return;const k=e.key.toLowerCase();
  if(k==='k'){e.preventDefault();search();}else if(k==='z'&&!$('dialog[open]')){e.preventDefault();document.activeElement?.blur();undo(!e.shiftKey);}else if(k==='y'){e.preventDefault();undo(false);}else if(k==='\\'){e.preventDefault();$('.app').classList.toggle('closed');}else if(k==='s'){e.preventDefault();flush();}});
document.addEventListener('focusin',e=>{const b=e.target.closest?.('.page .blk');if(b)toolbar.last=b.dataset.id;});
document.addEventListener('click',e=>{const a=e.target.closest?.('a[href^="#p-"]');if(a){e.preventDefault();openPage(a.getAttribute('href').slice(3));}});
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&S)flush();});
addEventListener('pagehide',()=>S&&flush());

(async function boot(){
  try{idb=await openDB();
    if(idb){const keys=await idbDo('media','readonly',s=>s.getAllKeys()),vals=await idbDo('media','readonly',s=>s.getAll());keys.forEach((k,i)=>MEDIA[k]={blob:vals[i],url:URL.createObjectURL(vals[i])});
      S=await idbDo('kv','readonly',s=>s.get('state'));}
  }catch(e){console.error(e);storageOk=false;}
  const first=!S;
  if(first){const w=mkWorkspace('Meu universo','☾',matchMedia('(prefers-color-scheme: dark)').matches?'dark':'nuvem',true);S={v:1,current:w.id,ws:{[w.id]:w},view:{name:'page',page:w.order[0]}};
    for(const [n,i,t] of [['LOA','🔮','pastel'],['Shifting Journal','📔','academia']]){const x=mkWorkspace(n,i,t);S.ws[x.id]=x;}}
  lastSnap=JSON.stringify(S);
  await loadFonts();renderApp();
  if(!idb){storageOk=false;toast('Este navegador não permite salvar aqui. Exporte um backup antes de sair.');}else if(first){save();navigator.storage?.persist?.().catch(()=>{});}
})();
