---
description: Manage oh-my-zcode-slim subagent roster presets — list, apply (switch), or roll back.
argument-hint: [list | apply <name> | rollback] [--project|--user]
---

# /preset — oh-my-zcode-slim roster presets

Manage the subagent roster presets shipped with the `oh-my-zcode-slim` plugin.

## Steps

1. Locate the script `preset.mjs`, in this order:
   - If the `ZCODE_PLUGIN_ROOT` environment variable is set, use `${ZCODE_PLUGIN_ROOT}/scripts/preset.mjs`.
   - Else, if `<project-root>/plugins/oh-my-zcode-slim/scripts/preset.mjs` exists, use it.
   - Else, search `C:\Users\akers\.zcode\cli\plugins\cache\zcode-plugins-official\oh-my-zcode-slim\*\scripts\preset.mjs` and use the newest matching version directory.
   If no script is found, report that clearly and stop.

2. Run `node <script> <user's arguments>` from the project root, forwarding the user's arguments exactly (`list`, `apply`, `apply <name>`, `rollback`, `--project`, `--user`). Report the command output verbatim, preserving the summary lines (applied preset, scope, target dir, backup dir, files written, files removed). Relay non-zero exit codes and stderr messages as-is.

3. If the user gave no subcommand, run `node <script> list`, show the result, then offer to apply one of the listed presets (ask which preset and which scope; default to `--project`).

4. After a successful `apply`, remind the user:
   - The roster is now visible in ZCode Settings → Subagents under the matching scope tab (`项目` for `--project`, `用户` for `--user`); a page refresh may be needed.
   - The previous files were backed up and can be restored with `node <script> rollback` (add `--user` if the apply used it).
