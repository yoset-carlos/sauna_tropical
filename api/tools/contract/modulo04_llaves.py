"""Ejecutar desde api. Solo se modifica una copia nueva de la BD de QA."""
import os
from pathlib import Path
import subprocess
import sys

bin_dir = Path("C:/laragon/bin/mysql/mariadb-10.11.18-winx64/bin")
options = ["--no-defaults", "--host=127.0.0.1", "--port=3306", "--user=root"]
mysql = [bin_dir / "mysql.exe", *options]
copy = "sauna_m04_qa_llaves_tmp"
if not __debug__:
    raise RuntimeError("Se requieren las aserciones de Python")

# Si existe una copia previa, CREATE falla antes de entrar al bloque de limpieza.
subprocess.run([*mysql, "-e", f"CREATE DATABASE {copy} CHARACTER SET utf8mb4"], check=True)
try:
    dump = subprocess.check_output([bin_dir / "mariadb-dump.exe", *options,
                                    "--single-transaction", "--skip-add-drop-table", "sauna_m04_qa"])
    subprocess.run([*mysql, copy], input=dump, check=True)
    env = dict(os.environ, M04_KEYS_COPY="1", DB_HOST="127.0.0.1", DB_PORT="3306",
               DB_CONNECTION="mysql", DB_DATABASE=copy, DB_URL="(null)", DB_SOCKET="(empty)",
               APP_ENV="testing", PYTHONOPTIMIZE="0")
    subprocess.run([sys.executable, Path(__file__).with_name("modulo03a_pruebas.py")],
                   env=env, check=True)
finally:
    subprocess.run([*mysql, "-e", f"DROP DATABASE {copy}"], check=True)
