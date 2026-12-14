import subprocess,json,base64,time,pathlib,uuid,threading,queue
root=pathlib.Path(__file__).resolve().parents[2];mysql=r'C:\laragon\bin\mysql\mariadb-10.11.18-winx64\bin\mysql.exe';args=[mysql,'--host=127.0.0.1','--user=root','--batch','--skip-column-names','--unbuffered','sauna_m04_qa']
def sql(q):return subprocess.run(args+['-e',q],capture_output=True,text=True,check=True,timeout=10).stdout.strip()
def worker(action,p):return subprocess.Popen(['php','tools/contract/modulo04_b_worker.php',action,base64.b64encode(json.dumps(p).encode()).decode()],cwd=root,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1)
def line(s):
 q=queue.Queue();threading.Thread(target=lambda:q.put(s.readline()),daemon=True).start()
 try:return q.get(timeout=10).strip()
 except queue.Empty:raise TimeoutError('Barrera')
assert sql('SELECT DATABASE()')=='sauna_m04_qa';nombre='M04CAP-'+uuid.uuid4().hex
setup=worker('setup_dual',{'nombre':nombre});out,err=setup.communicate(timeout=20);assert setup.returncode==0,(out,err);f=json.loads(out);f['nombre']=nombre
ps=[];lock=None
try:
 lock=subprocess.Popen(args,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,bufsize=1)
 lock.stdin.write(f"START TRANSACTION; SELECT id FROM recursos WHERE id={f['recurso']} FOR UPDATE; SELECT 'READY';\n");lock.stdin.flush();assert line(lock.stdout)==str(f['recurso']) and line(lock.stdout)=='READY'
 ps=[worker('iniciar',{'consumo':c}) for c in f['consumos']];ids=[json.loads(line(x.stdout)) for x in ps];instance=sql('SELECT CONCAT(@@server_id,",",@@port)');assert len({x['id'] for x in ids})==2 and all(str(x['server_id'])+','+str(x['port'])==instance for x in ids)
 for x in ps:x.stdin.write('GO\n');x.stdin.flush()
 deadline=time.monotonic()+10;n='0'
 while time.monotonic()<deadline:
  n=sql('SELECT COUNT(DISTINCT t.trx_mysql_thread_id) FROM information_schema.INNODB_LOCK_WAITS w JOIN information_schema.INNODB_TRX t ON t.trx_id=w.requesting_trx_id WHERE t.trx_mysql_thread_id IN ('+','.join(str(x['id']) for x in ids)+')')
  if n=='2':break
  time.sleep(.05)
 assert n=='2','No se observaron ambas esperas';lock.stdin.write('COMMIT; QUIT;\n');lock.stdin.flush()
 result=[x.communicate(timeout=20) for x in ps];statuses=[int(x[0]) for x in result];assert sorted(statuses)==[200,409],result
 ganador=f['consumos'][statuses.index(200)];perdedor=f['consumos'][statuses.index(409)]
 assert sql(f"SELECT CONCAT(estado,'|',COALESCE(recurso_id,'NULL'),'|',COALESCE(hora_inicio,'NULL')) FROM servicios_activos WHERE consumo_id={perdedor}")=='PENDIENTE|NULL|NULL'
 sql(f"UPDATE servicios_activos SET hora_fin_estimada=DATE_SUB(NOW(),INTERVAL 1 SECOND) WHERE consumo_id={ganador}")
 retry=worker('iniciar',{'consumo':perdedor});line(retry.stdout);retry.stdin.write('GO\n');retry.stdin.flush();out,err=retry.communicate(timeout=20);assert out=='200',(out,err)
 print(json.dumps({'statuses':statuses,'ambos_en_espera':True,'perdedor_pendiente':True,'reintento_tras_vencer':200}))
finally:
 for x in ps:
  if x.poll() is None:x.kill();x.wait()
 if lock and lock.poll() is None:lock.kill();lock.wait()
 cleanup=worker('cleanup_dual',f);out,err=cleanup.communicate(timeout=20);assert out=='OK',(out,err)
