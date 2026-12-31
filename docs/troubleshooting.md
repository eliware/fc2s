# Troubleshooting

Read the command output first. To see more, run the date-specific command with `--verbose`. You can also set `FC2S_VERBOSE=1` or `DEBUG=fc2s`. Logs can contain local paths, host names, and error stacks. Inspect them before sharing.

## Setup and configuration

**`Unsupported database driver`** — Set `DB_DRIVER` in `.env` to `mysql` or `sqlite`.

**`Missing MYSQL_HOST`, `Missing MYSQL_USER`, or `Missing MYSQL_PASSWORD`** — These settings are required only for MySQL. Add them to `.env`. SQLite does not use them.

**`node:sqlite` is unavailable** — Install Node.js 26 or newer. Check the active version with `node --version`.

**Packages are missing or inconsistent** — Use Node.js 26 or newer and npm 12 or newer. Run `npm ci` from the repository root.

## FAA dates and downloads

**`fetch failed` or `ENOTFOUND`** — Check that your host can resolve `www.faa.gov` and `nfdc.faa.gov`. Verify HTTPS access to both hosts.

**`No FAA dates` or no output from `npm run get:dates`** — Check network access and the FAA subscription page. fc2s reads dates from FAA release labels. It ignores page-modified timestamps. The FAA page format may have changed if no dates appear.

**`FAA HTTP ...` or `Download HTTP ...`** — The FAA returned an unsuccessful response. Check proxy and firewall rules, network access, and the FAA site. The date page and ZIP host can have separate outages.

**`Invalid date`** — Use a valid calendar date in `YYYY-MM-DD` format. Check that the FAA archive exists for that date.

**ZIP extraction or schema errors** — Check temporary disk capacity and retry the date. If the same ZIP fails again, save the error output and date for diagnosis.

**The export contains no tables.** Check that the archive contains [matching schema and data files](requirements.md#import-workflow). A nonempty archive alone does not confirm that fc2s imported rows. Before you retry, save copies of the prior database and archive.

**`Unsafe ZIP path`** — Check for absolute paths, backslashes or paths outside the extraction directory. Download the archive directly from the FAA.

## MySQL

**Invalid settings** — Set `MYSQL_PORT` to an integer from 1 to 65535. For `NASR_PREFIX`, use only letters, digits, underscores or dollar signs.

**The TLS check rejects the host.** Check the [local server requirements](usage.md#verify-mysql-tls). The local restriction applies only to the integration check.

**Connection refused, timeout, or authentication error** — Check `MYSQL_HOST`, `MYSQL_PORT`, credentials, network access, and account permissions. The default port is `3306`.

**TLS certificate or host-name error** — Set `MYSQL_TLS_CA_FILE` to a readable PEM bundle that trusts the server certificate. Connect with a host name listed in that certificate. fc2s rejects invalid CA chains and host-name mismatches. Remove `MYSQL_TLS_CA_FILE` only if the server permits connections without TLS.

**`mariadb-dump` cannot start** — Install MariaDB client tools and make sure `mariadb-dump` is on `PATH`. `npm ci` does not install this system command.

**`tar` cannot start** — Install a compatible `tar` command and make sure it is on `PATH`.

**`LOAD DATA LOCAL INFILE` fails** — Allow local infile on the server. MariaDB commonly uses `local_infile=ON`. Check account rights. fc2s sends CSV data from its own host, so the files can stay on the client host.

**Database create, drop, or dump permission error** — Grant the account rights to create and drop the date-named database. It also needs rights to create tables, load data, list tables, and dump rows. Check `NASR_PREFIX` before retrying. A MySQL import replaces the matching database.

## SQLite and files

**Cannot create a database or archive** — Check write access and disk capacity for `EXPORT_DIR` and the system temporary directory. ZIP downloads, extracted CSV files, SQLite databases, and archives all use storage.

**Archive missing after a failed run** — fc2s marks an archive complete only after writing a nonempty file. Check the error and any same-date staging directory in `EXPORT_DIR`. A retry clears that directory. A failed MySQL import can produce an incomplete database. A retry for that date drops and recreates it.

## Tests

Run `npm test` from the repository root. If it fails, start with the first failing test. Confirm that the installed Node.js and npm versions match the project requirements.
