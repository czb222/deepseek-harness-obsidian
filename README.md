# DeepSeek Harness for Obsidian

An unofficial Obsidian desktop plugin that embeds DeepSeek Harness in your vault. The vault becomes the agent's working directory, so it can read and write notes, search files, run commands, and work through multi-step tasks.

> This project is under active development and is not yet available in the Obsidian Community Plugins catalog.

## Features

- Chat with DeepSeek Harness from the Obsidian sidebar.
- Let the agent read, create, edit, search, and organize vault content.
- Run commands and multi-step workflows with configurable permissions.
- Keep multiple chats, tabs, projects, and session history inside Obsidian.
- Use DeepSeek Harness from a native Web profile, DeepSeek Harness Desktop, npm, or WSL where supported.
- Use inline editing and the experimental cross-plugin API.

## Requirements

- Obsidian v1.13.0+
- Desktop Obsidian on Windows, macOS, or Linux
- A working DeepSeek Harness installation and account
- Node.js 24 when building from source

## Install From Source

1. Clone this repository into your vault's plugin directory:

   ```bash
   cd /path/to/your/vault/.obsidian/plugins
   git clone <repository-url> deepseekharness
   cd deepseekharness
   ```

2. Install dependencies and build:

   ```bash
   npm install
   npm run build
   ```

3. Enable **DeepSeek Harness** in Obsidian's Community Plugins settings.

For development, run:

```bash
npm run dev
```

To copy development builds into a vault automatically, create `.env.local` from `.env.local.example` and set `OBSIDIAN_VAULT`.

## Configuration

Open **Settings → DeepSeek Harness** and configure:

- the DeepSeek Harness installation or executable path;
- whether to use a native Windows, Web, Desktop, or WSL installation;
- the model catalog and enabled models;
- environment variables and permission mode.

The plugin reads the native DeepSeek Harness profile and model catalog. It does not replace the native account, MCP, or tool configuration.

## Data And Privacy

Prompts, attached files, images, command output, and tool results may be sent to the DeepSeek Harness runtime and the model provider configured there. The plugin does not include telemetry. Local session metadata is stored under `.dsh-obsidian/` in the vault.

Review the DeepSeek Harness and model-provider privacy terms before using private vault content.

## Development Verification

```bash
npm run typecheck
npm run lint
npm run test
npm run build
npm run check:performance
```

Some tests and development documentation are still being updated for the single-provider fork. The production source currently typechecks and builds independently.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [AGENTS.md](AGENTS.md) for development conventions.

## Documentation

- [Plugin API](docs/plugin-api.md)
- [Projects](docs/projects.md)
- [Cross-session messaging](docs/cross-session-messaging.md)
- [Troubleshooting](docs/troubleshooting.md)

## License And Attribution

This project is licensed under the MIT License. See [LICENSE](LICENSE) for the complete copyright and license notices.

DeepSeek Harness and Obsidian are third-party products with their own trademarks and licenses. This project is not affiliated with or endorsed by either project.
