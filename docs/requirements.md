# Requirements and behavior

## Runtime

fc2s supports only Enterprise Linux. fc2s requires Node.js 26 or newer and npm 12 or newer. Run commands from the repository root. Install dependencies with `npm ci`.

Date selection uses the FAA NASR subscription page at `www.faa.gov`. Downloads use `nfdc.faa.gov`. The host requires writable temporary storage for downloads and extracted CSV files. Keep sufficient storage capacity for database files and compressed archives.

MySQL imports require a reachable MySQL-compatible server, `mariadb-dump`, and `tar` on `PATH`. The MySQL server must allow `LOAD DATA LOCAL INFILE`. The account must have permission to create and drop databases, create tables, load rows, list tables, and dump table contents.

SQLite imports run locally through Node.js built-in `node:sqlite`. They do not require a MySQL server or MySQL credentials.

## Configuration

fc2s reads settings from the process environment and `.env` in the repository root. It accepts `DB_DRIVER=mysql` or `DB_DRIVER=sqlite`. MySQL imports, dumps and TLS checks require MySQL credentials. SQLite imports ignore MySQL credentials.

The [usage guide](usage.md#install-and-configure) lists every environment variable, its default, and its required status. When `MYSQL_TLS_CA_FILE` contains a path, fc2s verifies the trusted CA chain and server host name. Keep the variable unset when the server allows connections without TLS.

## Import workflow

fc2s ignores invalid FAA dates and preserves calendar dates across time zones. It reads FAA release labels, sorts their dates newest first, downloads the selected ZIP file, and extracts its CSV files. It uses the FAA data-structure CSV files to create database tables and load rows.

`latest` selects the newest listed date. `current` selects the second newest date, or the only available date. `all` imports each listed date in sequence from oldest to newest. The date command imports the ISO date that the user supplies.

fc2s reads schema files that end in `_CSV_DATA_STRUCTURE.csv` at the archive root. It groups rows by table and preserves column order. It skips headers and rows without a table name.

For each table, fc2s prefers `TABLE.csv`. Without an exact match, it accepts a single `TABLE_*.csv` file. It skips tables with no match or multiple alternatives. If no tables match, an import can replace a database and produce an archive without tables.

MySQL imports drop and recreate the date-named database. They create tables, load CSV rows, dump each table with `mariadb-dump`, and write a `.sql.tar.gz` archive.

SQLite imports create text columns and load CSV rows in a transaction. If a row has an incorrect field count, SQLite cancels the transaction. After the transaction succeeds, fc2s compresses the database into a `.sqlite.gz` archive. Text columns preserve source values such as leading zeros and decimal strings.

## Data retention

A repeat import intentionally replaces the database and export for the same driver, prefix and date.

Completed imports remove temporary downloads, extracted files, and staging directories. They keep completed archives. MySQL databases remain after export. fc2s does not prune archives for older dates.

A failed import can stop with an incomplete MySQL database or staging directory. Inspect these items before retrying. A retry drops and recreates the matching MySQL database and replaces the matching SQLite staging directory.

The [usage guide](usage.md) documents command results, archive names, and database safety. The [troubleshooting guide](troubleshooting.md) lists recovery steps for common failures.

## Local checks

Use the shared SQL profile only to verify connectivity. Run date-specific imports in an isolated database.
