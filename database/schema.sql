-- =========================================================
--  Base de datos de la web de Gaizka (mensajes del formulario).
--  Se puede ejecutar varias veces: no borra nada.
--  En tu PC usa instalar-local.sql, que además crea el usuario.
-- =========================================================
CREATE DATABASE IF NOT EXISTS gaizka_web CHARACTER SET utf8mb4 COLLATE utf8mb4_spanish_ci;
USE gaizka_web;

-- creado también sirve como fecha en la que aceptó la política de privacidad:
-- sin aceptarla, PHP no guarda el mensaje.
CREATE TABLE IF NOT EXISTS mensajes (
  id       INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  nombre   VARCHAR(100)  NOT NULL,
  telefono CHAR(9)       NOT NULL,
  mensaje  VARCHAR(2000) NOT NULL DEFAULT '',
  atendido TINYINT(1)    NOT NULL DEFAULT 0,
  creado   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_atendido (atendido, creado)
) ENGINE=InnoDB;

-- Freno al spam. origen = la IP cifrada, nunca la IP tal cual.
CREATE TABLE IF NOT EXISTS intentos (
  id     INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  origen CHAR(64)     NOT NULL,
  creado DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_origen (origen, creado)
) ENGINE=InnoDB;
