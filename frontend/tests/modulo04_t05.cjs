const {chromium}=require('C:/Users/Lenovo/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright-core');
const {execFileSync}=require('node:child_process');const assert=require('node:assert/strict');const path=require('node:path');const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');const api=path.join(root,'api');const enc=x=>Buffer.from(JSON.stringify(x)).toString('base64');
const call=(a,p)=>execFileSync('php',['tools/contract/modulo04_b_worker.php',a,enc(p)],{cwd:api,encoding:'utf8'}).trim();
(async()=>{const nombre='M04UI-'+Date.now();const f=JSON.parse(call('setup',{nombre}));f.nombre=nombre;const token=execFileSync('php',['tools/contract/modulo04_token_qa.php'],{cwd:api,encoding:'utf8'}).trim();
let browser;try{
 browser=await chromium.launch({headless:true,executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe'});
 const contexts=await Promise.all([browser.newContext({viewport:{width:1440,height:1000}}),browser.newContext({viewport:{width:390,height:844}})]);
 const urls=[];const pages=[];const errors=[];const responses=[];
 for(const context of contexts){await context.addInitScript(({token})=>localStorage.setItem('auth-storage',JSON.stringify({state:{user:{id:1,username:'qa',nombre_completo:'QA'},roles:[{id:1,nombre:'ADMINISTRADOR'}],currentRole:{id:1,nombre:'ADMINISTRADOR'},token},version:0})),{token});const page=await context.newPage();page.on('request',r=>urls.push({url:r.url(),method:r.method(),time:Date.now()}));page.on('pageerror',e=>errors.push(e.message));pages.push(page);}
 const response=await contexts[0].request.get('http://127.0.0.1:8037/ingresos/activos',{headers:{Authorization:'Bearer '+token}});assert.equal(response.status(),200);const activos=(await response.json()).data;const cuenta=activos.find(x=>Number(x.id)===Number(f.ingreso));assert.ok(cuenta);const codigo=cuenta.codigo;
 for(const page of pages){
   await page.goto('http://127.0.0.1:5137/ingresos');
   await page.getByPlaceholder('Buscar cliente, llave o código...').fill(codigo);
   await page.getByRole('article').filter({hasText:codigo}).waitFor();
 }
 if(process.env.M04_RECONNECTION!=='1'){
   const baseline=Date.now();
   await new Promise(resolve=>setTimeout(resolve,60000));
   for(const route of ['/ingresos/activos','/timers/operativos']){
     console.log('Base 60s', route, urls.filter(r=>r.time>=baseline && r.method==='GET' && new URL(r.url).pathname===route).length);
   }
 }
 for(const page of pages){
   const card=page.getByRole('article').filter({hasText:codigo});
   await card.getByRole('button',{name:/Cobrar/}).click();
   await page.getByRole('dialog',{name:'Cobro y salida'}).waitFor();
 }
 for(const page of pages) page.on('response',response=>{
   const url=new URL(response.url());
   if(url.port==='8037' && response.request().method()==='GET'){
     responses.push({route:url.pathname,status:response.status(),ms:response.request().timing().responseStart});
   }
 });
 const screenshots=process.env.M04_EVIDENCE_DIR || path.join(root,'docs/evidencias/modulo04');fs.mkdirSync(screenshots,{recursive:true});await pages[0].screenshot({path:path.join(screenshots,'checkout-escritorio.png'),fullPage:true});await pages[1].screenshot({path:path.join(screenshots,'checkout-movil.png'),fullPage:true});
 const overflow=await pages[1].evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);assert.equal(overflow,false,'Desborde horizontal móvil');
 const reconnection=process.env.M04_RECONNECTION==='1';
 if(reconnection){
   for(const concurrency of [1,3,6]){
     const clients=await Promise.all(Array.from({length:concurrency},()=>browser.newContext()));
     try{
       for(const endpoint of ['/ingresos/activos','/timers/operativos']){
         const samples=[];
         for(let round=0;round<10;round++){
           await Promise.all(clients.map(async client=>{
             const started=performance.now();
             const reply=await client.request.get('http://127.0.0.1:8037'+endpoint,{headers:{Authorization:'Bearer '+token}});
             assert.equal(reply.status(),200);
             const bytes=(await reply.body()).length;
             samples.push({ms:performance.now()-started,bytes});
             await reply.dispose();
           }));
         }
         samples.sort((a,b)=>a.ms-b.ms);
         const percentile=p=>Math.round(samples[Math.ceil(p*samples.length)-1].ms);
         console.log(endpoint,concurrency,samples.length,percentile(.50),percentile(.95),Math.max(...samples.map(s=>s.bytes)));
       }
     }finally{
       await Promise.all(clients.map(client=>client.close()));
     }
   }
 }
 const start=Date.now();
 for(const page of pages) await page.getByText(nombre,{exact:false}).first().waitFor({state:'visible'});
 if(reconnection){
   await contexts[1].setOffline(true);
   await pages[0].getByRole('button',{name:'Recibir todas las prendas',exact:true}).click();
   const mutation=pages[0].waitForResponse(r=>r.request().method()==='POST' && new URL(r.url()).pathname==='/consumos/devolver-todos');
   await pages[0].getByRole('button',{name:'Sí, recibí todas',exact:true}).click();
   assert.equal((await mutation).status(),200);
   assert.equal(await pages[1].getByText(nombre,{exact:false}).first().isVisible(),true);
   await contexts[1].setOffline(false);
 }else{
   const added=await contexts[1].request.post('http://127.0.0.1:8037/consumos',{headers:{Authorization:'Bearer '+token},data:{ingreso_id:f.ingreso,producto_id:f.producto,cantidad:1}});
   assert.equal(added.status(),201);
   const extra=(await added.json()).data.id;
   for(const page of pages) await page.getByText(nombre,{exact:false}).nth(1).waitFor({state:'visible',timeout:15000});
   const returned=await contexts[1].request.post('http://127.0.0.1:8037/consumos/devolver',{headers:{Authorization:'Bearer '+token},data:{consumo_id:extra,estado:'DEVUELTO'}});
   assert.equal(returned.status(),200);
   const mutated=await contexts[0].request.post('http://127.0.0.1:8037/consumos/devolver',{headers:{Authorization:'Bearer '+token},data:{consumo_id:f.consumo,estado:'DEVUELTO'}});
   assert.equal(mutated.status(),200);
 }
 for(const page of pages){await page.getByText(nombre,{exact:false}).first().waitFor({state:'hidden',timeout:15000});}
 console.log('Mutación reflejada en ambas sesiones.');
 if(!reconnection) await new Promise(resolve=>setTimeout(resolve,300000));
 const end=Date.now();const counts={};for(const r of urls.filter(x=>x.time>=start)){const u=new URL(r.url);if(u.port==='8037'){const key=r.method+' '+u.pathname;counts[key]=(counts[key]||0)+1;}}
 assert.deepEqual(errors,[]);
 assert.ok(responses.length>0);
 assert.deepEqual(responses.filter(r=>r.status>=400),[]);
 const timings={};
 for(const route of new Set(responses.map(r=>r.route))){
   const samples=responses.filter(r=>r.route===route && r.ms>=0).map(r=>r.ms).sort((a,b)=>a-b);
   const percentile=p=>samples[Math.ceil(samples.length*p)-1];
   timings[route]={samples:samples.length,p50_ms:percentile(.50),p95_ms:percentile(.95)};
 }
 const result={duration_seconds:(end-start)/1000,counts,timings_to_headers:timings,overflow,console_errors:errors,mutation_both_sessions:true,reconnection};fs.writeFileSync(path.join(screenshots,'t05-trafico.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));
 }finally{if(browser)await browser.close();const cleaned=call('cleanup',f);assert.equal(cleaned,'OK');}
})().catch(e=>{console.error(e);process.exitCode=1});
