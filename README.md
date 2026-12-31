# [![eliware.org](https://eliware.org/logos/brand.png)](https://discord.gg/M6aTR9eTwN)

## @eliware/fc2s [![License](https://img.shields.io/github/license/eliware/fc2s)](https://github.com/eliware/fc2s/blob/main/LICENSE) [![CI](https://github.com/eliware/fc2s/actions/workflows/ci.yaml/badge.svg)](https://github.com/eliware/fc2s/actions/workflows/ci.yaml)

Imports FAA NASR CSV datasets into MySQL or SQLite and creates compressed exports.

## Table of Contents

- [Features](#features)
- [Requirements](#requirements)
- [Setup](#setup)
- [Usage](#usage)
- [Development](#development)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)
- [Security](#security)
- [Configuration](#configuration)
- [Support](#support)
- [Links](#links)
- [License](#license)

## Features

Select a release by date or import all available releases. Export an existing MySQL database without a new FAA download.

## Requirements

Use Enterprise Linux with Node.js 26 or newer and npm 12 or newer. Check the [database requirements](docs/requirements.md#runtime).

## Setup

Run `npm ci` from the repository root. Follow the [setup guide](docs/usage.md#install-and-configure).

## Usage

Run `npm run get:dates` to list FAA releases. See the [documentation index](docs/README.md) and [release notes](RELEASE_NOTES.md).

## Development

Read the [contributor instructions](AGENTS.md) and [specifications](specs/README.md).

## Testing

Run `npm test` for aggregate validation.

## Troubleshooting

See the [troubleshooting guide](docs/troubleshooting.md) for setup, download, import, and export errors.

## Security

Keep credentials and exports out of Git. Before you [repeat an import](docs/usage.md#repeat-an-import), save a copy of the database and export.

## Configuration

See the [configuration table](docs/usage.md#install-and-configure) for defaults and required settings.

## Support

For help, questions, or to chat with the author and community, visit:

[![Discord](https://eliware.org/logos/discord_96.png)](https://discord.gg/M6aTR9eTwN)[![eliware.org](https://eliware.org/logos/eliware_96.png)](https://discord.gg/M6aTR9eTwN)

**[eliware.org on Discord](https://discord.gg/M6aTR9eTwN)**

## Links

- [Home Page](https://eliware.org)
- [GitHub Org](https://github.com/eliware)
- [GitHub Repo](https://github.com/eliware/fc2s)
- [Bug Reports](https://github.com/eliware/fc2s/issues)
- [Discord](https://discord.gg/M6aTR9eTwN)

## License

[MIT © eliware](LICENSE)
