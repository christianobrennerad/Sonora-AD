const {test,expect}=require('@playwright/test');
const AxeBuilder=require('@axe-core/playwright').default;
test('visitor accessible controls and preferences',async({page})=>{
 await page.goto('/?mode=visitor');
 await expect(page.getByRole('button',{name:'Ativar audiodescrição',exact:true})).toBeVisible();
 await expect(page.getByRole('heading',{name:'Prepare sua experiência'})).toBeHidden();
 await page.getByRole('button',{name:'Sair do modo sessão simplificada'}).click();
 await expect(page.getByRole('heading',{name:'Prepare sua experiência'})).toBeVisible();
 const settings=page.locator('#headerSettings');
 const summary=settings.locator('summary');
 await expect(summary).toBeVisible();
 await expect(summary).toContainText('Acessibilidade');
 await summary.click();
 await expect(settings).toHaveAttribute('open','');
 await expect(page.locator('#textScale')).toBeVisible();
 await page.locator('#textScale').selectOption('2');
 await page.locator('#palette').selectOption('cream');
 await expect(page.locator('html')).toHaveAttribute('data-palette','cream');
 await page.locator('#simpleMode').click();
 await expect(page.locator('html')).toHaveClass(/simple/);
 await page.reload();
 await expect(page.locator('html')).toHaveAttribute('data-palette','cream');
 await expect(page.locator('html')).toHaveClass(/simple/);
});
test('keyboard and labels',async({page})=>{
 await page.goto('/?mode=visitor');
 await page.keyboard.press('Tab');
 await expect(page.getByText('Ir para o conteúdo',{exact:true})).toBeFocused();
 await page.keyboard.press('Enter');
 await expect(page.locator('#main')).toBeFocused();
 await expect(page.getByRole('button',{name:'Testar áudio',exact:true})).toBeVisible();
});
test('axe accessibility WCAG A and AA',async({page})=>{
 for(const path of ['/', '/?mode=visitor','/admin']){
  await page.goto(path);
  const results=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']).analyze();
  expect(results.violations,JSON.stringify(results.violations.map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})))).toEqual([]);
 }
});

test('admin login required and logout revokes session',async({page})=>{
 await page.goto('/');
 await expect(page.getByText('Organizar mostra',{exact:true})).toHaveCount(0);
 await page.goto('/admin');
 await expect(page.getByRole('heading',{name:'Acesso administrativo'})).toBeVisible();
 await expect(page.locator('#upload')).toHaveCount(0);
 await page.locator('#adminPassword').fill('ci-test-token');
 await page.getByRole('button',{name:'Entrar na administração'}).click();
 await expect(page.locator('#addFilmButton')).toBeVisible();await expect(page.locator('#upload')).toBeHidden();await page.locator('#addFilmButton').click();await expect(page.locator('#upload')).toBeVisible();
 page.on('dialog',d=>d.accept());
 await page.getByRole('button',{name:'Sair da administração'}).click();
 await expect(page.getByRole('heading',{name:'Acesso administrativo'})).toBeVisible();
});

test('password visibility is reversible',async({page})=>{
 await page.goto('/admin');
 const field=page.locator('#adminPassword');
 await field.fill('example-not-a-real-password');
 await page.getByRole('button',{name:'Mostrar senha administrativa'}).click();
 await expect(field).toHaveAttribute('type','text');
 await page.getByRole('button',{name:'Ocultar senha administrativa'}).click();
 await expect(field).toHaveAttribute('type','password');
});

test('admin login and panel do not invoke speech synthesis',async({page})=>{
 await page.addInitScript(()=>{window.__spoken=[];Object.defineProperty(window.speechSynthesis,'speak',{value:u=>window.__spoken.push(u.text)});localStorage.setItem('cine-speak-controls','1');localStorage.setItem('sonora-focusVoice','1');localStorage.setItem('sonora-eventVoice','1')});
 await page.goto('/admin');await page.locator('#adminPassword').fill('ci-test-token');await page.getByRole('button',{name:'Mostrar senha administrativa'}).click();await expect(page.locator('.password-toggle svg')).toBeVisible();expect(await page.evaluate(()=>window.__spoken)).toEqual([]);await page.getByRole('button',{name:'Entrar na administração'}).click();await expect(page.locator('#addFilmButton')).toBeVisible();await expect(page.locator('#upload')).toBeHidden();await page.locator('#addFilmButton').click();await expect(page.locator('#upload')).toBeVisible();await page.getByRole('button',{name:'Alterar senha',exact:true}).click();await expect(page.locator('#currentPassword')).toBeVisible();expect(await page.evaluate(()=>window.__spoken)).toEqual([]);await expect(page.locator('#readPage')).toHaveCount(0);
});


test('visitor can prepare audio and use Iris while waiting on mobile',async({page})=>{
 await page.setViewportSize({width:400,height:670});
 await page.goto('/');
 const avatar=page.locator('#irisShortcut img');
 await expect(avatar).toBeVisible();
 await expect.poll(()=>avatar.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
 await page.goto('/ouvir');
 await expect(avatar).toBeVisible();
 await expect.poll(()=>avatar.evaluate(el=>el.naturalWidth)).toBeGreaterThan(0);
 await expect(page.locator('#connection')).toHaveText('Conectado à sessão');
 await expect(page.locator('#sessionTimes')).toBeHidden();
 await expect(page.locator('#visitorProgramEmpty')).toBeVisible();
 await page.getByRole('button',{name:'Ativar audiodescrição',exact:true}).click();
 await expect(page.locator('#audioStatus')).toHaveText('Audiodescrição ativada. Aguardando o próximo curta.');
 await expect(page.getByRole('button',{name:'Testar áudio',exact:true})).toBeVisible();
 await expect(page.locator('#irisOpen')).toBeHidden();
 const iris=page.locator('#irisShortcut');
 await iris.click();
 await expect(page.locator('#irisHeading')).toBeFocused();
 await expect(page.getByRole('dialog',{name:'Converse com Iris'})).toBeVisible();
 const cdp=await page.context().newCDPSession(page);
 const {nodes}=await cdp.send('Accessibility.getFullAXTree');
 expect(nodes.some(node=>!node.ignored&&node.role?.value==='dialog'&&node.name?.value==='Converse com Iris')).toBe(true);
 expect(nodes.some(node=>!node.ignored&&node.name?.value==='Desativar audiodescrição')).toBe(false);
 await page.locator('#activate').evaluate(el=>el.focus());
 await expect(page.locator('#irisHeading')).toBeFocused();
 await page.locator('#irisClose').focus();
 await page.keyboard.press('Tab');
 expect(await page.evaluate(()=>{
  const active=document.activeElement;
  return active===document.body||document.querySelector('#irisPanel').contains(active);
 })).toBe(true);
 await page.keyboard.press('Escape');
 await expect(iris).toBeFocused();
});


test('Iris and speech controls reflow with text at 200 percent',async({page})=>{
 await page.setViewportSize({width:320,height:700});
 await page.goto('/ouvir');
 await page.locator('#headerSettings summary').click();
 await page.locator('#textScale').selectOption('2');
 await page.locator('#closeHeaderSettings').click();
 await page.locator('#irisShortcut').click();
 await expect(page.locator('#readerPanel')).toBeVisible();
 const expectNoOverflow=async()=>expect(await page.evaluate(()=>({
  page:document.documentElement.scrollWidth,
  viewport:document.documentElement.clientWidth,
 }))).toEqual({page:320,viewport:320});
 await expectNoOverflow();
 const panel=page.getByRole('dialog',{name:'Converse com Iris'});
 expect(await panel.evaluate(el=>el.scrollWidth)).toBe(await panel.evaluate(el=>el.clientWidth));
 await page.locator('#irisCloseTop').click();
 await expectNoOverflow();
 const room=await page.locator('#readerRate').evaluate(select=>{
  const style=getComputedStyle(select);
  const context=document.createElement('canvas').getContext('2d');
  context.font=style.font;
  const longest=Math.max(...Array.from(select.options,option=>context.measureText(option.text).width));
  const available=select.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-24;
  return available-longest;
 });
 expect(room).toBeGreaterThanOrEqual(0);
});

test('titles identify the home, session, login and admin pages',async({page})=>{
 await page.goto('/');
 await expect(page).toHaveTitle('Sonora AD — Cinema para todos');
 for(const path of ['/ouvir','/?mode=visitor']){
  await page.goto(path);
  await expect(page).toHaveTitle('Sessão de audiodescrição | Sonora AD');
 }
 await page.goto('/admin');
 await expect(page).toHaveTitle('Acesso administrativo | Sonora AD');
 await page.locator('#adminPassword').fill('ci-test-token');
 await page.getByRole('button',{name:'Entrar na administração'}).click();
 await expect(page).toHaveTitle('Painel da organização | Sonora AD');
});

 test('admin add film form opens and cancels without creating a film',async({page})=>{await page.goto('/admin');await page.locator('#adminPassword').fill('ci-test-token');await page.getByRole('button',{name:'Entrar na administração'}).click();const add=page.locator('#addFilmButton');await expect(add).toBeVisible();await expect(add).toHaveAttribute('aria-expanded','false');await add.click();await expect(page.locator('#upload')).toBeVisible();await expect(page.locator('#title')).toBeFocused();await page.getByRole('button',{name:'Cancelar cadastro'}).click();await expect(page.locator('#upload')).toBeHidden();await expect(add).toBeFocused();await expect(add).toHaveAttribute('aria-expanded','false');});


test('independent speech rates persist and live audio remains locked to 1x',async({page})=>{
 await page.addInitScript(()=>{
  window.__rates=[];
  Object.defineProperty(window.speechSynthesis,'speak',{value:u=>window.__rates.push({text:u.text,rate:u.rate})});
  localStorage.setItem('cine-speak-controls','0');
  localStorage.setItem('iris-welcome-auto','0');
  localStorage.setItem('sonora-eventVoice','0');
 });
 await page.goto('/ouvir');
 await page.locator('#headerSettings summary').click();
 await page.locator('#readerRateSettings').selectOption('0.75');
 await page.locator('#irisRateSettings').selectOption('1.5');
 await expect(page.locator('#readerRate')).toHaveValue('0.75');
 await expect(page.locator('#irisRate')).toHaveValue('1.5');
 await expect(page.locator('#liveRateNotice')).toContainText('1× (fixa)');
 await page.locator('#closeHeaderSettings').click();
 await page.locator('#readPage').click();
 await expect.poll(()=>page.evaluate(()=>window.__rates.at(-1)?.rate)).toBe(0.75);
 await page.locator('#readerStop').click();
 await page.locator('#irisShortcut').click();
 await page.locator('#irisStartWelcome').click();
 await expect.poll(()=>page.evaluate(()=>window.__rates.at(-1)?.rate)).toBe(1.5);
 await page.locator('#irisCloseTop').click();
 await page.reload();
 await expect(page.locator('#readerRate')).toHaveValue('0.75');
 await expect(page.locator('#irisRate')).toHaveValue('1.5');
 await page.locator('#audio').evaluate(el=>{el.defaultPlaybackRate=1.5;el.playbackRate=2;});
 await expect.poll(()=>page.locator('#audio').evaluate(el=>[el.defaultPlaybackRate,el.playbackRate])).toEqual([1,1]);
});
