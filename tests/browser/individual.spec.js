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
