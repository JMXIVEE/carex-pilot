-- ============================================================================
-- CAREX PILOT — Least-Privilege MySQL 8.0 Database & User Setup Script
-- ============================================================================
-- Run this script once in MySQL Workbench or the mysql CLI as root/admin.
-- Replace BOTH placeholder passwords with strong random passwords BEFORE running.
-- Do NOT commit real passwords to Git.
--
-- Why two accounts?
--   1. carex_migrator  : Used only when running Knex schema migrations.
--                        Has DDL privileges on carex_pilot.* (no GRANT OPTION, no DROP DATABASE).
--   2. carex_app       : Used by the running Express server (DATABASE_URL).
--                        Least privilege: SELECT, INSERT, UPDATE, DELETE only.
--                        No DROP, ALTER, CREATE, or GRANT privileges.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `carex_pilot`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- 1. Schema migration account (put in DATABASE_MIGRATE_URL in server/.env)
CREATE USER IF NOT EXISTS 'carex_migrator'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_STRONG_MIGRATOR_PASSWORD';
CREATE USER IF NOT EXISTS 'carex_migrator'@'127.0.0.1'
  IDENTIFIED BY 'REPLACE_WITH_STRONG_MIGRATOR_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, CREATE TEMPORARY TABLES
  ON `carex_pilot`.* TO 'carex_migrator'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES, CREATE TEMPORARY TABLES
  ON `carex_pilot`.* TO 'carex_migrator'@'127.0.0.1';

-- 2. Runtime least-privilege application account (put in DATABASE_URL in server/.env)
CREATE USER IF NOT EXISTS 'carex_app'@'localhost'
  IDENTIFIED BY 'REPLACE_WITH_STRONG_APP_PASSWORD';
CREATE USER IF NOT EXISTS 'carex_app'@'127.0.0.1'
  IDENTIFIED BY 'REPLACE_WITH_STRONG_APP_PASSWORD';

GRANT SELECT, INSERT, UPDATE, DELETE
  ON `carex_pilot`.* TO 'carex_app'@'localhost';
GRANT SELECT, INSERT, UPDATE, DELETE
  ON `carex_pilot`.* TO 'carex_app'@'127.0.0.1';

-- Also note: Knex reads/writes knex_migrations and knex_migrations_lock using carex_migrator.
-- Explicitly revoke nothing unneeded; verify grants:
SHOW GRANTS FOR 'carex_app'@'localhost';
SHOW GRANTS FOR 'carex_migrator'@'localhost';
FLUSH PRIVILEGES;
