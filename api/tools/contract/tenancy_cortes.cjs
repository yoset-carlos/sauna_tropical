const {execFileSync}=require('node:child_process')
const assert=require('node:assert/strict')
const path=require('node:path')
const {randomBytes}=require('node:crypto')
const api=path.resolve(__dirname,'../..')
const hex=n=>randomBytes(n).toString('hex')
const key='qac'+hex(6)
const central=key+'central', local=key+'costa'
const env={...process.env,APP_ENV:'testing',TENANCY_ENABLED:'true',TENANCY_CENTRAL_DOMAIN:'sauna.test',
  TENANCY_CENTRAL_DATABASE:central,TENANCY_DB_PREFIX:key,DB_HOST:'127.0.0.1',DB_PORT:'3306',DB_SOCKET:'(empty)',
  DB_USERNAME:'root',DB_PASSWORD:'(empty)',FACTURACION_HABILITADO:'false',JWT_SECRET:hex(32)}
const opts={cwd:api,env,encoding:'utf8',windowsHide:true}
const sql=input=>execFileSync(process.env.MYSQL_QA||'mysql',['--no-defaults','-h127.0.0.1','-uroot','-N'],{...opts,input}).trim()
const artisan=(...args)=>execFileSync('php',['artisan',...args],opts)

const web=key+'web', runner=key+'cli'
const created=[]
const secret=hex(20)
env.DB_USERNAME=runner
env.DB_PASSWORD=hex(20)
const {spawnSync}=require('node:child_process')
const checkWeb=(input,deny=false)=>{
  const r=spawnSync(process.env.MYSQL_QA||'mysql',['--no-defaults','-h127.0.0.1','-u'+web,'-N'],
    {...opts,input,env:{...env,MYSQL_PWD:secret}})
  if(deny) {
    assert.notEqual(r.status,0)
    assert.match(r.stderr,/ERROR (1044|1142) /)
  } else assert.equal(r.status,0,r.stderr)
}
function interrupt(point){
  const r=spawnSync('php',['tools/contract/tenancy_corte.php',point],{...opts,timeout:90000})
  assert.equal(r.status,86,point+' '+r.stdout.slice(-250)+r.stderr.slice(-120))
  assert.equal(sql('SELECT estado FROM '+central+'.altas'),'Preparando')
  assert.equal(sql('SELECT COUNT(*) FROM '+central+'.domains'),'0')
  assert.equal(sql('SELECT COUNT(*) FROM '+central+'.tenants'),'1')
  assert.equal(sql("SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name='"+local+"'"),'1')
  if(point==='ddl'){
    assert.equal(sql("SELECT COUNT(*) FROM information_schema.columns WHERE table_schema='"+local+"' AND table_name='usuarios' AND column_name='alta'"),'1')
    assert.equal(sql("SELECT COUNT(*) FROM "+local+".migrations WHERE migration LIKE '%primer_acceso'"),'0')
  }
  if(point==='indice'){
    assert.equal(sql("SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema='"+local+"' AND table_name='usuarios' AND column_name='alta' AND non_unique=0"),'1')
  }
  if(point==='carga'){
    for(const table of ['usuarios','roles','usuario_roles','configuracion','configuracion_sistema','categorias_producto'])
      assert.equal(sql('SELECT COUNT(*) FROM '+local+'.'+table),'0',table)
  }
  console.log('PASS interrupción '+point)
}
assert.equal(sql("SELECT COUNT(*) FROM information_schema.schemata WHERE schema_name LIKE '"+key+"%'"),'0')
sql('CREATE DATABASE '+central)
try{
  for(const name of [runner,web]){
    const user="'"+name+"'@'localhost'"
    sql("CREATE USER "+user+" IDENTIFIED BY '"+(name===web?secret:env.DB_PASSWORD)+"'")
    created.push(user)
    const rights='SELECT,INSERT,UPDATE,DELETE'+(name===runner?',CREATE,ALTER,INDEX,REFERENCES,CREATE VIEW,SHOW VIEW,DROP':'')
    for(const db of [central,local])sql('GRANT '+rights+' ON '+db+'.* TO '+user)
  }
  artisan('migrate','--path=database/central','--force')
  checkWeb('CREATE DATABASE '+local,true)
  checkWeb('ALTER TABLE '+central+'.altas ADD x INT',true)
  checkWeb("INSERT INTO "+central+".altas(local,solicitud,dominio,operador,nombre,propietario,whatsapp,usuario,catalogo,estado) VALUES ('costa',UUID(),'costa.sauna.test','operador','Costa QA','QA','51900000000','adminqa',1,'Pendiente')")
  for(const point of ['base','ddl','indice','carga','confirmada'])interrupt(point)
  const before=sql('SELECT password_hash FROM '+local+'.usuarios')
  checkWeb("UPDATE "+local+".configuracion SET valor='Personalizado' WHERE codigo='EMPRESA_NOMBRE'")
  for(let i=0;i<2;i++)artisan('central:preparar','costa')
  assert.equal(sql('SELECT estado FROM '+central+'.altas'),'Listo')
  assert.equal(sql('SELECT domain FROM '+central+'.domains'),'costa.sauna.test')
  assert.equal(sql("SELECT valor FROM "+local+".configuracion WHERE codigo='EMPRESA_NOMBRE'"),'Personalizado')
  assert(before && sql('SELECT password_hash FROM '+local+'.usuarios')===before)
  for(const [table,n] of Object.entries({usuarios:1,roles:3,usuario_roles:1,categorias_producto:4,productos:0}))
    assert.equal(sql('SELECT COUNT(*) FROM '+local+'.'+table),String(n))
  assert.equal(+sql('SELECT COUNT(*) FROM '+local+'.migrations'),require('node:fs').readdirSync(path.join(api,'database/migrations')).filter(x=>x.endsWith('.php')).length)
  checkWeb('ALTER TABLE '+local+'.usuarios ADD prueba INT',true)
  checkWeb('DROP DATABASE '+local,true)
  console.log('PASS reanudación, integridad, permisos web y ejecutor')
}finally{
  for(const user of created)sql('DROP USER '+user)
  sql('DROP DATABASE IF EXISTS '+local+'; DROP DATABASE '+central)
}
