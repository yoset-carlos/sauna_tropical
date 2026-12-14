import subprocess,json,base64,time,pathlib,uuid,queue,threading
root=pathlib.Path(__file__).resolve().parents[2]
mysql=r'C:\laragon\bin\mysql\mariadb-10.11.18-winx64\bin\mysql.exe'
args=[mysql,'--host=127.0.0.1','--user=root','--batch','--skip-column-names','--unbuffered','sauna_m04_qa']
def sql(q):return subprocess.run(args+['-e',q],capture_output=True,text=True,check=True).stdout.strip()
assert sql('SELECT DATABASE()')=='sauna_m04_qa'
motivo='M04-QA-'+uuid.uuid4().hex
product=int(sql("INSERT INTO productos(nombre,tipo,stock,controla_stock) VALUES ('"+motivo+"','VENTA',1,1); SELECT LAST_INSERT_ID()"))
ps=[];lock=None
def readline_timeout(stream,timeout=10):
 q=queue.Queue()
 threading.Thread(target=lambda:q.put(stream.readline()),daemon=True).start()
 try:return q.get(timeout=timeout).strip()
 except queue.Empty:raise TimeoutError('Barrera de prueba excedió el tiempo')
try:
 identity=sql('SELECT CONCAT(@@server_id,",",@@port)')
 lock=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1)
 lock.stdin.write(f"START TRANSACTION; SELECT id FROM productos WHERE id={product} FOR UPDATE; SELECT 'READY';\n");lock.stdin.flush()
 assert readline_timeout(lock.stdout)==str(product) and readline_timeout(lock.stdout)=='READY'
 payload=base64.b64encode(json.dumps({'producto_id':product,'cantidad':1,'motivo':motivo}).encode()).decode()
 ps=[subprocess.Popen(['php','tools/contract/modulo04_a_worker.php',payload,'0'],cwd=root,stdout=subprocess.PIPE,stderr=subprocess.PIPE,stdin=subprocess.PIPE,text=True,bufsize=1) for _ in range(2)]
 identities=[json.loads(readline_timeout(x.stdout)) for x in ps]
 assert len({x['id'] for x in identities})==2
 assert all(str(x['server_id'])+','+str(x['port'])==identity for x in identities)
 for x in ps:x.stdin.write('GO\n');x.stdin.flush()
 deadline=time.monotonic()+10
 while time.monotonic()<deadline:
  waits=sql('SELECT COUNT(DISTINCT t.trx_mysql_thread_id) FROM information_schema.INNODB_LOCK_WAITS w JOIN information_schema.INNODB_TRX t ON t.trx_id=w.requesting_trx_id WHERE t.trx_mysql_thread_id IN ('+','.join(str(x['id']) for x in identities)+')')
  if waits=='2':break
  time.sleep(.05)
 assert waits=='2', ('Esperas InnoDB',waits,identities,[x.poll() for x in ps],sql('SELECT * FROM information_schema.INNODB_LOCK_WAITS'))
 lock.stdin.write('COMMIT; QUIT;\n');lock.stdin.flush()
 results=[x.communicate(timeout=30) for x in ps]
 assert sorted(int(x[0]) for x in results)==[200,422],results
 assert sql(f'SELECT stock FROM productos WHERE id={product}')=='0'
 assert sql("SELECT COUNT(*) FROM perdidas WHERE motivo='"+motivo+"'")=='1'
 print(json.dumps({'statuses':[int(x[0]) for x in results],'stock':0,'perdidas':1,'esperaron_mismo_lock':True}))
finally:
 for x in ps:
  if x.poll() is None:x.kill();x.wait()
 if lock and lock.poll() is None:lock.kill();lock.wait()
 sql("DELETE FROM perdidas WHERE motivo='"+motivo+"'")
 sql(f'DELETE FROM productos WHERE id={product}')
