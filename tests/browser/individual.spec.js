const {test,expect}=require('@playwright/test');
test('individual catalog is separate from live controls',async({page})=>{
 const calls=[];
 await page.route('**/api/**',async route=>{calls.push(route.request().method()+' '+new URL(route.request().url()).pathname);await route.fulfill({json:{films:[{id:'0123456789abcdef',title:'Curta de teste',mode:'external',audio:'/media/0123456789abcdef-audio.mp3',video:'/media/0123456789abcdef-video.mp4'},{id:'1123456789abcdef',title:'Somente áudio',mode:'external',audio:'/media/1123456789abcdef-audio.mp3'}]}})});
 await page.route('**/media/**',route=>route.fulfill({status:404,body:''}));
 await page.goto('/individual.html');
 await page.getByRole('button',{name:'Assistir com audiodescrição: Curta de teste'}).click();
 await expect(page.locator('#individualVideo')).toBeVisible();
 await expect(page.locator('#individualAudio')).toBeVisible();
 await expect(page.locator('#individualVideo')).toHaveJSProperty('muted',true);
 await page.getByRole('button',{name:'Voltar à lista de curtas'}).click();
 await page.getByRole('button',{name:'Ouvir audiodescrição: Somente áudio'}).click();
 await expect(page.locator('#individualAudio')).toBeVisible();
 await expect(page.locator('#individualVideo')).toBeHidden();
 expect(calls).toEqual(['GET /api/state']);
});

test('individual playback rate is adjustable, synchronized and saved locally',async({page})=>{
 await page.route('**/api/state',route=>route.fulfill({json:{films:[{id:'0123456789abcdef',title:'Teste velocidade',mode:'external',audio:'/media/0123456789abcdef-audio.mp3',video:'/media/0123456789abcdef-video.mp4'}]}}));
 await page.route('**/media/**',route=>route.fulfill({status:404,body:''}));
 await page.goto('/individual.html');
 await page.getByRole('button',{name:'Assistir com audiodescrição: Teste velocidade'}).click();
 const rate=page.getByLabel('Velocidade da audiodescrição',{exact:true});
 await expect(rate).toHaveValue('1');
 await rate.selectOption('0.75');
 await expect(page.locator('#individualAudio')).toHaveJSProperty('playbackRate',0.75);
 await expect(page.locator('#individualVideo')).toHaveJSProperty('playbackRate',0.75);
 await rate.selectOption('1.5');
 await expect(page.locator('#individualAudio')).toHaveJSProperty('playbackRate',1.5);
 await expect(page.locator('#individualVideo')).toHaveJSProperty('playbackRate',1.5);
 await page.reload();
 await page.getByRole('button',{name:'Ouvir audiodescrição: Teste velocidade'}).click();
 await expect(rate).toHaveValue('1.5');
 await expect(page.locator('#individualAudio')).toHaveJSProperty('playbackRate',1.5);
 await page.getByRole('button',{name:'Restaurar velocidade normal'}).click();
 await expect(rate).toHaveValue('1');
 await expect(page.locator('#individualAudio')).toHaveJSProperty('playbackRate',1);
});

test('Contra a corrente preserves the embedded audio without playing the separate track',async({page})=>{
 const id='a9b80468f825f937';
 await page.route('**/api/state',route=>route.fulfill({json:{films:[{id,title:'Contra a corrente',mode:'external',videoSilent:false,audio:'/media/'+id+'-audio.mp3',video:'/media/'+id+'-video.mp4'}]}}));
 await page.route('**/media/**',route=>route.fulfill({status:404,body:''}));
 await page.goto('/individual.html');
 await page.getByRole('button',{name:'Assistir com áudio original: Contra a corrente'}).click();
 await expect(page.locator('#individualVideo')).toBeVisible();
 await expect(page.locator('#individualVideo')).toHaveJSProperty('muted',false);
 await expect(page.locator('#individualVideo')).toHaveJSProperty('controls',true);
 await expect(page.locator('#individualAudio')).toBeHidden();
 await page.getByRole('button',{name:'Voltar à lista de curtas'}).click();
 await page.getByRole('button',{name:'Ouvir audiodescrição: Contra a corrente'}).click();
 await expect(page.locator('#individualAudio')).toBeVisible();
 await expect(page.locator('#individualVideo')).toBeHidden();
});
