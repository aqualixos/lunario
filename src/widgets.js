/* widgets: cada um tem {name,icon,init(),render(corpo,widget,up,redraw), fields} */
const today=()=>{const d=new Date();return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10);};
const fmtDate=s=>s?s.slice(0,10).split('-').reverse().join('/'):'';
const TICKS=new Set();
setInterval(()=>{for(const t of TICKS){if(!t.el.isConnected){TICKS.delete(t);continue;}t.fn();}},1000);
const tick=(el,fn)=>{fn();TICKS.add({el,fn});};
const pad=n=>String(Math.floor(n)).padStart(2,'0');
const hms=s=>`${pad(s/3600)}:${pad(s/60%60)}:${pad(s%60)}`;

/* motor genérico de listas: diário, agenda, personagens etc. */
function listW(name,icon,fields,sample,opt={}){return{name,icon,init:()=>({items:clone(sample)}),
  render(el,w,up){const d=w.data;
    const edit=(it,i)=>form(i<0?'Novo item':'Editar',fields,it,v=>{if(i<0)d.items[opt.newest?'unshift':'push'](v);else d.items[i]=v;up();},close=>i<0?[]:[btn('Excluir',()=>{close();d.items.splice(i,1);up();})]);
    const box=h('div',{class:w.layout==='cartoes'?'lib':'items'});
    d.items.forEach((it,i)=>{const first=fields.find(f=>f[2]!=='image'&&f[2]!=='check')[0];const chk=fields.find(f=>f[2]==='check');
      box.append(h('div',{class:w.layout==='cartoes'?'card':''},
        chk&&h('input',{type:'checkbox',checked:!!it[chk[0]],'aria-label':'Concluir',onchange:e=>{it[chk[0]]=e.target.checked;up();}}),
        it.img&&h('img',{class:'thumb',src:src(it.img),alt:''}),
        h('div',{class:'grow'},h('b',{style:chk&&it[chk[0]]?'text-decoration:line-through':''},fields.find(f=>f[0]===first)[2]==='date'?fmtDate(it[first]):it[first]||'—'),
          fields.filter(f=>f[0]!==first&&!['image','check'].includes(f[2])&&it[f[0]]&&!w.hide?.includes(f[0])).map(f=>h('div',{class:'muted',style:'white-space:pre-wrap'},f[2]==='date'?fmtDate(it[f[0]]):it[f[0]]))),
        btn('✎',()=>edit(it,i),'ico','Editar item')));});
    el.append(box,h('div',{class:'mini'},btn('+ adicionar',()=>edit(opt.newest?{date:today()}:{},-1))));
  }};}

function imagesW(name,icon,mode,seed){return{name,icon,init:()=>({items:seed.map(n=>'art:'+n),caption:''}),
  render(el,w,up){const d=w.data;let i=0;
    const edit=()=>form(name,[['items',mode==='gif'?'GIFs':'Imagens','images'],['caption','Legenda'],...(mode==='slide'?[['seconds','Segundos por imagem','number']]:[])],d,v=>{Object.assign(d,v);up();});
    const list=d.items||[];
    if(mode==='grid'||mode==='gif')el.append(h('div',{class:'gal'},list.map(r=>h('img',{src:src(r),alt:'',loading:'lazy',onclick:()=>lightbox(src(r))}))));
    else if(mode==='carousel')el.append(h('div',{class:'strip'},list.map(r=>h('img',{src:src(r),alt:'',loading:'lazy'}))));
    else if(list.length){const img=h('img',{src:src(list[0]),alt:d.caption||''});el.append(h('div',{class:'slide'},img));
      if(mode==='slide'){let n=0;tick(el,()=>{if(++n>=(+d.seconds||4)){n=0;img.src=src(list[i=(i+1)%list.length]);}});}}
    if(d.caption)el.append(h('p',{style:'margin:8px 0 0'},d.caption));
    el.append(h('div',{class:'mini'},btn('Editar imagens',edit)));
  }};}

const WIDGETS={
 calendar:{name:'Calendário',icon:'📅',init:()=>({month:today().slice(0,7),sel:today(),events:{}}),
  render(el,w,up,redraw){const d=w.data,[y,m]=d.month.split('-').map(Number);
    const go=k=>{d.month=new Date(Date.UTC(y,m-1+k,1)).toISOString().slice(0,7);redraw();commit();};
    const grid=h('div',{class:'cal'},['dom','seg','ter','qua','qui','sex','sáb'].map(x=>h('span',{class:'muted'},x)),Array.from({length:new Date(y,m-1,1).getDay()},()=>h('span')));
    for(let i=1;i<=new Date(y,m,0).getDate();i++){const k=`${d.month}-${pad(i)}`;grid.append(btn(i,()=>{d.sel=k;redraw();},[k===today()?'today':k===d.sel?'sel':'',d.events[k]?.length?'has':''].join(' ')));}
    el.append(h('div',{class:'row'},btn('‹',()=>go(-1),'ico','Mês anterior'),h('b',{class:'grow',style:'text-align:center'},new Date(y,m-1,1).toLocaleDateString('pt-BR',{month:'long',year:'numeric'}).replace(/^./,c=>c.toUpperCase())),btn('›',()=>go(1),'ico','Próximo mês')),grid,
      h('div',{class:'items'},(d.events[d.sel]||[]).map((t,i)=>h('div',{},h('span',{class:'grow'},t),btn('✕',()=>{d.events[d.sel].splice(i,1);up();},'ico','Excluir')))),
      h('div',{class:'mini'},btn('+ evento em '+fmtDate(d.sel),()=>form('Novo evento',[['t','Descrição']],{},v=>{if(v.t){(d.events[d.sel]=d.events[d.sel]||[]).push(v.t);up();}}))));
  }},
 worldclock:{name:'Fusos horários',icon:'🌍',init:()=>({zones:'São Paulo=America/Sao_Paulo\nTóquio=Asia/Tokyo\nSeul=Asia/Seoul\nLondres=Europe/London'}),fields:[['zones','Um por linha: Nome=Continente/Cidade','textarea']],
  render(el,w){const rows=w.data.zones.split('\n').filter(Boolean).map(l=>{const [n,z]=l.split('=');const t=h('b');el.append(h('div',{class:'row'},h('span',{class:'grow'},n),t));return[t,(z||n).trim()];});
    tick(el,()=>rows.forEach(([t,z])=>{try{t.textContent=new Date().toLocaleTimeString('pt-BR',{timeZone:z,hour:'2-digit',minute:'2-digit'});}catch(e){t.textContent='fuso inválido';}}));}},
 countdown:{name:'Contagem regressiva',icon:'⏳',init:()=>({label:'Noite do shift',date:new Date(Date.now()+12*864e5).toISOString().slice(0,10)+'T22:00'}),fields:[['label','Para quê'],['date','Data e hora','datetime-local']],
  render(el,w){const o=h('div',{class:'big'});el.append(h('div',{class:'strong',style:'text-align:center'},o,h('div',{},w.data.label)));
    tick(el,()=>{let s=Math.max(0,(new Date(w.data.date)-Date.now())/1000);o.textContent=s?`${Math.floor(s/86400)}d ${hms(s%86400)}`:'Chegou ✦';});}},
 stopwatch:{name:'Cronômetro',icon:'⏱',init:()=>({acc:0,start:0}),
  render(el,w,up){const d=w.data,o=h('div',{class:'big',style:'text-align:center'});el.append(o,h('div',{class:'row center'},btn(d.start?'Pausar':'Iniciar',()=>{if(d.start){d.acc+=Date.now()-d.start;d.start=0;}else d.start=Date.now();up();},'pri'),btn('Zerar',()=>{d.acc=0;d.start=0;up();})));
    tick(el,()=>o.textContent=hms((d.acc+(d.start?Date.now()-d.start:0))/1000));}},
 pomodoro:{name:'Pomodoro',icon:'🍅',init:()=>({focus:25,rest:5,mode:'focus',left:1500,end:0,rounds:0}),fields:[['focus','Foco (min)','number'],['rest','Pausa (min)','number']],
  render(el,w,up){const d=w.data,o=h('div',{class:'big',style:'text-align:center'});
    el.append(h('div',{style:'text-align:center'},d.mode==='focus'?'Foco':'Pausa'),o,h('div',{class:'row center'},btn(d.end?'Pausar':'Iniciar',()=>{if(d.end){d.left=(d.end-Date.now())/1000;d.end=0;}else d.end=Date.now()+d.left*1000;up();},'pri'),btn('Reiniciar',()=>{d.end=0;d.mode='focus';d.left=d.focus*60;up();})),h('div',{class:'muted',style:'text-align:center'},d.rounds+' ciclos concluídos'));
    tick(el,()=>{const s=d.end?(d.end-Date.now())/1000:d.left;if(d.end&&s<=0){if(d.mode==='focus')d.rounds++;d.mode=d.mode==='focus'?'rest':'focus';d.left=d[d.mode]*60;d.end=0;toast('Pomodoro: hora de '+(d.mode==='focus'?'focar':'descansar'));up();return;}o.textContent=`${pad(Math.ceil(s)/60)}:${pad(Math.ceil(s)%60)}`;});}},
 todo:listW('Lista de tarefas','✅',[['t','Tarefa'],['done','Feita','check']],[{t:'Revisar meu script',done:true},{t:'Ouvir afirmações antes de dormir'}]),
 habit:{name:'Habit tracker',icon:'🌱',init:()=>({habits:'Meditar\nAfirmações\nDiário',done:{}}),fields:[['habits','Um hábito por linha','textarea']],
  render(el,w,up){const d=w.data,days=[...Array(7)].map((_,i)=>{const x=new Date();x.setDate(x.getDate()-6+i);return x;});
    const g=h('div',{class:'cal',style:'grid-template-columns:minmax(80px,2fr) repeat(7,minmax(0,1fr))'},h('span'),days.map(x=>h('span',{class:'muted'},x.getDate())));
    d.habits.split('\n').filter(Boolean).forEach(n=>{g.append(h('span',{style:'text-align:left'},n));days.forEach(x=>{const k=n+'|'+x.toDateString();g.append(h('input',{type:'checkbox',checked:!!d.done[k],style:'justify-self:center','aria-label':`${n} dia ${x.getDate()}`,onchange:e=>{d.done[k]=e.target.checked;commit();}}));});});el.append(g);}},
 weekplan:{name:'Planejador semanal',icon:'🗓',init:()=>({seg:'Visualização',qua:'Escrever script',sex:'Método Raven'}),
  render(el,w){for(const k of ['seg','ter','qua','qui','sex','sáb','dom'])el.append(h('div',{class:'row',style:'align-items:flex-start;margin-bottom:5px'},h('b',{style:'width:36px'},k),h('textarea',{class:'grow',rows:1,value:w.data[k]||'','aria-label':k,oninput:e=>{w.data[k]=e.target.value;commit(true);}})));}},
 journal:listW('Diário','📔',[['date','Data','date'],['t','Como foi','textarea']],[{date:'2026-12-28',t:'Escrevi a rotina da manhã na minha DR.'}],{newest:true}),
 agenda:listW('Agenda de eventos','📌',[['t','Evento'],['date','Data','date'],['where','Local']],[{t:'Primeiro dia de aula',date:'2027-02-01',where:'Campus da DR'}]),
 progress:{name:'Barra de progresso',icon:'📊',init:()=>({label:'Progresso',value:45}),fields:[['label','Nome'],['value','Porcentagem (0 a 100)','number']],
  render(el,w){const v=Math.max(0,Math.min(100,+w.data.value||0));el.append(w.layout==='anel'?h('div',{style:'text-align:center'},h('div',{class:'ring',style:'--v:'+v},v+'%'),w.data.label):h('div',{},h('div',{class:'row'},h('span',{class:'grow'},w.data.label),h('b',{},v+'%')),h('div',{class:'prog'},h('i',{style:`width:${v}%`}))));}},
 scriptprog:{name:'Progresso do script',icon:'📝',init:()=>({items:[{t:'Aparência',done:true},{t:'Personalidade',done:true},{t:'Relações'},{t:'Safe word'}]}),
  render(el,w,up){const d=w.data,v=Math.round(d.items.filter(x=>x.done).length/(d.items.length||1)*100);el.append(h('div',{class:'ring',style:'--v:'+v},v+'%'));WIDGETS.todo.render(el,w,up);}},
 counter:{name:'Contador',icon:'🔢',init:()=>({label:'Noites tentando',n:3}),fields:[['label','Nome'],['n','Valor','number']],
  render(el,w,up){const d=w.data,add=k=>{d.n=+d.n+k;up();};el.append(h('div',{class:'big',style:'text-align:center'},d.n),h('div',{style:'text-align:center'},d.label),h('div',{class:'row center'},btn('−',()=>add(-1),'','Diminuir'),btn('+',()=>add(1),'pri','Aumentar')));}},
 status:{name:'Status',icon:'🟢',init:()=>({emoji:'🌙',t:'Visualizando minha DR'}),fields:[['emoji','Emoji'],['t','Status']],render(el,w){el.append(h('div',{class:'row'},h('span',{style:'font-size:30px'},w.data.emoji),h('b',{},w.data.t)));}},
 moodboard:{name:'Moodboard',icon:'🎀',init:()=>({sel:0,auto:false,cols:[{name:'Minha DR',items:['art:1','art:7','art:13','art:19','art:25','art:31']},{name:'Meu quarto',items:['art:2','art:8','art:14']}]}),
  render(el,w,up,redraw){const d=w.data,c=d.cols[d.sel]||d.cols[0];
    const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
    const view=d.auto&&c?shuffle([...c.items]):c?.items||[];
    const zoom=i=>{let k=i;const img=h('img',{src:src(view[k]),alt:'',style:'max-height:78vh'});const go=s=>{k=(k+s+view.length)%view.length;img.src=src(view[k]);};
      const box=h('div',{class:'lightbox',tabIndex:0,onkeydown:e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);if(e.key==='Escape')box.remove();}},h('div',{style:'text-align:center'},img,h('div',{class:'row center',style:'margin-top:10px'},btn('‹',()=>go(-1),'','Anterior'),btn('Fechar',()=>box.remove()),btn('›',()=>go(1),'','Próxima'))));$('.app').append(box);box.focus();};
    const editCol=(col,isNew)=>form(isNew?'Nova coleção':'Editar coleção',[['name','Nome'],['items','Imagens','images']],col,v=>{if(isNew){d.cols.push(v);d.sel=d.cols.length-1;}else d.cols[d.sel]=v;up();});
    el.append(h('div',{class:'row wrap',style:'margin-bottom:8px;justify-content:inherit'},d.cols.map((x,i)=>btn(x.name,()=>{d.sel=i;up();},x===c?'pri':'')),btn('+',()=>editCol({name:'Nova coleção',items:[]},true),'','Nova coleção')));
    if(c)el.append(h('div',{class:'mood '+(w.layout||'grade')},view.map((r,i)=>h('img',{src:src(r),alt:'',loading:'lazy',onclick:()=>zoom(i)}))),
      h('div',{class:'mini'},btn('🔀 Embaralhar',()=>{shuffle(c.items);up();}),btn(d.auto?'Embaralhar ao abrir: sim':'Embaralhar ao abrir: não',()=>{d.auto=!d.auto;up();}),btn('Editar coleção',()=>editCol(c)),btn('Excluir coleção',()=>ask(`Excluir “${c.name}”?`,()=>{d.cols.splice(d.sel,1);d.sel=0;up();}))));
  }},
 gallery:imagesW('Galeria','🖼','grid',[3,9,15,21]),
 carousel:imagesW('Carrossel','🎞','carousel',[4,10,16]),
 slideshow:imagesW('Slideshow','📽','slide',[5,11,17]),
 gifs:imagesW('Coleção de GIFs','✨','gif',[]),
 photo:imagesW('Imagem com legenda','🏷','one',[22]),
 music:{name:'Player de música',icon:'🎧',init:()=>({title:'Lofi da minha DR',artist:'Artista fictício',cover:'art:2',audio:''}),fields:[['title','Música'],['artist','Artista'],['cover','Capa','image'],['audio','Arquivo de áudio','media','audio/*']],
  render(el,w){const d=w.data,a=d.audio&&h('audio',{src:src(d.audio),preload:'none'});const b=btn('▶',()=>{if(!a)return toast('Envie um áudio nas configurações do widget');a.paused?a.play():a.pause();},'pri','Tocar ou pausar');
    const row=h('div',{class:'row'},h('div',{class:'vinyl'},h('img',{src:src(d.cover),alt:''})),h('div',{class:'grow'},h('b',{},d.title),h('div',{class:'muted'},d.artist),b));
    if(a){const bar=h('i',{style:'width:0'});a.onplay=()=>{row.classList.add('playing');b.textContent='❚❚';};a.onpause=()=>{row.classList.remove('playing');b.textContent='▶';};a.ontimeupdate=()=>bar.style.width=(a.currentTime/a.duration*100||0)+'%';el.append(row,h('div',{class:'prog',style:'margin-top:8px'},bar),a);}else el.append(row);}},
 clock:{name:'Relógio decorativo',icon:'🕰',init:()=>({label:'agora na minha DR'}),fields:[['label','Legenda']],
  render(el,w){if(w.layout==='digital'){const o=h('div',{class:'big',style:'text-align:center'});el.append(o);tick(el,()=>o.textContent=new Date().toLocaleTimeString('pt-BR'));}
    else{const hands=[[34,4],[48,3],[54,1]].map(([l,wd])=>h('i',{style:`height:${l}px;width:${wd}px;left:calc(50% - ${wd/2}px)`}));el.append(h('div',{class:'analog'},hands));tick(el,()=>{const d=new Date(),s=d.getSeconds(),m=d.getMinutes();[(d.getHours()%12+m/60)*30,m*6,s*6].forEach((a,i)=>hands[i].style.transform=`rotate(${a}deg)`);});}
    el.append(h('div',{style:'text-align:center;margin-top:6px'},w.data.label));}},
 card:{name:'Card personalizado',icon:'💌',init:()=>({img:'art:13',title:'Meu cantinho',text:'Escreva o que quiser aqui.'}),fields:[['img','Imagem','image'],['title','Título'],['text','Texto','textarea']],
  render(el,w){const d=w.data,side=w.layout==='lado';el.append(h('div',{class:side?'row':''},d.img&&h('img',{src:src(d.img),alt:'',style:side?'width:38%;border-radius:12px':'width:100%;max-height:220px;object-fit:cover;border-radius:12px'}),h('div',{class:'grow'},h('h3',{style:'margin:8px 0 4px'},d.title),h('div',{style:'white-space:pre-wrap'},d.text))));}},
 quotes:{name:'Painel de frases',icon:'💬',init:()=>({list:'Eu já vivo na minha realidade desejada.\nMinha mente conhece o caminho.\nÉ seguro e fácil para mim.'}),fields:[['list','Uma frase por linha','textarea']],
  render(el,w){const l=w.data.list.split('\n').filter(Boolean);let i=Math.random()*l.length|0;const p=h('div',{style:'font:1.35em var(--head);text-align:center;padding:8px'},l[i]);el.append(p,h('div',{class:'row center'},btn('Outra ✦',()=>p.textContent=l[i=(i+1)%l.length])));}},
 affirm:{name:'Afirmações',icon:'🔮',init:()=>({list:'Eu sou amada na minha DR.\nEu desperto exatamente onde quero.\nEu confio no meu processo.\nTudo se alinha a meu favor.'}),fields:[['list','Uma por linha','textarea']],render(el,w,up,r){WIDGETS.quotes.render(el,w);}},
 guestbook:listW('Livro de visitas','🖊',[['name','Nome'],['msg','Recado','textarea']],[{name:'Mika (personagem)',msg:'Passei para deixar um beijo ♡'}],{newest:true}),
 drcurrent:{name:'DR atual',icon:'🌙',init:()=>({img:'art:2',name:'University DR',status:'Scriptando',note:'Cidade costeira, segundo semestre.'}),fields:[['name','Nome da DR'],['status','Status'],['note','Resumo','textarea'],['img','Imagem','image']],
  render(el,w){const d=w.data;el.append(h('div',{class:'strong row'},d.img&&h('img',{class:'thumb',src:src(d.img),alt:'',style:'width:64px;height:64px'}),h('div',{class:'grow'},h('div',{style:'font:600 1.3em var(--head)'},d.name),h('div',{},d.status),h('div',{style:'opacity:.8;font-size:.9em'},d.note))));}},
 drlist:listW('Lista de DRs','🪐',[['t','Nome'],['s','Status'],['img','Imagem','image']],[{t:'University DR',s:'principal',img:'art:2'},{t:'K-pop DR',s:'rascunho',img:'art:1'},{t:'Hogwarts DR',s:'pausada',img:'art:5'}]),
 experiences:listW('Diário de experiências','🌌',[['date','Data','date'],['method','Método'],['t','O que senti','textarea']],[{date:'2026-12-27',method:'Raven',t:'Formigamento e sons distantes antes de dormir.'}],{newest:true}),
 method:listW('Método de shifting','🧭',[['t','Passo'],['done','Feito','check']],[{t:'Relaxar o corpo'},{t:'Repetir afirmações'},{t:'Contar de 1 a 100'},{t:'Visualizar o despertar'}]),
 characters:listW('Personagens','🧑‍🤝‍🧑',[['name','Nome'],['role','Papel'],['about','Sobre','textarea'],['img','Foto','image']],[{name:'Mika',role:'colega de quarto',about:'Ama fotografia e café gelado.',img:'art:7'},{name:'Theo',role:'dupla de laboratório',img:'art:14'}]),
 relations:listW('Relações e vínculos','🎗',[['name','Quem'],['bond','Vínculo'],['level','Proximidade'],['note','Notas','textarea'],['img','Foto','image']],[{name:'Mika',bond:'melhor amiga',level:'♥♥♥♥♥',img:'art:7'}]),
 drinfo:listW('Informações da DR','🗺',[['k','Campo'],['v','Valor']],[{k:'Nome',v:''},{k:'Idade',v:''},{k:'Cidade',v:''},{k:'Safe word',v:''},{k:'Passagem do tempo',v:''}]),
};
const WCATS={'Produtividade':['calendar','worldclock','countdown','stopwatch','todo','habit','journal','weekplan','agenda','progress','counter','pomodoro','status'],
 'Estéticos':['moodboard','gallery','carousel','slideshow','gifs','photo','music','clock','card','quotes','guestbook'],
 'Shifting':['drcurrent','drlist','scriptprog','affirm','experiences','method','characters','relations','drinfo']};
const LAYOUTS={moodboard:['grade','colagem','polaroid','circulos'],progress:['barra','anel'],clock:['analógico','digital'],card:['empilhado','lado'],drlist:['lista','cartoes'],characters:['lista','cartoes'],relations:['lista','cartoes']};
const newWidget=k=>({kind:k,title:WIDGETS[k].name,icon:WIDGETS[k].icon,data:WIDGETS[k].init(),look:{}});

function renderWidget(b){
  const w=b.w,def=WIDGETS[w.kind];if(!def)return h('div',{class:'muted'},'Widget desconhecido');
  const el=h('div',{class:'wd'});
  const redraw=()=>{ const L=w.look||{};el.textContent='';el.removeAttribute('style');
    const set=(k,v)=>v!==undefined&&v!==''&&el.style.setProperty(k,v);
    set('--wbg',L.bg);set('--wfg',L.fg);set('--wac',L.accent);set('--wbc',L.border);
    if(L.bw!==''&&L.bw!=null)set('--wbw',L.bw+'px');if(L.radius!==''&&L.radius!=null)set('--wr',L.radius+'px');if(L.pad!==''&&L.pad!=null)set('--wp',L.pad+'px');
    if(L.opacity!==''&&L.opacity!=null)set('--wop',L.opacity+'%');
    if(L.font)el.style.fontFamily=`'${L.font}',sans-serif`;if(L.width)el.style.width=L.width+'%';if(L.height)el.style.height=L.height+'px';
    if(L.image&&src(L.image))el.style.backgroundImage=`linear-gradient(color-mix(in srgb,var(--card) 45%,transparent),color-mix(in srgb,var(--card) 45%,transparent)),url("${src(L.image)}")`;
    el.append(btn('⚙',settings,'ico gear','Configurar widget'));
    if(!w.hideTitle)el.append(h('h5',{},h('span',{},w.icon),w.title));
    const body=h('div');el.append(body);
    try{def.render(body,w,up,redraw);}catch(e){console.error(e);body.textContent='Não consegui mostrar este widget. Abra ⚙ para ajustar.';}
    el.append(h('div',{class:'grip',title:'Redimensionar',onpointerdown:resize}));
  };
  const up=()=>{touch(PAGE());commit();redraw();};
  const resize=e=>{e.preventDefault();const g=e.target;g.setPointerCapture(e.pointerId);const x=e.clientX,y=e.clientY,W0=el.offsetWidth,H0=el.offsetHeight,max=el.parentElement.clientWidth;
    g.onpointermove=ev=>{w.look.width=Math.round(Math.max(25,Math.min(100,(W0+ev.clientX-x)/max*100)));w.look.height=Math.round(Math.max(80,H0+ev.clientY-y));el.style.width=w.look.width+'%';el.style.height=w.look.height+'px';};
    g.onpointerup=()=>{g.onpointermove=g.onpointerup=null;commit();};};
  function settings(){
    const look=()=>form('Aparência do widget',[['title','Título'],['icon','Ícone'],['hideTitle','Ocultar título','check'],...(LAYOUTS[w.kind]?[['layout','Layout','select',LAYOUTS[w.kind]]]:[]),['bg','Cor de fundo','color'],['fg','Cor do texto','color'],['accent','Cor de destaque','color'],['border','Cor da borda','color'],['bw','Espessura da borda','number'],['radius','Arredondamento','number'],['pad','Espaçamento interno','number'],['opacity','Opacidade do fundo (%)','number'],['font','Fonte','select',[['','Do tema'],...FONTS]],['width','Largura (%)','number'],['height','Altura (px, vazio = automática)','number'],['image','Imagem de fundo','image'],['hideKeys','Campos a ocultar nas listas (ex.: role, about)']],
      {...w.look,title:w.title,icon:w.icon,hideTitle:w.hideTitle,layout:w.layout,hideKeys:(w.hide||[]).join(', ')},v=>{const {title,icon,hideTitle,layout,hideKeys,...L}=v;Object.assign(w,{title,icon,hideTitle,layout,hide:hideKeys.split(',').map(s=>s.trim()).filter(Boolean),look:L});up();});
    menu(el.querySelector('.gear'),[def.fields&&['✎ Conteúdo',()=>form(w.title,def.fields,w.data,v=>{Object.assign(w.data,v);up();})],['🎨 Aparência e layout',look],
      ['⧉ Duplicar',()=>{const f=find(b.id);f.list.splice(f.i+1,0,freshIds(b));changed();}],
      ['★ Salvar como template',()=>{W().templates.push({id:uid(),name:w.title,kind:'block',data:clone(b)});commit();toast('Widget salvo nos templates');}],
      ['⇪ Exportar widget',()=>exportFile('template',{name:w.title,kind:'block',data:b},w.title)],
      ['🗑 Excluir',()=>{const f=find(b.id);f.list.splice(f.i,1);changed();}]]);
  }
  redraw();return el;
}
