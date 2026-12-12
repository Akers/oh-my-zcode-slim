---
name: preset
description: Interactively apply, list or roll back oh-my-zcode-slim subagent roster presets (slim-default, slim-minimal, slim-economy) to the project or user agents directory.
---

# Preset

Switch the ZCode subagent roster presets shipped with the oh-my-zcode-slim
plugin.

## Purpose

A preset is a named set of subagent roster files plus per-role model and
thought-level settings. Applying a preset replaces the managed roster files
under `.zcode/agents/` for the project scope, or `~/.zcode/agents/` for the
user scope.

## Steps

1. If the user named a preset (`slim-default`, `slim-minimal`, or
   `slim-economy`), apply it with step 3.
2. Otherwise run `node <plugin-scripts>/preset.mjs list` to show the available
   presets, then ask the user which preset and which scope to use. Use a
   structured question if the host supports one; otherwise present plain-text
   options A/B/C.
3. Run `node <plugin-scripts>/preset.mjs apply <name> [--project|--user]` and
   report the result: files written, backup location, and current state. The
   default scope is `--project` when neither flag is given.
4. For rollback requests run
   `node <plugin-scripts>/preset.mjs rollback [--project|--user]`.

## Locating plugin scripts

Resolve `<plugin-scripts>` in this order:

1. The `ZCODE_PLUGIN_ROOT` environment variable, if set: use
   `$ZCODE_PLUGIN_ROOT/scripts/preset.mjs`.
2. `plugins/oh-my-zcode-slim/scripts/preset.mjs` relative to the project root.
3. When installed from a marketplace:
   `C:\Users\akers\.zcode\cli\plugins\cache\zcode-plugins-official\oh-my-zcode-slim\*\scripts\preset.mjs`.

Use the first path that exists and report which one was used.

## Notes

- Preset switching replaces the managed roster files under `.zcode/agents/`
  (project) or `~/.zcode/agents/` (user). Existing files are backed up under
  `.zcode/presets-backup/<timestamp>/` (project) or
  `~/.zcode/presets-backup/<timestamp>/` (user) before overwrite and can be
  restored with `rollback`.
- Files that do not belong to any preset roster are left untouched.
- The result appears in ZCode Settings → Subagents under the 项目/用户 scope
  tab; a refresh may be needed.
