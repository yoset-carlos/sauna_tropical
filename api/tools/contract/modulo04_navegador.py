"""Ejecutar desde api. Arranca ambos servidores QA y Chrome durante cinco minutos."""
import argparse
from pathlib import Path
import socket
import subprocess as sp
from tempfile import TemporaryDirectory
import time

from modulo04_operaciones import BIN, DB, ENV, MYSQL, OPTIONS


def wait_for_port(process, port):
    for _ in range(100):
        if process.poll() is not None:
            raise RuntimeError(f"El servidor del puerto {port} terminó")
        try:
            with socket.create_connection(("127.0.0.1", port), timeout=.2):
                return
        except OSError:
            time.sleep(.1)
    raise RuntimeError(f"El puerto {port} no respondió")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--reconexion", action="store_true")
    args = parser.parse_args()
    for port in (8037, 5137):
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", port))
    sp.run([*MYSQL, "-e", f"CREATE DATABASE {DB} CHARACTER SET utf8mb4"], check=True)
    servers = []
    try:
        dump = sp.check_output([BIN / "mariadb-dump.exe", *OPTIONS, "--single-transaction", "sauna_m04_qa"])
        sp.run([*MYSQL, DB], input=dump, check=True)
        with TemporaryDirectory(prefix="sauna-m04-browser-") as artifacts:
            env = dict(ENV, DB_CONNECTION="mysql", VITE_API_URL="http://127.0.0.1:8037",
                       M04_EVIDENCE_DIR=artifacts, FACTURACION_API_URL="http://127.0.0.1:1",
                       FACTILIZA_API_KEY="(empty)", NO_COLOR="1",
                       M04_RECONNECTION=str(int(args.reconexion)))
            with open(Path(artifacts) / "servers.log", "w", encoding="utf-8") as log:
                servers.append(sp.Popen(["php", "-S", "127.0.0.1:8037", "tools/contract/modulo04_http_qa.php"],
                                        env=env, stdout=log, stderr=log))
                servers.append(sp.Popen(["node", "node_modules/vite/bin/vite.js", "--host", "127.0.0.1",
                                         "--port", "5137", "--strictPort"],
                                        cwd="../frontend", env=env, stdout=log, stderr=log))
                try:
                    for process, port in zip(servers, (8037, 5137)):
                        wait_for_port(process, port)
                    scripts = ("t05",) if args.reconexion else ("recursos_permisos", "recursos_browser", "t05")
                    for script in scripts:
                        sp.run(["node", f"tests/modulo04_{script}.cjs"], cwd="../frontend",
                               env=env, check=True, timeout=480)
                finally:
                    for process in servers:
                        process.terminate()
                        process.wait(timeout=10)
    finally:
        sp.run([*MYSQL, "-e", f"DROP DATABASE {DB}"], check=True)
