"""Comprueba reanudación tras DDL parcial y restauración de una copia local."""
import hashlib
import subprocess as sp

from modulo04_operaciones import BIN, ENV, MYSQL, OPTIONS

SOURCE = "sauna_m04_qa"
TARGET = "sauna_m04_qa_migracion_tmp"
PREFIX = "2026_12_09_03"
BACKUP = [BIN / "mariadb-dump.exe", *OPTIONS, "--single-transaction", "--skip-comments", "--skip-dump-date"]


def query(statement, schema=TARGET):
    return sp.check_output([*MYSQL, schema, "-e", statement], text=True).strip()


def create():
    sp.run([*MYSQL, "-e", f"CREATE DATABASE {TARGET} CHARACTER SET utf8mb4"], check=True)


def drop():
    sp.run([*MYSQL, "-e", f"DROP DATABASE {TARGET}"], check=True)


def digest():
    return hashlib.sha256(sp.check_output([
        *BACKUP, "--no-create-info", "--order-by-primary", f"--ignore-table={TARGET}.migrations", TARGET,
    ])).hexdigest()


def migrate(stage):
    return sp.run(["php", "tools/contract/modulo04_recuperacion.php", stage],
                  env=dict(ENV, DB_DATABASE=TARGET), capture_output=True, text=True, timeout=60)


if __name__ == "__main__":
    if not __debug__:
        raise RuntimeError("Ejecutar con aserciones")
    backup = sp.check_output([*BACKUP, SOURCE])
    create()
    try:
        sp.run([*MYSQL, TARGET], input=backup, check=True)
        before = digest()
        full_before = sp.check_output([*BACKUP, "--order-by-primary", TARGET])
        ledger = f"SELECT COUNT(*) FROM migrations WHERE LEFT(migration,13)='{PREFIX}'"
        assert query(ledger) == "6"
        failed = migrate("interrumpir")
        # Artisan puede devolver cero tras renderizar la excepción. Verificar
        # además el índice aplicado y la ausencia de la sexta fila del registro.
        assert "Fallo QA tras DDL" in failed.stdout + failed.stderr, failed
        assert query(ledger) == "5"
        assert query("SELECT COUNT(*) FROM information_schema.statistics WHERE table_schema=DATABASE() "
                     "AND table_name='consumos' AND index_name='consumos_lote_sesion_indice_sesion_unique'") == "2"
        for stage in ("reanudar", "repetir"):
            result = migrate(stage)
            assert result.returncode == 0, result
            assert query(ledger) == "6"
            assert digest() == before
            print(stage, "PASS", flush=True)
    finally:
        drop()
    create()
    try:
        sp.run([*MYSQL, TARGET], input=backup, check=True)
        assert query(ledger) == "6"
        assert digest() == before
        assert sp.check_output([*BACKUP, "--order-by-primary", TARGET]) == full_before
        print("restauración PASS", before)
    finally:
        drop()
