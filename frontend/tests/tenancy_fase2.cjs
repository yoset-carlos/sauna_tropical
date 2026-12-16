const {chromium}=require(process.env.PLAYWRIGHT_CORE || 'playwright-core')
const {execFileSync,spawn}=require('node:child_process')
const assert=require('node:assert/strict')
const path=require('node:path')
const {randomBytes}=require('node:crypto')
const api=path.resolve(__dirname,'../../api')
const hex=n=>randomBytes(n).toString('hex')
const key='qa'+hex(6)
const central=key+'central', local=key+'lima'
const env={...process.env,APP_ENV:'testing',TENANCY_ENABLED:'true',TENANCY_CENTRAL_DOMAIN:'sauna.test',
  TENANCY_CENTRAL_DATABASE:central,TENANCY_DB_PREFIX:key,DB_HOST:'127.0.0.1',DB_PORT:'3306',DB_SOCKET:'(empty)',
  DB_USERNAME:'root',DB_PASSWORD:'(empty)',FACTURACION_HABILITADO:'false',JWT_SECRET:hex(32)}
const opts={cwd:api,env,encoding:'utf8',windowsHide:true}
const sql=input=>execFileSync(process.env.MYSQL_QA||'mysql',['--no-defaults','-h127.0.0.1','-uroot','-N'],{...opts,input}).trim()
const artisan=(...args)=>execFileSync('php',['artisan',...args],opts)
const pwd=hex(16),web=hex(16)
async function main(){
  assert.equal(sql("SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name LIKE '"+key+"%'"),'0')
  sql('CREATE DATABASE '+central)
  let browser,server,second,vite,created=false
  try{
    artisan('migrate','--path=database/central','--force')
    const hash=execFileSync('php',['-r','echo password_hash(stream_get_contents(STDIN), PASSWORD_DEFAULT);'],{...opts,input:pwd})
    sql("INSERT INTO "+central+".operadores(usuario, hash) VALUES ('operador','"+hash+"')")
    const user="'"+key+"'@'localhost'"
    sql("CREATE USER "+user+" IDENTIFIED BY '"+web+"'")
    created=true
    for(const db of [central,local]) sql('GRANT SELECT,UPDATE,INSERT,DELETE ON '+db+'.* TO '+user)
    server=spawn('php',['-d','variables_order=EGPCS','-S','127.0.0.1:8042','-t','public','public/index.php'],{...opts,env:{...env,DB_USERNAME:key,DB_PASSWORD:web},stdio:'ignore'})
    second=spawn('php',['-d','variables_order=EGPCS','-S','127.0.0.1:8043','-t','public','public/index.php'],{...opts,env:{...env,DB_USERNAME:key,DB_PASSWORD:web},stdio:'ignore'})
    vite=spawn(process.execPath,['node_modules/vite/bin/vite.js','--host','127.0.0.1','--port','5192','--strictPort'],{cwd:path.resolve(__dirname,'..'),env:{...process.env,VITE_TENANCY_API_PORT:'8042'},windowsHide:true,stdio:'ignore'})
    browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--no-proxy-server','--host-resolver-rules=MAP *.sauna.test 127.0.0.1,MAP sauna.test 127.0.0.1']})
    const page=await browser.newPage({viewport:{width:390,height:844}})
    page.setDefaultTimeout(40000)
    page.on('pageerror',e=>console.log(e.message.slice(0,140)))
    page.on('response',async r=>{if(r.status()>=400 && r.url().includes(':8042/'))console.log(r.status(),new URL(r.url()).pathname,(await r.json().catch(()=>null))?.error?.message?.slice(0,140))})
    const field=name=>page.locator('[name="'+name+'"]')
    const click=name=>page.getByRole('button',{name,exact:true}).click()
    for(let retry=0;retry<90;retry++){
      assert.equal(vite.exitCode,null)
      try {
        const res=await fetch('http://127.0.0.1:5192/central',{signal:AbortSignal.timeout(3000)})
        if(res.ok)break
      }catch{ /* Vite aún no escucha. */ }
      await new Promise(resolve=>setTimeout(resolve,400))
    }
    assert.equal(server.exitCode,null);assert.equal(vite.exitCode,null)
    await page.goto('http://sauna.test:5192/central')
    await field('usuario').fill('operador');await field('password').fill(pwd)
    const auth=page.waitForResponse(r=>r.url().endsWith('/central/login'))
    await click('Ingresar al panel')
    const op=(await (await auth).json()).token
    await page.getByRole('button', {name:'Editar perfil',exact:true}).waitFor()
    await page.reload()
    await page.getByRole('button', {name:'Editar perfil',exact:true}).waitFor()
    await click('Crear local')
    const register=async data=>page.evaluate(async({op,data})=>{
      const result=await fetch('http://sauna.test:8042/central/locales',{method:'POST',headers:{Authorization:'Bearer '+op,'Content-Type':'application/json'},body:JSON.stringify(data)})
      return result.status
    },{op,data})
    const migration={solicitud:require('node:crypto').randomUUID(),tipo:'existente',nombre:'QA anterior',propietario:'Dueño QA',usuario:'dueno',local:'anterior',whatsapp:'51900000000',catalogo:false}
    assert.equal(await register({...migration,local:'admin'}),422)
    assert.equal(await register({...migration,catalogo:true}),422)
    assert.deepEqual((await Promise.all([register(migration),register(migration)])).sort(),[200,201])
    assert.equal(await register({...migration,solicitud:require('node:crypto').randomUUID()}),409)
    for(const [k,v] of Object.entries({nombre:'Sauna QA',propietario:'Dueño QA',usuario:'dueno',local:'lima',whatsapp:'51900000000'}))await field(k).fill(v)
    await field('catalogo').check()
    const logo=await page.evaluate(()=>document.createElement('canvas').toDataURL().split(',')[1])
    await field('logo').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(logo,'base64')})
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    await field('logo').setInputFiles({name:'logo.svg',mimeType:'image/svg+xml',buffer:Buffer.from('<svg/>')})
    await click('Crear local')
    await page.getByRole('alert').waitFor()
    await field('logo').setInputFiles({name:'logo.png',mimeType:'image/png',buffer:Buffer.from(logo,'base64')})
    await click('Crear local')
    await page.getByText('Pendiente',{exact:true}).waitFor()
    console.log('PASS alta móvil')
    const reservation=sql("SELECT solicitud FROM "+central+".altas WHERE local='lima'")
    sql("UPDATE "+central+".altas SET dominio='otro.sauna.test' WHERE local='lima'")
    assert.throws(()=>artisan('central:preparar'))
    assert.equal(sql("SELECT estado FROM "+central+".altas WHERE local='lima'"),'Error')
    sql("UPDATE "+central+".altas SET dominio='lima.sauna.test' WHERE local='lima'")
    await click('Actualizar');await click('Reintentar')
    await page.getByText('Pendiente',{exact:true}).waitFor()
    console.log(artisan('central:preparar').slice(-140))
    assert.equal(sql("SELECT solicitud FROM "+central+".altas WHERE local='lima'"),reservation)
    assert.equal(sql("SELECT COUNT(*) FROM "+central+".tenants"),'1')
    artisan('central:preparar','lima')
    assert.equal(sql('SELECT COUNT(*) FROM '+local+'.categorias_producto'),'4')
    assert.equal(sql('SELECT COUNT(*) FROM '+local+'.productos'),'0')
    await click('Actualizar');await click('Suscripción')
    await field('accion').selectOption({label:'Cambiar subdominio'})
    await field('subdominio').fill('prueba')
    await click('Volver a locales')
    const tarjeta=page.locator('article').filter({has:page.getByRole('heading',{name:'Sauna QA',exact:true})})
    for(const width of [390,768,1280,1600]){
      await page.setViewportSize({width,height:844})
      const comercial=await tarjeta.getByText('En configuración',{exact:true}).boundingBox()
      const propietario=await tarjeta.getByText('Dueño QA',{exact:true}).boundingBox()
      assert(comercial && propietario)
      assert(comercial.x+comercial.width<=propietario.x || propietario.x+propietario.width<=comercial.x
        || comercial.y+comercial.height<=propietario.y || propietario.y+propietario.height<=comercial.y,
      'El estado comercial se superpone al propietario con '+width+' px')
    }
    await page.setViewportSize({width:390,height:844})
    await click('Gestionar acceso')
    await page.getByRole('checkbox').first().check()
    await click('Emitir contraseña')
    const first=(await page.locator('pre').innerText()).match(/temporal: (\w+)/)[1]
    const emitted=Number(sql('SELECT temporal_emitida FROM '+local+'.usuarios'))
    assert(Math.abs(emitted-Date.now()/1000)<10)
    sql('UPDATE '+local+'.usuarios SET temporal_emitida=UNIX_TIMESTAMP()-604800')
    await click('Volver a locales');await click('Gestionar acceso')
    await page.getByRole('checkbox').first().check()
    await page.getByRole('checkbox').last().check()
    await click('Emitir contraseña')
    const temp=(await page.locator('pre').innerText()).match(/temporal: (\w+)/)[1]
    assert.notEqual(first,temp)
    await click('Abrir menú');await click('Salir')
    await field('usuario').waitFor()
    await page.goto('http://lima.sauna.test:5192/login')
    const login=async password=>{
      await field('username').fill('dueno');await field('password').fill(password)
      await page.locator('button[type=submit]').click()
    }
    await login(first)
    await page.getByRole('alert').waitFor()
    const temporaryLogin=page.waitForResponse(r=>r.url().endsWith('/auth/login') && r.request().method()==='POST')
    await login(temp)
    const token=(await (await temporaryLogin).json()).data.access_token
    await field('password_confirmation').waitFor()
    const request=async(path,token,data)=>page.evaluate(async({path,token,data})=>{
      const res=await fetch('http://lima.sauna.test:8042/'+path,{method:data?'POST':'GET',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(data)})
      return [res.status,(await res.json()).data?.access_token]
    },{path,token,data})
    const creds={username:'dueno',password:temp}
    const timestamp=Number(sql('SELECT temporal_emitida FROM '+local+'.usuarios'))
    sql('UPDATE '+local+'.usuarios SET temporal_emitida=UNIX_TIMESTAMP()-604800')
    assert.equal((await request('auth/login','',creds))[0],401)
    assert.equal((await request('productos',token))[0],401)
    sql('UPDATE '+local+'.usuarios SET temporal_emitida='+timestamp)
    assert.equal((await request('productos',token))[0],403)
    // Chrome bloquea el preflight. Confirmar también el código HTTP sin CORS.
    await assert.rejects(request('central/locales',token), /Failed to fetch/)
    const direct = await new Promise((resolve,reject)=>{
      require('node:http').get({
        hostname:'127.0.0.1', port:8042, path:'/central/locales',
        headers:{Host:'lima.sauna.test:8042',Origin:'http://lima.sauna.test:5192',Authorization:'Bearer '+token}
      },response=>{
        response.resume()
        resolve([response.statusCode,response.headers['access-control-allow-origin']])
      }).on('error',reject)
    })
    assert.deepEqual(direct,[404,undefined])
    await assert.rejects(page.evaluate(()=>fetch('http://sauna.test:8042/central/locales').then(r=>r.status)),/Failed to fetch/)
    console.log('PASS rutas centrales aisladas y CORS cruzado bloqueado')
    const permanent=hex(14)
    await field('password').fill(permanent);await field('password_confirmation').fill(permanent)
    await click('Guardar contraseña')
    await field('username').waitFor()
    assert.equal((await request('productos',token))[0],401)
    assert.equal((await request('auth/login','',creds))[0],401)
    await login(permanent)
    await page.waitForURL('**/dashboard')
    const browserToken=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('auth-storage')).state.token)
    const previous=await browserToken()
    assert.equal((await request('auth/login','',{username:'dueno',password:'incorrecta'}))[0],401)
    assert.equal((await request('productos',previous))[0],200)
    const [ok,anterior]=await request('auth/login','',{username:'dueno',password:permanent})
    assert.equal(ok,200)
    assert.notEqual(previous,anterior)
    assert.equal((await request('productos',previous))[0],401)
    await page.getByRole('button',{name:'Volver al inicio de sesión'}).click({timeout:25000})
    assert.equal((await request('productos',anterior))[0],200)
    console.log('PASS clave temporal, bloqueo, cambio, revocación y dashboard')
    await page.goto('http://sauna.test:5192/central')
    await field('usuario').fill('operador');await field('password').fill(pwd)
    await click('Ingresar al panel');await click('Gestionar acceso')
    await page.getByRole('checkbox',{name:/Verifiqué la identidad/}).check()
    await click('Restablecer contraseña')
    const recuperacion=(await page.locator('pre').innerText()).match(/temporal: (\w+)/)[1]
    assert.equal(sql('SELECT temporal_vence-temporal_emitida FROM '+local+".usuarios WHERE username='dueno'"),'86400')
    assert.equal(sql("SELECT COUNT(*) FROM "+central+".historial_local WHERE accion='Recuperación de acceso' AND operador='operador'"),'1')
    assert.equal(sql("SELECT COUNT(*) FROM "+central+".historial_local WHERE despues LIKE '%"+recuperacion+"%'"),'0')
    await page.goto('http://lima.sauna.test:5192/login')
    assert.equal((await request('productos',anterior))[0],401)
    assert.equal((await request('auth/login','',{username:'dueno',password:permanent}))[0],401)
    const [recuperado,provisional]=await request('auth/login','',{username:'dueno',password:recuperacion})
    assert.equal(recuperado,200)
    assert.equal((await request('productos',provisional))[0],403)
    const venceRecuperacion=sql("SELECT temporal_vence FROM "+local+".usuarios WHERE username='dueno'")
    sql("UPDATE "+local+".usuarios SET temporal_vence=UNIX_TIMESTAMP() WHERE username='dueno'")
    assert.equal((await request('auth/login','',{username:'dueno',password:recuperacion}))[0],401)
    assert.equal((await request('auth/primer-acceso',provisional,{password:permanent,password_confirmation:permanent}))[0],401)
    sql("UPDATE "+local+".usuarios SET temporal_vence="+venceRecuperacion+" WHERE username='dueno'")
    assert.equal((await request('auth/primer-acceso',provisional,{password:permanent,password_confirmation:permanent}))[0],200)
    assert.equal((await request('auth/login','',{username:'dueno',password:recuperacion}))[0],401)
    await login(permanent)
    await page.waitForURL('**/dashboard')
    const normal=await browserToken()
    console.log('PASS recuperación, vigencia de 24 horas, auditoría y revocación inmediata')
    await require('./ciclo_comercial.cjs')({sql,central,local,pwd,normal,permanent,page,opts,browser})
  }finally{
    await browser?.close();server?.kill();second?.kill();vite?.kill()
    if(created)sql("DROP USER '"+key+"'@'localhost'")
    sql('DROP DATABASE IF EXISTS '+local+'; DROP DATABASE '+central)
  }
}
main().catch(e=>{console.error(e.message.slice(0,360),e.stack?.split('\n').filter(x=>x.includes('fase2.cjs')).slice(-1));process.exitCode=1})
