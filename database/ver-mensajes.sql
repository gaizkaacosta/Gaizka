-- Para usar en Workbench: pon el cursor en una consulta y pulsa Ctrl + Enter.
USE gaizka_web;

-- 1. Mensajes sin contestar, el más antiguo primero
SELECT id, creado, nombre, telefono, mensaje FROM mensajes WHERE atendido = 0 ORDER BY creado;

-- 2. Marcar uno como contestado (cambia el 0 por su id)
UPDATE mensajes SET atendido = 1 WHERE id = 0;

-- 3. Mensajes de hace más de 12 meses. La política de privacidad dice que se borran
--    si la persona no se ha hecho cliente: míralos y borra los que toquen por su id.
SELECT id, creado, nombre, telefono FROM mensajes WHERE creado < NOW() - INTERVAL 12 MONTH;
DELETE FROM mensajes WHERE id = 0;
