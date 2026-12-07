# Troubleshooting

## DeepSeek Harness Not Found

Confirm that DeepSeek Harness works outside Obsidian first. Supported installation sources include DeepSeek Harness Desktop, a native Web-profile installation, npm, and WSL.

On macOS and Linux, Obsidian may not inherit the PATH from your terminal. The plugin reads PATH once from the login shell. After changing your shell profile, reload Obsidian.

Common checks:

```bash
which dsh
dsh --version
```

On Windows:

```powershell
where.exe dsh
dsh --version
```

If auto-detection fails, set the executable path under **Settings → DeepSeek Harness**.

For WSL, install Node.js and the npm DeepSeek Harness package inside the selected distribution. A Windows Desktop installation cannot provide the WSL runtime.

## Models Are Missing

DeepSeek Harness reports its native model catalog to the plugin. If a model is missing:

1. Update DeepSeek Harness.
2. Confirm the model appears in the same native profile and account.
3. Open **Settings → DeepSeek Harness → Models** and refresh the catalog.
4. Enable the model, then start a new chat.

Existing conversations keep their selected model.

## Node.js Not Found

An npm-installed DeepSeek Harness needs Node.js. Install Node.js 24 or configure its executable directory in the plugin environment settings.

## More Help

Include the plugin version, Obsidian version, operating system, DeepSeek Harness version, installation method, and relevant error text when reporting a problem. Remove credentials and private vault content from logs and screenshots.
