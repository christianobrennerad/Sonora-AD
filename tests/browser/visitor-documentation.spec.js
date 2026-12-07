const {test,expect}=require('@playwright/test');
const {mkdirSync,mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {execFileSync}=require('node:child_process');

test('Documentação visual: jornada do visitante com dados fictícios',async({page,request})=>{
 test.setTimeout(120000);
 const dir='artifacts/visitor-screens';
 mkdirSync(dir,{recursive:true});
 const tmp=mkdtempSync(join(tmpdir(),'sonora-visitor-docs-'));
 const headers={'x-admin-token':'ci-test-token'};
 let fid, oldProgram;
 const shot=async(name)=>page.screenshot({path:dir+'/'+name+'.png',fullPage:true,animations:'disabled'});
 try {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await expect(page.locator('#home')).toBeVisible();
  await shot('01-home');
  await page.goto('/ouvir');
  await expect(page.locator('#visitor')).toBeVisible();
  await expect(page.locator('#connection')).toHaveText('Conectado à sessão');
  await shot('02-sessao');
  await page.locator('#headerSettings summary').click();
  await expect(page.locator('#headerSettings .settings-content')).toBeVisible();
  await shot('03-acessibilidade');
  await page.locator('#closeHeaderSettings').click();
  await page.locator('#irisShortcut').click();
  await expect(page.locator('#irisPanel')).toBeVisible();
  await shot('04-iris');
  await page.locator('#irisCloseTop').click();
  const state=await request.get('/api/state');
  oldProgram=(await state.json()).eventProgram;
  const audio=join(tmp,'demo.mp3');
  execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','90','-codec:a','libmp3lame','-y',audio]);
  const created=await request.post('/api/films',{headers,data:{title:'Curta demonstrativo',mode:'external'}});
  expect(created.ok()).toBeTruthy();
  fid=(await created.json()).id;
  expect((await request.put('/api/films/'+fid+'/audio',{headers:{...headers,'Content-Type':'audio/mpeg'},data:readFileSync(audio)})).ok()).toBeTruthy();
  expect((await request.patch('/api/films/'+fid+'/introduction',{headers,data:{synopsis:'Uma história fictícia sobre acessibilidade e participação cultural.',theme:'Inclusão',team:'Equipe demonstrativa',advisors:'Orientação demonstrativa'}})).ok()).toBeTruthy();
  expect((await request.put('/api/event-program',{headers,data:{title:'Mostra demonstrativa',text:'Abertura, curta demonstrativo e avaliação final.'}})).ok()).toBeTruthy();
  expect((await request.post('/api/control',{headers,data:{film:fid,position:0,playing:false}})).ok()).toBeTruthy();
  await expect(page.locator('#filmIntroduction')).toBeVisible();
  await shot('05-apresentacao');
  await page.locator('#openEventProgram').click();
  await expect(page.locator('#eventProgramPanel')).toBeVisible();
  await shot('06-programa');
  await page.locator('#closeEventProgram').click();
  await page.locator('#preparationDetails summary').click();
  await expect(page.locator('#checkSession')).toBeVisible();
  await shot('07-preparacao');
  await page.locator('#preparationDetails summary').click();
  await page.locator('.audio-settings summary').click();
  await expect(page.locator('#offset')).toBeVisible();
  await shot('08-sincronizacao');
  await page.locator('.audio-settings summary').click();
  await page.locator('#activate').click();
  expect((await request.post('/api/control',{headers,data:{film:fid,position:5,playing:true}})).ok()).toBeTruthy();
  await expect.poll(()=>page.locator('#audio').evaluate(a=>!a.paused&&a.currentTime>=4.5),{timeout:15000}).toBe(true);
  await shot('09-reproducao');
  expect((await request.post('/api/control',{headers,data:{film:fid,position:10,playing:false}})).ok()).toBeTruthy();
  await page.locator('#feedbackPanel summary').click();
  await expect(page.locator('#feedbackForm')).toBeVisible();
  await shot('10-avaliacao');
 } finally {
  if(fid) {
   await request.post('/api/control',{headers,data:{film:null,position:0,playing:false}});
   await request.delete('/api/films/'+fid,{headers});
  }
  if(oldProgram) await request.put('/api/event-program',{headers,data:{title:oldProgram.title||'',text:oldProgram.text||''}});
  rmSync(tmp,{recursive:true,force:true});
 }
});
