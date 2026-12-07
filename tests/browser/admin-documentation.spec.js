const {test,expect}=require('@playwright/test');
const {mkdirSync,mkdtempSync,readFileSync,rmSync}=require('node:fs');
const {tmpdir}=require('node:os');
const {join}=require('node:path');
const {execFileSync}=require('node:child_process');

test('Documentação visual: telas administrativas com dados fictícios', async({page,request})=>{
  test.setTimeout(90000);
  const dir='artifacts/admin-screens';
  mkdirSync(dir,{recursive:true});
  const tmp=mkdtempSync(join(tmpdir(),'sonora-docs-'));
  const headers={'x-admin-token':'ci-test-token'};
  let fid;
  try {
    await page.setViewportSize({width:1440,height:1000});
    await page.goto('/admin');
    await expect(page.locator('#adminPassword')).toBeVisible();
    await page.screenshot({path:dir+'/01-login.png'});
    const media=join(tmp,'demo.mp3');
    execFileSync('ffmpeg',['-hide_banner','-loglevel','error','-f','lavfi','-i','sine=frequency=440:sample_rate=44100','-t','12','-codec:a','libmp3lame','-y',media]);
    const created=await request.post('/api/films',{headers,data:{title:'Curta demonstrativo (dados fictícios)',mode:'external'}});
    expect(created.ok()).toBeTruthy();
    fid=(await created.json()).id;
    expect((await request.put('/api/films/'+fid+'/audio',{headers:{...headers,'Content-Type':'audio/mpeg'},data:readFileSync(media)})).ok()).toBeTruthy();
    await page.locator('#adminPassword').fill('ci-test-token');
    await page.getByRole('button',{name:'Entrar na administração'}).click();
    await expect(page.locator('#addFilmButton')).toBeVisible();
    await expect(page.locator('#filmList')).toContainText('Curta demonstrativo');
    await page.screenshot({path:dir+'/02-painel.png',fullPage:true});
    await page.locator('#addFilmButton').click();
    await page.locator('#upload').screenshot({path:dir+'/03-cadastro.png'});
    await page.getByRole('button',{name:'Cancelar cadastro'}).click();
    const row=page.locator('[data-film-id]').filter({hasText:'Curta demonstrativo'});
    await row.locator('summary').click();
    await row.screenshot({path:dir+'/04-gerenciamento.png'});
    await row.getByRole('button',{name:'Editar informações'}).click();
    await row.screenshot({path:dir+'/05-ficha-tecnica.png'});
    await row.getByRole('button',{name:'Cancelar',exact:true}).click();
    await row.getByRole('button',{name:'Selecionar Curta demonstrativo (dados fictícios)'}).click();
    await expect(page.locator('#externalControls')).toBeVisible();
    await page.locator('#externalControls').screenshot({path:dir+'/06-controle.png'});
    await page.locator('#eventProgramForm').screenshot({path:dir+'/07-programa.png'});
    await page.locator('#feedbackReport').screenshot({path:dir+'/08-avaliacoes.png'});
    await page.getByRole('button',{name:'Alterar senha',exact:true}).click();
    await page.locator('#passwordSettings').screenshot({path:dir+'/09-senha.png'});
  } finally {
    if(fid) await request.delete('/api/films/'+fid,{headers});
    rmSync(tmp,{recursive:true,force:true});
  }
});
