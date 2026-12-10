'use strict';
const $=id=>document.getElementById(id), requestedMode=document.body.dataset.mode||'home', mode=['home','admin','visitor','login'].includes(requestedMode)?requestedMode:'home';
$( ['home','admin','visitor','login'].includes(mode)?mode:'home').hidden=false;
function readPref(k){try{return localStorage.getItem(k)}catch{return null}}
function writePref(k,v){try{localStorage.setItem(k,v)}catch{}}
for(const [id,cls] of [['contrast','contrast'],['large','large'],['motion','reduce-motion']]){
 const b=$(id);
 function set(on){document.documentElement.classList.toggle(cls,on);b.setAttribute('aria-pressed',String(on));if(id==='contrast')b.textContent='Alto contraste: '+(on?'ligado':'desligado')}
 set(cls==='contrast'?readPref(cls)!=='0':readPref(cls)==='1');
 b.addEventListener('click',()=>{const on=b.getAttribute('aria-pressed')!=='true';set(on);writePref(cls,on?'1':'0')});
}
const appearanceMedia=window.matchMedia('(prefers-color-scheme: dark)');
let appearance='dark';
try{const saved=localStorage.getItem('cine-theme');if(['light','dark','system'].includes(saved))appearance=saved}catch{}
function applyAppearance(){document.documentElement.dataset.theme=appearance==='system'?(appearanceMedia.matches?'dark':'light'):appearance;for(const r of document.querySelectorAll('input[name="theme"]'))r.checked=r.value===appearance;$('quickTheme').textContent='Alternar para tema '+(document.documentElement.dataset.theme==='dark'?'claro':'escuro')}
$('quickTheme').onclick=()=>{if($('palette')){$('palette').value='default';$('palette').dispatchEvent(new Event('change'))}appearance=document.documentElement.dataset.theme==='dark'?'light':'dark';writePref('cine-theme',appearance);applyAppearance()};
for(const r of document.querySelectorAll('input[name="theme"]'))r.addEventListener('change',()=>{if(!r.checked)return;appearance=r.value;try{localStorage.setItem('cine-theme',appearance)}catch{}applyAppearance()});
if(appearanceMedia.addEventListener)appearanceMedia.addEventListener('change',applyAppearance);else appearanceMedia.addListener(applyAppearance);
applyAppearance();
const headerSettings=$('headerSettings');const headerSummary=headerSettings.querySelector('summary');$('closeHeaderSettings').onclick=()=>{headerSettings.open=false;headerSummary.focus()};headerSettings.addEventListener('keydown',e=>{if(e.key==='Escape'&&headerSettings.open){e.preventDefault();headerSettings.open=false;headerSummary.focus()}});
if(mode==='visitor'){$('visitorNav').hidden=false;$('openSettings').onclick=()=>{const s=document.querySelector('.settings');s.open=true;s.querySelector('summary').focus();s.scrollIntoView({block:'nearest'})}}
function say(id,t){if($(id).textContent!==t){$(id).textContent=t;document.dispatchEvent(new CustomEvent('sonora:status',{detail:{id,text:t}}))}}
async function api(path,options={}){const controller=new AbortController();const timer=setTimeout(()=>controller.abort(), options.method==='PUT'?120000:8000);let r;try{r=await fetch('/api/'+path,{cache:'no-store',...options,signal:controller.signal})}finally{clearTimeout(timer)};if(!r.ok){if(mode==='admin'&&r.status===403){location.replace('/admin');throw Error('Sessão administrativa expirada.')}let msg;try{msg=(await r.json()).detail}catch{}throw Error(msg||`Erro ${r.status}`)}return r.json()}
const versionedAudio=f=>f?.audio?(f.audioObject?f.audio+'?v='+encodeURIComponent(f.audioObject):f.audio):'';
const adminHeaders=()=>({'x-sonora-admin':'1'});
function uploadIndividualVideo(id,media,onProgress){return new Promise((resolve,reject)=>{
 const xhr=new XMLHttpRequest();let timer=null;let started=0;
 const stop=()=>{if(timer!==null){clearInterval(timer);timer=null}};
 const status=()=>{const seconds=Math.max(0,Math.floor((Date.now()-started)/1000));const elapsed=Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');onProgress('Arquivo enviado. Processando e salvando vídeo no servidor… ('+elapsed+'). Vídeos grandes podem exigir processamento prolongado. Não envie novamente.')};
 xhr.open('PUT','/api/films/'+encodeURIComponent(id)+'/video');xhr.setRequestHeader('x-sonora-admin','1');xhr.timeout=55*60*1000;
 xhr.upload.onprogress=e=>{if(e.lengthComputable)onProgress('Enviando vídeo: '+Math.round(e.loaded/e.total*100)+'%')};
 xhr.upload.onload=()=>{stop();started=Date.now();status();timer=setInterval(status,15000)};
 xhr.onload=()=>{stop();if(xhr.status===403){reject(Error('Sessão administrativa expirada. Entre novamente.'));return}let result;try{result=JSON.parse(xhr.responseText)}catch{}if(xhr.status>=200&&xhr.status<300&&result?.video){resolve(result)}else reject(Error(typeof result?.detail==='string'?result.detail:'Não foi possível confirmar a publicação (HTTP '+xhr.status+'). Atualize a lista de curtas antes de reenviar.'))};
 xhr.onerror=()=>{stop();reject(Error('Conexão interrompida. Atualize a lista de curtas para verificar se o servidor concluiu a publicação antes de tentar novamente.'))};
 xhr.ontimeout=()=>{stop();reject(Error('O servidor não respondeu dentro do limite. Atualize a lista de curtas para verificar a publicação. Se necessário, tente um MP4 H.264 menor.'))};
 xhr.onabort=()=>{stop();reject(Error('Envio interrompido. Confira a lista de curtas antes de reenviar.'))};
 xhr.onloadend=stop;
 xhr.send(media)
})}
const json=(method,body)=>({method,headers:{...adminHeaders(),'Content-Type':'application/json'},body:JSON.stringify(body)});
for(const button of document.querySelectorAll('[data-password-target]')){
 const input=$(button.dataset.passwordTarget), label=button.getAttribute('aria-label').replace(/^Mostrar /,'');
 const hide=()=>{input.type='password';button.setAttribute('aria-pressed','false');button.setAttribute('aria-label','Mostrar '+label)};
 button.onclick=()=>{if(input.type==='text'){hide();return}input.type='text';button.setAttribute('aria-pressed','true');button.setAttribute('aria-label','Ocultar '+label)};
 document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()});
}
if(mode==='login'){
 $('adminLogin').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('[type=submit]');button.disabled=true;try{await api('admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:$('adminPassword').value})});$('adminPassword').value='';location.replace('/admin')}catch(err){say('loginStatus',err.message);$('adminPassword').focus()}finally{button.disabled=false}};
}
if(mode==='admin'){
 const persistenceStatus=$('persistenceStatus');
 if(persistenceStatus){const checkPersistence=()=>api('admin/persistence').then(data=>say('persistenceStatus',data.configured?(data.verified?'Catálogo confirmado no armazenamento permanente.':'Armazenamento permanente: catálogo ainda não confirmado.'):'Armazenamento local temporário. Preserve cópias dos arquivos.')).catch(()=>say('persistenceStatus','Não foi possível verificar o armazenamento.'));checkPersistence();setInterval(checkPersistence,30000);}
 const programForm=$('eventProgramForm');
 api('state').then(data=>{if(document.activeElement!==$('eventTitle')&&document.activeElement!==$('eventText')){$('eventTitle').value=data.eventProgram?.title||'';$('eventText').value=data.eventProgram?.text||''}}).catch(()=>say('eventSaveStatus','Não foi possível carregar o programa.'));
 programForm.onsubmit=async e=>{e.preventDefault();const button=programForm.querySelector('[type=submit]');button.disabled=true;try{await api('event-program',json('PUT',{title:$('eventTitle').value,text:$('eventText').value}));say('eventSaveStatus','Programa publicado para os visitantes.')}catch(err){say('eventSaveStatus',err.message)}finally{button.disabled=false}};
 const passwordPanel=$('passwordSettings'), passwordToggle=$('changePasswordToggle'), passwordForm=$('changePassword');
 function clearPasswords(){passwordForm.reset();for(const button of passwordForm.querySelectorAll('[data-password-target]'))if(button.getAttribute('aria-pressed')==='true')button.click()}
 function closePasswords(){clearPasswords();passwordPanel.hidden=true;passwordToggle.setAttribute('aria-expanded','false');passwordToggle.focus()}
 passwordToggle.onclick=()=>{if(!passwordPanel.hidden){closePasswords();return}passwordPanel.hidden=false;passwordToggle.setAttribute('aria-expanded','true');say('passwordStatus','');$('currentPassword').focus()};
 $('cancelPassword').onclick=closePasswords;
 passwordForm.onsubmit=async e=>{e.preventDefault();const button=passwordForm.querySelector('[type=submit]');if($('newPassword').value!==$('confirmPassword').value){say('passwordStatus','A confirmação não corresponde à nova senha.');$('confirmPassword').focus();return}button.disabled=true;try{await api('admin/password',json('POST',{current:$('currentPassword').value,new:$('newPassword').value,confirmation:$('confirmPassword').value}));clearPasswords();say('passwordStatus','Senha alterada. As outras sessões foram encerradas. Guarde sua nova senha com segurança.')}catch(err){say('passwordStatus',err.message)}finally{button.disabled=false}};
 $('adminLogout').onclick=async()=>{if(!confirm('Sair da administração? A transmissão será interrompida se este painel estiver controlando a sessão.'))return;try{await api('admin/logout',{method:'POST',headers:adminHeaders()});location.replace('/admin')}catch(e){say('projectionStatus',e.message)}};
 setInterval(()=>api('admin/session').catch(()=>{}),30000);
 const video=$('video'),preview=$('preview');let selected=null, program=[], rehearsal=false, combined=false, queue=Promise.resolve(), version=0, lastSent=0,pendingHeartbeat=false;
 const ready=f=>!!(f.audio&&(f.mode==='external'||f.video));let extPos=0,extStart=0,extPlaying=false;const external=()=>selected?.mode==='external';const extTime=()=>Math.min(selected?.audioDuration||86400,extPos+(extPlaying?(performance.now()-extStart)/1000:0));
 function send(force=false,presentIntroduction=false){if(!selected||rehearsal)return Promise.resolve();if(!force&&Date.now()-lastSent<900)return Promise.resolve();lastSent=Date.now();const current=version;if(!force&&pendingHeartbeat)return queue;pendingHeartbeat=true;queue=queue.catch(()=>{}).then(()=>current===version&&selected&&!rehearsal?api('control',json('POST',{film:selected.id,presentIntroduction,position:external()?extTime():video.currentTime||0,playing:external()?extPlaying:!video.paused&&!video.ended&&!video.seeking})):null).catch(e=>say('projectionStatus',e.message)).finally(()=>{pendingHeartbeat=false});return queue}
 async function refresh(){const s=await api('state');program=s.films;const list=$('filmList');list.replaceChildren();for(const f of s.films){const row=document.createElement('div');row.className='film';const title=document.createElement('strong');title.textContent=f.title+(ready(f)?'':' (incompleto)')+(Number.isFinite(f.audioDuration)&&f.audioDuration>0?` · duração ${String(Math.floor(Math.round(f.audioDuration)/60)).padStart(2,'0')}:${String(Math.round(f.audioDuration)%60).padStart(2,'0')}${f.mode!=='external'&&f.videoDuration&&Math.abs(f.videoDuration-f.audioDuration)>.5?' — conferir sincronização de vídeo e áudio':''}`:' · duração não verificada');const choose=document.createElement('button');choose.textContent='Selecionar curta';choose.dataset.selectFilm='true';choose.classList.add('primary');choose.setAttribute('aria-pressed',String(selected?.id===f.id));row.classList.toggle('film-selected',selected?.id===f.id);choose.setAttribute('aria-label','Selecionar '+f.title);choose.disabled=!ready(f);choose.onclick=()=>{video.pause();combined=false;version++;selected=f;extPos=0;extPlaying=false;timeline.hidden=true;scrubbing=false;$('externalPosition').value=0;$('externalControls').hidden=!external();video.hidden=external();$('full').hidden=external();$('syncPreview').hidden=external();if(f.video)video.src=f.video;else{video.removeAttribute('src');video.load()}preview.pause();preview.src=f.audio;preview.hidden=true;say('projectionStatus','Selecionado: '+f.title+(f.introduction?.synopsis?' — apresentação automática solicitada.':' — sinopse ainda não cadastrada.'));if(!rehearsal)presentStatus.textContent=f.introduction?.synopsis?'Aguarde a leitura da Iris antes de iniciar a audiodescrição.':'Cadastre a sinopse antes de apresentar.';send(true,true);for(const item of list.children){const active=item===row;item.classList.toggle('film-selected',active);item.querySelector('[data-select-film]')?.setAttribute('aria-pressed',String(active))}};const del=document.createElement('button');del.textContent='Remover';del.setAttribute('aria-label','Remover '+f.title);del.onclick=async()=>{if(!confirm('Remover este curta?'))return;try{await api('films/'+f.id,{method:'DELETE',headers:adminHeaders()});await refresh()}catch(e){say('uploadStatus',e.message)}};const edit=document.createElement('button');edit.type='button';edit.textContent='Editar título';edit.setAttribute('aria-label','Editar título de '+f.title);edit.onclick=()=>{const existing=row.querySelector('form');if(existing){existing.querySelector('input,textarea')?.focus();return}const form=document.createElement('form'),label=document.createElement('label'),input=document.createElement('input'),save=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p');input.id='rename-'+f.id;input.value=f.title;input.maxLength=150;input.required=true;label.htmlFor=input.id;label.textContent='Novo título';save.type='submit';save.textContent='Salvar título';cancel.type='button';cancel.textContent='Cancelar';status.setAttribute('role','status');cancel.onclick=()=>{form.remove();edit.focus()};form.onsubmit=async e=>{e.preventDefault();const value=input.value.trim();if(!value){status.textContent='Informe um título.';input.focus();return}save.disabled=cancel.disabled=true;try{const updated=await api('films/'+f.id+'/title',json('PATCH',{title:value}));if(selected?.id===f.id){selected={...selected,title:updated.title};say('projectionStatus','Selecionado: '+updated.title)}await refresh();say('uploadStatus','Título atualizado: '+updated.title);const newRow=Array.from(list.children).find(el=>el.dataset.filmId===f.id);newRow?.querySelector('[data-rename]')?.closest('details')?.setAttribute('open','')}catch(err){status.textContent=err.message;save.disabled=cancel.disabled=false}};form.append(label,input,save,cancel,status);row.append(form);input.focus();input.select()};edit.dataset.rename='true';row.dataset.filmId=f.id;const replaceAudio=document.createElement('button');replaceAudio.type='button';replaceAudio.textContent='Atualizar áudio';replaceAudio.setAttribute('aria-label','Atualizar áudio de '+f.title);replaceAudio.dataset.replaceAudio='true';replaceAudio.onclick=()=>{const existing=row.querySelector('form');if(existing){existing.querySelector('input,textarea')?.focus();return}const form=document.createElement('form'),label=document.createElement('label'),input=document.createElement('input'),save=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p');input.type='file';input.accept='.mp3,audio/mpeg';input.required=true;input.id='replace-audio-'+f.id;label.htmlFor=input.id;label.textContent='Novo arquivo MP3';save.type='submit';save.textContent='Salvar novo áudio';cancel.type='button';cancel.textContent='Cancelar';status.setAttribute('role','status');cancel.onclick=()=>{form.remove();replaceAudio.focus()};form.onsubmit=async e=>{e.preventDefault();const file=input.files[0];if(!file)return;if(!file.size||file.size>30*1024*1024){status.textContent='Selecione um MP3 de até 30 MB.';return}if(!confirm('Substituir a audiodescrição de '+f.title+'?'))return;save.disabled=cancel.disabled=input.disabled=true;status.textContent='Enviando e validando o novo áudio…';try{const updated=await api('films/'+f.id+'/audio',{method:'PUT',headers:adminHeaders(),body:file});if(selected?.id===f.id){selected={...selected,...updated};preview.src=versionedAudio(updated);preview.load();extPos=0;extPlaying=false;timeline.hidden=true;paintTimeline()}await refresh();say('uploadStatus','Áudio atualizado: '+updated.title);Array.from(list.children).find(el=>el.dataset.filmId===f.id)?.querySelector('[data-replace-audio]')?.closest('details')?.setAttribute('open','')}catch(err){status.textContent=err.message;save.disabled=cancel.disabled=input.disabled=false}};form.append(label,input,save,cancel,status);row.append(form);input.focus()};const editInfo=document.createElement('button');editInfo.type='button';editInfo.textContent='Editar informações';editInfo.dataset.editInfo='true';editInfo.setAttribute('aria-label','Editar informações de '+f.title);editInfo.onclick=()=>{const existing=row.querySelector('form');if(existing){existing.querySelector('input,textarea')?.focus();return}const form=document.createElement('form');form.style.flexBasis='100%';const fields=[['synopsis','Sinopse',2000,4],['theme','Temática',300,2],['team','Equipe de elaboração',2000,4],['advisors','Equipe de orientação',1000,3],['warning','Aviso de conteúdo (opcional)',1000,2]];const controls={};for(const [key,name,max,rows] of fields){const label=document.createElement('label'),input=document.createElement('textarea');input.id='info-'+key+'-'+f.id;input.rows=rows;input.maxLength=max;input.value=f.introduction?.[key]||'';label.htmlFor=input.id;label.textContent=name;controls[key]=input;form.append(label,input)}const save=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p');save.type='submit';save.textContent='Salvar informações';cancel.type='button';cancel.textContent='Cancelar';status.setAttribute('role','status');cancel.onclick=()=>{form.remove();editInfo.focus()};form.onsubmit=async e=>{e.preventDefault();save.disabled=cancel.disabled=true;try{const payload=Object.fromEntries(Object.entries(controls).map(([k,v])=>[k,v.value.trim()]));const updated=await api('films/'+f.id+'/introduction',json('PATCH',payload));if(selected?.id===f.id)selected={...selected,introduction:updated.introduction};await refresh();say('uploadStatus','Informações atualizadas: '+updated.title);Array.from(list.children).find(el=>el.dataset.filmId===f.id)?.querySelector('[data-edit-info]')?.closest('details')?.setAttribute('open','')}catch(err){status.textContent=err.message;save.disabled=cancel.disabled=false}};form.append(save,cancel,status);row.append(form);controls.synopsis.focus()};const editSynopsis=document.createElement('button');editSynopsis.type='button';editSynopsis.textContent='Editar sinopse';editSynopsis.dataset.editSynopsis='true';editSynopsis.setAttribute('aria-label','Editar sinopse de '+f.title);editSynopsis.onclick=()=>{const existing=row.querySelector('form');if(existing){existing.querySelector('textarea,input')?.focus();return}const form=document.createElement('form'),label=document.createElement('label'),input=document.createElement('textarea'),save=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p');form.style.flexBasis='100%';input.id='synopsis-'+f.id;input.rows=6;input.maxLength=2000;input.value=f.introduction?.synopsis||'';label.htmlFor=input.id;label.textContent='Sinopse de '+f.title;save.type='submit';save.textContent='Salvar sinopse';cancel.type='button';cancel.textContent='Cancelar';status.setAttribute('role','status');cancel.onclick=()=>{form.remove();editSynopsis.focus()};form.onsubmit=async e=>{e.preventDefault();save.disabled=cancel.disabled=input.disabled=true;try{const updated=await api('films/'+f.id+'/introduction',json('PATCH',{synopsis:input.value.trim()}));if(selected?.id===f.id)selected={...selected,introduction:updated.introduction};await refresh();say('uploadStatus','Sinopse atualizada: '+updated.title);Array.from(list.children).find(el=>el.dataset.filmId===f.id)?.querySelector('[data-edit-synopsis]')?.closest('details')?.setAttribute('open','')}catch(err){status.textContent=err.message;save.disabled=cancel.disabled=input.disabled=false}};form.append(label,input,save,cancel,status);row.append(form);input.focus()};const head=document.createElement('div');head.className='film-head';head.append(title,choose);const options=document.createElement('details');options.className='film-options';const summary=document.createElement('summary');summary.textContent='Gerenciar curta';const contentGroup=document.createElement('div');contentGroup.className='film-action-group';const individualVideo=document.createElement('button');individualVideo.type='button';individualVideo.textContent=f.video?'Atualizar vídeo acessível individual':'Adicionar vídeo acessível individual';individualVideo.setAttribute('aria-label',individualVideo.textContent+' de '+f.title);individualVideo.onclick=()=>{if(row.querySelector('form')){row.querySelector('form input,form textarea')?.focus();return}const form=document.createElement('form'),label=document.createElement('label'),file=document.createElement('input'),note=document.createElement('p'),save=document.createElement('button'),cancel=document.createElement('button'),status=document.createElement('p');label.textContent='Vídeo MP4 ou MOV original (até 1 GB)';file.type='file';file.accept='video/mp4,video/quicktime,.mp4,.mov';file.required=true;file.id='individual-video-'+f.id;file.addEventListener('change',()=>{const chosen=file.files[0];status.textContent=chosen?'Selecionado: '+chosen.name+' ('+(chosen.size/1048576).toFixed(1)+' MB). Toque em Publicar vídeo individual.':''});label.htmlFor=file.id;note.textContent=f.id==='a9b80468f825f937'?'Exceção: Contra a corrente conserva o áudio original, inclusive durante a compactação. Aceita arquivos de até 1 GB; o servidor otimiza o vídeo para o armazenamento disponível. O visitante poderá assistir com o áudio do vídeo ou ouvir a audiodescrição separadamente.':'Envie somente obras autorizadas. O limite de entrada é 1 GB; o servidor removerá o áudio original e compactará o vídeo para o armazenamento disponível, quando necessário. Vídeos grandes podem exigir processamento prolongado. O player utilizará a audiodescrição cadastrada, sem alterar a sessão ao vivo.';save.type='submit';save.textContent='Publicar vídeo individual';cancel.type='button';cancel.textContent='Cancelar';status.setAttribute('role','status');cancel.onclick=()=>{form.remove();individualVideo.focus()};form.onsubmit=async e=>{e.preventDefault();const media=file.files[0];if(!media||!media.size||media.size>1024*1024*1024){status.textContent='Selecione um MP4 ou MOV de até 1 GB.';return}save.disabled=cancel.disabled=file.disabled=true;status.textContent='Iniciando envio…';say('uploadStatus','Iniciando envio de '+f.title);try{await uploadIndividualVideo(f.id,media,message=>{status.textContent=message;say('uploadStatus',message)});await refresh();say('uploadStatus','Vídeo individual publicado: '+f.title);$('filmList').querySelector('[data-film-id="'+f.id+'"]')?.querySelector('summary')?.focus()}catch(err){status.textContent=err.message;say('uploadStatus',err.message);save.disabled=cancel.disabled=file.disabled=false}};form.append(label,file,note,save,cancel,status);row.append(form);form.scrollIntoView({block:'nearest'});file.focus()};const heading=document.createElement('h3');heading.textContent='Conteúdo e áudio';contentGroup.append(heading,edit,editSynopsis,editInfo,replaceAudio);const downloadGroup=document.createElement('div');downloadGroup.className='film-action-group';const downloadTitle=document.createElement('h3');downloadTitle.textContent='Baixar arquivos';downloadGroup.append(downloadTitle);for(const [kind,label] of [['audio','Baixar áudio (MP3)'],['video','Baixar vídeo (MP4)']]){if(f[kind]){const link=document.createElement('a');link.className='secondary';link.href='/api/admin/films/'+encodeURIComponent(f.id)+'/download/'+kind;link.setAttribute('download','');link.textContent=label;link.setAttribute('aria-label',label+' de '+f.title);downloadGroup.append(link)}else{const msg=document.createElement('p');msg.textContent=kind==='audio'?'Áudio ainda não cadastrado.':'Vídeo ainda não cadastrado.';downloadGroup.append(msg)}}if(f.mode==='external')contentGroup.append(individualVideo);const orderGroup=document.createElement('div');orderGroup.className='film-action-group';const orderHeading=document.createElement('h3');orderHeading.textContent='Ordem de exibição';orderGroup.append(orderHeading);const dangerGroup=document.createElement('div');dangerGroup.className='film-action-group film-danger';const dangerHeading=document.createElement('h3');dangerHeading.textContent='Remoção';del.textContent='Remover curta';dangerGroup.append(dangerHeading,del);options.append(summary,contentGroup,downloadGroup,orderGroup,dangerGroup);row.append(head,options);for(const [d,t] of [[-1,"Subir"],[1,"Descer"]]){const b=document.createElement("button");b.textContent=t;b.setAttribute("aria-label",t+" "+f.title);b.onclick=async()=>{try{await api("films/"+f.id+"/order",json("PATCH",{direction:d}));await refresh()}catch(e){say("uploadStatus",e.message)}};b.disabled=d===-1?s.films[0]?.id===f.id:s.films.at(-1)?.id===f.id;orderGroup.append(b)}list.append(row)}}
 const uploadForm=$('upload');const addFilmButton=document.createElement('button');addFilmButton.type='button';addFilmButton.id='addFilmButton';addFilmButton.className='primary';addFilmButton.textContent='+ Adicionar curta';addFilmButton.setAttribute('aria-controls','upload');addFilmButton.setAttribute('aria-expanded','false');const addFilmBar=document.createElement('div');addFilmBar.className='actions';addFilmBar.append(addFilmButton);$('filmList').before(addFilmBar);const cancelAdd=document.createElement('button');cancelAdd.type='button';cancelAdd.textContent='Cancelar cadastro';const originalUploadButton=uploadForm.querySelector('button');uploadForm.append(cancelAdd);uploadForm.hidden=true;function toggleAdd(open){uploadForm.hidden=!open;addFilmButton.setAttribute('aria-expanded',String(open));if(open){uploadForm.scrollIntoView({block:'nearest'});$('title').focus()}else addFilmButton.focus()}addFilmButton.onclick=()=>toggleAdd(uploadForm.hidden);cancelAdd.onclick=()=>{if(originalUploadButton.disabled)return;toggleAdd(false)};uploadForm.addEventListener('keydown',e=>{if(e.key==='Escape'&&!originalUploadButton.disabled){e.preventDefault();toggleAdd(false)}});$('filmList').before(uploadForm);
 $('upload').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;try{say('uploadStatus','Enviando arquivos…');const f=await api('films',json('POST',{title:$('title').value,mode:$('filmMode').value}));for(const [kind,id] of ($('filmMode').value==='external'?[['audio','audioFile']]:[['video','videoFile'],['audio','audioFile']]))await api('films/'+f.id+'/'+kind,{method:'PUT',headers:adminHeaders(),body:$(id).files[0]});say('uploadStatus','Curta cadastrado.');e.target.reset();$('filmMode').onchange();toggleAdd(false)}catch(e){say('uploadStatus',e.message+' — remova o cadastro incompleto e tente novamente.')}finally{button.disabled=false;await refresh().catch(()=>{})}};
 $('filmMode').onchange=()=>{const integrated=$('filmMode').value==='integrated';$('videoField').hidden=!integrated;$('videoFile').required=integrated};$('filmMode').onchange();
 $('externalPlay').onclick=()=>{if(!external()||extPlaying)return;preview.pause();if(selected.audioDuration&&extPos>=selected.audioDuration)extPos=0;extStart=performance.now();extPlaying=true;timeline.hidden=false;paintTimeline();send(true)};$('externalPause').onclick=()=>{extPos=extTime();extPlaying=false;send(true)};$('externalSeek').onclick=()=>{if(!external())return;extPos=Math.max(0,Math.min(selected.audioDuration||86400,Number($('externalPosition').value)||0));extStart=performance.now();send(true)};setInterval(()=>{if(!external())return;const t=extTime();say('externalClock',Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'));if(extPlaying&&selected.audioDuration&&t>=selected.audioDuration){extPos=t;extPlaying=false;send(true)}else if(extPlaying)send()},250);
 let qrObject=null,qrGeneration=0;
 async function qr(){
   const generation=++qrGeneration;
   $('downloadQr').removeAttribute('href');$('downloadQr').hidden=true;$('qr').hidden=true;
   try{
     const u=new URL($('visitorUrl').value.trim()||new URL('/ouvir',location.href).href);
     if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Informe um endereço HTTP ou HTTPS válido.');
     $('visitorUrl').value=u.href;$('visitorLink').href=u.href;say('shortUrl',u.href);say('qrStatus','Gerando QR Code…');
     const response=await fetch('/api/qr?url='+encodeURIComponent(u.href),{cache:'no-store'});
     if(!response.ok||!response.headers.get('content-type')?.startsWith('image/png'))throw Error('O servidor não conseguiu gerar a imagem.');
     const blob=await response.blob();if(generation!==qrGeneration)return;
     if(qrObject)URL.revokeObjectURL(qrObject);qrObject=URL.createObjectURL(blob);
     $('qr').src=qrObject;$('qr').hidden=false;$('downloadQr').href=qrObject;$('downloadQr').hidden=false;say('qrStatus','QR Code gerado. Teste o acesso em outro dispositivo.');
   }catch(e){if(generation===qrGeneration)say('qrStatus','Não foi possível gerar o QR Code. '+e.message+' Tente novamente.')}
 }
 $('makeQr').onclick=qr;
 $('visitorUrl').value=new URL('/ouvir',location.href).href;
 api('address').then(a=>{$('visitorUrl').value=a.publicUrl||(location.protocol==='https:'?new URL('/ouvir',location.href).href:a.url);say('networkStatus',a.publicUrl||location.protocol==='https:'?'Endereço público HTTPS configurado. Teste com Wi-Fi desligado.':'Rede local. Para 4G/5G, configure HTTPS.');return qr()}).catch(()=>{say('networkStatus','Usando o endereço desta hospedagem.');qr()});
 for(const event of ['play','playing','pause','seeking','seeked','ended','waiting'])video.addEventListener(event,()=>{if(event==='waiting'&&selected){video.pause();say('projectionStatus','Vídeo aguardando dados; retome quando estiver pronto.')}send(true)});video.addEventListener('timeupdate',()=>send());video.addEventListener('error',()=>say('projectionStatus','Falha ao abrir o vídeo. Verifique o formato MP4/H.264.'));
 $('full').onclick=()=>{if(video.requestFullscreen)video.requestFullscreen().catch(()=>{});else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen()};$('testAudio').onclick=()=>{if(!selected)return;if(external()){extPos=extTime();extPlaying=false;send(true)}video.pause();preview.hidden=false;preview.play().catch(()=>say('projectionStatus','Não foi possível reproduzir o áudio.'))};video.addEventListener('play',()=>{if(!combined)preview.pause()});
 $('rehearsal').onchange=async()=>{if(external()){extPos=extTime();extPlaying=false}video.pause();await queue;try{await api('control',json('POST',{film:null,position:0,playing:false}));rehearsal=$('rehearsal').checked;combined=false;preview.pause();say('projectionStatus',rehearsal?'Ensaio local ativo.':'Modo público ativo.');if(!rehearsal)send(true)}catch(e){$('rehearsal').checked=rehearsal;say('projectionStatus',e.message)}};
 $('syncPreview').onclick=()=>{if(!selected||!rehearsal){say('projectionStatus','Ative o ensaio local primeiro.');return}combined=true;preview.hidden=false;preview.currentTime=video.currentTime;preview.play().catch(()=>{});video.play().catch(()=>{});};
 for(const ev of ['pause','ended'])video.addEventListener(ev,()=>{if(combined)preview.pause()});video.addEventListener('seeked',()=>{if(combined)preview.currentTime=video.currentTime});video.addEventListener('timeupdate',()=>{if(combined&&!video.paused){if(Math.abs(preview.currentTime-video.currentTime)>.35)preview.currentTime=video.currentTime;if(preview.paused)preview.play().catch(()=>{})}});

 // External projection: operator-controlled cue, fine adjustment and compact operation.
 const extPanel=$('externalControls');
 const presentButton=document.createElement('button');presentButton.type='button';presentButton.textContent='Repetir apresentação com Iris';presentButton.id='adminPresentIntro';const presentStatus=document.createElement('p');presentStatus.setAttribute('role','status');presentButton.onclick=async()=>{if(!selected||rehearsal||extPlaying||(!external()&&!video.paused))return;const fid=selected.id;presentButton.dataset.busy='true';presentButton.disabled=true;try{await queue;if(selected?.id!==fid||extPlaying||rehearsal)return;await api('control/introduction',json('POST',{film:fid}));presentStatus.textContent='Comando enviado aos visitantes. Aguarde a leitura antes de iniciar o curta.'}catch(e){presentStatus.textContent=e.message}finally{delete presentButton.dataset.busy;presentButton.disabled=rehearsal||extPlaying}};extPanel.prepend(presentButton,presentStatus);setInterval(()=>{presentButton.hidden=!selected||!Object.values(selected.introduction||{}).some(v=>typeof v==='string'&&v.trim());presentButton.disabled=!!presentButton.dataset.busy||rehearsal||extPlaying},500);
 const timeline=document.createElement('div');timeline.className='event-editor';timeline.hidden=true;timeline.style.margin='12px 0';const timelineLabel=document.createElement('label');timelineLabel.htmlFor='adminTimeline';timelineLabel.textContent='Linha do tempo da audiodescrição';const slider=document.createElement('input');slider.type='range';slider.id='adminTimeline';slider.min='0';slider.step='0.1';slider.max='0';slider.value='0';slider.style.width='100%';const times=document.createElement('p');times.style.fontVariantNumeric='tabular-nums';times.style.fontSize='1.3rem';times.style.fontWeight='700';slider.style.accentColor='#ffe500';const fmt=n=>{const seconds=Math.max(0,Math.round(n));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')};let scrubbing=false;const paintTimeline=()=>{if(!external())return;const total=selected.audioDuration||0,t=scrubbing?Number(slider.value):extTime();slider.max=String(total);slider.disabled=!total;if(!scrubbing)slider.value=String(t);slider.setAttribute('aria-valuetext',fmt(t)+' de '+fmt(total));times.textContent=fmt(t)+' / '+fmt(total)+' · Restam '+fmt(Math.max(0,total-t));};slider.addEventListener('input',()=>{scrubbing=true;paintTimeline()});slider.addEventListener('change',()=>{if(!external())return;extPos=Number(slider.value);extStart=performance.now();$('externalPosition').value=extPos.toFixed(1);scrubbing=false;paintTimeline();send(true)});slider.addEventListener('blur',()=>{scrubbing=false;paintTimeline()});timeline.append(timelineLabel,slider,times);$('externalPause').after(timeline);$('externalClock').hidden=true;setInterval(paintTimeline,250);
 const cue=document.createElement('p');cue.setAttribute('role','status');cue.textContent='Selecione um curta e inicie junto com o telão.';
 const controls=document.createElement('div');controls.setAttribute('role','group');controls.setAttribute('aria-label','Ajuste fino da audiodescrição');
 for(const delta of [-1,-.5,-.1,.1,.5,1]){
   const b=document.createElement('button');b.type='button';b.textContent=(delta>0?'+':'')+delta.toLocaleString('pt-BR')+' s';
   b.setAttribute('aria-label',(delta>0?'Adiantar ':'Atrasar ')+Math.abs(delta).toLocaleString('pt-BR')+' segundos');
   b.onclick=()=>{if(!external())return;extPos=Math.max(0,Math.min(selected.audioDuration||86400,extTime()+delta));extStart=performance.now();$('externalPosition').value=extPos.toFixed(1);cue.textContent='Posição ajustada para '+extPos.toFixed(1)+' segundos.';send(true)};controls.append(b);
 }
 extPanel.append(cue,controls);
 $('externalPlay').textContent='Iniciar audiodescrição junto ao telão';
 $('externalPause').textContent='Pausar audiodescrição';
 const quick=document.createElement('button');quick.type='button';quick.textContent='Modo operação da mostra';quick.setAttribute('aria-pressed','false');quick.hidden=true;
 const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Operação da mostra');const heading=document.createElement('h2');heading.textContent='Projeção externa';const close=document.createElement('button');close.type='button';close.textContent='Voltar ao painel';const spot=document.createComment('external-controls-location');extPanel.before(spot);const nextProxy=document.createElement('button');nextProxy.type='button';nextProxy.textContent='Preparar próximo curta';nextProxy.onclick=()=>{$('nextFilm').click()};const status=document.createElement('p');status.setAttribute('role','status');const liveMetrics=document.createElement('p');dialog.append(heading,close,status,liveMetrics,nextProxy);document.body.append(dialog);extPanel.before(quick);
 quick.onclick=()=>{if(!external())return;dialog.insertBefore(extPanel,nextProxy);dialog.showModal();quick.setAttribute('aria-pressed','true');$('externalPlay').focus()};
 close.onclick=()=>dialog.close();dialog.addEventListener('close',()=>{spot.after(extPanel);quick.setAttribute('aria-pressed','false');quick.focus()});
 document.addEventListener('keydown',e=>{if(!dialog.open||!external()||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.code!=='Space'||e.target.closest?.('input,textarea,select,button,a,[contenteditable]'))return;e.preventDefault();(extPlaying?$('externalPause'):$('externalPlay')).click()});
 setInterval(()=>{quick.hidden=!external();if(dialog.open&&!external()){dialog.close();return}if(external()){const msg=selected.title+' — '+(extPlaying?'Em reprodução':'Aguardando ou pausado');if(status.textContent!==msg)status.textContent=msg;if(dialog.open){const metrics=$('metrics').textContent;if(liveMetrics.textContent!==metrics)liveMetrics.textContent=metrics;}}},500);
 $('nextFilm').onclick=()=>{const i=program.findIndex(f=>f.id===selected?.id);const next=program.findIndex((f,j)=>j>i&&ready(f));if(next<0){say('projectionStatus','Fim da programação.');return} $('filmList').children[next].querySelector('button').click();};
 setInterval(async()=>{try{const m=await api('metrics',{headers:adminHeaders()});$('metricConnected').textContent=m.connected;$('metricReady').textContent=m.ready;$('metricDrift').textContent=m.meanDrift===null?'—':m.meanDrift+' s';$('metricOut').textContent=m.outOfSync;say('metrics',`${m.connected} conectados · ${m.ready} com áudio preparado · desvio médio ${m.meanDrift===null?'—':m.meanDrift+' s'} · ${m.outOfSync} acima de 350 ms`)}catch(e){say('metrics',e.message)}},3000); 
 $('finish').onclick=async()=>{extPlaying=false;$('externalControls').hidden=true;video.pause();preview.pause();version++;selected=null;await queue;try{await api('control',json('POST',{film:null,position:0,playing:false,ended:true}));video.removeAttribute('src');video.load();say('projectionStatus','Sessão encerrada.')}catch(e){say('projectionStatus',e.message)}};refresh().catch(e=>say('uploadStatus',e.message));
}
if(mode==='visitor'){
 const audio=$('audio');audio.defaultPlaybackRate=1;audio.playbackRate=1;audio.addEventListener('ratechange',()=>{if(audio.defaultPlaybackRate!==1)audio.defaultPlaybackRate=1;if(audio.playbackRate!==1)audio.playbackRate=1});const player=document.querySelector('.player');const syncWave=()=>player.classList.toggle('is-playing',!audio.paused&&!audio.ended&&audio.readyState>=2);for(const ev of ['playing','pause','ended','waiting','emptied'])audio.addEventListener(ev,syncWave);audio.addEventListener('waiting',()=>player.classList.remove('is-playing'));const visitorId=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');let enabled=false,current=null,last=null,busy=false,received=0,blocked=false,programKey='',online=false,source='',playPending=false;let latestSnapshot=null, lastNotice='', ws=null, reconnectTimer=null, nextPreload=null;let lastSeekAt=-Infinity, pendingExplicitSeek=false;let seenIntroduction=null;let lastServerTime=0,connectionEpoch=0,wsFailures=0,closed=false,mediaFailed=false;const preload=new Audio();preload.preload='auto';
 function target(){if(!last)return 0;return Math.max(0,last.position+(last.playing?(performance.now()-received)/1000:0)+Math.max(-3,Math.min(3,Number($('offset').value)||0)))}
 async function apply(force=false){if(!online||!last||!enabled||!current||!source||mediaFailed)return;const t=target();if(audio.readyState>=1){const p=Math.min(t,Number.isFinite(audio.duration)?audio.duration:t);const drift=p-audio.currentTime;if(force)pendingExplicitSeek=true;if(!audio.seeking&&(pendingExplicitSeek||(audio.readyState>=3&&drift>2&&performance.now()-lastSeekAt>8000))){try{if(Math.abs(drift)>.15){audio.currentTime=p;lastSeekAt=performance.now()}pendingExplicitSeek=false}catch{}audio.playbackRate=1}else{audio.playbackRate=1} }if(last.ended||!last.playing|| (Number.isFinite(audio.duration)&&t>=audio.duration)){audio.pause();return}if(audio.paused&&!blocked&&!playPending){playPending=true;const requested=source,epoch=connectionEpoch;try{await audio.play();if(!enabled||!online||requested!==source||epoch!==connectionEpoch||last?.ended||!last?.playing){audio.pause();return}say('audioStatus','Audiodescrição ativada.')}catch(err){if(requested!==source||epoch!==connectionEpoch||!enabled||!online)return;if(err.name==='AbortError')return;if(err.name!=='NotAllowedError'){mediaFailed=true;say('audioStatus','Falha na reprodução. Use Sincronizar novamente para recuperar o áudio.');return}blocked=true;say('audioStatus','Toque em Ativar audiodescrição para permitir o áudio neste dispositivo.');$('activate').textContent='Ativar audiodescrição';$('activate').setAttribute('aria-pressed','false')}finally{playPending=false}}}
 function describeAudio(s, film) {
   if (s?.ended) return 'Mostra encerrada.';
   if (!enabled) return 'Audiodescrição desativada.';
   if (!s) return 'Audiodescrição ativada. Aguardando conexão com a sessão.';
   if (!film) return 'Audiodescrição ativada. Aguardando o próximo curta.';
   if (!film.audio) return 'O curta atual está sem faixa de audiodescrição.';
   if (!s.playing) return 'Audiodescrição ativada. Aguardando a exibição do curta.';
   return 'Audiodescrição ativada. Preparando a reprodução.';
 }
 async function updateSession(s, start=performance.now()) {
   if (closed||navigator.onLine===false) return;
   if (!s || !Array.isArray(s.films) || !Number.isFinite(s.position) || !Number.isFinite(s.serverTime)) throw Error('Estado inválido');
   if (s.serverTime < lastServerTime && online) return;
   const recovering=!online&&!!latestSnapshot;
   const previous = last, previousReceived=received;
   lastServerTime = s.serverTime;
   received = performance.now();
   if (s.playing) s.position += Math.min(.75, Math.max(0, (received-start)/2000));
   last = latestSnapshot = s;
   online = true;

   const eventProgram = s.eventProgram || {};
   say('eventProgramTitle', eventProgram.title || '');
   say('eventProgramText', eventProgram.text || 'O programa completo ainda não foi publicado.');
   const items = s.films.map(film => film.title + (film.id === s.film ? ' — curta atual' : ''));
   const key = JSON.stringify(items);
   if (key !== programKey) {
     programKey = key;
     $('eventFilmEmpty').hidden = $('visitorProgramEmpty').hidden = items.length > 0;
     $('visitorProgram').hidden = items.length === 0;
     say('visitorProgramEmpty','A programação da mostra ainda não foi publicada.');
     $('eventFilmList').replaceChildren(...items.map(text => {
       const item = document.createElement('li');
       item.textContent = text;
       return item;
     }));
     $('visitorProgram').replaceChildren(...items.map((text, index) => {
       const item = document.createElement('li');
       item.textContent = text;
       if (s.films[index].id === s.film) item.setAttribute('aria-current', 'true');
       return item;
     }));
   }

   const index = s.films.findIndex(film => film.id === s.film);
   const film = s.films[index], next = s.films[index + 1];
   const upcoming = versionedAudio(next)||null;
   if(upcoming !== nextPreload){
     nextPreload=upcoming;
     preload.pause();preload.removeAttribute('src');preload.load();
   }
   let notice = 'Aguardando o início da mostra.';
   if (s.ended) notice = 'A mostra audiovisual foi encerrada.';
   else if (film) {
     notice = (s.playing ? 'Em exibição: ' : 'Curta selecionado ou pausado: ') + film.title;
     if (next) notice += '. Próximo curta: ' + next.title;
   }
   if (notice !== lastNotice) {
     lastNotice = notice;
     say('sessionNotice', notice);
   }
   say('connection','Conectado à sessão');
   say('filmTitle', s.ended ? 'Mostra encerrada' : film?.title || 'Aguardando o próximo curta');

   const intro=$('filmIntroduction');
   const info=film?.introduction;
   intro.hidden=!info||!Object.values(info).some(v=>typeof v==='string'&&v.trim())||s.playing||s.ended;
   const introText=info?['Título: '+film.title,info.synopsis,info.theme&&'Temática: '+info.theme,info.team&&'Equipe de elaboração: '+info.team,info.advisors&&'Equipe de orientação: '+info.advisors,info.warning&&'Aviso de conteúdo: '+info.warning].filter(Boolean).join('\n'):'';
   say('filmIntroductionText',introText);
   if(previous?.film!==s.film&&previous?.film)document.dispatchEvent(new CustomEvent('sonora:stopvoice'));
   const cmd=s.introductionCommand;
   const shouldPresent=cmd?.id&&cmd.id!==seenIntroduction&&enabled&&!s.playing&&!s.ended&&cmd.film===film?.id&&introText;

   const nextSource = versionedAudio(film);
   const sourceChanged = current !== (film?.id ?? null) || source !== nextSource;
   if (sourceChanged) {
     audio.pause();
     const hadSource = !!source;
     current = film?.id ?? null;
     source = nextSource;
     pendingExplicitSeek=true;lastSeekAt=-Infinity;
     mediaFailed = false;
     connectionEpoch++;
     if (source) audio.src = source;
     else audio.removeAttribute('src');
     if (source || hadSource) audio.load();
   }
   if(recovering&&source&&!sourceChanged){
     pendingExplicitSeek=true;lastSeekAt=-Infinity;
     if(mediaFailed||audio.error){mediaFailed=false;audio.src=source;audio.load();}
   }
   if (!film || s.ended || (!blocked && !mediaFailed && (sourceChanged || previous?.playing !== s.playing))) {
     say('audioStatus', describeAudio(s, film));
   }
   if(s.playing&&!previous?.playing)document.dispatchEvent(new CustomEvent('sonora:stopvoice'));
   const expected=previous?previous.position+(previous.playing?(received-previousReceived)/1000:0):s.position;const deliberateBackward=previous&&s.position<previous.position-3&&s.revision!==previous.revision;void apply(recovering || sourceChanged || deliberateBackward || (previous&&s.position-expected>3));

   const duration = audio.readyState >= 1 && Number.isFinite(audio.duration) ? audio.duration : film?.audioDuration;
   const showTime = !!source && !s.ended && duration > 0;
   $('sessionTimeline').hidden = $('sessionTimes').hidden = !showTime;
   if (showTime) {
     const position = Math.floor(Math.min(target(), duration));
     $('progress').style.width = (100 * position / duration) + '%';
     $('totalTime').textContent = Math.floor(Math.round(duration)/60) + ':' + String(Math.round(duration)%60).padStart(2,'0');
     $('clock').textContent = Math.floor(position/60) + ':' + String(position%60).padStart(2,'0');
     say('accessibleTime','Tempo atual: ' + Math.floor(position/60) + ' minutos e ' + (position%60) + ' segundos.');
   } else {
     say('accessibleTime','');
   }
   document.dispatchEvent(new CustomEvent('sonora:session', {detail: {
     online, enabled, blocked, program:s.films.length, film:film?.title || '', playing:s.playing,
     ended:!!s.ended, eventProgram:{title:eventProgram.title || ''}
   }}));
   if(shouldPresent){seenIntroduction=cmd.id;document.dispatchEvent(new CustomEvent('sonora:presentIntroduction'));}
 }
 function disconnected(){if(!online)return;online=false;connectionEpoch++;last=null;pendingExplicitSeek=true;audio.pause();say('connection','Conexão interrompida. Tentando reconectar…');document.dispatchEvent(new CustomEvent('sonora:session',{detail:{online:false,enabled,blocked,program:latestSnapshot?.films?.length||0,ended:!!latestSnapshot?.ended,playing:false}}))}
 async function poll(){if(busy||closed||navigator.onLine===false)return;busy=true;const start=performance.now(),epoch=connectionEpoch;try{const s=await api('state');if(epoch===connectionEpoch)await updateSession(s,start)}catch{if(performance.now()-received>15000){disconnected();if(!online)say('connection','Servidor indisponível. Tentando reconectar…')}}finally{busy=false}}
 function connectWS(){if(!window.WebSocket||closed||navigator.onLine===false||ws)return;try{const socket=new WebSocket((location.protocol==='https:'?'wss:':'ws:')+'//'+location.host+'/ws/state');ws=socket;socket.onopen=()=>{wsFailures=0};socket.onmessage=e=>{if(ws!==socket)return;try{const state=JSON.parse(e.data);updateSession(state).catch(()=>{})}catch{}};socket.onclose=()=>{if(ws!==socket)return;ws=null;clearTimeout(reconnectTimer);if(!closed){reconnectTimer=setTimeout(connectWS,Math.min(30000,1000*2**Math.min(++wsFailures,5)));poll()}};socket.onerror=()=>socket.close()}catch{ws=null}}
 audio.addEventListener('loadedmetadata',()=>apply(true));audio.addEventListener('canplay',()=>{if(enabled&&last?.playing&&!blocked)void apply()});audio.addEventListener('error',()=>{mediaFailed=true;say('audioStatus','Áudio indisponível. Use Sincronizar novamente para tentar outra vez.');audio.pause()});
 $('activate').onclick=async()=>{if(enabled&&!blocked){enabled=false;connectionEpoch++;audio.pause();document.dispatchEvent(new CustomEvent('sonora:stopvoice'));$('activate').textContent='Ativar audiodescrição';$('activate').setAttribute('aria-pressed','false');say('audioStatus','Audiodescrição desativada.');return}enabled=true;blocked=false;mediaFailed=false;$('activate').textContent='Desativar audiodescrição';$('activate').setAttribute('aria-pressed','true');if(audio.error&&source){audio.src=source;audio.load()}say('audioStatus',describeAudio(last,last?.films.find(film=>film.id===current)));const cmd=last?.introductionCommand;if(cmd?.id&&cmd.id!==seenIntroduction&&!last.playing&&!last.ended&&cmd.film===current&&$('filmIntroductionText').textContent){seenIntroduction=cmd.id;document.dispatchEvent(new CustomEvent('sonora:presentIntroduction'));}else{document.dispatchEvent(new CustomEvent('sonora:prepareVoice'));}await apply(true)};
 $('preloadAudio').onclick=()=>{if(!nextPreload){say('preloadStatus','Nenhum próximo áudio disponível.');return}if(navigator.connection?.saveData){say('preloadStatus','Economia de dados ativa. Preparação automática não realizada.');return}preload.src=nextPreload;preload.load();say('preloadStatus','Preparando o próximo áudio. O navegador determina quanto pode carregar.')};preload.addEventListener('canplay',()=>say('preloadStatus','Próximo áudio disponível para iniciar.'));preload.addEventListener('error',()=>say('preloadStatus','Não foi possível preparar o próximo áudio.')); $('volume').oninput=()=>{audio.volume=Number($('volume').value)};$('offset').onchange=()=>apply(true);$('resync').onclick=async()=>{mediaFailed=false;if(audio.error&&source){audio.src=source;audio.load()}await poll();await apply(true);if(!online)say('audioStatus','Sem conexão. A sincronização será retomada quando o servidor responder.');else if(blocked)say('audioStatus','Toque em Ativar audiodescrição para liberar a reprodução.');};document.addEventListener('visibilitychange',()=>{if(!document.hidden)poll()});window.addEventListener('offline',()=>{disconnected();ws?.close()});window.addEventListener('online',()=>{poll();connectWS()});poll();connectWS();const tick=setInterval(()=>{if(closed)return;const age=performance.now()-received;if(age>15000){disconnected();if(ws?.readyState===WebSocket.OPEN)ws.close()}if(age>4000||!ws||ws.readyState!==WebSocket.OPEN)poll()},1000);const presenceTimer=setInterval(()=>{if(closed||!online)return;api('presence',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:visitorId,ready:online&&enabled&&!blocked&&audio.readyState>=2,drift:current&&last?.playing?audio.currentTime-target():null})}).catch(()=>{})},5000);window.addEventListener('pagehide',()=>{closed=true;clearInterval(tick);clearInterval(presenceTimer);clearTimeout(reconnectTimer);ws?.close();audio.pause()});window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()}); 
}


// Leitura voluntária em voz alta, sem ler campos privados ou interromper o filme.
(function initReader(){
 if(mode==='admin'||mode==='login'||location.pathname.startsWith('/admin')){try{window.speechSynthesis?.cancel()}catch{}return;}
 const synth=window.speechSynthesis, supported=!!synth&&typeof window.SpeechSynthesisUtterance==='function';
 const panel=$('readerPanel'), status=$('readerStatus'), pause=$('readerPause'), repeat=$('readerRepeat');
 let chunks=[], index=0, generation=0, running=false, paused=false, lastScope='page', utterance=null, controlUtterance=null, speechTimer=null, speechWatchdog=null, sessionPlaying=false, microphoneActive=false, lastAnnounce='', lastAnnounceAt=0;
 let screenReader=readPref('cine-screen-reader')==='1';
 let speakControls=!screenReader&&readPref('cine-speak-controls')!=='0';
 const voiceButton=$('speakControls');
 function voiceChoice(){
   const normalize=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
   const female=/\b(maria|luciana|francisca|helena|fernanda|joana|vitoria|female|feminina|woman|camila|leticia|thalia|ines|beatriz|raquel|sara|amanda|alice|sofia|julia|ana)\b/;
   let voices=[];try{voices=synth?.getVoices()||[]}catch{}
   const pt=voices.filter(v=>/^pt(?:[-_]|$)/i.test(v.lang||''));
   const ranked=pt.sort((a,b)=>Number(female.test(normalize(b.name)))-Number(female.test(normalize(a.name)))||Number(/^pt[-_]br$/i.test(b.lang))-Number(/^pt[-_]br$/i.test(a.lang))||Number(/natural|premium|enhanced|neural/i.test(b.name))-Number(/natural|premium|enhanced|neural/i.test(a.name)));
   const voice=ranked[0];return {voice,female:!!voice&&female.test(normalize(voice.name))};
 }
 function voiceNotice(){
   const {voice,female}=voiceChoice();
   if($('irisVoiceStatus'))say('irisVoiceStatus',!supported?'Síntese de voz indisponível. Utilize o leitor de tela.':voice?(female?'Voz feminina selecionada: ':'Voz em português disponível (gênero não confirmado): ')+voice.name+'.':'O navegador ainda não listou vozes em português. A Iris tentará usar a voz padrão com idioma português do Brasil.');
   return voice;
 }
 if(supported)synth.addEventListener?.('voiceschanged',voiceNotice);
 voiceNotice();
 function spokenDurations(text){
   return String(text).replace(/(?<![\d:])(\d{1,2}):([0-5]\d)(?![\d:])/g,(_,m,s)=>{const minutes=Number(m),seconds=Number(s);return minutes+' '+(minutes===1?'minuto':'minutos')+' e '+seconds+' '+(seconds===1?'segundo':'segundos')});
 }
 function makeSpeech(text,scope,useDefault=false){
   const {voice}=voiceChoice();
   const u=new SpeechSynthesisUtterance(spokenDurations(text));u.lang=useDefault?'pt-BR':voice?.lang||'pt-BR';if(voice&&!useDefault)u.voice=voice;
   const friendly=typeof scope==='string'&&scope.startsWith('iris');
   u.rate=Number($(friendly?'irisRate':'readerRate').value)||1;
   u.pitch=friendly?1.08:1;u.volume=1;
   return u;
 }
 function announce(text,done,force=false){
   if(!supported||screenReader||(!speakControls&&!force)||filmAudible()||running||!text){if(done)done();return}
   if(sessionPlaying||microphoneActive){if(done)done();return}const now=performance.now();if(!done&&(controlUtterance|| (lastAnnounce===text&&now-lastAnnounceAt<1500))){return}lastAnnounce=text;lastAnnounceAt=now;if(controlUtterance)synth.cancel();const u=makeSpeech(text);if(!u){if(done)done();return}controlUtterance=u;
   let finished=false;const finish=()=>{if(finished)return;finished=true;if(controlUtterance===u)controlUtterance=null;if(done)done()};
   u.onend=finish;u.onerror=finish;try{synth.speak(u)}catch{finish()}
   if(done)setTimeout(finish,1800);
 }
 function renderVoice(){voiceButton.setAttribute('aria-pressed',String(speakControls));voiceButton.textContent='Voz dos botões: '+(speakControls?'ligada':'desligada')}
 renderVoice();
 const srButton=$('screenReaderMode');
 function renderSR(){srButton.setAttribute('aria-pressed',String(screenReader));srButton.textContent='Modo leitor de tela: '+(screenReader?'ligado':'desligado');voiceButton.disabled=screenReader;renderVoice()}
 renderSR();
 srButton.onclick=()=>{screenReader=!screenReader;writePref('cine-screen-reader',screenReader?'1':'0');if(screenReader){speakControls=false;stop('Modo leitor de tela ativado.');controlUtterance=null}else{speakControls=readPref('cine-speak-controls')!=='0'}renderSR();$('controlVoiceStatus').textContent=screenReader?'Modo leitor de tela ativado. Voz dos botões desativada.':'Modo leitor de tela desativado.'};
 voiceButton.addEventListener('click',()=>{speakControls=!speakControls;writePref('cine-speak-controls',speakControls?'1':'0');renderVoice();if(!speakControls&&controlUtterance){synth.cancel();controlUtterance=null}if(!supported)$('controlVoiceStatus').textContent='Voz indisponível neste navegador. Utilize um leitor de tela.'});
 const readingActions=new Set(['readFilmIntroduction','irisRetryVoice','irisShortcut','irisStartMic','irisStartText','irisStartWelcome','irisStartAccess','irisAccessMenu','irisAudioMenu','irisToolsBack','irisOpen','irisStop','irisHelp','irisHuman','irisDescriptionPlay','irisWelcomePlay','irisVoiceTest','irisSpeak','irisMic','irisSend','readEventProgram','adminLogout','tutorial','sessionInfo','headphoneTest','stopTest','readPage','readProgram','readMetrics','readNav','readerRepeat','readerPause','readerStop']);
 document.addEventListener('click',e=>{
   const el=e.target instanceof Element?e.target.closest('button,a[href],summary,input[type=radio],input[type=checkbox]'):null;
   if(!el||el.disabled||el.closest('[hidden]')||!speakControls||!supported)return;
   if(el.id==='speakControls')return;
   if(readingActions.has(el.id)||el.dataset.irisAction)return; // Os controles de leitura têm seus próprios anúncios, sem cancelar a narração.
   if(el.matches('input[type=radio],input[type=checkbox]'))return; // change cobre mouse e teclado.
   const text=(el.getAttribute('aria-label')||el.textContent||'').trim().replace(/\s+/g,' ');
   if(!text||filmAudible()||running)return;
   if(el.matches('a[href]')&&!e.defaultPrevented&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&!el.hasAttribute('download')&&(!el.target||el.target==='_self')){
     const url=new URL(el.href,location.href);
     if(url.origin===location.origin&&url.pathname===location.pathname&&url.search===location.search&&url.hash){announce(text);return}
     if(url.origin===location.origin&&url.pathname==='/'&&(url.search!==location.search||!url.hash)){e.preventDefault();announce(text,()=>location.assign(url.href));return}
   }
   announce(text);
 });
 document.addEventListener('change',e=>{
   const el=e.target;
   if(!(el instanceof Element)||!el.matches('input[type=radio],input[type=checkbox],select'))return;
   if(el.type==='radio'&&!el.checked)return;
   const label=el.labels&&el.labels[0]?el.labels[0].textContent.trim():el.getAttribute('aria-label')||'Opção';
   const value=el.tagName==='SELECT'?el.selectedOptions[0]?.textContent:el.type==='checkbox'?(el.checked?'marcado':'desmarcado'):'selecionado';
   announce(label+'. '+value);
 });
 function filmAudible(){return ['audio','preview','video','testSample'].some(id=>{const m=$(id);return m&&!m.paused&&!m.ended})}
 let irisMonitor=null;
 function irisSpeaking(on){const p=$('irisPortrait');if(!p)return;const next=String(on);if(p.dataset.speaking!==next){p.dataset.speaking=next;document.dispatchEvent(new CustomEvent('sonora:iris-speaking',{detail:on}));}if($('irisSpeechIndicator')&&p.dataset.visualState!=='listening'){const label=on?'Iris está falando…':'Pronta para conversar';if($('irisSpeechIndicator').textContent!==label)$('irisSpeechIndicator').textContent=label;}}
 function monitorIris(token){clearInterval(irisMonitor);irisMonitor=setInterval(()=>{if(token!==generation||!running){clearInterval(irisMonitor);irisSpeaking(false);return}irisSpeaking(lastScope.startsWith('iris')&&!paused&&!filmAudible()&&!!synth.speaking&&!synth.paused)},80);}

 function stop(message,cancel=true){const wasActive=running||controlUtterance||utterance;generation++;running=false;paused=false;clearTimeout(speechTimer);clearTimeout(speechWatchdog);clearInterval(irisMonitor);irisSpeaking(false);utterance=null;controlUtterance=null;if(supported&&cancel&&wasActive)synth.cancel();pause.disabled=true;pause.textContent='Pausar leitura';if(message){status.textContent=message;if(lastScope.startsWith('iris'))say('irisWelcomeStatus',message)}}
 function visible(el){return !el.closest('[hidden],[aria-hidden="true"]')&&el.getClientRects().length>0}
 function parts(root){return Array.from(root.querySelectorAll('h1,h2,h3,p,li,label,summary,dt,dd,.film strong')).filter(el=>visible(el)&&!el.closest('.reader-panel')&&!el.querySelector('input[type=password]')).map(el=>el.textContent.trim()).filter(Boolean)}
 function content(scope){
   if(scope==='irisFilmIntroduction')return [$('filmIntroductionText').textContent];
   if(scope==='irisDescription')return [$('irisOfficialDescription').textContent];
   if(scope==='irisWelcome')return [$('irisWelcome').textContent,'Você pode fazer uma pergunta por voz ou texto, ou escolher uma das opções de acessibilidade.'];
   if(scope==='irisVoiceTest')return ['Olá! Que bom ter você aqui. Eu sou a Iris. Estou aqui para ajudar você a aproveitar a mostra.'];
   if(scope==='iris'){const answer=$('irisChat').querySelector('.iris-answer:last-of-type')||Array.from($('irisChat').querySelectorAll('.iris-answer')).at(-1);return [answer?.dataset.speech||answer?.textContent.replace(/^Iris:\s*/i,'')||'Nenhuma resposta disponível.'];}
   if(scope==='eventProgram'){return ['Programa do evento.', $('eventProgramTitle').textContent, $('eventProgramText').textContent,'Ordem de exibição.',...Array.from($('eventFilmList').children).map((el,i)=>'Curta '+(i+1)+'. '+el.textContent),...($('eventFilmList').children.length?[]:['A programação dos curtas ainda não foi cadastrada.'])].filter(Boolean)}
   if(scope==='program'){const list=$('visitorProgram');const items=Array.from(list.children).map((el,i)=>'Curta '+(i+1)+'. '+el.textContent.trim());return ['Programação da mostra.',...(items.length?items:['A programação ainda não foi cadastrada.'])]}
   if(scope==='metrics')return ['Monitoramento da sessão.', $('metrics').textContent.trim()];
   const root=$( ['home','admin','visitor','login'].includes(mode)?mode:'home');
   if(scope==='tutorial')return ['Bem-vindo ao Sonora A D. Conecte seus fones. Selecione Testar áudio e confirme que ouviu o teste. Consulte a programação. Ative a audiodescrição e mantenha a página aberta. O áudio acompanhará a projeção. Se houver perda de conexão, aguarde a reconexão. Você pode usar os controles de acessibilidade e sincronização.'];
   if(scope==='session')return [$('connection').textContent,$('sessionNotice').textContent,$('audioStatus').textContent,$('accessibleTime').textContent];
   const intro=['Sonora AD.'];
   const items=parts(root).filter(t=>!/^Chave do organizador/.test(t)&&!/^O cinema se sente[.!?\s]*$/i.test(t));
   if(mode==='visitor'&&!$('visitorProgram').children.length)items.push('A programação ainda não foi cadastrada.');
   const guide=mode==='home'?'Para participar, selecione Entrar na sessão.':mode==='visitor'?'Use o botão Ativar audiodescrição para ouvir o filme. Você pode consultar a programação e abrir os controles de áudio e sincronização.':mode==='login'?'Informe a chave administrativa para acessar o painel.':'Use os controles para cadastrar áudios, gerar o QR Code, organizar a programação e iniciar ou pausar a sessão.';
   return [...intro,...items,guide,'No menu Acessibilidade, você pode ajustar a aparência, a leitura e a voz.'];
 }
 function splitSpeech(text){
   // Small natural phrases avoid long-utterance limits on browser speech engines.
   const sentences=spokenDurations(text).match(/[^.!?;]+[.!?;]*|[.!?;]+/g)||[String(text)];
   const out=[];let pending='';
   for(const sentence of sentences){for(const word of sentence.trim().split(/\s+/)){if(!word)continue;if(pending&&(pending.length+word.length+1>140)){out.push(pending);pending=''}pending+=(pending?' ':'')+word}if(pending&&/[.!?;]$/.test(pending)){out.push(pending);pending=''}}
   if(pending)out.push(pending);return out;
 }
 function next(token,useDefault=false){
   if(token!==generation||!running||paused)return;
   if(filmAudible()||sessionPlaying){stop('Leitura interrompida para não sobrepor o áudio da sessão.');return}
   if(index>=chunks.length){stop('Leitura concluída.',false);return}
   const u=makeSpeech(chunks[index],lastScope,useDefault);
   utterance=u;const isIris=lastScope.startsWith('iris');let completed=false,started=false;
   const active=()=>token===generation&&running&&utterance===u&&!completed;
   function watchdog(ms){clearTimeout(speechWatchdog);speechWatchdog=setTimeout(()=>{if(active()&&!paused){if(!started&&!useDefault){completed=true;utterance=null;try{synth.cancel()}catch{}next(token,true)}else stop('A voz não respondeu. Toque em Ouvir novamente para tentar outra vez.');}},ms)}
   u.onstart=()=>{if(!active())return;started=true;watchdog(Math.max(18000,Math.ceil(u.text.length/(Math.max(.5,u.rate)*4))*1000));if(isIris&&!paused)irisSpeaking(true)};
   u.onboundary=e=>{if(!active()||!isIris||paused)return;const p=$('irisPortrait');if(p)p.style.setProperty('--mouth-beat',Math.max(.7,Math.min(1.25,(e.charLength||4)/4)))};
   u.onpause=()=>{if(active()){clearTimeout(speechWatchdog);irisSpeaking(false)}};
   u.onresume=()=>{if(active()){watchdog(Math.max(18000,Math.ceil(u.text.length/(Math.max(.5,u.rate)*4))*1000));if(isIris)irisSpeaking(true)}};
   u.onend=()=>{if(!active())return;completed=true;clearTimeout(speechWatchdog);utterance=null;irisSpeaking(false);index++;speechTimer=setTimeout(()=>next(token),100)};
   u.onerror=e=>{if(!active())return;completed=true;if(!started&&!useDefault&&!['canceled','interrupted','not-allowed'].includes(e.error)){utterance=null;next(token,true);return}stop('Não foi possível continuar a voz ('+(e.error||'erro do navegador')+'). Toque em Ouvir novamente ou use seu leitor de tela.')};
   try{if(synth.paused)synth.resume();watchdog(7000);synth.speak(u);if(isIris)monitorIris(token)}catch{stop('Não foi possível iniciar a leitura.')}
 }
 function start(scope){if(microphoneActive){say('irisWelcomeStatus','Finalize o microfone antes de ouvir a Iris.');return;}panel.hidden=false;lastScope=scope;if(screenReader){status.textContent='Modo leitor de tela ativo. Desative esse modo no menu Acessibilidade para ouvir a voz sintetizada.';if(scope.startsWith('iris'))say('irisWelcomeStatus',status.textContent);return}if(!supported){status.textContent='Leitura por voz indisponível neste navegador. Utilize VoiceOver, TalkBack ou outro leitor de tela.';if(scope.startsWith('iris'))say('irisWelcomeStatus',status.textContent);return}voiceNotice();if(filmAudible()||sessionPlaying){stop('A audiodescrição do filme está em reprodução. Desative ou aguarde o áudio para ouvir as informações.');return}stop();chunks=[scope.startsWith('iris')?'':scope==='program'?'Ouvir programação.':scope==='metrics'?'Ouvir indicadores.':scope==='tutorial'?'Ouvir tutorial.':scope==='session'?'Ouvir situação da sessão.':'Ouvir informações do site.',...content(scope)].filter(Boolean);const seen=new Set();chunks=chunks.filter(t=>{const key=t.trim().replace(/\s+/g,' ').toLocaleLowerCase('pt-BR');if(seen.has(key))return false;seen.add(key);return true}).flatMap(splitSpeech);index=0;running=true;pause.disabled=false;status.textContent='Lendo informações em português.';const token=generation;next(token)}
 document.addEventListener('sonora:prepareVoice',()=>{if(supported&&!screenReader&&!sessionPlaying&&!running&&!filmAudible())announce('Áudio ativado. A Iris está pronta para apresentar o próximo curta.',null,true)});document.addEventListener('sonora:presentIntroduction',()=>{if(!screenReader&&!sessionPlaying)start('irisFilmIntroduction')});if($('readFilmIntroduction'))$('readFilmIntroduction').onclick=()=>start('irisFilmIntroduction');if($('irisDescriptionPlay'))$('irisDescriptionPlay').onclick=()=>start('irisDescription');if($('irisWelcomePlay'))$('irisWelcomePlay').onclick=()=>start('irisWelcome');if($('irisSpeak'))$('irisSpeak').onclick=()=>start('iris');if($('irisRetryVoice'))$('irisRetryVoice').onclick=()=>start(lastScope.startsWith('iris')?lastScope:'irisWelcome');if($('irisVoiceTest')){$('irisVoiceTest').onclick=()=>{voiceNotice();start('irisVoiceTest')};}if($('readEventProgram'))$('readEventProgram').onclick=()=>start('eventProgram');$('tutorial').onclick=()=>start('tutorial');$('sessionInfo').onclick=()=>start('session');$('readPage').onclick=()=>start('page');$('readProgram').onclick=()=>start('program');if($('readMetrics'))$('readMetrics').onclick=()=>start('metrics');$('readNav').onclick=()=>start('page');
 pause.onclick=()=>{if(!running||!supported)return;if(paused){paused=false;if(utterance)synth.resume();else next(generation);if(lastScope.startsWith('iris'))irisSpeaking(true);pause.textContent='Pausar leitura';status.textContent='Leitura retomada.'}else{paused=true;clearTimeout(speechWatchdog);clearTimeout(speechTimer);if(utterance)synth.pause();irisSpeaking(false);pause.textContent='Retomar leitura';status.textContent='Leitura pausada.'}};
 $('readerStop').onclick=()=>stop('Leitura interrompida.');repeat.onclick=()=>start(lastScope);
 const rates=['0.75','0.8','1','1.15','1.25','1.5','2'];for(const [id,mirror,key] of [['readerRate','readerRateSettings','sonora-reader-rate'],['irisRate','irisRateSettings','iris-rate']]){const primary=$(id),other=$(mirror),saved=readPref(key);primary.value=rates.includes(saved)?saved:'1';if(other)other.value=primary.value;const update=source=>{primary.value=source.value;if(other)other.value=primary.value;writePref(key,primary.value);};primary.addEventListener('change',()=>update(primary));other?.addEventListener('change',()=>update(other));}
 document.addEventListener('sonora:announce',e=>{if(!screenReader&&readPref('sonora-eventVoice')!=='0')announce(e.detail,null,true)});document.addEventListener('focusin',e=>{if(readPref('sonora-focusVoice')!=='1'||screenReader)return;const el=e.target;if(el.matches('button,a[href],summary,input,select')){const text=el.getAttribute('aria-label')||el.labels?.[0]?.textContent||el.textContent;announce(text?.trim(),null,true)}});document.addEventListener('sonora:stopvoice',()=>{if(running||controlUtterance)stop();controlUtterance=null});document.addEventListener('sonora:microphone',e=>{microphoneActive=!!e.detail;if(microphoneActive&&(running||controlUtterance))stop();});document.addEventListener('sonora:session',e=>{const playing=!!e.detail.playing;if(playing&&!sessionPlaying&&(running||controlUtterance))stop('Leitura interrompida durante a exibição.');sessionPlaying=playing;});
 for(const id of ['audio','preview','video','testSample']){const media=$(id);if(media)media.addEventListener('play',()=>{if(running||controlUtterance){stop('Leitura interrompida para não sobrepor o áudio da sessão.');controlUtterance=null}})};
 window.addEventListener('pagehide',()=>{if(running||controlUtterance)stop()});
})();

(function accessExtras(){
 const root=document.documentElement, prefs=[['textScale','--text-scale'],['lineSpacing','--line-spacing'],['letterSpacing',null],['palette',null]];
 for(const [id,prop] of prefs){const el=$(id);const saved=readPref('sonora-'+id);if(saved&&Array.from(el.options).some(o=>o.value===saved))el.value=saved;const apply=()=>{if(prop)root.style.setProperty(prop,el.value);else root.dataset[id]=el.value;writePref('sonora-'+id,el.value)};el.addEventListener('change',apply);apply()}
 for(const [id,cls,def] of [['simpleMode','simple',false],['focusVoice',null,false],['eventVoice',null,true],['vibration',null,false]]){const el=$(id);if(!el)continue;const base=el.textContent;let on=readPref('sonora-'+id)===null?def:readPref('sonora-'+id)==='1';const render=()=>{el.setAttribute('aria-pressed',String(on));el.textContent=base+': '+(on?'ligado':'desligado');if(cls)root.classList.toggle(cls,on);writePref('sonora-'+id,on?'1':'0')};el.onclick=()=>{on=!on;render()};render()}
 $('resetVisual').onclick=()=>{for(const [id] of prefs){$(id).selectedIndex=0;$(id).dispatchEvent(new Event('change'))}if($('large').getAttribute('aria-pressed')==='true')$('large').click();if($('contrast').getAttribute('aria-pressed')==='false')$('contrast').click();if(root.dataset.theme==='light')$('quickTheme').click()};
 if('serviceWorker' in navigator&&location.protocol==='https:'&&mode!=='admin'&&mode!=='login')navigator.serviceWorker.register('/sw.js').catch(()=>{});
 if(mode!=='visitor')return;
 const eventPanel=$('eventProgramPanel'), eventOpen=$('openEventProgram');eventOpen.onclick=()=>{eventPanel.hidden=!eventPanel.hidden;eventOpen.setAttribute('aria-expanded',String(!eventPanel.hidden));if(!eventPanel.hidden){programSeen=true;progress();$('eventProgramHeading').focus()}};$('closeEventProgram').onclick=()=>{eventPanel.hidden=true;eventOpen.setAttribute('aria-expanded','false');eventOpen.focus()};
 const test=$('testSample'),audio=$('audio');let lastConnection=null,lastSession='',session={online:false,enabled:false,program:0},wake=null,wantWake=false,programSeen=false;
 const notify=(text)=>{document.dispatchEvent(new CustomEvent('sonora:announce',{detail:text}));if(readPref('sonora-vibration')==='1'&&navigator.vibrate)navigator.vibrate(120)};
 function progress(){const n=[session.online,$('headphonesReady').checked,$('heardTest').checked,programSeen,session.enabled&&!session.blocked].filter(Boolean).length;say('prepProgress','Preparação: '+n+' de 5 etapas.')}
 $('headphonesReady').onchange=progress;$('heardTest').onchange=progress;
 $('readProgram').addEventListener('click',()=>{programSeen=true;progress()});
 document.addEventListener('sonora:session',e=>{session=e.detail;progress();if(lastConnection!==session.online){lastConnection=session.online;notify(session.online?'Conectado à mostra.':'Conexão interrompida. Tentando reconectar.')}if(session.enabled&&!session.blocked&&!session.playing&&session.online&&$('activate').getAttribute('aria-pressed')==='true'&&readPref('sonora-confirmed')!=='1'){writePref('sonora-confirmed','1');notify('Audiodescrição preparada. Aguarde a exibição.')}});
 document.addEventListener('sonora:status',e=>{const {id,text}=e.detail;if(id==='sessionNotice'&&text!==lastSession){lastSession=text;notify(text)}});
 $('headphoneTest').onclick=async()=>{if(!audio.paused){say('prepStatus','Pause ou desative a audiodescrição antes do teste.');return}document.dispatchEvent(new Event('sonora:stopvoice'));try{test.currentTime=0;await test.play();$('stopTest').disabled=false;say('prepStatus','Ouvindo amostra de teste. Confirme se ouviu o som.')}catch{say('prepStatus','Não foi possível reproduzir o teste. Verifique o volume e os fones.')}};
 $('stopTest').onclick=()=>{test.pause();test.currentTime=0;$('stopTest').disabled=true;say('prepStatus','Teste interrompido.')};test.onended=()=>{$('stopTest').disabled=true;say('prepStatus','Teste concluído. Confirme se ouviu o som.')};audio.addEventListener('play',()=>{test.pause();$('stopTest').disabled=true});
 async function lock(){if(!wantWake||document.hidden||wake)return;try{if(!navigator.wakeLock)throw Error();wake=await navigator.wakeLock.request('screen');if(!wantWake){await wake.release();wake=null;return}say('wakeStatus','Tela ativa solicitada.');wake.addEventListener('release',()=>{wake=null;say('wakeStatus','Proteção de tela liberada.')})}catch{say('wakeStatus','Proteção de tela indisponível. Mantenha a tela ligada manualmente.')}}
 $('wakeToggle').onclick=async()=>{wantWake=!wantWake;$('wakeToggle').setAttribute('aria-pressed',String(wantWake));if(wantWake)lock();else{if(wake)await wake.release();say('wakeStatus','Proteção de tela desligada.')}};
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)lock()});
 $('copySession').onclick=async()=>{const link=new URL('/ouvir',location.href).href;try{await navigator.clipboard.writeText(link);say('copyStatus','Link copiado.')}catch{say('copyStatus','Copie o endereço: '+link)}};
 if('mediaSession' in navigator){audio.addEventListener('playing',()=>{try{navigator.mediaSession.metadata=new MediaMetadata({title:$('filmTitle').textContent,artist:'Sonora AD'});navigator.mediaSession.playbackState='playing'}catch{}});audio.addEventListener('pause',()=>{navigator.mediaSession.playbackState='paused'});for(const action of ['play','pause'])try{navigator.mediaSession.setActionHandler(action,()=>{const on=$('activate').getAttribute('aria-pressed')==='true';if((action==='play'&&!on)||(action==='pause'&&on))$('activate').click()})}catch{}}
 progress();
})();

(function initIris(){
 if(!['home','visitor'].includes(mode))return;
 $('irisWidget').hidden=false;
 const panel=$('irisPanel'),open=$('irisOpen'),chat=$('irisChat'),input=$('irisQuestion'),audio=$('audio');
 let session=null,lastReply='',recognition=null,homeState=null,lastTopic='',requestId=0,returnFocus=null,micConsent=false;let aiAvailable=false,aiHistory=[],aiAbort=null;const aiConsent=$('irisGenerativeConsent');aiConsent.checked=false;async function checkAI(){try{const info=await api('iris/status');aiAvailable=info.available===true;aiConsent.disabled=!aiAvailable;say('irisModeStatus',aiAvailable?'IA generativa disponível. Ative se desejar.':'Modo local ativo. IA generativa ainda não configurada.')}catch{aiAvailable=false;aiConsent.disabled=true;say('irisModeStatus','Modo local ativo. Serviço de IA indisponível.')}}checkAI();function cancelAI(){requestId++;aiAbort?.abort();aiAbort=null;$('irisSend').disabled=false;document.dispatchEvent(new CustomEvent('sonora:iris-thinking',{detail:false}));}aiConsent.onchange=()=>{cancelAI();aiHistory=[];say('irisModeStatus',aiConsent.checked?'Modo híbrido autorizado nesta visita.':'Modo local ativo.');};const shortcut=$('irisShortcut'),continuous=$('irisContinuous');continuous.checked=readPref('iris-voice-autosend')!=='0';continuous.onchange=()=>writePref('iris-voice-autosend',continuous.checked?'1':'0');
 let greeted=false;const welcomeAuto=$('irisWelcomeAuto');welcomeAuto.checked=readPref('iris-welcome-auto')!=='0';welcomeAuto.onchange=()=>writePref('iris-welcome-auto',welcomeAuto.checked?'1':'0');const auto=$('irisAutoRead'),motionPref=$('irisMotionOff');auto.checked=readPref('iris-auto-read')==='1';motionPref.checked=readPref('iris-motion-off')==='1';document.documentElement.classList.toggle('iris-motion-off',motionPref.checked);auto.onchange=()=>writePref('iris-auto-read',auto.checked?'1':'0');motionPref.onchange=()=>{writePref('iris-motion-off',motionPref.checked?'1':'0');document.documentElement.classList.toggle('iris-motion-off',motionPref.checked)};
 $('irisStop').onclick=()=>{cancelAI();document.dispatchEvent(new Event('sonora:stopvoice'));recognition?.abort();say('irisActionStatus','Fala e microfone interrompidos.')};
 if(mode==='home'){const refresh=()=>api('state').then(s=>{homeState=s;session={online:true,playing:s.playing};document.dispatchEvent(new CustomEvent('sonora:session',{detail:session}))}).catch(()=>{session={online:false,playing:false};document.dispatchEvent(new CustomEvent('sonora:session',{detail:session}))});refresh();setInterval(()=>{if(!panel.hidden)refresh()},5000);}
 document.addEventListener('sonora:session',e=>{session=e.detail;if(session.playing&&aiAbort)cancelAI()});
 const clean=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const text=id=>{if(mode==='home'){if(id==='eventProgramTitle')return homeState?.eventProgram?.title||'';if(id==='eventProgramText')return homeState?.eventProgram?.text||'O programa completo ainda não foi publicado.';if(id==='connection')return session?.online?'Conectado à mostra':'Conexão não confirmada';if(id==='sessionNotice'){if(!session?.online)return 'Não foi possível confirmar a sessão.';const f=homeState?.films?.find(x=>x.id===homeState.film);return homeState?.ended?'A mostra foi encerrada.':f?(homeState.playing?'Em exibição: ':'Curta selecionado: ')+f.title:'Aguardando o início da mostra.'}if(id==='accessibleTime')return '';}return $(id)?.textContent.trim()||'';};
 function selfDescription(n){return /avatar|aparencia|como voce e(?:[?.! ]|$)|como e (?:a )?iris|como (?:voce|iris) se parece|descrev[ae].*(?:iris|voce|si mesma|sua imagem)|(?:audio\s*)?descri[cç][aã]o.*(?:iris|sua|voce)|(?:sua|propria) (?:audio\s*)?descricao|como voce se veste|qual (?:e )?a sua imagem/.test(n)}
 function response(q){
  const n=clean(q), match=re=>re.test(n), films=mode==='home'?(homeState?.films||[]).map(x=>x.title):Array.from($('visitorProgram').children).map(x=>x.textContent.trim()), notice=text('sessionNotice');
  if(match(/(onde|como).*(banheiro|saida|escada|porta|assento)|descrev.*(ambiente|espaco|filme|cena)|o que.*(vendo|tela|acontecendo)/))return 'Não consigo observar o ambiente físico nem as imagens do filme em tempo real. Para orientação no local, solicite auxílio à equipe da mostra. Para o filme, use a audiodescrição preparada pelo organizador.';
  if(selfDescription(n))return text('irisOfficialDescription');
  if(match(/\b(oi|ola|bom dia|boa tarde|boa noite)\b/)&&n.length<25)return 'Olá! Sou Iris, sua assistente de acessibilidade. Como posso ajudar?';
  if(match(/(proxim|seguinte).*(curta|filme)|qual.*proxim/))return !session?.online?'A conexão está interrompida. Não posso confirmar o próximo curta agora.':notice+(films.length?' A ordem cadastrada é: '+films.join('; ')+'.':'');
  if(match(/(qual|quanto|que).*(filme|curta|tempo|duracao)|sessao atual|agora|status/))return !session?.online?'Não consigo confirmar o estado da sessão agora. Confira a conexão ou consulte a equipe.':notice+' '+text('accessibleTime')+' '+text('connection')+'.';
  if(match(/(programa|agenda|horario|local|evento|mostra|ordem|creditos|equipe|abertura|encerramento)/)){
   if(!session?.online)return 'Não consigo confirmar o programa neste momento. Reconecte-se ou consulte a equipe da mostra.';const title=text('eventProgramTitle'),body=text('eventProgramText');return [title,body,films.length?'Ordem de exibição: '+films.map((f,i)=>(i+1)+'. '+f).join('; '):'A lista de curtas ainda não foi cadastrada.'].filter(Boolean).join('\n');
  }
  if(match(/(atras|adiant|sincr|fora de tempo)/))return 'Abra Controles de áudio e sincronização. Toque em Sincronizar novamente. Se necessário, use o ajuste fino de menos 3 a mais 3 segundos. Se persistir, procure a equipe.';
  if(match(/(nao.*ouv|sem som|sem audio|falha|problema|volume|fone|teste)/))return 'Confira os fones e o volume de mídia do aparelho. Antes da exibição, use Testar áudio. Selecione Ativar audiodescrição. Se o filme ainda não começou, aguarde. Se não funcionar, procure a equipe do evento.';
  if(match(/(wifi|wi-fi|internet|rede|conex|4g|5g|dados moveis)/))return 'Você pode usar Wi-Fi ou dados móveis. Mantenha a página aberta. Se a conexão cair, o aplicativo tentará reconectar e sincronizar novamente. Situação: '+text('connection')+'.';
  if(match(/(acessib|cego|baixa visao|contraste|tema|fonte|leitor|talkback|voiceover|braille|tamanho)/))return 'Abra Acessibilidade e aparência para ajustar tema, contraste, ampliação e espaçamento. O modo leitor de tela evita duplicidade de vozes com TalkBack, VoiceOver e outros leitores. Você também pode ouvir o programa do evento.';
  if(match(/(audiodescri|ativar|ouvir|comecar|iniciar|tutorial)/))return 'Conecte seus fones, use Testar áudio e toque em Ativar audiodescrição. Mantenha a página aberta. A narração pré-gravada acompanhará o filme projetado quando a equipe iniciar a sessão.';
  if(match(/(tela|bloque|bateria)/))return 'Selecione Manter tela ativa. Se o navegador não permitir, mantenha a tela ligada manualmente durante a exibição.';
  if(match(/(o que.*pode|ajuda|comandos|funcionalidades)/))return 'Você pode perguntar sobre o programa, a sessão atual, o próximo curta, a audiodescrição, a conexão ou a acessibilidade. Diga repita para ouvir novamente. Também pode consultar o programa pelo botão próprio. Não consigo ver o ambiente nem chamar uma pessoa automaticamente.';
  if(match(/(quem|iris|inteligencia artificial|voce)/))return 'Sou Iris, assistente virtual do Sonora AD. Posso usar respostas guiadas e, se disponível e autorizado, inteligência generativa. Não vejo o ambiente nem as obras ao vivo.';
  if(match(/(obrigad|valeu)/))return 'Disponha! Aproveite a sessão.';
  return 'Não encontrei uma resposta segura para essa pergunta. Posso ajudar com o programa, os curtas, a audiodescrição, a conexão e a acessibilidade. Para outras informações, consulte a equipe do evento.';
 }
 function append(who,value,cls){const p=document.createElement('p');p.className=cls;if(cls==='iris-answer')p.dataset.speech=value;const label=document.createElement('strong');label.textContent=who+': ';p.append(label,document.createTextNode(value));chat.append(p);while(chat.children.length>40)chat.firstElementChild.remove()}

 const toolsPanel=$('irisTools'),toolsActions=$('irisToolsActions');let activeMenu='';
 const menus={access:[['contrast','Alternar contraste'],['theme','Alternar tema claro e escuro'],['larger','Aumentar texto'],['smaller','Diminuir texto'],['reader','Alternar modo leitor de tela'],['speech','Configurar leitura em voz alta'],['simple','Alternar modo simplificado']],audio:[['silent','Não consigo ouvir nada'],['volume','Volume muito baixo'],['delay','Áudio atrasado ou adiantado'],['test','Testar meus fones'],['stopTest','Parar teste dos fones'],['connection','Áudio interrompendo'],['resync','Sincronizar novamente'],['activate','Ativar audiodescrição']]};
 function menu(kind){activeMenu=kind;toolsPanel.hidden=false;$('irisAccessMenu').setAttribute('aria-expanded',String(kind==='access'));$('irisAudioMenu').setAttribute('aria-expanded',String(kind==='audio'));say('irisToolsHeading',kind==='access'?'Acessibilidade':'Problemas de áudio');say('irisToolsIntro',kind==='access'?'Escolha o recurso que deseja ajustar.':'Escolha o problema ou execute um teste.');toolsActions.replaceChildren();for(const [id,label] of menus[kind]){const b=document.createElement('button');b.type='button';b.textContent=label;b.dataset.irisAction=id;b.onclick=()=>runAction(id);toolsActions.append(b)}$('irisToolsHeading').focus()}
 function hideTools(){toolsPanel.hidden=true;$('irisAccessMenu').setAttribute('aria-expanded','false');$('irisAudioMenu').setAttribute('aria-expanded','false');$(activeMenu==='audio'?'irisAudioMenu':'irisAccessMenu').focus();activeMenu=''}
 function reply(message){lastReply=message;lastTopic='';append('Iris',message,'iris-answer');$('irisSpeak').disabled=false;say('irisSource','Fonte: controles do Sonora AD.');say('irisActionStatus','Ação solicitada.');if(auto.checked&&readPref('cine-screen-reader')!=='1'&&!session?.playing&&!homeState?.playing&&audio.paused&&$('testSample').paused)$('irisSpeak').click()}
 function reveal(el){setOpen(false);const detail=el.closest('details');if(detail)detail.open=true;el.focus();el.scrollIntoView({block:'nearest'})}
 function setText(dir){const el=$('textScale');const next=Math.max(0,Math.min(el.options.length-1,el.selectedIndex+dir));el.selectedIndex=next;el.dispatchEvent(new Event('change'));return 'Tamanho do texto: '+el.selectedOptions[0].textContent+'.'}
 function runAction(id){
  const root=document.documentElement;
  if(id==='access'||id==='audio'){menu(id);return}
  if(id==='stop'){ $('irisStop').click();return}
  if(id==='contrast'||id==='contrastOn'||id==='contrastOff'){const b=$('contrast'),on=b.getAttribute('aria-pressed')==='true';if(id==='contrast'||(id==='contrastOn'&&!on)||(id==='contrastOff'&&on))b.click();reply(b.textContent);return}
  if(['theme','light','dark'].includes(id)){if(id==='theme'||root.dataset.theme!==id)$('quickTheme').click();reply('Tema '+(root.dataset.theme==='light'?'claro':'escuro')+' aplicado.');return}
  if(id==='larger'||id==='smaller'){reply(setText(id==='larger'?1:-1));return}
  if(id==='reader'||id==='readerOn'||id==='readerOff'){const b=$('screenReaderMode'),on=b.getAttribute('aria-pressed')==='true';if(id==='reader'||(id==='readerOn'&&!on)||(id==='readerOff'&&on))b.click();reply(b.textContent);return}
  if(id==='simple'){ $('simpleMode').click();reply($('simpleMode').textContent);return}
  if(id==='speech'){const s=document.querySelector('.settings');s.open=true;reveal($('speakControls'));return}
  if(id==='program'){if(mode==='home'){ask('Qual é o programa do evento?');if(readPref('cine-screen-reader')!=='1')$('irisSpeak').click();return}setOpen(false);const b=$('openEventProgram');if(b.getAttribute('aria-expanded')!=='true')b.click();$('readEventProgram').click();return}
  if(id==='connection'){reply(text('connection')+'. Confira Wi-Fi ou dados móveis e mantenha a página aberta. Se continuar, consulte a equipe.');return}
  if(mode!=='visitor'){reply('Este controle está disponível na área da sessão. Use Entrar na sessão para continuar.');const a=document.createElement('a');a.href='/ouvir';a.textContent='Entrar na sessão';toolsActions.append(a);return}
  if(id==='silent'){reply('Confira os fones e o volume de mídia. Verifique o estado da sessão. Você pode testar seus fones ou ativar a audiodescrição usando as opções deste menu.');return}
  if(id==='volume'){reply('Ajuste o volume de mídia com os botões físicos do aparelho. Também há um controle de volume no aplicativo, quando suportado.');reveal($('volume'));return}
  if(id==='delay'){reply('Você pode ajustar o atraso ou adiantamento em até 3 segundos. Confira a sincronia com a projeção.');reveal($('offset'));return}
  if(id==='test'){if(!audio.paused||session?.playing){reply('O teste não será iniciado durante a exibição. Aguarde o intervalo para testar os fones.');return}document.dispatchEvent(new Event('sonora:stopvoice'));$('headphoneTest').click();reply('Teste solicitado. Confira se consegue ouvir a amostra.');return}
  if(id==='stopTest'){$('stopTest').click();reply('Teste interrompido.');return}
  if(id==='resync'){if($('activate').getAttribute('aria-pressed')!=='true'){reply('Ative a audiodescrição antes de sincronizar.');return}$('resync').click();reply('Ressincronização solicitada. Confira o resultado na sessão.');return}
  if(id==='activate'||id==='deactivate'){const b=$('activate'),on=b.getAttribute('aria-pressed')==='true';if((id==='activate'&&!on)||(id==='deactivate'&&on))b.click();reply(id==='activate'?'Audiodescrição solicitada. Confira o estado do áudio na sessão.':'Audiodescrição desativada ou já estava desativada.');return}
 }
 function command(n){n=n.replace(/^iris[,.! ]+/,'').replace(/[.!? ]+$/,'').trim();const rules=[
 [/^(pare de falar|pare a fala|silencio|parar fala)$/,'stop'],[/^(acessibilidade|abrir acessibilidade|recursos de acessibilidade)$/,'access'],[/^(problemas de audio|ajuda com audio)$/,'audio'],
 [/^(aumente|aumentar|amplie|ampliar) (o )?(texto|fonte|tamanho do texto)$/,'larger'],[/^(diminua|diminuir|reduza|reduzir) (o )?(texto|fonte)$/,'smaller'],
 [/^(ative|ativar) (o )?(alto )?contraste$/,'contrastOn'],[/^(desative|desativar) (o )?(alto )?contraste$/,'contrastOff'],
 [/^(deixe a tela branca|tema claro|ative o tema claro|mude para tema claro)$/,'light'],[/^(deixe a tela preta|tema escuro|ative o tema escuro|mude para tema escuro)$/,'dark'],
 [/^(ative|ativar) (o )?(modo )?leitor de tela$/,'readerOn'],[/^(desative|desativar) (o )?(modo )?leitor de tela$/,'readerOff'],
 [/^(teste|testar) (os |meus )?fones( de ouvido)?$/,'test'],[/^(pare|parar) (o )?teste( dos fones)?$/,'stopTest'],[/^(sincronize|sincronizar)( novamente| o audio)?$/,'resync'],
 [/^(ative|ativar) (a )?audiodescricao$/,'activate'],[/^(desative|desativar) (a )?audiodescricao$/,'deactivate'],[/^(leia|ler|ouca|ouvir) (o )?programa( do evento)?$/,'program']];return rules.find(([re])=>re.test(n))?.[1]||''}
 $('irisAccessMenu').onclick=()=>menu('access');$('irisAudioMenu').onclick=()=>menu('audio');$('irisToolsBack').onclick=hideTools;

 async function ask(q,voice=false){q=q.trim().slice(0,350);if(!q){say('irisActionStatus','Digite ou dite uma pergunta.');input.focus();return}cancelAI();append('Você',q,'iris-question');input.value='';const n=clean(q),action=command(n);if(action){runAction(action);return}const token=requestId;let query=q,source='Fonte: orientações locais do Sonora AD.',result='';
 const repeat=/^(repita|repete|pode repetir|nao entendi)[.!? ]*$/.test(n)&&lastReply;
 if(repeat)result=lastReply;
 else {if(/^(e depois|e o seguinte|e o proximo)[.!? ]*$/.test(n)&&lastTopic==='programa')query='Qual é o próximo curta?';result=response(query);if(selfDescription(n))source='Fonte: audiodescrição oficial do avatar da Iris.';lastTopic=/programa|curta|filme|agenda|horario/.test(clean(query))?'programa':'';if(lastTopic==='programa')source='Fonte: programação e sessão publicadas pela organização.';
 const protectedQuestion=selfDescription(n)||/senha|token|chave|cpf|rg\b|email|e-mail|telefone|endereco|banheiro|saida|escada|porta|assento|descrev.*(ambiente|espaco|filme|cena)|o que.*(vendo|tela|acontecendo)/.test(n);
 if(aiAvailable&&aiConsent.checked&&!protectedQuestion&&!session?.playing&&!homeState?.playing){
 const controller=new AbortController();aiAbort=controller;$('irisSend').disabled=true;document.dispatchEvent(new CustomEvent('sonora:iris-thinking',{detail:true}));say('irisActionStatus','Preparando resposta.');const timer=setTimeout(()=>controller.abort(),8000);
 try{const res=await fetch('/api/iris/ask',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,history:aiHistory.slice(-6),consent:true}),signal:controller.signal,cache:'no-store'});if(!res.ok)throw Error('IA indisponível');const d=await res.json();if(d.mode==='generative'&&typeof d.answer==='string'&&d.answer.trim()){result=d.answer.slice(0,900);source='Resposta gerada por IA com contexto da mostra. Confirme informações importantes com a equipe.';aiHistory.push({role:'user',content:q},{role:'assistant',content:result});aiHistory=aiHistory.slice(-6)}else source+=' Resposta local: IA indisponível ou sessão em exibição.'}catch{source+=' Resposta local: IA indisponível.'}finally{clearTimeout(timer);if(aiAbort===controller){aiAbort=null;$('irisSend').disabled=false;document.dispatchEvent(new CustomEvent('sonora:iris-thinking',{detail:false}))}}
 }}
 if(token!==requestId||panel.hidden)return;lastReply=result;append('Iris',result,'iris-answer');$('irisSpeak').disabled=false;say('irisSource',source);say('irisActionStatus','Resposta disponível.');if((auto.checked||voice)&&readPref('cine-screen-reader')!=='1'&&!session?.playing&&!homeState?.playing&&audio.paused&&$('testSample').paused)$('irisSpeak').click();
 }
 function setOpen(on, origin) {
   if (on === panel.open) return;
   open.setAttribute('aria-expanded', String(on));
   shortcut.setAttribute('aria-expanded', String(on));
   if (!on) {
     cancelAI();
     recognition?.abort();
     document.dispatchEvent(new Event('sonora:stopvoice'));
     panel.close();
     panel.hidden = true;
     const target = returnFocus?.getClientRects().length ? returnFocus : shortcut;
     target.focus();
     returnFocus = null;
     return;
   }

   returnFocus = origin || document.activeElement;
   panel.hidden = false;
   panel.showModal();
   $('irisHeading').focus();
   panel.scrollTop = 0;
   say('irisWelcomeStatus', '');
   if (readPref('cine-screen-reader') === '1') {
     say('irisWelcomeStatus', $('irisWelcome').textContent + ' Você pode fazer uma pergunta por voz ou texto.');
   } else if (welcomeAuto.checked) {
     if (session?.playing || homeState?.playing || !audio.paused || !$('testSample').paused) {
       say('irisWelcomeStatus', 'Boas-vindas disponíveis em texto. A narração não será iniciada durante a exibição ou outro áudio.');
     } else if (!greeted) {
       greeted = true;
       $('irisWelcomePlay').click();
     } else {
       say('irisWelcomeStatus', 'Bem-vindo de volta. Escolha uma ação ou faça uma pergunta.');
     }
   }
 }
 $('irisHelp').onclick=()=>ask('O que você pode fazer?');$('irisHuman').onclick=()=>{append('Iris','Procure um integrante identificado da equipe da mostra. Não consigo acionar uma pessoa automaticamente. Se precisar de orientação física, peça auxílio presencial.','iris-answer');$('irisSpeak').disabled=false;say('irisActionStatus','Orientação à equipe exibida.');};
 open.onclick=()=>setOpen(panel.hidden,open);shortcut.onclick=()=>setOpen(panel.hidden,shortcut);$('irisStartText').onclick=()=>{input.focus();input.scrollIntoView({block:'nearest'})};$('irisStartWelcome').onclick=()=>$('irisWelcomePlay').click();$('irisStartAccess').onclick=()=>menu('access');$('irisClose').onclick=$('irisCloseTop').onclick=()=>setOpen(false);panel.addEventListener('cancel',e=>{e.preventDefault();setOpen(false)});
 $('irisForm').onsubmit=e=>{e.preventDefault();ask(input.value)};
 for(const b of panel.querySelectorAll('[data-iris]'))b.onclick=()=>ask(b.dataset.iris);
 $('irisClear').onclick=()=>{cancelAI();aiHistory=[];chat.replaceChildren();lastReply='';lastTopic='';say('irisSource','');say('irisActionStatus','Conversa apagada neste dispositivo.');$('irisSpeak').disabled=true;document.dispatchEvent(new Event('sonora:stopvoice'));input.focus()};
 const SpeechRecognition=window.SpeechRecognition||window.webkitSpeechRecognition;
 const mic=$('irisMic'),micShortcut=$('irisStartMic');
 mic.hidden=false;micShortcut.hidden=false;
 const micState=on=>{mic.setAttribute('aria-pressed',String(on));mic.textContent=on?'Finalizar pergunta por voz':'Falar pergunta';document.dispatchEvent(new CustomEvent('sonora:microphone',{detail:on}))};
 function micUnavailable(){say('irisMicStatus','Este navegador não oferece reconhecimento de voz compatível. Use o microfone do teclado do celular, o ditado do sistema ou tente Chrome.');input.focus()}
 micShortcut.onclick=()=>mic.click();
 if(!SpeechRecognition||!window.isSecureContext){mic.onclick=micUnavailable;return}
 $('irisContinuousLabel').hidden=false;
 const errors={'not-allowed':'Permissão de microfone negada. Autorize o microfone nas configurações deste site e tente novamente.','service-not-allowed':'O serviço de reconhecimento foi bloqueado pelo navegador. Use o ditado do teclado ou outro navegador.','audio-capture':'Microfone não encontrado ou indisponível. Confira o dispositivo de entrada.','no-speech':'Nenhuma fala detectada. Toque em Falar pergunta e fale após o aviso.','network':'O reconhecimento de voz não conseguiu se conectar. Verifique a internet ou use o ditado do teclado.','language-not-supported':'O navegador não oferece reconhecimento em português. Use o ditado do sistema.','aborted':'Captação interrompida.'};
 let micTimer=null;
 mic.onclick=()=>{
   if(recognition){try{recognition.stop()}catch{}return}
   if(session?.playing||homeState?.playing||!audio.paused||!$('testSample').paused){say('irisMicStatus','O áudio da mostra tem prioridade. Digite sua pergunta durante a exibição.');input.focus();return}
   document.dispatchEvent(new Event('sonora:stopvoice'));
   let rec;try{rec=new SpeechRecognition()}catch{micUnavailable();return}
   recognition=rec;rec.lang='pt-BR';rec.continuous=false;rec.interimResults=true;rec.maxAlternatives=1;
   let finalText='',failed=false,cancelled=false;
   micState(true);say('irisMicStatus','Solicitando acesso ao microfone. Autorize se o navegador perguntar.');
   const current=()=>recognition===rec;
   function reset(){if(!current())return false;clearTimeout(micTimer);recognition=null;micState(false);return true}
   function watchdog(ms){clearTimeout(micTimer);micTimer=setTimeout(()=>{if(!current())return;failed=true;try{rec.abort()}catch{}reset();say('irisMicStatus','O microfone não respondeu. Verifique a permissão e tente novamente.')},ms)}
   rec.onstart=()=>{if(!current())return;watchdog(30000);say('irisMicStatus','Microfone ativo. Fale sua pergunta agora.')};
   rec.onresult=e=>{if(!current())return;let interim='';finalText='';for(let k=0;k<e.results.length;k++){const result=e.results[k];if(result.isFinal)finalText=(k===0?'':finalText+' ')+result[0].transcript;else interim+=' '+result[0].transcript}input.value=(finalText+interim).trim().slice(0,350);if(finalText)say('irisMicStatus','Pergunta reconhecida. Finalizando…')};
   rec.onerror=e=>{if(!current())return;failed=true;say('irisMicStatus',errors[e.error]||'Não foi possível reconhecer a voz. Tente novamente ou digite sua pergunta.');reset()};
   rec.onend=()=>{if(!reset())return;if(failed||cancelled||panel.hidden)return;const question=finalText.trim().slice(0,350);if(!question){say('irisMicStatus','Nenhuma pergunta final reconhecida. Tente novamente ou revise o texto transcrito.');input.focus();return}input.value=question;const action=command(clean(question));if(continuous.checked&&!action){ask(question,true);say('irisMicStatus','Pergunta enviada.')}else{say('irisMicStatus',action?'Comando reconhecido. Revise e envie para executar.':'Pergunta transcrita. Revise e envie.');$('irisSend').focus()}};
   try{watchdog(15000);rec.start()}catch(e){reset();say('irisMicStatus',e.name==='NotAllowedError'?errors['not-allowed']:'Não foi possível iniciar o microfone. Tente novamente.')}
 };
 function stopMicForMedia(){if(recognition){try{recognition.abort()}catch{}}}
 audio.addEventListener('play',stopMicForMedia);$('testSample').addEventListener('play',stopMicForMedia);
 document.addEventListener('sonora:session',e=>{if(e.detail.playing)stopMicForMedia()});

})();

(function irisVisualStates(){
 if(!['home','visitor'].includes(mode))return;
 const panel=$('irisPanel'),portrait=$('irisPortrait');let speaking=false,listening=false,thinking=false;
 function render(){const state=listening?'listening':speaking?'speaking':thinking?'thinking':'idle';panel.dataset.visualState=state;portrait.dataset.visualState=state;const indicator=$('irisSpeechIndicator');const label=listening?'Estou ouvindo você…':speaking?'Iris está falando…':thinking?'Preparando resposta…':'Pronta para conversar';if(indicator.textContent!==label)indicator.textContent=label;}
 document.addEventListener('sonora:iris-speaking',e=>{speaking=!!e.detail;render()});
 document.addEventListener('sonora:microphone',e=>{listening=!!e.detail;render()});document.addEventListener('sonora:iris-thinking',e=>{thinking=!!e.detail;render()});
 render();
})();

(function experience45(){
 if(mode==='visitor'){
  const audio=$('audio'),focus=$('focusSession'),prep=$('preparationDetails');
  document.documentElement.classList.add('session-focus');
  focus.onclick=()=>{const on=focus.getAttribute('aria-pressed')!=='true';focus.setAttribute('aria-pressed',String(on));focus.textContent=on?'Sair do modo sessão simplificada':'Modo sessão simplificada';document.documentElement.classList.toggle('session-focus',on);prep.open=!on;};
  $('checkSession').onclick=async()=>{say('checkResult','Verificando conexão e áudio…');try{const started=performance.now(),data=await api('state');const ms=Math.round(performance.now()-started),film=data.films.find(f=>f.id===data.film);const result=['Servidor respondeu em '+ms+' ms.',film?.audio?'Áudio cadastrado para a obra atual.':'Nenhum áudio selecionado.',audio.error?'Falha de reprodução: tente sincronizar novamente.':audio.readyState>=2?'Áudio pronto no aparelho.':'Áudio ainda não carregado.',$('activate').getAttribute('aria-pressed')==='true'?'Audiodescrição ativada.':'Ative a audiodescrição quando estiver pronto.'];say('checkResult',result.join(' '));}catch{say('checkResult','Servidor indisponível. Confira Wi-Fi ou dados móveis e tente novamente.')}};
  let feedbackOffered=false,feedbackSubmitted=false;
  const invite=$('feedbackInvite'),panel=$('feedbackPanel');
  $('openFeedback').onclick=()=>{panel.open=true;invite.hidden=true;$('feedbackHeading').focus()};
  $('dismissFeedback').onclick=()=>{invite.hidden=true;panel.querySelector('summary').focus()};
  function offerFeedback(data){if(data.ended&&!feedbackOffered&&!feedbackSubmitted){feedbackOffered=true;invite.hidden=false;panel.open=true;say('feedbackEvent',data.eventProgram?.title?'Mostra: '+data.eventProgram.title:'Avaliação desta mostra.');say('feedbackStatus','A mostra foi encerrada. Se desejar, responda à avaliação final.')}else if(!data.ended){feedbackOffered=false;invite.hidden=true}}
  document.addEventListener('sonora:session',e=>offerFeedback(e.detail));
  api('state').then(offerFeedback).catch(()=>{});
  $('feedbackForm').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('button');if(feedbackSubmitted)return;b.disabled=true;try{const criteria={};for(const el of e.target.querySelectorAll('[data-feedback-criterion]'))if(el.value)criteria[el.dataset.feedbackCriterion]=Number(el.value);await api('feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({rating:Number($('feedbackRating').value),category:$('feedbackCategory').value,criteria,autonomy:$('feedbackAutonomy').value,returnIntent:$('feedbackReturn').value})});feedbackSubmitted=true;invite.hidden=true;say('feedbackStatus','Obrigado. Sua avaliação foi registrada e será incluída no relatório da organização.');e.target.hidden=true}catch(err){say('feedbackStatus',err.message)}finally{b.disabled=false}};
  $('cacheProgramAudio').onclick=async()=>{const b=$('cacheProgramAudio');if(!('caches' in window)||!navigator.serviceWorker?.controller){say('preloadStatus','Preparação local indisponível. Reabra a sessão em um navegador compatível com HTTPS.');return}if(!confirm('Baixar os áudios da programação? Isso pode consumir dados móveis e espaço.'))return;b.disabled=true;try{const data=await api('state'),cache=await caches.open('sonora-audio-46'),urls=data.films.map(versionedAudio).filter(u=>/^\/media\/[a-f0-9]{16}-audio\.mp3\?v=/.test(u));let n=0;for(const u of urls){const response=await fetch(u,{cache:'no-store'});if(!response.ok||response.status!==200)throw Error('Falha ao baixar um dos áudios.');await cache.put(u,response);n++;say('preloadStatus',n+' de '+urls.length+' áudios preparados.')}say('preloadStatus',urls.length?n+' áudios preparados neste navegador. Mantenha a conexão para sincronizar.':'Nenhum áudio cadastrado.')}catch(err){say('preloadStatus',err.message+' Verifique a conexão e o espaço disponível.')}finally{b.disabled=false}};
  $('clearProgramAudio').onclick=async()=>{try{await caches.delete('sonora-audio-45');await caches.delete('sonora-audio-46');say('preloadStatus','Áudios locais removidos.')}catch{say('preloadStatus','Não foi possível limpar os arquivos locais.')}};
 }
 if(mode==='admin'){
  let reportData=null;
  const criterionNames={"navigation":"Facilidade de navegar sem ajuda","accessibility":"Compatibilidade com os recursos de acessibilidade utilizados","audio":"Clareza e qualidade da audiodescrição","sync":"Sincronização com as obras exibidas","connection":"Estabilidade da conexão","iris":"Utilidade da assistente Iris"},categoryNames={"none":"Nenhuma","navigation":"Navegação","voice":"Iris ou leitor de tela","sync":"Sincronização","connection":"Conexão","audio":"Áudio","other":"Outra"};
  const autoNames={alone:'Sem ajuda',some:'Com alguma ajuda',no:'Não conseguiu',na:'Não respondeu'};
  const returnNames={yes:'Usaria novamente',maybe:'Talvez usasse',no:'Não usaria',na:'Não respondeu'};
  const format=n=>n==null?'—':Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
  function renderList(id,counts,names){const list=$(id);list.replaceChildren();for(const [k,t] of Object.entries(names)){const li=document.createElement('li');li.textContent=t+': '+(counts?.[k]||0);list.append(li)}}
  function renderReport(d){reportData=d;$('feedbackDashboard').hidden=false;say('fbTotal',String(d.total));say('fbAverage',format(d.average));say('fbPositive',d.positivePercent==null?'—':format(d.positivePercent)+'%');say('feedbackMetrics',d.total?'Relatório atualizado · '+d.total+' respostas.':'Nenhuma avaliação recebida ainda.');
   const dist=$('fbDistribution');dist.replaceChildren();for(const n of [5,4,3,2,1]){const count=d.ratings?.[n]||0,row=document.createElement('div'),label=document.createElement('span'),bar=document.createElement('progress');row.className='feedback-bar';label.textContent='Nota '+n+': '+count;bar.max=Math.max(1,d.total);bar.value=count;bar.setAttribute('aria-label',label.textContent);row.append(label,bar);dist.append(row)}
   const tbody=$('fbCriteria');tbody.replaceChildren();for(const [k,t] of Object.entries(criterionNames)){const tr=document.createElement('tr'),stats=d.criterionStats?.[k]||{};for(const v of [t,String(stats.count||0),format(stats.average)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}tbody.append(tr)}
   const list=$('fbAutonomyReturn');list.replaceChildren();for(const [counts,names] of [[d.autonomy,autoNames],[d.returnIntent,returnNames]])for(const [k,t] of Object.entries(names)){const li=document.createElement('li');li.textContent=t+': '+(counts?.[k]||0);list.append(li)}renderList('fbCategories',d.categories,categoryNames)
  }
  async function feedback(){try{renderReport(await api('admin/feedback',{headers:adminHeaders()}))}catch(e){say('feedbackMetrics',e.message)}}
  $('refreshFeedback').onclick=feedback;feedback();
  $('exportFeedbackCsv').onclick=async()=>{try{const d=await api('admin/feedback',{headers:adminHeaders()});renderReport(d);const rows=[['Indicador','Quantidade','Média'],['Avaliação geral',d.total,d.average??''],['Notas 4 ou 5 (%)',d.positivePercent??'',''],...Object.entries(criterionNames).map(([k,t])=>[t,d.criterionStats?.[k]?.count||0,d.criterionStats?.[k]?.average??'']),...[5,4,3,2,1].map(n=>['Nota '+n,d.ratings?.[n]||0,'']),...Object.entries(categoryNames).map(([k,t])=>['Dificuldade: '+t,d.categories?.[k]||0,'']),...Object.entries(autoNames).map(([k,t])=>['Autonomia: '+t,d.autonomy?.[k]||0,'']),...Object.entries(returnNames).map(([k,t])=>['Retorno: '+t,d.returnIntent?.[k]||0,''])];const csv='\uFEFF'+rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';')).join('\r\n');const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='sonora-avaliacao.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);say('reportStatus','CSV exportado.')}catch(e){say('reportStatus',e.message)}};
  $('printFeedback').onclick=async()=>{try{renderReport(await api('admin/feedback',{headers:adminHeaders()}));document.body.classList.add('print-feedback');try{window.print()}finally{document.body.classList.remove('print-feedback')}}catch(e){say('reportStatus',e.message)}};
  $('exportReport').onclick=async()=>{try{const report=await api('admin/report',{headers:adminHeaders()});const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='sonora-relatorio.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);say('reportStatus','Relatório exportado.')}catch(e){say('reportStatus',e.message)}};
 }
})();
