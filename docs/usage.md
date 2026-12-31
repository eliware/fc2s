# Usage

## Install and configure

fc2s requires Node.js 26 or newer and npm 12 or newer. Run commands from the repository root.

Install the dependencies. If no local file exists, copy the template. The `-n` option preserves an existing file.

```sh
npm ci
cp -n .env.example .env
```

Set `DB_DRIVER=sqlite` to use the local SQLite backend. Set `DB_DRIVER=mysql` to use MySQL.

fc2s reads `.env` from the working directory. Process variables override file values. If a change fails, restore the prior settings. Check the process variables before you retry.

When you upgrade from 19.0.0, rename `MYSQL_HOSTNAME` to `MYSQL_HOST` and `MYSQL_USERNAME` to `MYSQL_USER`.
Rename `MYSQL_SSL_CA` to `MYSQL_TLS_CA_FILE` if you use TLS. Update your deployment settings before you run imports.

| Variable            | Default     | Required status                               | Purpose                                                             |
| ------------------- | ----------- | --------------------------------------------- | ------------------------------------------------------------------- |
| `DB_DRIVER`         | `mysql`     | Optional. Use `mysql` or `sqlite`.            | Selects the import backend.                                         |
| `MYSQL_HOST`        | None        | Required for MySQL operations.                | MySQL-compatible server host name.                                  |
| `MYSQL_USER`        | None        | Required for MySQL operations.                | MySQL account name.                                                 |
| `MYSQL_PASSWORD`    | None        | Required for MySQL operations.                | MySQL account password.                                             |
| `MYSQL_PORT`        | `3306`      | Optional for MySQL operations.                | MySQL TCP port, from 1 through 65535.                               |
| `MYSQL_TLS_CA_FILE` | Unset       | Optional. Required when the server needs TLS. | Path to a trusted PEM CA bundle.                                    |
| `NASR_PREFIX`       | `NASR_`     | Optional.                                     | Prefix for MySQL database names and export names.                   |
| `EXPORT_DIR`        | `./exports` | Optional.                                     | Directory for archives and temporary staging.                       |
| `FC2S_VERBOSE`      | Unset       | Optional.                                     | Set `1` in the process environment for diagnostic output.           |
| `DEBUG`             | Unset       | Optional.                                     | Set `fc2s` or `*` in the process environment for diagnostic output. |

MySQL imports, dumps and TLS checks require MySQL credentials. If the account has no password, set `MYSQL_PASSWORD=`. SQLite uses Node.js built-in `node:sqlite` and does not require a MySQL server or credentials. Relative `EXPORT_DIR` paths start from the repository root when you run the commands there.

Use only letters, digits, underscores or dollar signs in the prefix. fc2s adds the release date to the prefix. Keep `.env` local because it can contain credentials.

For example, use this minimal file for SQLite:

```dotenv
DB_DRIVER=sqlite
NASR_PREFIX=NASR_
EXPORT_DIR=./exports
```

For MySQL, set the backend and connection values:

```dotenv
DB_DRIVER=mysql
MYSQL_HOST=your_mysql_host
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password
MYSQL_PORT=3306
NASR_PREFIX=NASR_
EXPORT_DIR=./exports
# MYSQL_TLS_CA_FILE=/path/to/ca-chain.pem
```

When `MYSQL_TLS_CA_FILE` has a path, fc2s enables TLS and verifies the CA chain and server host name for MySQL connections and `mariadb-dump`. Use a host name that appears in the server certificate. Keep the value unset when the server allows connections without TLS.

## Create a SQLite database

After setup, run these commands from the repository root. The second command selects SQLite for this import only.

```sh
npm run get:dates
DB_DRIVER=sqlite node bin/get_date.mjs 2026-12-24
```

If the FAA no longer lists December 24, 2026, use an available date. The import prints the archive path.

With the default settings and example date, use `gzip` to decompress the database. The `-k` option keeps the archive. If you have the SQLite command line tool, list the tables with the second command.

```sh
gzip -dk exports/NASR_2026_12_24.sqlite.gz
sqlite3 -readonly exports/NASR_2026_12_24.sqlite '.tables'
```

## Select a dataset

Run `npm run get:dates` to list the dates on the FAA NASR subscription page. The command sorts dates newest first. It labels the newest date as preview and the second newest as current.

```sh
npm run get:dates
npm run current
npm run latest
node bin/get_date.mjs 2026-10-29
node bin/get_date.mjs 2026-10-29 --verbose
node bin/get_all.mjs
node bin/get_sqlite_current.mjs
```

| Command                            | Dataset selection                                               |
| ---------------------------------- | --------------------------------------------------------------- |
| `npm run get:dates`                | Lists FAA release dates without importing data.                 |
| `npm run current`                  | Imports the second newest date, or the only date available.     |
| `npm run latest`                   | Imports the newest listed date.                                 |
| `node bin/get_date.mjs 2026-10-29` | Imports the supplied ISO date.                                  |
| `node bin/get_all.mjs`             | Imports every listed date sequentially, oldest date first.      |
| `node bin/get_sqlite_current.mjs`  | Imports the current date with SQLite regardless of `DB_DRIVER`. |

The import commands use `DB_DRIVER` and the other values in `.env`, except `get_sqlite_current.mjs`, which always selects SQLite. The date-specific command accepts `--verbose` to print progress and error details. All completed import commands print the output archive path.

fc2s reads FAA release labels and ignores page-modified timestamps. The date command checks the `YYYY-MM-DD` format and calendar date before it builds the FAA ZIP URL. It does not check if the date appears in the release list. The command fails if the FAA archive is unavailable. If no dates appear, check the network connection and the FAA subscription page.

Each command exits after its work ends. If a command fails, inspect the error on standard error. If you use `Ctrl+C`, wait for the active command to complete before you retry. After that signal, the command allows cleanup to complete and exits with status 1.

The command for all dates stops at the first failure. Earlier archives remain available. Check `EXPORT_DIR` for completed dates before you retry.

## Repeat an import

Save a copy of any database or archive that you want to keep. A repeat import intentionally replaces data for the same driver, prefix and date.

- MySQL drops and recreates the database before it loads rows. A failure can result in an incomplete database.
- SQLite creates a new database in staging. A repeat import does not update a copy that you extracted earlier.
- Both drivers replace the same staging path under `EXPORT_DIR`. Run only one import at a time for each prefix and date.
- Each driver replaces its archive only after compression produces a nonempty file. If compression fails, the prior archive remains available.

To keep a separate copy, use a new prefix for the import. For example, run `NASR_PREFIX=COPY_ npm run current`.

## Read the output

fc2s replaces hyphens in a date with underscores when it builds a database name. With the default prefix, date `2026-10-29` uses database name `NASR_2026_10_29`.

| Backend | Archive path                            | Contents                                                           |
| ------- | --------------------------------------- | ------------------------------------------------------------------ |
| MySQL   | `EXPORT_DIR/NASR_2026_10_29.sql.tar.gz` | A gzip tar archive with one SQL dump file for each imported table. |
| SQLite  | `EXPORT_DIR/NASR_2026_10_29.sqlite.gz`  | A gzip-compressed SQLite database file.                            |

SQLite stores imported columns as text. This preserves source values such as leading zeros and decimal strings. Decompress the `.sqlite.gz` file before opening it with a SQLite tool.

fc2s keeps the MySQL database and completed archive. It removes the download, extracted files, and staging directory after a completed import. It does not remove archives for older dates. It replaces the same-date SQLite staging directory before each import.

## Export an existing MySQL database

Run the dump command with a MySQL database name that uses letters, digits, underscores, or dollar signs:

```sh
node bin/dump_db.mjs DATABASE_NAME
```

The command reads MySQL connection values from `.env`. It writes `EXPORT_DIR/DATABASE_NAME.sql.tar.gz` with one SQL file for each table. The command creates a unique temporary directory under `EXPORT_DIR` and removes it on success or failure. It preserves existing directories with the database name. It does not drop or create the source database.

## Verify MySQL TLS

Use a disposable local MySQL server. Set `MYSQL_HOST` to a name that resolves to `127.0.0.1` and optionally `::1`. The certificate must cover the name and exclude the numeric IPv4 address. Set `MYSQL_TLS_CA_FILE` to the trusted CA bundle. Use a MySQL account that can create and drop databases.

Run the TLS integration check only when the server certificate matches `MYSQL_HOST`:

```sh
node bin/check_mysql_tls.mjs
```

The check rejects an invalid CA and a host name that does not match the certificate. It then creates a temporary database, imports a CSV row, dumps a table, and drops the temporary database. It removes its temporary files if a check fails.

## MySQL requirements

MySQL imports require a reachable MySQL-compatible server, `mariadb-dump`, and `tar` on `PATH`. The database account must have permission to create and drop databases, create tables, load data, list tables, and dump table contents.

The server must allow `LOAD DATA LOCAL INFILE`. MariaDB commonly requires `local_infile=ON`. fc2s streams CSV data from the client host, so the CSV files do not require storage on the database server.

fc2s uses TLS only when `MYSQL_TLS_CA_FILE` is set. It verifies the CA chain and server host name for database connections and `mariadb-dump`. Keep the variable unset when the server permits connections without TLS.

## Diagnostics

Set `FC2S_VERBOSE=1` or set `DEBUG` to `fc2s` or `*` for detailed logs. The date-specific command also accepts `--verbose`. Logs can include local paths, host names, and error stacks. Inspect them before sharing.

See [Troubleshooting](troubleshooting.md) for help with setup, download, import, and export failures. See the [command index](../bin/README.md) for every launcher.

## Repository workflows

GitHub Actions runs `npm ci` and `npm test` with Node.js 26. After a push, the [deployment workflow](../.knit/deploy.yaml) runs `git pull`, `npm ci` and `npm test` on the NAS. Version tags trigger a Discord notice without a deployment.
