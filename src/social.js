/* simuladores de redes. Marcas próprias, conteúdo 100% fictício. Para nova rede: adicionar em NETS */
const svg=(d,f)=>h('span',{class:'i',html:`<svg viewBox="0 0 24 24" width="22" height="22" fill="${f?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`});
const IC={home:'<path d="M3 11l9-8 9 8v10h-6v-6H9v6H3z"/>',search:'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',play:'<rect x="3" y="3" width="18" height="18" rx="4"/><path d="M10 8l6 4-6 4z"/>',mail:'<path d="M21 3L3 10l7 3 3 8z"/>',user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 15-5 16 0"/>',heart:'<path d="M12 20S3 14 3 8.500C3 4 9 3 12 7c3-4 9-3 9 1.500C21 14 12 20 12 20z"/>',chat:'<path d="M4 20l1.500-4A8 8 0 1112 20z"/>',share:'<path d="M14 5l7 7-7 7v-4c-6 0-9 2-11 5 0-7 4-11 11-11z"/>',mark:'<path d="M6 3h12v18l-6-5-6 5z"/>',re:'<path d="M4 9l4-4 4 4M8 5v10h6M20 15l-4 4-4-4M16 19V9h-6"/>',plus:'<path d="M12 5v14M5 12h14"/>',grid:'<path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16"/>'};

const NETS={
 fotogram:{name:'Fotogram',like:'estilo Instagram',glyph:'📷',tabs:[['feed','home'],['explore','search'],['reels','play'],['direct','mail'],['profile','user']]},
 loopo:{name:'Loopo',like:'estilo TikTok',glyph:'🎵',tabs:[['feed','home'],['explore','search'],['profile','user']]},
 tube:{name:'DreamTube',like:'estilo YouTube',glyph:'▶️',tabs:[]},
 chirp:{name:'Chirp',like:'estilo Twitter/X',glyph:'🐦',tabs:[['feed','home'],['explore','search'],['direct','mail'],['profile','user']]},
 friendbook:{name:'Friendbook',like:'estilo Facebook',glyph:'👥',tabs:[]},
 pinboard:{name:'Pinboard',like:'estilo Pinterest',glyph:'📌',tabs:[]},
};
const mkPost=(o={})=>({id:uid(),media:[],caption:'',title:'',date:'há 2 h',location:'',likes:'0',views:'0',shares:'0',reposts:'0',saves:'0',comments:[],kind:'post',...o});
function mkProfile(platform,o={}){return{id:uid(),platform,name:'Luna Aoki',user:'luna.aoki',bio:'✧ fotografia, café e madrugadas\nUniversity DR',avatar:'art:1',banner:'art:8',followers:'12,4 mil',following:'318',friends:'260',totalLikes:'1,2 mi',link:'lunaaoki.example',info:'Mora na cidade costeira da DR',highlights:[{name:'campus',img:'art:9'},{name:'mika ♡',img:'art:7'}],boards:['Quarto','Looks'],playlists:['Vlogs'],dms:[{who:'mika.png',avatar:'art:7',msgs:'mika: cadê você??\neu: chegando!'}],
 posts:[mkPost({media:['art:2','art:14'],caption:'primeiro dia no campus ✨ #universitydr #newbeginnings',title:'Um dia comigo no campus',likes:'2.481',views:'18 mil',location:'Praia da DR',board:'Quarto',comments:[{who:'mika.png',text:'a mais linda!!',likes:'42'}]}),
  mkPost({media:['art:9'],caption:'fim de tarde ♡ #diario',title:'Rotina noturna',likes:'987',views:'4,2 mil',date:'há 1 dia',kind:'short',board:'Looks'}),
  mkPost({media:['art:21'],caption:'alguém mais estuda melhor de madrugada?',title:'Estude comigo',likes:'1.203',views:'9 mil',date:'há 3 dias'})],...o};}
const profiles=n=>W().profiles.filter(p=>p.platform===n);
const soc=()=>S.view;
const go=o=>{Object.assign(S.view,o);renderMain();save();};
const sup=()=>{commit();renderMain();};
const av=(p,cls='')=>h('img',{class:'av '+cls,src:src(p.avatar),alt:p.name});
const tags=t=>String(t||'').split(/(#[\p{L}\p{N}_]+|@[\w.]+)/u).map((s,i)=>i%2?h('span',{class:'tag'},s):s);
const mediaEl=(r,o={})=>!r?null:isVid(r)?h('video',{src:src(r),controls:o.controls!==false,muted:!!o.muted,playsInline:true,preload:'metadata'}):h('img',{src:src(r),alt:'',loading:'lazy'});
const carousel=p=>p.media.length>1?h('div',{class:'car'},h('div',{class:'car-t'},p.media.map(r=>mediaEl(r))),h('span',{class:'car-n'},`1/${p.media.length} ⇆`)):mediaEl(p.media[0]);
const toNum=s=>/^[\d.]+$/.test(s)?+String(s).replace(/\./g,''):null;
function likeBtn(post,icon='heart',withCount=true){return h('button',{type:'button',class:'act'+(post.liked?' liked':''),'aria-label':'Curtir','aria-pressed':!!post.liked,onclick:e=>{e.stopPropagation();post.liked=!post.liked;const n=toNum(post.likes);if(n!=null)post.likes=(n+(post.liked?1:-1)).toLocaleString('pt-BR');sup();}},svg(IC[icon],post.liked),withCount&&h('span',{},post.likes));}
const act=(icon,label,fn,title)=>h('button',{type:'button',class:'act','aria-label':title,onclick:fn},svg(IC[icon]),label!=null&&h('span',{},label));

function editProfile(p,isNew){form(isNew?'Novo perfil':'Editar perfil',[['name','Nome'],['user','Username'],['bio','Biografia','textarea'],['avatar','Foto de perfil','image'],['banner','Banner / capa','image'],['followers','Seguidores'],['following','Seguindo'],['friends','Amigos'],['totalLikes','Curtidas totais'],['link','Link'],['info','Informações adicionais','textarea'],['verified','Selo de verificado','check'],['pearls','Moldura de pérolas','check'],['hl','Destaques / stories (nomes, um por linha)','textarea'],['bd','Pastas de pins (uma por linha)','textarea'],['pl','Playlists (uma por linha)','textarea']],
  {...p,hl:p.highlights.map(x=>x.name).join('\n'),bd:p.boards.join('\n'),pl:p.playlists.join('\n')},v=>{const lines=s=>s.split('\n').map(x=>x.trim()).filter(Boolean);const {hl,bd,pl,...rest}=v;
    Object.assign(p,rest,{highlights:lines(hl).map((n,i)=>p.highlights[i]?{...p.highlights[i],name:n}:{name:n,img:'art:'+(i*5+3)}),boards:lines(bd),playlists:lines(pl)});
    if(isNew){W().profiles.push(p);S.view.profile=p.id;S.view.tab='profile';}sup();},
  close=>isNew?[]:[btn('Excluir perfil',()=>{close();ask('Excluir este perfil e suas publicações?',()=>{W().profiles.splice(W().profiles.indexOf(p),1);delete S.view.profile;sup();});})]);}
function editPost(p,post){const isNew=!post;post=post||mkPost({date:'agora'});
  form(isNew?'Nova publicação':'Editar publicação',[['media','Imagens','images'],['video','Adicionar vídeo','media','video/*'],['title','Título (vídeos e pins)'],['caption','Legenda / texto','textarea'],['location','Localização'],['date','Data'],['likes','Curtidas'],['views','Visualizações'],['shares','Compartilhamentos'],['reposts','Reposts / retweets'],['saves','Salvos / favoritos'],['kind','Formato','select',[['post','Publicação normal'],['short','Vídeo curto / Reel / Short'],['community','Comunidade (só texto)']]],['board','Pasta (Pinboard)','select',['',...p.boards]],['playlist','Playlist','select',['',...p.playlists]],['quote','Citando (texto de outro post)','textarea'],['thread','Continuação da thread (um post por linha)','textarea'],['pinned','Fixar no topo','check']],post,v=>{const {video,...r}=v;if(video)r.media=[video,...(r.media||[])];Object.assign(post,r);if(isNew)p.posts.unshift(post);sup();},
  close=>isNew?[]:[btn('Excluir publicação',()=>{close();p.posts.splice(p.posts.indexOf(post),1);sup();})]);}
function comments(p,post){const box=h('div',{class:'items'});
  const edit=(c,i)=>form(i<0?'Novo comentário':'Editar comentário',[['who','Quem'],['text','Comentário','textarea'],['likes','Curtidas'],['reply','É uma resposta','check'],['avatar','Foto','image']],c,v=>{if(i<0)post.comments.push(v);else post.comments[i]=v;d.close();commit();renderMain();comments(p,post);},close=>i<0?[]:[btn('Excluir',()=>{close();post.comments.splice(i,1);d.close();sup();comments(p,post);})]);
  post.comments.forEach((c,i)=>box.append(h('div',{style:c.reply?'margin-left:34px':''},h('img',{class:'thumb',style:'width:32px;height:32px',src:src(c.avatar||'art:'+(i*7+4)),alt:''}),h('div',{class:'grow'},h('b',{},c.who),' ',tags(c.text),h('div',{class:'muted'},`♡ ${c.likes||0}`)),btn('✎',()=>edit(c,i),'ico','Editar comentário'))));
  if(!post.comments.length)box.append(h('p',{class:'muted'},'Sem comentários ainda.'));
  const d=modal(`Comentários (${post.comments.length})`,box,[btn('+ Comentário',()=>edit({who:'',text:'',likes:'0'},-1),'pri')]);}
const openPost=(post)=>go({post:post.id,tab:'post'});
const thumb=(post,extra)=>h('button',{type:'button',class:'th',onclick:()=>openPost(post),'aria-label':post.title||post.caption||'Abrir publicação'},post.media[0]?mediaEl(post.media[0],{controls:false,muted:true}):h('span',{},post.caption),extra);
const menuPost=(p,post)=>btn('⋯',()=>editPost(p,post),'ico','Editar publicação');
const tabbar=(list,cur,key='sub')=>h('div',{class:'tabs',role:'tablist'},list.map(([k,l])=>h('button',{type:'button',role:'tab','aria-selected':cur===k,class:cur===k?'on':'',onclick:()=>go({[key]:k})},l)));
const stat=(n,l)=>h('div',{class:'stat'},h('b',{},n),h('span',{},l));
const sorted=p=>[...p.posts].sort((a,b)=>!!b.pinned-!!a.pinned);
const allPosts=n=>profiles(n).flatMap(p=>sorted(p).map(post=>[p,post]));
const toProfile=p=>()=>go({profile:p.id,tab:'profile',sub:null});
const stories=p=>h('div',{class:'stories'},h('button',{type:'button',class:'story',onclick:()=>editProfile(p)},h('span',{class:'ring2 add'},'+'),'seu story'),p.highlights.map((s,i)=>h('button',{type:'button',class:'story',onclick:()=>storyView(p,i)},h('span',{class:'ring2'},h('img',{src:src(s.img),alt:''})),s.name)));
function storyView(p,i){const s=p.highlights[i];const box=h('div',{class:'lightbox',onclick:e=>{if(e.target===box)box.remove();}},h('div',{style:'text-align:center;color:#fff'},h('div',{},p.user+' · '+s.name),h('img',{src:src(s.img),alt:'',style:'max-height:70vh'}),h('div',{class:'row center'},btn('Trocar imagem',async()=>{const [r]=await upload();if(r){s.img=r;box.remove();sup();}}),i+1<p.highlights.length&&btn('Próximo ›',()=>{box.remove();storyView(p,i+1);}),btn('Fechar',()=>box.remove()))));$('.app').append(box);}

const VIEW={
 fotogram(p,v){
  const card=([u,x])=>h('article',{class:'ig-post'},h('header',{class:'row'},av(u,'s ringed'),h('div',{class:'grow',onclick:toProfile(u)},h('b',{},u.user),u.verified&&h('span',{class:'ver'},'✔'),h('div',{class:'muted'},x.location)),menuPost(u,x)),carousel(x),
    h('div',{class:'row acts'},likeBtn(x,'heart',false),act('chat',null,()=>comments(u,x),'Comentar'),act('mail',null,()=>toast('Enviado (de mentirinha) ♡'),'Enviar'),h('span',{class:'grow'}),act('mark',null,()=>toast('Salvo'),'Salvar')),
    h('div',{class:'pd'},h('b',{},`${x.likes} curtidas`),h('div',{},h('b',{},u.user+' '),tags(x.caption)),h('button',{type:'button',class:'link muted',onclick:()=>comments(u,x)},`Ver ${x.comments.length} comentários`),h('div',{class:'muted'},x.date)));
  if(v.tab==='feed')return[h('header',{class:'top'},h('b',{class:'ig-logo'},'Fotogram'),h('span',{class:'grow'}),act('heart',null,()=>toast('Nenhuma notificação nova'),'Notificações')),stories(p),allPosts('fotogram').map(card)];
  if(v.tab==='post'){const x=p.posts.find(x=>x.id===v.post);return x?[h('header',{class:'top'},btn('‹',()=>go({tab:'profile'}),'ico','Voltar'),h('b',{},'Publicações')),card([p,x])]:VIEW.fotogram(p,{...v,tab:'profile'});}
  if(v.tab==='explore')return[h('div',{class:'pd'},h('input',{class:'srch',placeholder:'Pesquisar',oninput:e=>{const q=e.target.value.toLowerCase();e.target.closest('.phone').querySelectorAll('.ig-grid .th').forEach(t=>t.hidden=!t.getAttribute('aria-label').toLowerCase().includes(q));}})),h('div',{class:'ig-grid explore'},allPosts('fotogram').map(([u,x])=>{const t=thumb(x);t.onclick=()=>go({profile:u.id,tab:'post',post:x.id});return t;}))];
  if(v.tab==='reels'){const l=allPosts('fotogram').filter(([u,x])=>x.kind==='short');return[h('div',{class:'snap'},(l.length?l:allPosts('fotogram')).map(([u,x])=>shortView(u,x)))];}
  if(v.tab==='direct')return dmView(p,'Mensagens');
  const reels=v.sub==='reels';
  return[h('header',{class:'top'},h('b',{},p.user),p.verified&&h('span',{class:'ver'},'✔'),h('span',{class:'grow'}),act('plus',null,()=>editPost(p),'Nova publicação')),
    h('div',{class:'row pd'},av(p,'xl ringed'),h('div',{class:'row grow',style:'justify-content:space-around'},stat(p.posts.length,'posts'),stat(p.followers,'seguidores'),stat(p.following,'seguindo'))),
    h('div',{class:'pd bio'},h('b',{},p.name),h('div',{},tags(p.bio)),h('span',{class:'tag'},p.link),h('div',{class:'muted'},p.info)),
    h('div',{class:'row pd'},h('button',{type:'button',class:'flat grow',onclick:()=>editProfile(p)},'Editar perfil'),h('button',{type:'button',class:'flat grow',onclick:()=>editPost(p)},'Nova publicação')),
    stories(p),tabbar([[null,svg(IC.grid)],['reels',svg(IC.play)]],v.sub||null),
    h('div',{class:'ig-grid'},sorted(p).filter(x=>!reels||x.kind==='short').map(x=>thumb(x,x.media.length>1&&h('i',{class:'badge'},'❐'))))];
 },
 loopo(p,v){
  if(v.tab==='feed'||v.tab==='post'){let l=allPosts('loopo');if(v.tab==='post')l=l.sort((a,b)=>(b[1].id===v.post)-(a[1].id===v.post));return[h('div',{class:'lp-top'},'Seguindo  |  Para você'),h('div',{class:'snap'},l.map(([u,x])=>shortView(u,x)))];}
  if(v.tab==='explore')return[h('div',{class:'pd'},h('b',{},'Descobrir')),h('div',{class:'lp-grid'},allPosts('loopo').map(([u,x])=>thumb(x,h('i',{class:'badge bl'},'▷ '+x.views))))];
  const s=v.sub||'videos',list=sorted(p).filter(x=>s==='videos'?true:s==='fav'?x.faved:x.liked);
  return[h('header',{class:'top center'},h('b',{},p.name),p.verified&&h('span',{class:'ver'},'✔')),h('div',{class:'mid'},av(p,'xl'),h('b',{},'@'+p.user),h('div',{class:'row center',style:'gap:26px'},stat(p.following,'Seguindo'),stat(p.followers,'Seguidores'),stat(p.totalLikes,'Curtidas')),
      h('div',{class:'row center'},h('button',{type:'button',class:'lp-btn',onclick:()=>editProfile(p)},'Editar perfil'),h('button',{type:'button',class:'lp-btn pink',onclick:()=>editPost(p)},'+ Publicar')),h('div',{style:'white-space:pre-wrap'},tags(p.bio)),h('span',{class:'tag'},p.link),h('div',{class:'muted'},p.info)),
    tabbar([['videos','▦ Vídeos'],['fav','🔖 Favoritos'],['liked','♡ Curtidos']],s),h('div',{class:'lp-grid'},list.map(x=>thumb(x,h('i',{class:'badge bl'},'▷ '+x.views)))),!list.length&&h('p',{class:'mid muted'},'Nada por aqui ainda.')];
 },
 chirp(p,v){
  const tw=([u,x],full)=>h('article',{class:'tw'},av(u,'s'),h('div',{class:'grow'},x.pinned&&h('div',{class:'muted'},'📌 Fixado'),h('div',{class:'row'},h('div',{class:'grow ell',onclick:toProfile(u)},h('b',{},u.name),u.verified&&h('span',{class:'ver'},'✔'),h('span',{class:'muted'},` @${u.user} · ${x.date}`)),menuPost(u,x)),
      h('div',{class:'txt',onclick:()=>openPost(x)},tags(x.caption)),x.media.length?h('div',{class:'tw-m n'+Math.min(4,x.media.length)},x.media.slice(0,4).map(r=>mediaEl(r))):null,x.quote&&h('blockquote',{},tags(x.quote)),
      x.thread&&!full&&h('button',{type:'button',class:'link tag',onclick:()=>openPost(x)},'Mostrar esta thread'),
      full&&h('div',{class:'muted'},`${x.location} · ${x.views} visualizações`),
      h('div',{class:'row acts spread'},act('chat',x.comments.length,()=>comments(u,x),'Respostas'),h('button',{type:'button',class:'act'+(x.reposted?' re':''),'aria-label':'Repostar',onclick:()=>menu(document.activeElement,[[x.reposted?'Desfazer repost':'Repostar',()=>{x.reposted=!x.reposted;const n=toNum(x.reposts);if(n!=null)x.reposts=String(Math.max(0,n+(x.reposted?1:-1)));sup();}],['Citar',()=>{const n=mkPost({date:'agora',quote:`${u.name} @${u.user}: ${x.caption}`});p.posts.unshift(n);editPost(p,n);}]])},svg(IC.re),h('span',{},x.reposts)),likeBtn(x),act('share',x.views,()=>toast('Link fictício copiado'),'Visualizações'))));
  const compose=h('button',{type:'button',class:'tw-fab',onclick:()=>editPost(p),'aria-label':'Novo post'},'✎');
  if(v.tab==='feed')return[h('header',{class:'top center'},h('b',{},'Chirp')),h('div',{class:'tabs'},h('button',{class:'on'},'Para você'),h('button',{},'Seguindo')),allPosts('chirp').map(a=>tw(a)),compose];
  if(v.tab==='explore')return[h('div',{class:'pd'},h('input',{class:'srch',placeholder:'Buscar',oninput:e=>e.target.closest('.phone').querySelectorAll('.tw').forEach(t=>t.hidden=!t.textContent.toLowerCase().includes(e.target.value.toLowerCase()))})),allPosts('chirp').map(a=>tw(a))];
  if(v.tab==='direct')return dmView(p,'Mensagens');
  if(v.tab==='post'){const x=p.posts.find(x=>x.id===v.post);if(x)return[h('header',{class:'top'},btn('←',()=>go({tab:'profile'}),'ico','Voltar'),h('b',{},x.thread?'Thread':'Post')),tw([p,x],true),(x.thread||'').split('\n').filter(Boolean).map(t=>tw([p,{...mkPost(),caption:t,date:x.date}],true)),x.comments.map((c,i)=>h('article',{class:'tw'},h('img',{class:'av s',src:src(c.avatar||'art:'+(i*7+4)),alt:''}),h('div',{},h('b',{},c.who),h('div',{},tags(c.text)))))];}
  const s=v.sub||'posts';let list=sorted(p).map(x=>[p,x]);if(s==='media')list=list.filter(a=>a[1].media.length);if(s==='likes')list=allPosts('chirp').filter(a=>a[1].liked);if(s==='replies')list=allPosts('chirp').filter(a=>a[1].comments.some(c=>c.who.replace('@','')===p.user));
  return[h('header',{class:'top'},h('div',{},h('b',{},p.name),h('div',{class:'muted'},p.posts.length+' posts'))),h('div',{class:'tw-ban',style:`background-image:url("${src(p.banner)}")`}),h('div',{class:'row pd',style:'margin-top:-44px;align-items:flex-end'},av(p,'xl border'),h('span',{class:'grow'}),h('button',{type:'button',class:'tw-btn',onclick:()=>editProfile(p)},'Editar perfil')),
    h('div',{class:'pd bio'},h('b',{style:'font-size:19px'},p.name),p.verified&&h('span',{class:'ver'},'✔'),h('div',{class:'muted'},'@'+p.user),h('div',{},tags(p.bio)),h('div',{class:'muted'},`📍 ${p.info} · 🔗 ${p.link}`),h('div',{class:'row'},h('span',{},h('b',{},p.following),' Seguindo'),h('span',{},h('b',{},p.followers),' Seguidores'))),
    tabbar([['posts','Posts'],['replies','Respostas'],['media','Mídia'],['likes','Curtidas']],s),list.map(a=>tw(a)),!list.length&&h('p',{class:'mid muted'},'Nada por aqui ainda.'),compose];
 },
 tube(p,v){
  const row=(x,cls='')=>h('div',{class:'yt-v '+cls},thumb(x,h('i',{class:'badge br'},x.kind==='short'?'Short':'vídeo')),h('div',{class:'row',style:'align-items:flex-start'},h('div',{class:'grow',onclick:()=>openPost(x)},h('b',{},x.title||x.caption),h('div',{class:'muted'},`${x.views} visualizações · ${x.date}`)),menuPost(p,x)));
  const top=h('header',{class:'top'},h('b',{class:'yt-logo',onclick:()=>go({tab:'profile',sub:null})},'▶ DreamTube'),h('span',{class:'grow'}),act('plus',null,()=>editPost(p),'Enviar vídeo'));
  if(v.tab==='post'){const x=p.posts.find(x=>x.id===v.post);if(x)return[top,h('div',{class:'yt-player'},mediaEl(x.media[0])),h('div',{class:'pd'},h('b',{style:'font-size:18px'},x.title||x.caption),h('div',{class:'muted'},`${x.views} visualizações · ${x.date}`),h('div',{class:'row',style:'margin:10px 0'},av(p,'s'),h('div',{class:'grow'},h('b',{},p.name),h('div',{class:'muted'},p.followers+' inscritos')),h('button',{type:'button',class:'yt-sub',onclick:e=>{p.sub=!p.sub;sup();}},p.sub?'Inscrito 🔔':'Inscrever-se')),
      h('div',{class:'row wrap yt-acts'},likeBtn(x),act('share','Compartilhar',()=>toast('Link fictício copiado'),'Compartilhar'),act('mark',x.saves,()=>{x.faved=!x.faved;sup();},'Salvar')),h('div',{class:'yt-desc'},tags(x.caption)),h('button',{type:'button',class:'yt-desc',style:'width:100%;text-align:left;border:0',onclick:()=>comments(p,x)},h('b',{},`Comentários ${x.comments.length}`),h('div',{},x.comments[0]?`${x.comments[0].who}: ${x.comments[0].text}`:'Adicionar comentário…'))),p.posts.filter(y=>y!==x&&y.kind!=='community').map(y=>row(y))];}
  const s=v.sub||'home',vids=sorted(p).filter(x=>x.kind==='post');
  const body=s==='home'?[vids[0]&&row(vids[0]),h('h4',{class:'pd'},'Shorts'),h('div',{class:'lp-grid'},p.posts.filter(x=>x.kind==='short').map(x=>thumb(x,h('i',{class:'badge bl'},x.views))))]
   :s==='videos'?vids.map(x=>row(x)):s==='shorts'?h('div',{class:'lp-grid'},p.posts.filter(x=>x.kind==='short').map(x=>thumb(x,h('i',{class:'badge bl'},x.views))))
   :s==='lists'?p.playlists.map(n=>[h('h4',{class:'pd'},`▤ ${n} · ${p.posts.filter(x=>x.playlist===n).length} vídeos`),p.posts.filter(x=>x.playlist===n).map(x=>row(x))])
   :s==='community'?[h('div',{class:'pd'},h('button',{type:'button',class:'yt-sub',onclick:()=>{const n=mkPost({kind:'community',date:'agora'});p.posts.unshift(n);editPost(p,n);}},'Criar publicação')),p.posts.filter(x=>x.kind==='community').map(x=>h('div',{class:'yt-com'},h('div',{class:'row'},av(p,'s'),h('div',{class:'grow'},h('b',{},p.name),h('div',{class:'muted'},x.date)),menuPost(p,x)),h('p',{},tags(x.caption)),x.media[0]&&mediaEl(x.media[0]),h('div',{class:'row'},likeBtn(x),act('chat',x.comments.length,()=>comments(p,x),'Comentários'))))]
   :h('div',{class:'pd bio'},h('b',{},'Descrição'),h('div',{},p.bio),h('b',{},'Links'),h('div',{class:'tag'},p.link),h('b',{},'Mais informações'),h('div',{},p.info),h('div',{},`${p.followers} inscritos · ${p.posts.length} vídeos · ${p.totalLikes} curtidas`));
  return[top,h('div',{class:'yt-ban',style:`background-image:url("${src(p.banner)}")`}),h('div',{class:'row pd'},av(p,'xl'),h('div',{class:'grow'},h('b',{style:'font-size:20px'},p.name),p.verified&&h('span',{class:'ver'},'✔'),h('div',{class:'muted'},`@${p.user} · ${p.followers} inscritos · ${p.posts.length} vídeos`))),
    h('div',{class:'pd'},h('button',{type:'button',class:'yt-sub',style:'width:100%',onclick:()=>editProfile(p)},'Personalizar canal')),tabbar([['home','Início'],['videos','Vídeos'],['shorts','Shorts'],['lists','Playlists'],['community','Comunidade'],['about','Sobre']],s),body];
 },
 friendbook(p,v){
  const R={like:'👍',love:'❤️',haha:'😂',wow:'😮',sad:'😢'};
  const post=([u,x])=>h('article',{class:'fb-card'},h('div',{class:'row'},av(u,'s'),h('div',{class:'grow',onclick:toProfile(u)},h('b',{},u.name),h('div',{class:'muted'},`${x.date}${x.location?' · 📍'+x.location:''} · 👥`)),menuPost(u,x)),h('p',{},tags(x.caption)),x.media.length?h('div',{class:'tw-m n'+Math.min(4,x.media.length)},x.media.slice(0,4).map(r=>mediaEl(r))):null,
    h('div',{class:'row muted'},h('span',{class:'grow'},`${x.react?R[x.react]:'👍❤️'} ${x.likes}`),h('span',{},`${x.comments.length} comentários · ${x.shares} compart.`)),
    h('div',{class:'row acts spread fb-acts'},h('button',{type:'button',class:'act'+(x.react?' liked':''),onclick:e=>menu(e.currentTarget,[...Object.entries(R).map(([k,g])=>[g,()=>{x.react=k;sup();}]),['Remover reação',()=>{delete x.react;sup();}]])},(x.react?R[x.react]:'👍')+' Curtir'),act('chat','Comentar',()=>comments(u,x),'Comentar'),act('share','Compartilhar',()=>toast('Compartilhado na DR ♡'),'Compartilhar')));
  const s=v.sub||'posts',photos=p.posts.flatMap(x=>x.media.filter(r=>!isVid(r)));
  const friends=profiles('friendbook').filter(x=>x!==p).map(x=>[x.name,x.avatar,x]).concat(p.highlights.map(x=>[x.name,x.img]));
  const gridF=h('div',{class:'ig-grid'},photos.map(r=>h('button',{type:'button',class:'th','aria-label':'Abrir foto',onclick:()=>lightbox(src(r))},mediaEl(r))));
  const intro=h('div',{class:'fb-side'},h('div',{class:'fb-card'},h('b',{},'Intro'),h('p',{style:'white-space:pre-wrap;text-align:center'},tags(p.bio)),h('div',{},'🩷 '+p.info),h('div',{class:'tag'},'🔗 '+p.link),h('div',{class:'row',style:'margin-top:8px'},p.highlights.slice(0,3).map(x=>h('div',{class:'fb-feat'},h('img',{src:src(x.img),alt:''}),x.name)))),
      h('div',{class:'fb-card'},h('div',{class:'row'},h('b',{class:'grow'},'Fotos'),h('button',{type:'button',class:'link fb-pink',onclick:()=>go({sub:'photos'})},'Ver todas as fotos')),h('div',{class:'ig-grid'},photos.slice(0,6).map(r=>h('img',{class:'th',src:src(r),alt:''})))));
  const body=s==='posts'?h('div',{class:'fb-cols'},intro,h('div',{},h('div',{class:'fb-card row'},av(p,'s'),h('button',{type:'button',class:'fb-input grow',onclick:()=>editPost(p)},'No que você está pensando?')),stories(p),sorted(p).map(x=>post([p,x])),profiles('friendbook').filter(u=>u!==p).flatMap(u=>u.posts.map(x=>post([u,x])))))
   :s==='about'?h('div',{class:'fb-card'},h('b',{},'Sobre'),h('p',{},p.bio),h('p',{},p.info),h('p',{},p.link))
   :s==='friends'?h('div',{class:'fb-card'},h('b',{},`Amigos · ${p.friends}`),h('div',{class:'gal'},friends.map(([n,a,u])=>h('div',{class:'fb-feat',onclick:u&&toProfile(u)},h('img',{src:src(a),alt:''}),n))))
   :h('div',{class:'fb-card'},h('b',{},'Álbuns e fotos'),gridF);
  return[h('header',{class:'top'},h('b',{class:'fb-logo'},'friendbook'),h('span',{class:'grow'}),act('plus',null,()=>editPost(p),'Publicar')),h('div',{class:'fb-cover',style:`background-image:url("${src(p.banner)}")`}),
    h('div',{class:'fb-head'},av(p,'xxl border'+(p.pearls!==false?' pearls':'')),h('div',{class:'grow'},h('h2',{},p.name,p.verified&&h('span',{class:'ver'},'✔')),h('div',{class:'muted'},p.friends+' amigos')),h('button',{type:'button',class:'fb-btn pink',onclick:()=>editPost(p)},'+ Adicionar publicação'),h('button',{type:'button',class:'fb-btn',onclick:()=>editProfile(p)},'✎ Editar perfil')),
    tabbar([['posts','Publicações'],['about','Sobre'],['friends','Amigos'],['photos','Fotos']],s),h('div',{class:'fb-body'},body)];
 },
 pinboard(p,v){
  const pins=l=>h('div',{class:'pins'},l.map(x=>h('figure',{},thumb(x),h('figcaption',{class:'row'},h('span',{class:'grow ell'},x.title||x.caption),menuPost(p,x)))));
  if(v.tab==='post'){const x=p.posts.find(x=>x.id===v.post);if(x)return[h('header',{class:'top'},btn('‹',()=>go({tab:'profile'}),'ico','Voltar')),h('div',{class:'pin-full'},mediaEl(x.media[0]),h('div',{class:'pd'},h('div',{class:'row'},likeBtn(x),act('chat',x.comments.length,()=>comments(p,x),'Comentários'),h('span',{class:'grow'}),h('button',{type:'button',class:'pin-save',onclick:()=>{x.faved=!x.faved;sup();}},x.faved?'Salvo':'Salvar')),h('h3',{},x.title),h('p',{},tags(x.caption)),h('div',{class:'muted'},`${p.name} · ${x.board||''} · ${x.date}`))),h('h4',{class:'pd'},'Mais como este'),pins(p.posts.filter(y=>y!==x&&y.media.length))];}
  const s=v.sub||'created';
  return[h('div',{class:'mid'},av(p,'xxl'),h('h2',{},p.name),h('div',{class:'muted'},'@'+p.user),h('div',{style:'white-space:pre-wrap'},p.bio),h('div',{class:'tag'},p.link),h('div',{},h('b',{},p.followers),' seguidores · ',h('b',{},p.following),' seguindo'),h('div',{class:'row center'},h('button',{type:'button',class:'pin-btn',onclick:()=>editProfile(p)},'Editar perfil'),h('button',{type:'button',class:'pin-btn',onclick:()=>editPost(p)},'Criar Pin'))),
    tabbar([['created','Criados'],['boards','Pastas'],['saved','Salvos']],s),
    s==='boards'?h('div',{class:'boards'},p.boards.map(n=>h('button',{type:'button',onclick:()=>go({sub:'b:'+n})},h('div',{class:'bd'},p.posts.filter(x=>x.board===n).slice(0,3).map(x=>mediaEl(x.media[0],{controls:false}))),h('b',{},n),h('span',{class:'muted'},p.posts.filter(x=>x.board===n).length+' pins'))))
    :pins(sorted(p).filter(x=>x.media.length&&(s==='saved'?x.faved:s.startsWith('b:')?x.board===s.slice(2):true)))];
 }
};
function shortView(u,x){return h('section',{class:'short'},mediaEl(x.media[0],{controls:false}),isVid(x.media[0])&&h('button',{type:'button',class:'tap','aria-label':'Tocar ou pausar',onclick:e=>{const m=e.target.parentElement.querySelector('video');m.paused?m.play():m.pause();}}),
  h('div',{class:'rail'},h('button',{type:'button',onclick:toProfile(u),'aria-label':'Ver perfil'},av(u,'s')),likeBtn(x),act('chat',x.comments.length,()=>comments(u,x),'Comentários'),h('button',{type:'button',class:'act'+(x.faved?' re':''),'aria-label':'Favoritar',onclick:()=>{x.faved=!x.faved;sup();}},svg(IC.mark,x.faved),h('span',{},x.saves)),act('share',x.shares,()=>toast('Link fictício copiado'),'Compartilhar'),menuPost(u,x)),
  h('div',{class:'cap'},h('b',{},'@'+u.user),h('div',{},tags(x.caption)),h('div',{},`♫ som original · ${x.views} views · ${x.date}`)));}
function dmView(p,title){const v=S.view,chat=p.dms[v.dm];
  const edit=(d,i)=>form('Conversa',[['who','Com quem'],['avatar','Foto','image'],['msgs','Mensagens, uma por linha. Comece com "eu:" para as suas','textarea']],d,x=>{if(i<0)p.dms.push(x);else p.dms[i]=x;sup();},close=>i<0?[]:[btn('Excluir conversa',()=>{close();p.dms.splice(i,1);v.dm=null;sup();})]);
  if(chat){const input=h('input',{class:'grow',placeholder:'Mensagem…'});return[h('header',{class:'top'},btn('‹',()=>go({dm:null}),'ico','Voltar'),h('img',{class:'av s',src:src(chat.avatar),alt:''}),h('b',{class:'grow'},chat.who),btn('✎',()=>edit(chat,v.dm),'ico','Editar conversa')),
    h('div',{class:'dm'},chat.msgs.split('\n').filter(Boolean).map(m=>{const me=/^eu:/i.test(m);return h('div',{class:me?'me':''},m.replace(/^[^:]{1,30}:\s*/,''));})),
    h('form',{class:'row pd',onsubmit:e=>{e.preventDefault();if(input.value){chat.msgs+='\neu: '+input.value;sup();}}},input,h('button',{class:'flat'},'Enviar'))];}
  return[h('header',{class:'top'},h('b',{class:'grow'},title),act('plus',null,()=>edit({who:'',avatar:'art:14',msgs:''},-1),'Nova conversa')),p.dms.map((d,i)=>h('button',{type:'button',class:'dm-row',onclick:()=>go({dm:i})},h('img',{class:'av s',src:src(d.avatar),alt:''}),h('span',{},h('b',{},d.who),h('span',{class:'muted'},d.msgs.split('\n').pop()))))];}

function renderSocial(){
  const v=S.view;
  if(!v.net)return h('div',{class:'page',style:'max-width:900px;padding-top:24px'},h('h1',{class:'ptitle'},'Redes sociais da DR'),h('p',{},'Simuladores sem conexão com contas reais. Tudo o que aparece neles é inventado por você.'),
    h('div',{class:'lib'},Object.entries(NETS).map(([k,n])=>h('div',{class:'card'},h('span',{style:'font-size:30px'},n.glyph),h('b',{},n.name),h('span',{class:'muted'},`${n.like} · ${profiles(k).length} perfis`),btn('Abrir',()=>go({net:k,profile:null,tab:'profile',sub:null}),'pri')))));
  const net=NETS[v.net],list=profiles(v.net),create=()=>editProfile(mkProfile(v.net,{posts:[],name:'',user:'',bio:'',followers:'0',following:'0',highlights:[],dms:[]}),true);
  const p=list.find(x=>x.id===v.profile)||list[0];
  if(p)v.profile=p.id;
  const head=h('div',{class:'row wrap',style:'padding:10px;justify-content:center'},btn('← Redes',()=>go({net:null})),
    p&&h('select',{'aria-label':'Perfil',onchange:e=>go({profile:e.target.value,tab:'profile',sub:null,dm:null})},list.map(x=>h('option',{value:x.id,selected:x===p},'@'+x.user))),
    btn('+ Perfil',create),p&&btn('+ Publicação',()=>editPost(p)),p&&btn(v.wide?'📱 Celular':'🖥 Tela larga',()=>go({wide:!v.wide})));
  if(!p)return h('div',{},head,h('div',{class:'mid'},h('p',{},`Ainda não há perfis no ${net.name}.`),btn('Criar o primeiro perfil',create,'pri'),btn('Criar perfil de exemplo',()=>{W().profiles.push(mkProfile(v.net));sup();})));
  if(!v.tab)v.tab='profile';
  const phone=h('div',{class:`phone ${v.net}`+(v.wide?' wide':'')},h('div',{class:'screen'},VIEW[v.net](p,v)),
    net.tabs.length?h('nav',{class:'tabnav'},net.tabs.map(([t,ic])=>h('button',{type:'button',class:v.tab===t?'on':'','aria-label':{feed:'Início',explore:'Explorar',reels:'Reels',direct:'Mensagens',profile:'Perfil'}[t],onclick:()=>go({tab:t,sub:null,dm:null})},t==='profile'?av(p,'xs'):svg(IC[ic])))):null);
  return h('div',{},head,phone,h('p',{class:'muted',style:'text-align:center'},`${net.name} é um simulador fictício do Lunário.`));
}
