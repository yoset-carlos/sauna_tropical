"""Ensayo de las seis migraciones desde QA M03-A, ejecutado desde api."""
import hashlib
import subprocess as sp

from modulo04_recuperacion import BACKUP, MYSQL, TARGET, create, drop, migrate, query


def snapshot():
    return sp.check_output([*BACKUP, "--order-by-primary", TARGET])


def historical(columns):
    # Ordenar las filas conserva duplicados incluso en tablas sin clave primaria.
    checksum = hashlib.sha256()
    for table, names in columns.items():
        rows = sp.check_output([*MYSQL, TARGET, "-e", f"SELECT {names} FROM `{table}`"])
        checksum.update(table.encode())
        for row in sorted(rows.split(b"\n")):
            checksum.update(row + b"\n")
    return checksum.hexdigest()


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Se requieren aserciones")
    backup = sp.check_output([*BACKUP, "sauna_m03a_qa"])
    create()
    try:
        sp.run([*MYSQL, TARGET], input=backup, check=True)
        before = snapshot()
        ledger = "SELECT COUNT(*) FROM migrations WHERE LEFT(migration,13)='2026_12_09_03'"
        assert query(ledger) == "0"
        columns = dict(row.split("\t") for row in query("""
            SELECT table_name,GROUP_CONCAT(CONCAT('`',column_name,'`') ORDER BY ordinal_position)
            FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name!='migrations'
            GROUP BY table_name ORDER BY table_name
        """).splitlines())
        new_tables = {"inventario_movimientos", "inventario_incidencias", "servicio_recursos"}
        assert new_tables.isdisjoint(columns)
        additions = {"consumos": ["stock_origen", "lote_sesion", "indice_sesion"],
                     "recursos": ["gestionado_servicio", "reservable"],
                     "servicios_activos": ["reserva_origen_id"]}
        for table, names in additions.items():
            assert all(f"`{name}`" not in columns[table] for name in names)
        original = historical(columns)
        print(len(columns), "tablas", original, flush=True)
        result = migrate("aplicar")
        assert result.returncode == 0 and query(ledger) == "6", result.stdout
        for table in new_tables:
            assert query(f"SELECT COUNT(*) FROM {table}") == "0"
        for table, names in additions.items():
            query(f"SELECT {','.join(names)} FROM {table} LIMIT 0")
        assert query("SELECT is_nullable FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='servicios_activos' AND column_name='recurso_id'") == "YES"
        assert historical(columns) == original
        after = snapshot()
        repeat = migrate("repetir")
        assert repeat.returncode == 0 and "Nothing to migrate" in repeat.stdout, repeat.stdout
        assert snapshot() == after
        print("PASS seis migraciones, historial y repeticion")
    finally:
        drop()
    create()
    try:
        sp.run([*MYSQL, TARGET], input=backup, check=True)
        assert snapshot() == before
        print("PASS restauracion M03-A")
    finally:
        drop()
