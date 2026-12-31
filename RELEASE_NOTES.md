# Release Notes

## 27.0.0 — 2026-12-31

### Changed

- Use `@eliware/common` for process events and diagnostic redaction. After a signal, active commands complete cleanup and return a failure status.
- Document runtime settings and restore instructions.
- Keep the NAS deployment on push and remove the Dev checks. Send Discord notices for version tags without SSH.
- Use lowercase project names in the guides and command examples.
- Specify how fc2s selects FAA releases, protects imports, and recovers archives.
- Update `adm-zip` to 0.7.2 and `@eliware/test` to 27.0.0. Refresh indirect dependencies.

### Fixed

- Preserve existing directories during standalone MySQL dumps. Reject absolute ZIP paths and names with backslashes.
- Ignore invalid FAA release dates and preserve calendar dates across time zones.
- Group separated rows for each table in source order. Skip schema rows without a table name.
- Read quoted schema headers when a UTF-8 byte order mark precedes the first field.

### Breaking changes

- Limit support to Enterprise Linux. Run the TLS check only on local servers.
- Reject blank MySQL hosts and users. Validate MySQL settings for dumps when imports use SQLite.

### Migration

- Run commands on Enterprise Linux. Set `MYSQL_HOST` and `MYSQL_USER` before MySQL operations.
- For the TLS check, use a disposable local server with a matching certificate.

### Security

- Report invalid settings by name without printing their values.
- Update the `glob` override for `@eliware/test` to 15.0.20 to fix GHSA-ph72-6qx5-m2gq.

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
