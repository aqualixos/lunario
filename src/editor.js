/* editor de blocos com colunas */
const PAGE=()=>W().pages[S.view.page];
const B=(type,o={})=>({id:uid(),type,...o});
const TEXTY=new Set(['text','h1','h2','h3','sub','bullet','number','check','quote','callout','toggle','code','card']);
const BLOCKS=[['text','¶ Texto'],['h1','H1 Título'],['h2','H2 Título médio'],['h3','H3 Título pequeno'],['sub','Aa Subtítulo'],['bullet','• Lista'],['number','1. Lista numerada'],['check','☑ Checklist'],['toggle','▸ Lista retrátil'],['quote','❝ Citação'],['callout','💡 Destaque'],['card','▢ Card'],['divider','— Divisor'],['deco','✦ Divisor decorado'],['table','▦ Tabela'],['image','🖼 Imagem'],['gallery','▤ Galeria'],['video','▶ Vídeo'],['audio','♪ Áudio'],['file','📎 Arquivo'],['link','🔗 Link'],['pagelink','↗ Link para página'],['embed','⧉ Incorporar'],['code','</> Código'],['equation','∑ Equação']];
function newBlock(type){
  if(type.startsWith('w:'))return B('widget',{w:newWidget(type.slice(2))});
  const o={};if(TEXTY.has(type))o.html='';
  if(type==='toggle'){o.blocks=[B('text',{html:''})];o.open=true;}
  if(type==='callout')o.emoji='💡';
  if(type==='table')o.rows=[['Campo','Detalhe'],['',''],['','']];
  if(type==='gallery')o.items=[];
  if(type==='equation')o.tex='';
  return B(type,o);
}
const columns=(n,ws)=>B('columns',{cols:Array.from({length:n},(_,i)=>({w:ws?.[i]||1,blocks:[B('text',{html:''})]}))});
const freshIds=b=>{b=clone(b);const f=x=>{x.id=uid();(x.blocks||[]).forEach(f);(x.cols||[]).forEach(c=>c.blocks.forEach(f));};f(b);return b;};
/* localiza um bloco em qualquer profundidade */
function find(id,list=PAGE().blocks,parent=null){
  for(let i=0;i<list.length;i++){const b=list[i];if(b.id===id)return{b,list,i,parent};
    if(b.blocks){const r=find(id,b.blocks,b);if(r)return r;}
    for(const c of b.cols||[]){const r=find(id,c.blocks,b);if(r)return r;}}
  return null;
}
function tidy(list){ /* remove colunas vazias e desfaz grupos de uma coluna só */
  for(let i=0;i<list.length;i++){const b=list[i];if(b.blocks)tidy(b.blocks);
    if(b.type==='columns'){b.cols.forEach(c=>tidy(c.blocks));b.cols=b.cols.filter(c=>c.blocks.length);
      if(b.cols.length<2){list.splice(i,1,...(b.cols[0]?.blocks||[]));i--;}}}
}
let focusId=null;
function changed(focus){if(focus)focusId=focus;tidy(PAGE().blocks);touch(PAGE());commit();renderPage();}
function touch(p){const now=Date.now();p.updated=now;p.versions=p.versions||[];
  if(!p.versions.length||now-p.versions[0].t>3e5){p.versions.unshift({t:now,title:p.title,blocks:clone(p.blocks)});p.versions.length=Math.min(p.versions.length,10);}}

function renderBlocks(list){const box=h('div',{class:'blocks'});let n=0;
  for(const b of list){n=b.type==='number'?n+1:0;box.append(renderBlock(b,n));}return box;}
function styleStr(s={}){let c='';if(s.size)c+=`font-size:${s.size}px;`;if(s.font)c+=`font-family:'${s.font}',sans-serif;`;if(s.lh)c+=`--lh:${s.lh};line-height:${s.lh};`;
  if(s.color)c+=`color:${s.color};`;if(s.bg)c+=`background:${s.bg};padding:6px 10px;`;if(s.mt)c+=`margin-top:${s.mt}px;`;if(s.mb)c+=`margin-bottom:${s.mb}px;`;
  if(s.indent)c+=`margin-left:${s.indent*26}px;`;if(s.width&&s.width<100)c+=`width:${s.width}%;align-self:${s.al==='center'?'center':s.al==='right'?'flex-end':'flex-start'};`;return c;}
function renderBlock(b,n){
  const s=b.style||{};
  const el=h('div',{class:`blk al-${s.al||'left'}`,style:styleStr(s),'data-id':b.id});
  if(b.type==='columns'){el.append(renderColumns(b));}
  else el.append(renderContent(b,n));
  el.prepend(h('button',{type:'button',class:'handle','aria-label':'Mover ou configurar bloco',onpointerdown:e=>startDrag(e,b.id,el),onkeydown:e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();blockMenu(e.target,b.id);}}},'⠿'));
  if(s.lh)el.querySelectorAll('.tx').forEach(t=>t.style.lineHeight=s.lh);
  return el;
}
function editable(b,tag='div',cls='',ph="Escreva, ou digite / para inserir"){
  const t=h(tag,{class:'tx '+cls,contentEditable:'true','data-ph':ph,'data-b':b.id,html:clean(b.html)});
  t.addEventListener('input',()=>{b.html=t.textContent===''&&!t.querySelector('br+br')?'':t.innerHTML;if(!t.textContent)t.textContent='';
    const txt=t.textContent;
    const md={'# ':'h1','## ':'h2','### ':'h3','- ':'bullet','1. ':'number','[] ':'check','> ':'quote'}[txt.replace(/\u00a0/g,' ')];
    if(md&&b.type==='text'){b.type=md;b.html='';return changed(b.id);}
    if(txt==='/')slashMenu(t,b);
    touch(PAGE());commit(true);});
  t.addEventListener('keydown',e=>onKey(e,b,t));
  t.addEventListener('paste',e=>{e.preventDefault();document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));});
  return t;
}
function insertAfter(id,nb){const f=find(id);if(f)f.list.splice(f.i+1,0,nb);else PAGE().blocks.push(nb);changed(nb.id);}
function onKey(e,b,t){
  if(b.type==='code'&&e.key==='Enter'&&!e.metaKey&&!e.ctrlKey){e.preventDefault();document.execCommand('insertText',false,'\n');return;}
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();
    const list=['bullet','number','check'].includes(b.type);
    if(list&&!t.textContent){b.type='text';return changed(b.id);}
    const r=getSelection().getRangeAt(0),after=r.cloneRange();after.setEndAfter(t.lastChild||t);
    const rest=h('div',{},after.extractContents());b.html=t.innerHTML;
    const nb=newBlock(list?b.type:'text');nb.html=rest.textContent?rest.innerHTML:'';if(b.style)nb.style=clone(b.style);insertAfter(b.id,nb);
  }else if(e.key==='Backspace'&&!t.textContent){e.preventDefault();
    if(b.type!=='text'&&TEXTY.has(b.type)){b.type='text';return changed(b.id);}
    const all=[...document.querySelectorAll('.page .tx[data-b]')],i=all.indexOf(t);const f=find(b.id);f.list.splice(f.i,1);changed(all[i-1]?.dataset.b);
  }else if(e.key==='Tab'){e.preventDefault();b.style={...b.style,indent:Math.max(0,Math.min(6,(b.style?.indent||0)+(e.shiftKey?-1:1)))};changed(b.id);}
}
function insertMenu(anchor,onPick,extra=[]){
  menu(anchor,[...extra,'Blocos',...BLOCKS.map(([t,l])=>[l,()=>onPick(newBlock(t))]),'Colunas',...[2,3,4].map(n=>[`${n} colunas`,()=>onPick(columns(n))]),['Colunas assimétricas (1:2)',()=>onPick(columns(2,[1,2]))],
    ...Object.entries(WCATS).flatMap(([cat,keys])=>[cat,...keys.map(k=>[`${WIDGETS[k].icon} ${WIDGETS[k].name}`,()=>onPick(newBlock('w:'+k))])])]);
}
function slashMenu(t,b){insertMenu(t,nb=>{const f=find(b.id);if(b.style)nb.style=clone(b.style);f.list.splice(f.i,1,nb);if(!TEXTY.has(nb.type))f.list.splice(f.i+1,0,B('text',{html:''}));changed(nb.id);});}

function renderContent(b,n){
  switch(b.type){
    case'text':return editable(b);
    case'h1':case'h2':case'h3':return editable(b,b.type,'','Título');
    case'sub':return editable(b,'div','sub','Subtítulo');
    case'bullet':return h('div',{class:'li'},h('span',{class:'mk'},'•'),editable(b,'div','','Item'));
    case'number':return h('div',{class:'li'},h('span',{class:'mk'},n+'.'),editable(b,'div','','Item'));
    case'check':return h('div',{class:'li'+(b.done?' done':'')},h('input',{type:'checkbox',class:'mk',checked:!!b.done,'aria-label':'Concluído',onchange:e=>{b.done=e.target.checked;changed();}}),editable(b,'div','','Tarefa'));
    case'quote':return h('div',{class:'quote'},editable(b,'div','','Citação'));
    case'callout':return h('div',{class:'callout'},btn(b.emoji,()=>form('Ícone do destaque',[['emoji','Emoji ou símbolo']],b,v=>{b.emoji=v.emoji;changed();}),'em','Trocar ícone'),editable(b,'div','grow','Destaque'));
    case'card':return h('div',{class:'card'},editable(b,'div','','Conteúdo do card'));
    case'toggle':return h('div',{},h('div',{class:'li'},btn(b.open?'▾':'▸',()=>{b.open=!b.open;changed();},'ico','Abrir ou fechar'),editable(b,'div','','Título da lista retrátil')),
      b.open&&h('div',{style:'padding-left:32px'},renderBlocks(b.blocks),h('div',{class:'mini'},btn('+ bloco dentro',e=>insertMenu(e.target,nb=>{b.blocks.push(nb);changed(nb.id);})))));
    case'divider':return h('hr');
    case'deco':return h('div',{class:'hr-deco',contentEditable:'true',oninput:e=>{b.deco=e.target.textContent;commit(true);}},b.deco??'୨୧ ⋅ ♡ ⋅ ୨୧');
    case'code':return editable(b,'pre','','Código');
    case'equation':return h('div',{style:'text-align:center;font:italic 1.3em Cambria,serif;cursor:pointer',onclick:()=>form('Equação (^ potência, _ índice)',[['tex','Fórmula']],b,v=>{b.tex=v.tex;changed();}),
      html:b.tex?esc(b.tex).replace(/\\(alpha|beta|pi|theta|lambda|sum|infty|sqrt)/g,(m,k)=>({alpha:'α',beta:'β',pi:'π',theta:'θ',lambda:'λ',sum:'∑',infty:'∞',sqrt:'√'}[k])).replace(/\^(\{[^}]*\}|\w)/g,(m,x)=>`<sup>${x.replace(/[{}]/g,'')}</sup>`).replace(/_(\{[^}]*\}|\w)/g,(m,x)=>`<sub>${x.replace(/[{}]/g,'')}</sub>`):'<span class="muted">Toque para escrever a equação</span>'});
    case'table':{const t=h('table');b.rows.forEach(row=>t.append(h('tr',{},row.map((c,j)=>h('td',{contentEditable:'true',html:clean(c),oninput:e=>{row[j]=e.target.innerHTML;commit(true);}})))));
      const op=(l,f)=>btn(l,()=>{f();changed();});
      return h('div',{},h('div',{class:'tbl'},t),h('div',{class:'mini'},op('+ linha',()=>b.rows.push(b.rows[0].map(()=>''))),op('+ coluna',()=>b.rows.forEach(r=>r.push(''))),op('− linha',()=>b.rows.length>1&&b.rows.pop()),op('− coluna',()=>b.rows[0].length>1&&b.rows.forEach(r=>r.pop()))));}
    case'image':case'video':case'audio':case'file':case'link':case'embed':{
      const kinds={image:['Imagem','image/*'],video:['Vídeo','video/*'],audio:['Áudio','audio/*'],file:['Arquivo','*/*'],link:['Link'],embed:['Incorporar']};
      const edit=()=>form(kinds[b.type][0],[...(b.type==='link'||b.type==='embed'?[['url','Endereço (https://)']]:b.type==='file'?[]:[['url',kinds[b.type][0],'media',kinds[b.type][1]]]),['caption',b.type==='link'||b.type==='file'?'Nome':'Legenda']],b,v=>{b.url=v.url;b.caption=v.caption;changed();});
      if(b.type==='file'){return h('div',{class:'card row wrap'},h('span',{class:'grow'},'📎 '+(b.caption||'Nenhum arquivo')),
        btn('Escolher',async()=>{const [f]=await pickFiles('*/*');if(!f)return;b.url=await putMedia(f);b.caption=f.name;changed();}),
        b.url&&btn('Baixar',async()=>{const blob=MEDIA[b.url.slice(2)]?.blob;try{await downloads.save({filename:b.caption,data:blob});}catch(e){toast('Este tipo de arquivo não pode ser baixado aqui');}}));}
      const u=src(b.url);
      if(!u)return h('button',{type:'button',class:'card',style:'width:100%',onclick:edit},`+ Adicionar ${kinds[b.type][0].toLowerCase()}`);
      const tools=h('div',{class:'mini',style:'display:block'},b.caption&&b.type!=='link'?h('span',{class:'muted'},b.caption+' '):null,btn('Editar',edit));
      if(b.type==='link'||b.type==='embed'){return h('div',{class:'card'},h('a',{href:u,target:'_blank',rel:'noopener'},'🔗 '+(b.caption||b.url)),h('div',{class:'muted'},b.type==='embed'?'Sites externos abrem em outra aba.':b.url),tools);}
      const m=b.type==='image'?h('img',{class:'media',src:u,alt:b.caption||'',loading:'lazy',onclick:()=>lightbox(u)}):h(b.type,{class:b.type==='video'?'media':'',src:u,controls:true,preload:'metadata',style:b.type==='audio'?'width:100%':''});
      return h('div',{},m,tools);}
    case'gallery':return h('div',{},h('div',{class:'gal'},b.items.map(r=>h('img',{src:src(r),loading:'lazy',alt:'',onclick:()=>lightbox(src(r))}))),
      h('div',{class:'mini'},btn('Editar galeria',()=>form('Galeria',[['items','Imagens','images']],b,v=>{b.items=v.items;changed();}))));
    case'pagelink':{const p=W().pages[b.page];return h('div',{class:'card row wrap'},h('span',{class:'grow',style:'cursor:pointer;text-decoration:underline',onclick:()=>p&&openPage(p.id)},p?`${p.icon} ${p.title||'Sem título'}`:'Escolha uma página'),
      btn('Escolher',()=>pickPage('Link para qual página?',id=>{b.page=id;changed();})));}
    case'widget':return renderWidget(b);
    default:return h('div',{class:'muted'},'Bloco desconhecido');
  }
}
function renderColumns(b){
  const box=h('div',{class:'cols'});
  b.cols.forEach((c,i)=>{
    const col=h('div',{class:'col',style:`flex:${c.w} 1 0`},renderBlocks(c.blocks));
    if(i){const bar=h('div',{class:'resizer',role:'separator','aria-label':'Redimensionar colunas',tabIndex:0});
      const resize=(a,dx,total,start)=>{const p=b.cols[i-1],q=c,sum=start[0]+start[1];const w=Math.max(.15*sum,Math.min(.85*sum,start[0]+dx/total*sum));p.w=+w.toFixed(3);q.w=+(sum-w).toFixed(3);bar.previousSibling.style.flex=`${p.w} 1 0`;col.style.flex=`${q.w} 1 0`;};
      bar.onpointerdown=e=>{e.preventDefault();bar.setPointerCapture(e.pointerId);const x=e.clientX,start=[b.cols[i-1].w,c.w],total=bar.previousSibling.offsetWidth+col.offsetWidth;
        bar.onpointermove=ev=>resize(0,ev.clientX-x,total,start);bar.onpointerup=()=>{bar.onpointermove=bar.onpointerup=null;commit();};};
      bar.onkeydown=e=>{const d={ArrowLeft:-20,ArrowRight:20}[e.key];if(d){resize(0,d,bar.previousSibling.offsetWidth+col.offsetWidth,[b.cols[i-1].w,c.w]);commit();}};
      box.append(bar);}
    box.append(col);
  });
  return box;
}
function blockMenu(anchor,id){
  const f=find(id),b=f.b,st=(k,v)=>{b.style={...b.style,[k]:v};changed();};
  const move=d=>{const j=f.i+d;if(j<0||j>=f.list.length)return;f.list.splice(f.i,1);f.list.splice(j,0,b);changed();};
  menu(anchor,[
    ['＋ Inserir abaixo',()=>insertMenu(anchor,nb=>insertAfter(id,nb))],
    ['⧉ Duplicar',()=>{f.list.splice(f.i+1,0,freshIds(b));changed();}],
    ['🗑 Excluir',()=>{f.list.splice(f.i,1);changed();}],
    ['↑ Subir',()=>move(-1)],['↓ Descer',()=>move(1)],
    TEXTY.has(b.type)&&['⇄ Transformar em…',()=>menu(anchor,BLOCKS.filter(([t])=>TEXTY.has(t)).map(([t,l])=>[l,()=>{b.type=t;if(t==='toggle'&&!b.blocks){b.blocks=[];b.open=true;}if(t==='callout')b.emoji=b.emoji||'💡';changed();}]))],
    b.type!=='columns'&&['▥ Criar coluna ao lado',()=>{f.list.splice(f.i,1,B('columns',{cols:[{w:1,blocks:[b]},{w:1,blocks:[B('text',{html:''})]}]}));changed();}],
    b.type==='columns'&&['＋ Adicionar coluna',()=>{b.cols.push({w:1,blocks:[B('text',{html:''})]});changed();}],
    b.type==='columns'&&['Larguras das colunas…',()=>form('Largura relativa de cada coluna',b.cols.map((c,i)=>[i,`Coluna ${i+1}`,'number']),Object.fromEntries(b.cols.map((c,i)=>[i,c.w])),v=>{b.cols.forEach((c,i)=>c.w=Math.max(.2,+v[i]||1));changed();})],
    b.type==='columns'&&['Desfazer colunas',()=>{f.list.splice(f.i,1,...b.cols.flatMap(c=>c.blocks));changed();}],
    'Alinhamento',['⇤ Esquerda',()=>st('al','left')],['↔ Centralizar',()=>st('al','center')],['⇥ Direita',()=>st('al','right')],['≡ Justificar',()=>st('al','justify')],
    'Mais',['🎨 Aparência do bloco…',()=>form('Aparência deste bloco',[['size','Tamanho da fonte (px)','number'],['font','Fonte','select',[['','Do tema'],...FONTS]],['lh','Altura da linha','number'],['mt','Espaço acima (px)','number'],['mb','Espaço abaixo (px)','number'],['indent','Recuo (0 a 6)','number'],['width','Largura (%)','number'],['color','Cor do texto','color'],['bg','Cor de fundo','color']],b.style||{},v=>{b.style=v;changed();})],
    ['Mover para outra página…',()=>pickPage('Mover para qual página?',pid=>{if(pid===S.view.page)return;const g=find(id);g.list.splice(g.i,1);W().pages[pid].blocks.push(b);changed();toast('Bloco movido');})],
    ['★ Salvar como template',()=>form('Salvar como template',[['name','Nome do template']],{name:b.w?.title||'Meu bloco'},v=>{W().templates.push({id:uid(),name:v.name||'Bloco',kind:'block',data:clone(b)});commit();toast('Template salvo');})],
  ]);
}
/* arrastar e soltar (mouse e toque). Soltar nas bordas laterais cria colunas */
function startDrag(e,id,el){
  if(e.button>0)return;e.preventDefault();
  const h0=e.currentTarget,x0=e.clientX,y0=e.clientY;let moved=false,drop=null,line=null;
  const sc=$('.scroll');
  const move=ev=>{
    if(!moved&&Math.hypot(ev.clientX-x0,ev.clientY-y0)<6)return;
    if(!moved){moved=true;el.classList.add('drag');line=h('div',{class:'dropline'});document.body.append(line);}
    const r0=sc.getBoundingClientRect();if(ev.clientY<r0.top+60)sc.scrollTop-=14;else if(ev.clientY>r0.bottom-60)sc.scrollTop+=14;
    const t=document.elementFromPoint(ev.clientX,ev.clientY)?.closest('.page .blk');drop=null;line.hidden=true;
    if(!t||t===el||el.contains(t))return;
    const r=t.getBoundingClientRect(),fx=(ev.clientX-r.left)/r.width,f=find(t.dataset.id);
    const wide=sc.clientWidth>620&&f.b.type!=='columns'&&find(id).b.type!=='columns';
    const side=wide&&fx<.14?'left':wide&&fx>.86?'right':(ev.clientY<r.top+r.height/2?'top':'bottom');
    drop={id:t.dataset.id,side};line.hidden=false;
    const v=side==='left'||side==='right';
    Object.assign(line.style,v?{left:(side==='left'?r.left-3:r.right)+'px',top:r.top+'px',width:'4px',height:r.height+'px'}:{left:r.left+'px',top:(side==='top'?r.top-3:r.bottom-1)+'px',width:r.width+'px',height:'4px'});
  };
  const up=()=>{removeEventListener('pointermove',move);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);line?.remove();el.classList.remove('drag');
    if(!moved)return blockMenu(h0,id);if(drop)dropBlock(id,drop.id,drop.side);};
  addEventListener('pointermove',move);addEventListener('pointerup',up);addEventListener('pointercancel',up);
}
function dropBlock(id,target,side){
  const a=find(id);if(!a||id===target||find(target,a.b.blocks||[]))return;
  a.list.splice(a.i,1);const t=find(target);if(!t){a.list.splice(a.i,0,a.b);return;}
  if(side==='top'||side==='bottom')t.list.splice(t.i+(side==='bottom'?1:0),0,a.b);
  else if(t.parent?.type==='columns'){const cols=t.parent.cols,ci=cols.findIndex(c=>c.blocks===t.list);cols.splice(ci+(side==='right'?1:0),0,{w:1,blocks:[a.b]});}
  else{const pair=[{w:1,blocks:[t.b]},{w:1,blocks:[a.b]}];if(side==='left')pair.reverse();t.list.splice(t.i,1,B('columns',{cols:pair}));}
  changed();
}
/* barra de formatação sobre o texto selecionado */
function fmtBar(){
  $('.fmt')?.remove();const sel=getSelection();if(!sel.rangeCount||sel.isCollapsed)return;
  const host=sel.anchorNode.parentElement?.closest('.page [contenteditable]');if(!host)return;
  const r=sel.getRangeAt(0).getBoundingClientRect();
  const run=(cmd,val)=>{document.execCommand('styleWithCSS',false,cmd==='foreColor'||cmd==='hiliteColor');document.execCommand(cmd,false,val);host.dispatchEvent(new Event('input'));};
  const b=(l,fn,title)=>h('button',{type:'button',title,'aria-label':title,onpointerdown:e=>{e.preventDefault();fn();}},l);
  const bar=h('div',{class:'fmt'},b(h('b',{},'N'),()=>run('bold'),'Negrito'),b(h('i',{},'I'),()=>run('italic'),'Itálico'),b(h('u',{},'S'),()=>run('underline'),'Sublinhado'),b(h('s',{},'T'),()=>run('strikeThrough'),'Tachado'),
    ['#d6336c','#7048e8','#1c7ed6','#2b8a3e','#e8590c'].map(c=>b(h('span',{style:`color:${c};font-weight:700`},'A'),()=>run('foreColor',c),'Cor do texto')),
    ['#fff3a3','#ffd6e7','#d0ebff'].map(c=>b(h('span',{style:`background:${c};color:#222;padding:0 4px;border-radius:3px`},'a'),()=>run('hiliteColor',c),'Destacar')),
    b('🔗',()=>{const range=sel.getRangeAt(0).cloneRange();pickPage('Link do trecho para a página',id=>{host.focus();getSelection().removeAllRanges();getSelection().addRange(range);run('createLink','#p-'+id);});},'Link para página'),
    b('⌫',()=>run('removeFormat'),'Limpar formatação'));
  document.body.append(bar);bar.style.left=Math.max(6,Math.min(r.left,innerWidth-bar.offsetWidth-6))+'px';
  bar.style.top=(matchMedia('(pointer:coarse)').matches||r.top<60?r.bottom+10:r.top-bar.offsetHeight-8)+'px';
}
document.addEventListener('selectionchange',()=>{clearTimeout(fmtBar.t);fmtBar.t=setTimeout(fmtBar,200);});
