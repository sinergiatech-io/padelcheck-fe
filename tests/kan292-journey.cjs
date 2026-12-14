// Start Vite with VITE_GOOGLE_CLIENT_ID set to a test value. Requires Playwright and a local Chromium.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE_PATH || 'playwright');
const fs = require('fs');
const assert = require('assert');
(async () => {
  const browser = await chromium.launch({ ...(process.env.KAN292_CHROMIUM ? { executablePath: process.env.KAN292_CHROMIUM } : {}), headless: true });
  const out = process.env.KAN292_SCREENSHOTS || require('path').join(require('os').tmpdir(), 'kan292-shots'); fs.mkdirSync(out,{recursive:true});
  const base = process.env.KAN292_BASE_URL || 'http://127.0.0.1:5292';
  for (const width of [360,402]) {
    const page = await browser.newPage({ viewport: { width, height: 823 } });
    await page.addInitScript(() => {
      let config;
      window.google = { accounts: { id: {
        initialize(c) { config = c; },
        renderButton(node, options) {
          const button = document.createElement('button'); button.textContent = 'Continuar con Google'; button.style.cssText = 'height:48px;width:100%;border:1px solid #747775;border-radius:8px;background:white';
          button.onclick = () => { options.click_listener(); window.__google = { success: () => config.callback({ credential: 'test-credential', state: options.state }) }; };
          node.appendChild(button);
        }
      } } };
    });
    let outcome='continuation', payload;
    await page.route(`${base}/api/**`, async route => {
      const req=route.request();
      if(req.url().includes('/auth/google')) {payload=req.postDataJSON(); if(outcome==='session') return route.fulfill({json:{outcome:'SESSION',accessToken:'controlled-token',tokenType:'Bearer',expiresIn:3600,context:{userId:'test-user',email:'jane@example.com',firstName:'Jane',lastName:'Player',platformRole:'USER',hasPlayerProfile:true,playerId:'player-1',clubMemberships:[],activeClub:null,accessContexts:[{activity:'PLAYER',playerId:'player-1'}]},returnPath:'/app/events'}}); if(outcome==='expired') return route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'AUTH_GOOGLE_INVALID_TOKEN'})}); if(outcome==='network') return route.abort(); if(outcome==='slow') await new Promise(r=>setTimeout(r,1200)); return route.fulfill({json:{outcome:'CONTINUATION',continuation:{token:'dummy',purpose:'SELECT_ACTIVITY',expiresIn:600,progress:{hasPlayer:false,hasClub:false,allowedActions:['SELECT_ACTIVITY']}}}}); }
      if(req.url().includes('/auth/login') && outcome === 'local-session') return route.fulfill({json:{accessToken:'controlled-token',tokenType:'Bearer',expiresIn:3600,context:{userId:'test-user',email:'jane@example.com',firstName:'Jane',lastName:'Player',platformRole:'USER',hasPlayerProfile:true,playerId:'player-1',clubMemberships:[],activeClub:null,accessContexts:[{activity:'PLAYER',playerId:'player-1'}]}}});
      if(req.url().includes('/auth/login')) return route.fulfill({status:401,contentType:'application/json',body:JSON.stringify({code:'AUTH_INVALID_CREDENTIALS'})});
      if(req.url().includes('/categories')) return route.fulfill({json:[]});
      return route.fulfill({status:404,json:{}});
    });
    await page.goto(`${base}/login`);
    await page.getByRole('heading',{name:'Iniciar sesión'}).waitFor();
    await page.screenshot({path:`${out}/login-${width}.png`,fullPage:true});
    await page.getByLabel('Email').fill('jane@example.com'); await page.getByLabel('Contraseña',{exact:true}).fill('invalid-password');
    await page.locator('form').getByRole('button',{name:'Iniciar sesión'}).click();
    await page.getByText('Email o contraseña incorrectos', {exact:false}).waitFor();
    await page.getByRole('button',{name:'Continuar como invitado'}).click();
    await page.waitForURL('**/tournaments');
    await page.goto(`${base}/login`);
    await page.getByRole('button',{name:'Continuar con Google'}).click();
    await page.getByRole('heading',{name:'Estamos abriendo Google…'}).waitFor();
    await page.screenshot({path:`${out}/opening-${width}.png`});
    const oldAttempt = await page.evaluateHandle(()=>window.__google.success);
    await page.getByRole('dialog').getByRole('button',{name:'Cancelar'}).click();
    await oldAttempt.evaluate(fn=>fn());
    await page.getByRole('heading',{name:'Iniciar sesión'}).waitFor();
    await page.getByRole('button',{name:'Continuar con Google'}).click();
    await page.getByRole('dialog').getByRole('button',{name:'No se abrió Google'}).click();
    await page.getByRole('heading',{name:'Permití la ventana de Google'}).waitFor();
    await page.screenshot({path:`${out}/blocked-${width}.png`});
    await page.getByRole('dialog').getByRole('button',{name:'Reintentar'}).click();
    await page.getByRole('button',{name:'Continuar con Google'}).click();
    outcome='network'; await page.evaluate(()=>window.__google.success());
    await page.getByRole('heading',{name:'No pudimos completar el acceso'}).waitFor();
    await page.screenshot({path:`${out}/network-${width}.png`});
    await page.getByRole('dialog').getByRole('button',{name:'Reintentar'}).click();
    await page.getByRole('button',{name:'Continuar con Google'}).click();
    outcome='slow'; await page.evaluate(()=>window.__google.success());
    await page.getByRole('heading',{name:'Estamos validando tu acceso…'}).waitFor();
    await page.screenshot({path:`${out}/validating-${width}.png`});
    await page.getByRole('heading',{name:'Elegí tu perfil'}).waitFor();
    await page.getByRole('dialog').getByRole('button',{name:'Volver al acceso'}).click();
    await page.getByRole('button',{name:'Continuar con Google'}).click();
    outcome='expired'; await page.evaluate(()=>window.__google.success());
    await page.getByRole('heading',{name:'Volvé a iniciar el acceso'}).waitFor();
    await page.screenshot({path:`${out}/expired-${width}.png`});
    await page.getByRole('dialog').getByRole('button',{name:'Iniciar sesión'}).click();
    await page.getByRole('button',{name:'Jugador',exact:true}).click();
    await page.getByRole('heading',{name:'Registrarme como jugador'}).waitFor();
    await page.screenshot({path:`${out}/player-${width}.png`});
    await page.getByRole('button',{name:'Registrarme con email'}).click();
    await page.getByRole('heading',{name:'Creá tu cuenta de jugador'}).waitFor();
    await page.getByRole('link',{name:'Iniciar sesión'}).click();
    await page.getByRole('heading',{name:'Iniciar sesión'}).waitFor();
    await page.goto(`${base}/register/club?returnUrl=%2Fapp%2Fevents`);
    await page.getByRole('heading',{name:'Registrar mi club'}).waitFor();
    await page.screenshot({path:`${out}/club-${width}.png`});
    outcome='continuation'; await page.getByRole('button',{name:'Continuar con Google'}).click(); await page.evaluate(()=>window.__google.success());
    await page.getByRole('heading',{name:'Elegí tu perfil'}).waitFor();
    assert.equal(payload.intent,'CLUB'); assert.equal(payload.returnPath,'/app/events');
    await page.goto(`${base}/register/club?returnUrl=%2Fapp%2Fevents`);
    await page.getByRole('button',{name:'Registrarme con email'}).click();
    await page.getByRole('heading',{name:'Tu club empieza acá'}).waitFor();
    await page.getByRole('link',{name:'Iniciar sesión'}).click();
    await page.getByRole('heading',{name:'Iniciar sesión'}).waitFor();
    assert.equal(new URL(page.url()).searchParams.get('returnUrl'),'/app/events');
    outcome='session'; await page.getByRole('button',{name:'Continuar con Google'}).click(); await page.evaluate(()=>window.__google.success());
    await page.waitForURL('**/app/events');
    await page.evaluate(() => localStorage.clear());
    await page.goto(`${base}/login`); await page.reload();
    outcome='local-session'; await page.getByLabel('Email').fill('jane@example.com'); await page.getByLabel('Contraseña',{exact:true}).fill('valid-password');
    await page.locator('form').getByRole('button',{name:'Iniciar sesión'}).click();
    await page.waitForURL('**/app/events');
    await page.close(); console.log(`${width}: local login, guest, cancel, help, expiry, registration and redirects passed`);
  }
  await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
