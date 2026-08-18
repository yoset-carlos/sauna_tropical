<?php \ = new PDO('mysql:host=localhost;dbname=sistema_s', 'root', ''); print_r(\->query('SHOW CREATE TABLE ingresos')->fetch());
