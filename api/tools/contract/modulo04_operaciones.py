"""Cruces reales en una copia local desechable de M04. Ejecutar desde api."""
import base64
import json
import os
from pathlib import Path
import subprocess as sp
import time
import uuid
from decimal import Decimal

BIN = Path("C:/laragon/bin/mysql/mariadb-10.11.18-winx64/bin")
OPTIONS = ["--no-defaults", "--host=127.0.0.1", "--port=3306", "--user=root"]
MYSQL = [BIN / "mysql.exe", *OPTIONS, "-BN", "--unbuffered"]
DB = "sauna_m04_qa_operaciones_tmp"
ENV = dict(os.environ, APP_ENV="testing", DB_DATABASE=DB, DB_HOST="127.0.0.1",
           DB_PORT="3306", DB_URL="(null)", DB_SOCKET="(empty)", DB_USERNAME="root",
           DB_PASSWORD="(empty)", FACTURACION_HABILITADO="false", M04_OPERATIONS_COPY="1")


def sql(query):
    return sp.check_output([*MYSQL, DB, "-e", query], text=True, timeout=12).strip()


def negative_balances():
    return sql("SELECT id,stock FROM productos WHERE controla_stock=1 AND stock<0 ORDER BY id")


def worker(action, data):
    payload = base64.b64encode(json.dumps(data).encode()).decode()
    return sp.Popen(["php", "tools/contract/modulo04_b_worker.php", action, payload],
                    env=ENV, stdin=sp.PIPE, stdout=sp.PIPE, text=True)


def setup(action):
    with worker(action, {"nombre": "B3-" + uuid.uuid4().hex}) as process:
        return json.loads(process.communicate(timeout=20)[0])


def race(ingresos, actions, table="ingresos"):
    # Retener las cuentas hasta observar las dos conexiones esperando en InnoDB.
    locks = ",".join(map(str, ingresos))
    ps = []
    with sp.Popen([*MYSQL, DB], stdin=sp.PIPE, stdout=sp.PIPE, text=True) as lock:
        try:
            assert table in ("ingresos", "productos")
            lock.stdin.write(f"START TRANSACTION; SELECT id FROM {table} WHERE id IN ({locks}) FOR UPDATE;\n")
            lock.stdin.flush()
            assert {int(lock.stdout.readline()) for _ in ingresos} == set(ingresos)
            for action, data in actions:
                ps.append(worker(action, data))
            ids = [int(json.loads(p.stdout.readline())["id"]) for p in ps]
            assert len(set(ids)) == 2
            for p, connection in zip(ps, ids):
                p.stdin.write("GO\n")
                p.stdin.flush()
                for _ in range(70):
                    if sql(f"SELECT COUNT(*) FROM information_schema.INNODB_TRX WHERE trx_mysql_thread_id={connection} AND trx_state='LOCK WAIT'") == "1":
                        break
                    time.sleep(.06)
                else:
                    raise RuntimeError(f"Sin espera en {connection}")
            assert sql(f"SELECT COUNT(*) FROM information_schema.INNODB_TRX WHERE trx_mysql_thread_id IN ({ids[0]},{ids[1]}) AND trx_state='LOCK WAIT'") == "2"
            lock.communicate("COMMIT;\n", timeout=10)
            results = [int(p.communicate(timeout=20)[0]) for p in ps]
            print([a for a, _ in actions], results, flush=True)
            return results
        finally:
            for p in [lock, *ps]:
                if p.poll() is None:
                    p.kill()
                    p.wait()


def payments(order):
    f = setup("setup_venta")
    i, product = f["ingresos"][0], f["producto"]
    amount = sql(f"SELECT total FROM ingresos WHERE id={i}")
    assert float(amount) > 0
    data = dict(ingreso=i, producto=product, total=amount)
    results = race([i], [(a, data) for a in order])
    sale = order[0] == "venta"
    assert results == ([201, 422] if sale else [201, 400 if order[1]=='cobrar' else 409])
    assert sql(f"SELECT COUNT(*) FROM consumos WHERE ingreso_id={i}") == str(int(sale))
    assert sql(f"SELECT stock FROM productos WHERE id={product}") == str(int(not sale))
    assert sql(f"SELECT COUNT(*) FROM boletas WHERE ingreso_id={i}") == str(int(not sale))
    if sale:
        assert sql(f"SELECT estado='ACTIVO' AND total={amount}+1 FROM ingresos WHERE id={i}") == "1"
    else:
        assert sql(f"SELECT i.estado='FINALIZADO' AND b.total=i.total AND b.monto_efectivo={amount} FROM ingresos i JOIN boletas b ON b.ingreso_id=i.id WHERE i.id={i}") == "1"


def rentals(first):
    f = setup("setup")
    c = f["consumo"]
    states = [first, "PERDIDO" if first == "DEVUELTO" else "DEVUELTO"]
    assert race([f["ingreso"]], [("devolver", dict(consumo=c, estado=s)) for s in states]) == [200, 409]
    assert sql(f"SELECT estado_alquiler FROM consumos WHERE id={c}") == first
    returned = first == "DEVUELTO"
    assert sql(f"SELECT stock FROM productos WHERE id={f['producto']}") == ("10" if returned else "8")
    assert sql(f"SELECT COUNT(*) FROM inventario_movimientos WHERE consumo_id={c} AND tipo='DEVOLUCION'") == str(int(returned))
    assert sql(f"SELECT COUNT(*) FROM inventario_incidencias WHERE consumo_id={c}") == str(int(not returned))


def cancellation(order):
    f = setup("setup_venta")
    i, product = f["ingresos"][0], f["producto"]
    with worker("venta", dict(ingreso=i, producto=product)) as p:
        p.stdout.readline()
        assert p.communicate("GO\n", timeout=20)[0] == "201"
    data = dict(ingreso=i, total=sql(f"SELECT total FROM ingresos WHERE id={i}"))
    result = race([i], [(a, data) for a in order])
    paid = order[0] == "cobrar"
    with worker("caja", {}) as process:
        movements = json.loads(process.communicate(timeout=20)[0])
    receipts = [row for row in movements if row["ingreso"] == i]
    assert len(receipts) == int(paid)
    if paid:
        assert Decimal(receipts[0]["importe"]) == Decimal(receipts[0]["efectivo"]) == Decimal(data["total"])
        assert result == [201, 409]
        assert sql(f"SELECT estado='FINALIZADO' AND pagos_separados=1 AND monto_pagado_inicio=total FROM ingresos WHERE id={i}") == "1"
        assert sql(f"SELECT stock FROM productos WHERE id={product}") == "0"
        assert sql(f"SELECT COUNT(*) FROM boletas WHERE ingreso_id={i} AND anulada=0") == "1"
        assert sql(f"SELECT COUNT(*) FROM inventario_movimientos WHERE ingreso_id={i} AND tipo='ANULACION'") == "0"
        return
    assert result == [200, 400]
    assert sql(f"SELECT estado FROM ingresos WHERE id={i}") == "ANULADO"
    assert sql(f"SELECT stock FROM productos WHERE id={product}") == "1"
    assert sql(f"SELECT COUNT(*) FROM inventario_movimientos WHERE ingreso_id={i} AND tipo='ANULACION'") == "1"
    assert sql(f"SELECT COUNT(*) FROM boletas WHERE ingreso_id={i} AND anulada=0") == "0"
    assert sql(f"SELECT COUNT(*) FROM boletas WHERE ingreso_id={i} AND anulada=1") == "0"


def mixed_totals():
    f = setup("setup_venta")
    i = f["ingresos"][0]
    for kind in ("VENTA", "SERVICIO", "ALQUILER"):
        product = sql(f"""INSERT INTO productos(nombre,tipo,controla_stock,stock,precio_venta,precio_alquiler,activo)
            VALUES ('QA-{kind}','{kind}',0,0,1.25,1.25,1); SELECT LAST_INSERT_ID()""")
        data = dict(ingreso_id=i, producto_id=int(product), cantidad=1)
        if kind == "SERVICIO":
            data["duracion_minutos"] = 30
        assert race([i], [("agregar", data)] * 2) == [201, 201]
        assert sql(f"SELECT total=subtotal_acceso+(SELECT SUM(cantidad*precio_unitario) FROM consumos WHERE ingreso_id={i}) FROM ingresos WHERE id={i}") == "1"
        if kind != "ALQUILER":
            ids = sql(f"SELECT id FROM consumos WHERE ingreso_id={i} AND producto_id={product}").splitlines()
            assert len(ids) == 2
            assert race([i], [("eliminar", dict(consumo=int(c))) for c in ids]) == [200, 200]
            assert sql(f"SELECT total=subtotal_acceso FROM ingresos WHERE id={i}") == "1"
            assert sql(f"SELECT stock FROM productos WHERE id={product}") == "0"


def mixed_changes():
    f = setup("setup_venta")
    i, product = f["ingresos"][0], f["producto"]
    def add(p):
        return ("agregar", dict(ingreso_id=i, producto_id=p, cantidad=1, duracion_minutos=20))
    def remove(p):
        c = sql(f"SELECT id FROM consumos WHERE ingreso_id={i} AND producto_id={p}")
        return ("eliminar", dict(consumo=int(c)))
    with worker(*add(product)) as process:
        process.stdout.readline()
        assert process.communicate("GO\n", timeout=20)[0] == "201"
    assert race([product], [remove(product), ("ajustar", dict(producto=product))], "productos") == [200, 200]
    assert sql(f"SELECT stock FROM productos WHERE id={product}") == "2"
    assert sql(f"SELECT COUNT(*) FROM historial_stock WHERE producto_id={product} AND tipo_movimiento='INGRESO'") == "1"
    with worker(*add(product)) as process:
        process.stdout.readline()
        assert process.communicate("GO\n", timeout=20)[0] == "201"
    for kind in ("SERVICIO", "ALQUILER"):
        other = int(sql(f"""INSERT INTO productos(nombre,tipo,controla_stock,stock,precio_venta,precio_alquiler,activo)
            VALUES ('QA-{kind}','{kind}',0,0,2.75,3.25,1); SELECT LAST_INSERT_ID()"""))
        assert race([i], [add(other), remove(product)]) == [201, 200]
        expected = "2.75" if kind == "SERVICIO" else "3.25"
        assert sql(f"SELECT total=subtotal_acceso+{expected} FROM ingresos WHERE id={i}") == "1"
        assert sql(f"SELECT COUNT(*) FROM consumos WHERE ingreso_id={i}") == "1"
        product = other
    print("PASS ajuste contra eliminacion y cambios mixtos")


def interruption():
    i = setup("setup_venta")["ingresos"][0]
    data = dict(ingreso=i, total=sql(f"SELECT total FROM ingresos WHERE id={i}"))
    with worker("cobrar", dict(**data, interrumpir=True)) as p:
        try:
            connection = int(json.loads(p.stdout.readline())["id"])
            p.stdin.write("GO\n")
            p.stdin.flush()
            assert p.stdout.readline().strip() == "INSERTADA"
        finally:
            if p.poll() is None:
                p.kill()
                p.wait()
    for _ in range(40):
        if sql(f"SELECT COUNT(*) FROM information_schema.PROCESSLIST WHERE ID={connection}") == "0":
            break
        time.sleep(.1)
    else:
        raise RuntimeError("Conexión de prueba aún abierta")
    assert sql(f"SELECT COUNT(*) FROM boletas WHERE ingreso_id={i}") == "0"
    assert sql(f"SELECT estado FROM ingresos WHERE id={i}") == "ACTIVO"
    with worker("cobrar", data) as retry:
        retry.stdout.readline()
        assert retry.communicate("GO\n", timeout=20)[0] == "201"
    assert sql(f"SELECT COUNT(*) FROM boletas WHERE ingreso_id={i}") == "1"
    assert sql(f"SELECT i.estado='FINALIZADO' AND b.monto_efectivo=i.total FROM ingresos i JOIN boletas b ON b.ingreso_id=i.id WHERE i.id={i}") == "1"
    print("PASS interrupción y reintento")


def independent():
    f = setup("setup_dual")
    r = f["recurso"]
    sql(f"""INSERT INTO recursos(codigo,nombre,tipo,gestionado_servicio,capacidad_maxima,precio,activo,reservable)
            SELECT LEFT(REPLACE(UUID(),'-',''),16),'QA segundo sauna',tipo,1,1,0,1,0 FROM recursos WHERE id={r};
            INSERT INTO servicio_recursos(producto_id,recurso_id) VALUES ({f['producto']},LAST_INSERT_ID())""")
    assert race(f["ingresos"], [("iniciar", dict(consumo=c)) for c in f["consumos"]]) == [200, 200]
    ids = ",".join(map(str, f["consumos"]))
    assert sql(f"SELECT COUNT(DISTINCT recurso_id) FROM servicios_activos WHERE consumo_id IN ({ids}) AND estado='EN_CURSO'") == "2"


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Ejecutar con aserciones")
    sp.run([*MYSQL, "-e", f"CREATE DATABASE {DB} CHARACTER SET utf8mb4"], check=True)
    try:
        dump = sp.check_output([BIN / "mariadb-dump.exe", *OPTIONS, "--single-transaction",
                                "--skip-add-drop-table", "sauna_m04_qa"])
        sp.run([*MYSQL, DB], input=dump, check=True)
        initial_balances = negative_balances()
        sql("UPDATE sesiones_caja SET estado='CERRADA' WHERE estado='ABIERTA'; INSERT INTO sesiones_caja(usuario_id,monto_inicial,estado,fecha_apertura) VALUES(1,0,'ABIERTA',NOW())")
        mixed_changes()
        for order in [("cobrar", "cobrar"), ("cobrar", "venta"), ("venta", "cobrar")]:
            payments(order)
        rentals("DEVUELTO")
        rentals("PERDIDO")
        independent()
        print("PASS 6 cruces")
        interruption()
        cancellation(["cobrar", "anular"])
        cancellation(["anular", "cobrar"])
        mixed_totals()
        print("PASS anulaciones e importes")
        assert negative_balances() == initial_balances, "Cambiaron los saldos negativos"
        assert sql("""SELECT COUNT(*) FROM (
            SELECT consumo_id,tipo FROM inventario_movimientos
            GROUP BY consumo_id,tipo HAVING COUNT(*)>1
        ) duplicados""") == "0"
        print("PASS sin negativos nuevos ni movimientos duplicados")
    finally:
        sp.run([*MYSQL, "-e", f"DROP DATABASE {DB}"], check=True)
