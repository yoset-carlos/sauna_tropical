const {chromium}=require('C:/Users/Lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const {execFileSync}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');const api=path.join(root,'api');const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64');
const call=(a,p)=>execFileSync('php',['tools/contract/modulo04_b_worker.php',a,enc(p)],{cwd:api,encoding:'utf8'}).trim();
(async()=>{const nombre='M04UI-'+Date.now();const f=JSON.parse(call('setup',{nombre}));f.nombre=nombre;const token=execFileSync('php',['tools/contract/modulo04_token_qa.php'],{cwd:api,encoding:'utf8'}).trim();
let browser;try{
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const contexts=await Promise.all([browser.newContext({viewport:{width:1440,height:1000}}),browser.newContext({viewport:{width:390,height:844}})]);
 const urls=[];const pages=[];const errors=[];
 for(const context of contexts){await context.addInitScript(({token})=>localStorage.setItem('auth-storage',JSON.stringify({state:{user:{id:1,username:'qa',nombre_completo:'QA'},roles:[{id:1,nombre:'ADMINISTRADOR'}],currentRole:{id:1,nombre:'ADMINISTRADOR'},token},version:0})),{token});const page=await context.newPage();page.on('request',r=>urls.push({url:r.url(),method:r.method(),time:Date.now()}));page.on('pageerror',e=>errors.push(e.message));pages.push(page);}
 const response=await contexts[0].request.get('http://127.0.0.1:8037/ingresos/activos',{headers:{Authorization:'Bearer '+token}});assert.equal(response.status(),200);const activos=(await response.json()).data;const cuenta=activos.find(x=>Number(x.id)===Number(f.ingreso));assert.ok(cuenta);const codigo=cuenta.codigo;
 for(const page of pages){await page.goto('http://127.0.0.1:5137/ingresos');await page.getByPlaceholder('Buscar cliente, llave o código...').fill(codigo);const card=page.getByRole('article').filter({hasText:codigo});await card.getByRole('button',{name:/Cobrar/}).click();await page.getByRole('dialog',{name:'Cobro y salida'}).waitFor();}
 const screenshots=path.join(root,'docs/evidencias/modulo04');fs.mkdirSync(screenshots,{recursive:true});await pages[0].screenshot({path:path.join(screenshots,'checkout-escritorio.png'),fullPage:true});await pages[1].screenshot({path:path.join(screenshots,'checkout-movil.png'),fullPage:true});
 const overflow=await pages[1].evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false,'Desborde horizontal móvil');
 const start=Date.now();console.log('Dos sesiones y modales visibles; medición iniciada.');
 const mutated=await contexts[0].request.post('http://127.0.0.1:8037/consumos/devolver',{headers:{Authorization:'Bearer '+token},data:{consumo_id:f.consumo,estado:'DEVUELTO'}});assert.equal(mutated.status(),200);
 for(const page of pages){await page.getByText(nombre,{exact:false}).first().waitFor({state:'hidden',timeout:15000});}
 console.log('Mutación reflejada en ambas sesiones.');
 await new Promise(resolve=>setTimeout(resolve,300000));
 const end=Date.now();const counts={};for(const r of urls.filter(x=>x.time>=start)){const u=new URL(r.url);if(u.port==='8037'){const key=r.method+' '+u.pathname;counts[key]=(counts[key]||0)+1;}}
 assert.deepEqual(errors,[]);const result={duration_seconds:(end-start)/1000,counts,overflow,console_errors:errors,mutation_both_sessions:true};fs.writeFileSync(path.join(screenshots,'t05-trafico.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{if(browser)await browser.close();const cleaned=call('cleanup',f);assert.equal(cleaned,'OK');}
})().catch(e=>{console.error(e);process.exitCode=1});
