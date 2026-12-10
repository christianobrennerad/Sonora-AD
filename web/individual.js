'use strict';
const el=id=>document.getElementById(id);
const video=el('individualVideo'),audio=el('individualAudio'),list=el('catalog'),panel=el('individualPlayer');
let active=null,previous=null,requestId=0,paired=false,frame=0;
const rateSelect=el('individualRate'),allowedRates=[0.5,0.75,1,1.25,1.5,1.75,2],rateKey='sonora-individual-rate';
let preferredRate=1;try{const saved=Number(localStorage.getItem(rateKey));if(allowedRates.includes(saved))preferredRate=saved}catch{}
function applyRate(rate,announce=false){if(!allowedRates.includes(rate))return;preferredRate=rate;rateSelect.value=String(rate);audio.defaultPlaybackRate=rate;audio.playbackRate=rate;if('preservesPitch' in audio)audio.preservesPitch=true;if('webkitPreservesPitch' in audio)audio.webkitPreservesPitch=true;video.defaultPlaybackRate=rate;video.playbackRate=rate;if(announce){try{localStorage.setItem(rateKey,String(rate))}catch{}el('individualRateStatus').textContent='Velocidade: '+rate.toLocaleString('pt-BR')+' vezes.';} }
applyRate(preferredRate);
rateSelect.addEventListener('change',()=>applyRate(Number(rateSelect.value),true));el('resetIndividualRate').addEventListener('click',()=>applyRate(1,true));
audio.addEventListener('loadedmetadata',()=>applyRate(preferredRate));
video.addEventListener('ratechange',()=>{if(active===video&&allowedRates.includes(video.playbackRate)&&video.playbackRate!==preferredRate)applyRate(video.playbackRate,true)});
audio.addEventListener('ratechange',()=>{if(active===audio&&allowedRates.includes(audio.playbackRate)&&audio.playbackRate!==preferredRate)applyRate(audio.playbackRate,true)});
function sync(force=false){if(!paired||active!==audio)return;video.muted=true;video.playbackRate=audio.playbackRate;if(video.readyState>=1){const t=Math.min(audio.currentTime,Number.isFinite(video.duration)?video.duration:audio.currentTime);if(force||Math.abs(video.currentTime-t)>.25){try{video.currentTime=t}catch{}}}if(audio.paused||audio.ended||audio.seeking||audio.readyState<3||video.ended&&audio.currentTime>=video.duration){video.pause()}else if(video.paused){video.play().catch(()=>{if(paired)el('playerStatus').textContent='A imagem não pôde iniciar; o áudio continua disponível.'})}}
function tick(){sync();if(paired)frame=requestAnimationFrame(tick)}
function status(t){el('status').textContent=t}
function stop(){paired=false;cancelAnimationFrame(frame);active=null;for(const m of [video,audio]){m.pause();m.removeAttribute('src');m.load();m.hidden=true}active=null}
function source(f,k){const path=f[k],ext=k==='video'?'mp4':'mp3';if(typeof path!=='string'||!new RegExp('^/media/[a-f0-9]{16}-'+k+'\\.'+ext+'$').test(path))return '';return path+(f[k+'Object']?'?v='+encodeURIComponent(f[k+'Object']):'')}
function select(f,k,button){
 stop();previous=button;panel.hidden=false;el('selectedTitle').textContent=f.title;
 el('synopsis').textContent=[f.introduction?.synopsis,f.introduction?.warning&&'Aviso de conteúdo: '+f.introduction.warning].filter(Boolean).join(' — ');
 const original=k==='original'&&f.videoSilent===false;
 document.querySelector('label[for="individualRate"]').textContent=original?'Velocidade de reprodução':'Velocidade da audiodescrição';
 if(original){
  paired=false;active=video;video.controls=true;video.muted=false;video.src=source(f,'video');video.hidden=false;
  el('mediaNote').textContent='Vídeo com o áudio original incorporado. A audiodescrição separada continua disponível no catálogo.';
  el('playerStatus').textContent='Use os controles do vídeo para iniciar.';
 }else{
  paired=k==='video';active=audio;video.controls=false;video.muted=true;
  el('mediaNote').textContent=paired?'Imagem sem som original; audiodescrição sincronizada. Os controles abaixo comandam ambos.':'Somente áudio: vídeo não selecionado.';
  el('playerStatus').textContent='Use os controles do áudio para iniciar.';audio.src=source(f,'audio');audio.hidden=false;
  if(paired){video.src=source(f,'video');video.hidden=false;frame=requestAnimationFrame(tick)}
 }
 applyRate(preferredRate);el('selectedTitle').focus()
}
async function load(){const id=++requestId;status('Carregando programação…');try{const r=await fetch('/api/state',{cache:'no-store'});if(!r.ok)throw Error();const s=await r.json();if(id!==requestId)return;const items=[];for(const f of s.films){const a=source(f,'audio'),v=f.mode==='external'&&source(f,'video'),original=v&&f.videoSilent===false;const li=document.createElement('li'),title=document.createElement('h2');title.textContent=f.title;li.append(title);for(const [kind,available,label] of [['original',original,'Assistir com áudio original'],['video',v&&a&&!original,'Assistir com audiodescrição'],['audio',a,'Ouvir audiodescrição']]){if(!available)continue;const b=document.createElement('button');b.type='button';b.textContent=label;b.setAttribute('aria-label',label+': '+f.title);b.onclick=()=>select(f,kind,b);li.append(b)}if(!v){const p=document.createElement('p');p.textContent='Vídeo individual ainda não disponível.';li.append(p)}if(a||v)items.push(li)}list.replaceChildren(...items);status(items.length?items.length+' curtas disponíveis para ouvir ou assistir.':'Nenhum curta disponível.')}catch{if(id===requestId)status('Não foi possível carregar o catálogo. Tente atualizar.')}} 
for(const event of ['play','playing','pause','seeking','seeked','waiting','ratechange','ended','timeupdate'])audio.addEventListener(event,()=>sync(['seeking','seeked'].includes(event)));video.addEventListener('loadedmetadata',()=>sync(true));video.addEventListener('volumechange',()=>{if(paired&&!video.muted)video.muted=true});
for(const m of [video,audio]){m.addEventListener('error',()=>{if(active===m||paired&&m===video)el('playerStatus').textContent='Falha ao carregar a mídia. Verifique a conexão e selecione o curta novamente.'});m.addEventListener('ended',()=>{if(active===m)el('playerStatus').textContent='Fim do curta.'})}
el('restart').onclick=()=>{if(active){active.currentTime=0;sync(true);active.play().catch(()=>{el('playerStatus').textContent='Use o botão de reprodução do player.'})}};
el('back').onclick=()=>{stop();panel.hidden=true;(previous?.isConnected?previous:el('reload')).focus()};
el('reload').onclick=()=>{stop();panel.hidden=true;load()};
el('theme').onclick=()=>{document.documentElement.dataset.theme=document.documentElement.dataset.theme==='dark'?'light':'dark'};
window.addEventListener('pagehide',stop);load();
