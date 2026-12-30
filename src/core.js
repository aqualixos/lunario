/* core: utilidades, armazenamento, mídia, histórico, temas, diálogos */
const $=(s,r=document)=>r.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,10);
const clone=o=>JSON.parse(JSON.stringify(o));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function h(tag,props,...kids){
  const e=document.createElement(tag);
  for(const k in props||{}){const v=props[k];if(v==null||v===false)continue;
    if(k==='class')e.className=v;else if(k==='style')e.style.cssText=v;else if(k==='html')e.innerHTML=v;
    else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k in e&&k!=='list')e[k]=v;else e.setAttribute(k,v);}
  for(const c of kids.flat(3))if(c!=null&&c!==false)e.append(c.nodeType?c:document.createTextNode(c));
  return e;
}
const btn=(label,onclick,cls,title)=>h('button',{type:'button',class:cls,onclick,title,'aria-label':title},label);

/* sanitização: textos podem vir de arquivos importados */
const OKTAG=new Set(['B','STRONG','I','EM','U','S','STRIKE','BR','SPAN','FONT','A','DIV','MARK','CODE','SUB','SUP']);
function clean(html){
  const d=new DOMParser().parseFromString(String(html??''),'text/html');
  const walk=n=>{for(const c of [...n.children]){walk(c);
    if(/^(SCRIPT|STYLE|IFRAME|OBJECT)$/.test(c.tagName)){c.remove();continue;}
    if(!OKTAG.has(c.tagName)){c.replaceWith(...c.childNodes);continue;}
    for(const a of [...c.attributes]){const k=a.name;
      if(k==='style'){if(/url|expression|position/i.test(a.value))c.removeAttribute(k);}
      else if(k==='color'&&c.tagName==='FONT'){}
      else if(k==='href'&&/^(https?:\/\/|#p-)/i.test(a.value)){}
      else c.removeAttribute(k);}
  }};
  walk(d.body);return d.body.innerHTML;
}
const plain=html=>new DOMParser().parseFromString(html||'','text/html').body.textContent||'';

/* IndexedDB */
let idb=null,storageOk=true;
function openDB(){return new Promise(res=>{try{const r=indexedDB.open('lunario',1);
  r.onupgradeneeded=()=>{r.result.createObjectStore('kv');r.result.createObjectStore('media');};
  r.onsuccess=()=>res(r.result);r.onerror=()=>res(null);r.onblocked=()=>res(null);}catch(e){res(null)}});}
function idbDo(store,mode,fn){return new Promise((res,rej)=>{if(!idb)return rej(new Error('sem armazenamento'));
  const tx=idb.transaction(store,mode),rq=fn(tx.objectStore(store));tx.oncomplete=()=>res(rq&&rq.result);tx.onerror=tx.onabort=()=>rej(tx.error);});}

/* mídia: guardada separada do estado; referência "m:id" */
const MEDIA={};
const src=ref=>{if(!ref)return'';if(ref.startsWith('m:'))return MEDIA[ref.slice(2)]?.url||'';
  if(ref.startsWith('art:'))return art(+ref.slice(4));return /^https?:/i.test(ref)?ref.replace(/["\\\n]/g,encodeURIComponent):/^(data:(image|video|audio|font)\/|blob:)/i.test(ref)?ref:'';};
const artCache={};
function art(n){ /* ilustrações de exemplo geradas */
  if(artCache[n])return artCache[n];
  const P=[['#b4cbe0','#2f3a4e','#fff'],['#f6cddd','#b5567e','#fff4f8'],['#d9d2f2','#5a4b8c','#fff'],['#cfe6d8','#2f6a55','#fbfff9'],['#f8e3b6','#9a6a1f','#fffaf0'],['#232038','#ff7ac6','#7df9ff']][n%6];
  const x=60+(n*47)%280,y=70+(n*71)%200;
  let s=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="${P[0]}"/><circle cx="${x}" cy="${y}" r="${55+n*13%60}" fill="${P[2]}"/><path d="M0 ${290-n*7%60}Q100 ${200+n*19%90} 200 ${290}T400 ${270-n*11%70}V400H0Z" fill="${P[1]}" opacity=".75"/><path d="M0 340Q120 ${290+n*5%40} 240 345T400 330V400H0Z" fill="${P[1]}"/>`;
  for(let i=0;i<7;i++){const a=(n*31+i*89)%380+10,b=(n*17+i*53)%170+15;s+=`<path d="M${a} ${b-9}l2.5 6.500 6.500 2.500-6.500 2.500-2.500 6.500-2.500-6.500-6.500-2.500 6.500-2.500z" fill="${P[2]}"/>`;}
  return artCache[n]='data:image/svg+xml,'+encodeURIComponent(s+'</svg>');
}
async function putMedia(blob){const id=uid()+uid();MEDIA[id]={blob,url:URL.createObjectURL(blob)};
  try{await idbDo('media','readwrite',s=>s.put(blob,id));}catch(e){toast('Não consegui salvar a imagem neste navegador');}return'm:'+id;}
async function shrink(file){ /* otimiza imagens; GIF e SVG passam direto */
  if(!/^image\/(jpeg|png|webp)/.test(file.type))return file;
  try{const bm=await createImageBitmap(file),k=Math.min(1,1600/Math.max(bm.width,bm.height));
    const c=h('canvas',{width:Math.round(bm.width*k),height:Math.round(bm.height*k)});c.getContext('2d').drawImage(bm,0,0,c.width,c.height);
    const out=await new Promise(r=>c.toBlob(r,'image/webp',.85));return out&&out.size<file.size?out:file;}catch(e){return file;}
}
function pickFiles(accept,multiple){return new Promise(res=>{const i=h('input',{type:'file',accept,multiple,style:'display:none'});
  i.onchange=()=>{res([...i.files]);i.remove();};i.oncancel=()=>{res([]);i.remove();};document.body.append(i);i.click();});}
async function upload(accept='image/*',multiple=false){const f=await pickFiles(accept,multiple);const out=[];for(const x of f)out.push(await putMedia(await shrink(x)));return out;}

/* estado, salvamento e desfazer */
let S=null,undoStack=[],redoStack=[],lastSnap='',saveT=null,snapT=null;
const W=()=>S.ws[S.current];
function save(){clearTimeout(saveT);saveT=setTimeout(flush,350);}
async function flush(){clearTimeout(saveT);try{await idbDo('kv','readwrite',s=>s.put(S,'state'));setStatus('Salvo');}catch(e){setStatus('Não salvo');if(storageOk){storageOk=false;toast('Este navegador não está salvando. Exporte um backup em Configurações.');}}}
function setStatus(t){const e=$('#status');if(e)e.textContent=t;}
function snap(){clearTimeout(snapT);snapT=null;const now=JSON.stringify(S);if(now!==lastSnap){undoStack.push(lastSnap);if(undoStack.length>60)undoStack.shift();redoStack=[];lastSnap=now;}}
/* commit: registra no histórico e salva. lazy = digitação */
function commit(lazy){setStatus('Salvando…');clearTimeout(snapT);if(lazy)snapT=setTimeout(snap,700);else snap();save();}
function undo(back=true){if(snapT)snap();const from=back?undoStack:redoStack,to=back?redoStack:undoStack;
  if(!from.length)return toast(back?'Nada para desfazer':'Nada para refazer');
  to.push(lastSnap);lastSnap=from.pop();S=JSON.parse(lastSnap);save();renderApp();}

/* temas */
const T=(name,c,o={})=>({name,bg:c[0],side:c[1],panel:c[2],card:c[3],ink:c[4],soft:c[5],line:c[6],accent:c[7],strong:c[8],onStrong:c[9],radius:16,bw:1,shadow:0,font:'Outfit',head:'Outfit',texture:'none',...o});
const THEMES={
 nuvem:T('Nuvem',['#f4f6f8','#b4cbe0','#eeeff1','#ffffff','#2f3a4e','#667089','#3c4a66','#b4cbe0','#2f3a4e','#ffffff']),
 minimal:T('Minimalista',['#ffffff','#f4f4f2','#fafafa','#ffffff','#222222','#707070','#d9d9d6','#ececea','#222222','#ffffff'],{radius:8,font:'Inter',head:'Inter'}),
 coquette:T('Coquette',['#fffafb','#f7d3df','#fff0f4','#ffffff','#5b3442','#9a6677','#e3a9bc','#fbe0e8','#d64f8c','#ffffff'],{radius:20,shadow:8,font:'Nunito',head:'Dancing Script',texture:'poa'}),
 jirai:T('Jirai Kei',['#1c1519','#2b1c24','#261a21','#31202a','#f7dce6','#c495a8','#8d4a64','#5d2b41','#f08cae','#1c1519'],{radius:6,font:'Zen Kaku Gothic New',head:'Zen Kaku Gothic New',texture:'xadrez'}),
 y2k:T('Y2K',['#eef3ff','#c9b8ff','#e4ecff','#fdfcff','#2c2470','#6259a8','#5b4bd6','#ffc4ee','#5b4bd6','#ffffff'],{radius:24,bw:2,shadow:10,font:'Quicksand',head:'Orbitron',texture:'grade'}),
 academia:T('Dark Academia',['#231d17','#3a2d21','#2c241c','#33291f','#ead9bd','#b39f7f','#7a6346','#5a452f','#c9a466','#231d17'],{radius:4,font:'EB Garamond',head:'Cormorant Garamond',texture:'papel'}),
 softgirl:T('Soft Girl',['#fff8f0','#ffd9c7','#fff0e6','#ffffff','#5c4038','#9b776c','#e8b4a0','#ffe3b8','#e8798a','#ffffff'],{radius:26,shadow:10,font:'Nunito',head:'Fredoka'}),
 cyber:T('Cyberpunk',['#0d0b18','#17132b','#141026','#1b1633','#e8f6ff','#9d96c9','#ff3d9a','#35215c','#2ee6e6','#0d0b18'],{radius:2,shadow:14,font:'Rajdhani',head:'Orbitron',texture:'grade'}),
 pastel:T('Pastel',['#fbf9ff','#d9d2f2','#f4f1fc','#ffffff','#453c66','#7c74a0','#b3a8de','#cfe9df','#7566b3','#ffffff'],{radius:18,font:'Quicksand',head:'Quicksand'}),
 dark:T('Escuro',['#17191f','#232936','#1e212a','#252a35','#e7eaf2','#9aa3b8','#454f66','#38445c','#b4cbe0','#17191f']),
 light:T('Claro',['#ffffff','#e9edf2','#f6f7f9','#ffffff','#1f2430','#646c7d','#c5ccd8','#dde6f2','#2f3a4e','#ffffff']),
};
const FONTS=['Outfit','Inter','Nunito','Quicksand','Fredoka','Dancing Script','Great Vibes','Playfair Display','Cormorant Garamond','EB Garamond','Zen Kaku Gothic New','Orbitron','Rajdhani','Press Start 2P','Caveat','Courier Prime'];
const TEXTURES={none:'none',poa:'radial-gradient(rgba(214,79,140,.16) 2px,transparent 2.5px) 0 0/22px 22px',grade:'linear-gradient(rgba(120,110,220,.12) 1px,transparent 1px) 0 0/26px 26px,linear-gradient(90deg,rgba(120,110,220,.12) 1px,transparent 1px) 0 0/26px 26px',xadrez:'repeating-conic-gradient(rgba(240,140,174,.09) 0 25%,transparent 0 50%) 0 0/36px 36px',papel:'repeating-linear-gradient(0deg,rgba(255,240,200,.035) 0 1px,transparent 1px 5px)',linhas:'repeating-linear-gradient(transparent 0 27px,rgba(100,120,170,.18) 27px 28px)'};
function themeOf(t){const b=THEMES[t?.preset]||THEMES.nuvem;return{...b,...(t?.custom||{})};}
function applyTheme(el,t){const c=themeOf(t),v=(k,x)=>el.style.setProperty(k,x);
  for(const k of ['bg','side','panel','card','ink','soft','line','accent','strong'])v('--'+k,c[k]);
  v('--on-strong',c.onStrong);v('--radius',c.radius+'px');v('--bw',c.bw+'px');v('--shadow',c.shadow?`0 ${c.shadow/2}px ${c.shadow*2}px rgba(20,10,40,.16)`:'none');
  v('--font',`'${c.font}',system-ui,sans-serif`);v('--head',`'${c.head}',system-ui,sans-serif`);
  v('--tex',TEXTURES[c.texture]||'none');v('--bgimg',c.bgImage&&src(c.bgImage)?`url("${src(c.bgImage)}")`:'none');
  v('--gap',(c.spacing??6)+'px');
  if(c.opacity<100)for(const k of ['card','panel','bg'])v('--'+k,`color-mix(in srgb,${c[k]} ${c.opacity}%,transparent)`);
  el.style.cursor=c.cursor?`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'><text y='22' font-size='22'>${esc(c.cursor)}</text></svg>`)}") 4 4, auto`:'';
}
async function loadFonts(){for(const f of S.fonts||[]){try{const face=new FontFace(f.name,await MEDIA[f.ref.slice(2)].blob.arrayBuffer());document.fonts.add(await face.load());if(!FONTS.includes(f.name))FONTS.push(f.name);}catch(e){}}}

/* interface: menus, avisos e formulários */
let toastT;
function toast(msg){$('.toast')?.remove();const t=h('div',{class:'toast',role:'status'},msg);($('dialog[open]')||document.body).append(t);clearTimeout(toastT);toastT=setTimeout(()=>t.remove(),3200);}
function closeMenu(){$('.menu')?.remove();}
/* items: [rótulo, ação] | string (cabeçalho) */
function menu(anchor,items){closeMenu();const m=h('div',{class:'menu'});
  for(const it of items.filter(Boolean))m.append(typeof it==='string'?h('div',{class:'h'},it):btn(it[0],e=>{e.stopPropagation();closeMenu();it[1]();}));
  document.body.append(m);const r=anchor.getBoundingClientRect();
  m.style.left=Math.max(8,Math.min(r.left,innerWidth-m.offsetWidth-8))+'px';
  m.style.top=(r.bottom+m.offsetHeight+8>innerHeight?Math.max(8,innerHeight-m.offsetHeight-8):r.bottom+4)+'px';}
addEventListener('pointerdown',e=>{if(!e.target.closest('.menu'))closeMenu();},true);
function modal(title,body,actions){const d=h('dialog',{},h('div',{class:'in'},h('div',{class:'row'},h('h3',{class:'grow'},title),btn('✕',()=>d.close(),'ico','Fechar')),body,actions&&h('div',{class:'row wrap'},actions)));
  d.addEventListener('close',()=>d.remove());($('.app')||document.body).append(d);d.showModal();return d;}
const ask=(title,onOk,label='Excluir')=>{const d=modal(title,null,[btn('Cancelar',()=>d.close()),btn(label,()=>{d.close();onOk();},'pri')]);};
/* fields: [chave, rótulo, tipo, opções]. tipos: text number textarea select check color image images media date datetime-local time */
function form(title,fields,values,onSave,extra){
  const v={...values},body=h('div',{class:'in',style:'padding:0'});
  for(const [k,label,type='text',opts] of fields){
    let el;
    if(type==='textarea')el=h('textarea',{value:v[k]??'',oninput:e=>v[k]=e.target.value});
    else if(type==='select'){el=h('select',{onchange:e=>v[k]=e.target.value},opts.map(o=>{const [val,l]=Array.isArray(o)?o:[o,o];return h('option',{value:val},l);}));el.value=v[k]??el.options[0]?.value??'';v[k]=el.value;}
    else if(type==='check')el=h('input',{type:'checkbox',checked:!!v[k],onchange:e=>v[k]=e.target.checked});
    else if(type==='color'){const i=h('input',{type:'color',value:v[k]||opts||'#888888',oninput:e=>v[k]=e.target.value});el=h('span',{class:'row'},i,btn('Padrão',()=>{v[k]='';toast('Cor padrão');}));}
    else if(type==='image'||type==='media'||type==='images'){
      const many=type==='images';const prev=h('div',{class:'row wrap'});
      const draw=()=>{prev.textContent='';const list=many?(v[k]||[]):(v[k]?[v[k]]:[]);
        list.forEach((r,i)=>prev.append(h('span',{},isVid(r)?h('video',{src:src(r),style:'height:52px'}):h('img',{src:src(r),style:'height:52px;border-radius:8px',alt:''}),btn('✕',()=>{if(many)v[k]=list.filter((_,j)=>j!==i);else v[k]='';draw();},'ico','Remover'))));};
      const add=refs=>{if(!refs.length)return;v[k]=many?[...(v[k]||[]),...refs]:refs[0];draw();};
      const url=h('input',{placeholder:'ou cole um link https://',class:'grow'});
      el=h('div',{class:'in',style:'padding:0'},prev,h('div',{class:'row wrap'},btn('Enviar arquivo',async()=>add(await upload(type==='media'?opts||'image/*,video/*':'image/*',many))),url,btn('Usar link',()=>{const u=url.value.trim();url.value='';if(!/^https:/i.test(u))return toast('Use um link que comece com https://');if(type==='media')return add([u]);const t=new Image();t.onload=()=>add([u]);t.onerror=()=>toast('Não consegui abrir este link aqui. Salve a imagem e use “Enviar arquivo”.');t.src=u;})));draw();
    } else el=h('input',{type,value:v[k]??'',oninput:e=>v[k]=e.target.value});
    body.append(type==='check'?h('label',{class:'chk'},el,label):h(type==='image'||type==='images'||type==='media'||type==='color'?'div':'label',{style:'display:flex;flex-direction:column;gap:4px;font-size:13px'},label,el));
  }
  const d=modal(title,body,[btn('Salvar',()=>{d.close();onSave(v);},'pri'),...(extra?extra(()=>d.close(),v):[])]);
  return d;
}
const isVid=r=>r&&(r.startsWith('m:')?/^video/.test(MEDIA[r.slice(2)]?.blob.type):/\.(mp4|webm|mov)(\?|$)|^data:video/i.test(r));
function lightbox(url){const d=h('div',{class:'lightbox',onclick:()=>d.remove()},h('img',{src:url,alt:'Imagem ampliada'}));($('.app')||document.body).append(d);}

/* arquivos: exportar (com mídia embutida) e importar */
let downloads=null;
window.claude?.use?.('downloads').then(x=>downloads=x).catch(()=>{});
const blobURL=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b);});
async function pack(kind,data){const media={};for(const m of JSON.stringify(data).matchAll(/"m:([a-z0-9]+)"/g))if(MEDIA[m[1]])media[m[1]]=await blobURL(MEDIA[m[1]].blob);
  return JSON.stringify({app:'lunario',v:1,kind,data,media});}
async function exportFile(kind,data,name){
  const text=await pack(kind,data),filename=(name||kind).replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,60)+'.lunario.json'||'lunario.json';
  try{if(downloads){await downloads.save({filename,data:text});return;}}catch(e){if(e.code==='declined')return;}
  if(!window.claude){h('a',{href:URL.createObjectURL(new Blob([text],{type:'application/json'})),download:filename}).click();return;}
  const ta=h('textarea',{readOnly:true,value:text});modal('Copie o conteúdo e guarde num arquivo .json',ta,[btn('Copiar',()=>navigator.clipboard.writeText(text).then(()=>toast('Copiado'),()=>ta.select()),'pri')]);
}
async function unpack(text){const o=JSON.parse(text);if(o.app!=='lunario'||!o.data)throw new Error('formato');
  for(const [id,url] of Object.entries(o.media||{})){if(MEDIA[id]||!/^[a-z0-9]+$/.test(id)||!/^data:/.test(url))continue;
    const [head,body]=url.split(',');const bytes=Uint8Array.from(atob(body),c=>c.charCodeAt(0));const blob=new Blob([bytes],{type:head.slice(5).split(';')[0]});
    MEDIA[id]={blob,url:URL.createObjectURL(blob)};try{await idbDo('media','readwrite',s=>s.put(blob,id));}catch(e){}}
  return o;}
