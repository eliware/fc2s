# Release Notes

## 27.0.0 — 2026-12-31

### Breaking changes

- fc2s supports only Enterprise Linux.
- The MySQL TLS check requires a disposable local server. This limit applies only to the check.
- MySQL operations reject blank host and user names. Standalone dumps validate MySQL settings when SQLite handles imports.

### Migration

- Run fc2s on Enterprise Linux with Node.js 26 or newer and npm 12 or newer.
- Set `MYSQL_HOST` and `MYSQL_USER` before MySQL operations. If the account has no password, set `MYSQL_PASSWORD=`.
- For the TLS check, follow the [local certificate requirements](docs/usage.md#verify-mysql-tls).
- Before a repeat import, save the matching database and archive. Repeat imports intentionally replace both.

### Fixed

- Ignore invalid FAA dates before release selection. Preserve the FAA calendar date across time zones.
- Read quoted schema headers after a UTF-8 byte order mark. Skip rows without a table name.
- Group separated rows for each table in source order to preserve column order.
- Use a unique temporary directory for standalone MySQL dumps. Preserve existing directories that share the database name.
- Close unexpected TLS connections and remove temporary files after failures.

### Changed

- Use `@eliware/common` 27.0.0 for process events and diagnostic redaction. After a signal, active commands can complete cleanup before exit.
- Keep the NAS deployment on push. Remove the Dev checks. Send Discord notices for version tags without SSH.
- Update `adm-zip` to 0.7.2 and `@eliware/test` to 27.0.0. Refresh indirect dependencies and apply the database profile.
- Use lowercase project names. Expand the guides for SQLite exports, configuration, repeat imports and recovery.
- Update the import specifications and tests for release selection, archive replacement and database cleanup.

### Security

- Reject absolute ZIP paths and entry names with backslashes.
- Report invalid settings by name without printing their values. Use empty credentials in `.env.example`.
- Update the `glob` override to 15.0.20 to address GHSA-ph72-6qx5-m2gq.

## 20.1.0 — 2026-12-18

### Changed

- Remove package subpath exports. Use the command launchers for imports and database dumps.
- Update dependencies and the shared test package.
- Rename MySQL settings to `MYSQL_HOST`, `MYSQL_USER`, and `MYSQL_TLS_CA_FILE`. Update environment files and deployment settings before importing.
- Scope glob and minimatch overrides to the shared test package.

### Fixed

- Name the current MySQL environment variables in missing credential errors.
- Prevent the TLS check from dropping a database it failed to create.
- Report archive cleanup errors alongside archive creation errors.

## 19.0.0 — 2026-12-14

### Changed

- Use `mariadb-dump` for MySQL exports and store its password in a temporary credentials file.
- Verify TLS connections for MySQL exports when `MYSQL_SSL_CA` is set.
- Load `.env` from the current working directory without changing `process.env`.
- Hide database host names and usernames from verbose configuration logs.
- Require `mariadb-dump` for MySQL exports and document the updated requirement.

### Fixed

- Preserve operation errors when cleanup or output writing also fails.
- Validate database names before passing them to `mariadb-dump` and accept the supported name characters.

## 15.2.0 — 2026-11-24

### Added

- Add a NAS deployment target to the eliware knit configuration.
- Add package subpath exports for the archive, file, and MySQL modules.

### Changed

- Set the fc2s package version to 15.2.0 and update eliware test to 15.2.0.
- Refresh the package lockfile with current compatible dependency versions.
- Refactor implementation modules to use one default export and private helpers.
- Separate download progress, schema column mapping, and SQLite table definition modules.
- Expand setup, configuration, command, output, and troubleshooting guidance.
- Describe SQLite and MySQL outputs as compressed archives in `.env.example`.
- Ignore environment files while allowing `.env.example` files.

### Fixed

- Report cleanup failures together with the import failure.

## 15.0.1 — 2026-10-28

### Added

- Add FAA NASR date discovery and imports for MySQL and SQLite.
- Add npm commands for listing dates and importing current or latest datasets through `DB_DRIVER`.
- Add optional verified TLS for MySQL connections, CSV imports, and SQL dumps.
- Add a MySQL TLS integration check for CA and host-name verification and local CSV streaming.
- Add user guides, requirements, troubleshooting, CLI indexes, and repository specifications.
- Add GitHub Actions validation and the eliware knit deployment workflow.

### Changed

- Use Node.js 26 and native ESM. Follow eliware test v15.0.1 conventions.
- Update dependencies, repository metadata, and validation scripts.
- Stream FAA ZIP downloads to disk and delete incomplete files after failures.
- Run `all` imports sequentially from oldest date to newest.
- Mark the newest FAA date as preview and the second-newest as current.
- Validate FAA dates, MySQL ports, database identifiers, ZIP paths, and symbolic-link components.
- Use MySQL `VERIFY_IDENTITY` mode for `mysqldump` when `MYSQL_SSL_CA` is set.
- Stop failed dump processes, delete incomplete table dumps, and remove standalone dump staging after failures.
- Stage MySQL and SQLite archives beside their final paths, preserving any prior valid archive when creation fails.
- Omit request URLs from verbose HTTP logs.
- Refactor archive, configuration, file, MySQL, process, schema, and SQLite code into focused modules.

- Move the CLI commands to `bin/`. Remove launchers from `examples/`.
- Replace the prior tag-publishing workflow with the current validation workflow.
- Replace the root specification with `docs/requirements.md` and `specs/` indexes.
