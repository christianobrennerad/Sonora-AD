const {test,expect}=require('@playwright/test');
const {execFileSync}=require('node:child_process');
const {mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const headers={'x-admin-token':'ci-test-token'};
test('MARIAS: apresentação acessível, Iris e cinco ouvintes sincronizados e reconexão',async({browser,request})=>{
 test.setTimeout(120000);
 const dir=mkdtempSync(join(tmpdir(),'sonora-marias-'));
 const contexts=[];
 let fid;
 const control=async(position,playing)=>{
   const r=await request.post('/api/control',{headers,data:{film:fid,position,playing}});
   expect(r.ok()).toBeTruthy();
 };
 try {
   const media=join(dir,'fixture.mp3');
   execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','90','-codec:a','libmp3lame','-y',media]);
   const create=await request.post('/api/films',{headers,data:{title:'MARIAS — homologação isolada',mode:'external'}});
   expect(create.ok()).toBeTruthy();fid=(await create.json()).id;
   const upload=await request.put('/api/films/'+fid+'/audio',{headers:{...headers,'Content-Type':'audio/mpeg'},data:readFileSync(media)});
   expect(upload.ok()).toBeTruthy();
   const intro=await request.patch('/api/films/'+fid+'/introduction',{headers,data:{synopsis:'Mulheres em situação de rua na Ribeira.',theme:'Direitos humanos e políticas públicas.',team:'Alexandra de Souza e Grupo 5.',advisors:'Equipe docente.'}});
   expect(intro.ok()).toBeTruthy();
   await control(0,false);
   const pages=[];
   for(let i=0;i<5;i++){
     const ctx=await browser.newContext({baseURL:'http://127.0.0.1:8000',viewport:{width:390,height:844}});
     contexts.push(ctx);
     await ctx.addInitScript(()=>{
       localStorage.setItem('cine-speak-controls','0');
       localStorage.setItem('sonora-eventVoice','0');
       window.__spoken=[];
       Object.defineProperty(window.speechSynthesis,'speak',{value:u=>{
         window.__spoken.push(u.text);
         setTimeout(()=>{u.onstart?.({});setTimeout(()=>u.onend?.({}),20)},10);
       }});
     });
     const p=await ctx.newPage();pages.push(p);
     await p.goto('/ouvir');
     await expect(p.locator('#filmIntroduction')).toBeVisible();
     await expect(p.locator('#filmIntroductionText')).toContainText('Alexandra de Souza');
     await expect(p.getByRole('heading',{name:'Sobre o curta'})).toBeVisible();
     await p.locator('#readFilmIntroduction').click();
     await expect.poll(()=>p.evaluate(()=>window.__spoken.join(' '))).toContain('Equipe docente.');
     await p.locator('#activate').click();
   }
   await control(5,true);
   for(const p of pages){
     await expect(p.locator('#filmIntroduction')).toBeHidden();
     await expect.poll(()=>p.locator('#audio').evaluate(a=>!a.paused&&a.currentTime>=4.5),{timeout:15000}).toBe(true);
   }
   await expect.poll(async()=>{
     const times=await Promise.all(pages.map(p=>p.locator('#audio').evaluate(a=>a.currentTime)));
     return Math.max(...times)-Math.min(...times);
   },{timeout:10000}).toBeLessThan(1);
   await contexts[4].setOffline(true);
   await expect.poll(()=>pages[4].locator('#audio').evaluate(a=>a.paused),{timeout:15000}).toBe(true);
   await control(12,false);
   for(const p of pages)await expect.poll(()=>p.locator('#audio').evaluate(a=>a.paused)).toBe(true);
   await contexts[4].setOffline(false);
   await expect(pages[4].locator('#connection')).toHaveText('Conectado à sessão',{timeout:20000});
   await control(15,true);
   for(const p of pages)await expect.poll(()=>p.locator('#audio').evaluate(a=>!a.paused&&a.currentTime>=14.5),{timeout:15000}).toBe(true);
   await expect.poll(async()=>{
     const times=await Promise.all(pages.map(p=>p.locator('#audio').evaluate(a=>a.currentTime)));
     return Math.max(...times)-Math.min(...times);
   },{timeout:15000}).toBeLessThan(1);
   const final=await request.get('/api/state');expect(final.ok()).toBeTruthy();
   const saved=(await final.json()).films.find(f=>f.id===fid);
   expect(saved.introduction.team).toContain('Grupo 5');
   expect(saved.audio).toBe((await upload.json()).audio);
 }finally{
   for(const ctx of contexts)await ctx.close();
   if(fid){
     await request.post('/api/control',{headers,data:{film:null,position:0,playing:false}});
     await request.delete('/api/films/'+fid,{headers});
   }
   rmSync(dir,{recursive:true,force:true});
 }
});
