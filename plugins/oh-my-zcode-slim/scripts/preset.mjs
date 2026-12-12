#!/usr/bin/env node
// Manage oh-my-zcode-slim subagent roster presets: list, apply, rollback.
// Zero dependencies; Windows-compatible.

import { promises as fs } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const SCRIPT_DIR = path.dirname(fileURLToPath(import.meta.url));
const PLUGIN_ROOT = path.dirname(SCRIPT_DIR);
const PRESETS_DIR = path.join(PLUGIN_ROOT, 'presets');
const PLUGIN_ID = 'oh-my-zcode-slim';

const USAGE = `oh-my-zcode-slim preset manager

Usage:
  node scripts/preset.mjs list
  node scripts/preset.mjs apply [<name>] [--project|--user]
  node scripts/preset.mjs rollback [--project|--user]

Commands:
  list      List available presets with their roles, models, and thought levels.
  apply     Apply a preset to the selected scope (default: project).
  rollback  Restore the last backup for the selected scope.

Options:
  --project   Target <cwd>/.zcode/agents/ (default).
  --user      Target ~/.zcode/agents/.
  -h, --help  Show this help.
`;

class UsageError extends Error {
  constructor(message, showUsage = true) {
    super(message);
    this.name = 'UsageError';
    this.showUsage = showUsage;
  }
}

function parseArgs(argv) {
  const opts = { command: null, name: null, scope: 'project', scopeExplicit: false, help: false };

  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
      continue;
    }
    if (arg === '--project' || arg === '--user') {
      const scope = arg.slice(2);
      if (opts.scopeExplicit && opts.scope !== scope) {
        throw new UsageError('Conflicting scope flags: use either --project or --user.');
      }
      opts.scope = scope;
      opts.scopeExplicit = true;
      continue;
    }
    if (arg.startsWith('-')) {
      throw new UsageError(`Unknown option: ${arg}`);
    }
    if (opts.command === null) {
      opts.command = arg;
    } else if (opts.command === 'apply' && opts.name === null) {
      opts.name = arg;
    } else {
      throw new UsageError(`Unexpected argument: ${arg}`);
    }
  }

  return opts;
}

function resolveScope(scope) {
  if (scope === 'user') {
    const root = path.join(os.homedir(), '.zcode');
    return {
      scope,
      root,
      target: path.join(root, 'agents'),
      stateFile: path.join(root, 'presets-state.json'),
    };
  }
  const root = path.join(process.cwd(), '.zcode');
  return {
    scope: 'project',
    root,
    target: path.join(root, 'agents'),
    stateFile: path.join(root, 'presets-state.json'),
  };
}

function utcTimestamp(date = new Date()) {
  const pad = (value) => String(value).padStart(2, '0');
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}`
  );
}

function stripQuotes(value) {
  const trimmed = value.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function parseFrontmatter(text) {
  const match = text.replace(/^\uFEFF/, '').match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return {};
  const fields = {};
  for (const line of match[1].split(/\r?\n/)) {
    const field = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!field) continue;
    fields[field[1]] = stripQuotes(field[2]);
  }
  return fields;
}

async function listMarkdownFiles(dir) {
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  return entries
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === '.md')
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));
}

async function discoverPresets() {
  let entries;
  try {
    entries = await fs.readdir(PRESETS_DIR, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }

  const presets = [];
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const presetDir = path.join(PRESETS_DIR, entry.name);
    const agentsDir = path.join(presetDir, 'agents');
    const files = await listMarkdownFiles(agentsDir);
    if (files.length === 0) continue;

    const roles = [];
    for (const file of files) {
      const text = await fs.readFile(path.join(agentsDir, file), 'utf8');
      const fields = parseFrontmatter(text);
      roles.push({
        role: fields.name || path.basename(file, path.extname(file)),
        model: fields.model || '',
        thoughtLevel: fields.thoughtLevel || '',
        file,
      });
    }
    roles.sort((a, b) => a.role.localeCompare(b.role));
    presets.push({ name: entry.name, dir: presetDir, agentsDir, roles });
  }

  presets.sort((a, b) => a.name.localeCompare(b.name));
  return presets;
}

async function collectManagedRoles(presets) {
  const managed = new Set();
  for (const preset of presets) {
    for (const role of preset.roles) {
      managed.add(role.role.toLowerCase());
      managed.add(path.basename(role.file, path.extname(role.file)).toLowerCase());
    }
  }
  return managed;
}

async function removeManagedFiles(agentsDir, managed) {
  let entries;
  try {
    entries = await fs.readdir(agentsDir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return 0;
    throw err;
  }

  let removed = 0;
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (path.extname(entry.name).toLowerCase() !== '.md') continue;
    const role = path.basename(entry.name, path.extname(entry.name)).toLowerCase();
    if (!managed.has(role)) continue;
    await fs.unlink(path.join(agentsDir, entry.name));
    removed += 1;
  }
  return removed;
}

async function backupAgents(agentsDir, backupDir) {
  let entries;
  try {
    entries = await fs.readdir(agentsDir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT') return { backupDir: null, count: 0 };
    throw err;
  }

  const files = entries.filter((entry) => entry.isFile());
  if (files.length === 0) return { backupDir: null, count: 0 };

  await fs.mkdir(backupDir, { recursive: true });
  let count = 0;
  for (const file of files) {
    await fs.copyFile(path.join(agentsDir, file.name), path.join(backupDir, file.name));
    count += 1;
  }
  return { backupDir, count };
}

async function readPresetFromFile(file, extract) {
  try {
    const data = JSON.parse(await fs.readFile(file, 'utf8'));
    const value = extract(data);
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

function nestedPluginPreset(data) {
  return data?.plugins?.options?.[PLUGIN_ID]?.preset;
}

async function readConfiguredPreset() {
  const envPath = process.env.ZCODE_PLUGIN_CONFIG;
  if (envPath && envPath.trim()) {
    const fromEnv = await readPresetFromFile(path.resolve(envPath.trim()), (data) => data?.preset);
    if (fromEnv) return fromEnv;
  }

  const fromProject = await readPresetFromFile(
    path.join(process.cwd(), '.zcode', 'config.json'),
    nestedPluginPreset,
  );
  if (fromProject) return fromProject;

  return readPresetFromFile(path.join(os.homedir(), '.zcode', 'cli', 'config.json'), nestedPluginPreset);
}

function promptPreset(names) {
  process.stdout.write('Available presets:\n');
  for (const name of names) process.stdout.write(`  - ${name}\n`);

  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    let settled = false;
    rl.once('line', (line) => {
      if (settled) return;
      settled = true;
      rl.close();
      resolve(line.trim());
    });
    rl.once('close', () => {
      if (settled) return;
      settled = true;
      resolve(null);
    });
    rl.setPrompt('Preset name: ');
    rl.prompt();
  }).then((answer) => {
    if (answer === null || answer === '') {
      throw new UsageError('No preset selected.', false);
    }
    return answer;
  });
}

async function cmdList() {
  const presets = await discoverPresets();
  if (presets.length === 0) {
    process.stdout.write(`No presets found in ${PRESETS_DIR}\n`);
    return;
  }

  for (const preset of presets) {
    process.stdout.write(`${preset.name}\n`);
    for (const role of preset.roles) {
      const details = [];
      if (role.model) details.push(`model=${role.model}`);
      if (role.thoughtLevel) details.push(`thoughtLevel=${role.thoughtLevel}`);
      const suffix = details.length > 0 ? `  ${details.join('  ')}` : '';
      process.stdout.write(`  ${role.role}${suffix}\n`);
    }
  }
}

async function cmdApply(opts) {
  const presets = await discoverPresets();
  const names = presets.map((preset) => preset.name);

  let name = opts.name;
  if (name === null) {
    const configured = await readConfiguredPreset();
    name = configured && names.includes(configured) ? configured : await promptPreset(names);
  }

  const preset = presets.find((candidate) => candidate.name === name);
  if (!preset) {
    const available = names.length > 0 ? ` Available presets: ${names.join(', ')}.` : '';
    throw new UsageError(`Unknown preset: ${name}.${available}`);
  }

  const scope = resolveScope(opts.scope);
  const backupDir = path.join(scope.root, 'presets-backup', utcTimestamp());

  const backup = await backupAgents(scope.target, backupDir);
  const managed = await collectManagedRoles(presets);
  const removed = await removeManagedFiles(scope.target, managed);

  await fs.mkdir(scope.target, { recursive: true });
  const files = await listMarkdownFiles(preset.agentsDir);
  let written = 0;
  for (const file of files) {
    await fs.copyFile(path.join(preset.agentsDir, file), path.join(scope.target, file));
    written += 1;
  }

  const state = {
    currentPreset: preset.name,
    scope: scope.scope,
    lastBackup: backup.backupDir,
    appliedAt: new Date().toISOString(),
  };
  await fs.mkdir(scope.root, { recursive: true });
  await fs.writeFile(scope.stateFile, `${JSON.stringify(state, null, 2)}\n`, 'utf8');

  process.stdout.write(`Applied preset: ${preset.name}\n`);
  process.stdout.write(`Scope: ${scope.scope}\n`);
  process.stdout.write(`Target dir: ${scope.target}\n`);
  process.stdout.write(`Backup dir: ${backup.backupDir || 'none (target was empty or missing)'}\n`);
  process.stdout.write(`Files written: ${written}\n`);
  process.stdout.write(`Files removed: ${removed}\n`);
}

async function cmdRollback(opts) {
  const scope = resolveScope(opts.scope);

  let previousState = null;
  try {
    previousState = JSON.parse(await fs.readFile(scope.stateFile, 'utf8'));
  } catch {
    previousState = null;
  }

  const recordedBackup = previousState?.lastBackup;
  if (typeof recordedBackup !== 'string' || recordedBackup.trim() === '') {
    throw new UsageError(`No backup to roll back for ${scope.scope}.`, false);
  }

  const backupDir = path.isAbsolute(recordedBackup)
    ? recordedBackup
    : path.resolve(scope.root, recordedBackup);

  let backupStat = null;
  try {
    backupStat = await fs.stat(backupDir);
  } catch {
    backupStat = null;
  }
  if (!backupStat || !backupStat.isDirectory()) {
    throw new UsageError(`No backup to roll back for ${scope.scope}.`, false);
  }

  const presets = await discoverPresets();
  const managed = await collectManagedRoles(presets);
  const removed = await removeManagedFiles(scope.target, managed);

  await fs.mkdir(scope.target, { recursive: true });
  const entries = await fs.readdir(backupDir, { withFileTypes: true });
  let restored = 0;
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    await fs.copyFile(path.join(backupDir, entry.name), path.join(scope.target, entry.name));
    restored += 1;
  }

  const state = {
    currentPreset: 'rolled-back',
    scope: scope.scope,
    lastBackup: recordedBackup,
    appliedAt:
      typeof previousState?.appliedAt === 'string'
        ? previousState.appliedAt
        : new Date().toISOString(),
    rolledBackAt: new Date().toISOString(),
  };
  await fs.mkdir(scope.root, { recursive: true });
  await fs.writeFile(scope.stateFile, `${JSON.stringify(state, null, 2)}\n`, 'utf8');

  process.stdout.write(`Rolled back preset for scope: ${scope.scope}\n`);
  process.stdout.write(`Target dir: ${scope.target}\n`);
  process.stdout.write(`Restored from: ${backupDir}\n`);
  process.stdout.write(`Files restored: ${restored}\n`);
  process.stdout.write(`Files removed: ${removed}\n`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  if (opts.help) {
    process.stdout.write(USAGE);
    return 0;
  }
  if (opts.command === null) {
    throw new UsageError('Missing command.');
  }

  switch (opts.command) {
    case 'list':
      if (opts.name !== null) throw new UsageError(`Unexpected argument: ${opts.name}`);
      await cmdList();
      return 0;
    case 'apply':
      await cmdApply(opts);
      return 0;
    case 'rollback':
      if (opts.name !== null) throw new UsageError(`Unexpected argument: ${opts.name}`);
      await cmdRollback(opts);
      return 0;
    default:
      throw new UsageError(`Unknown command: ${opts.command}`);
  }
}

main().then(
  (code) => {
    process.exitCode = code;
  },
  (err) => {
    if (err instanceof UsageError) {
      process.stderr.write(`${err.message}\n`);
      if (err.showUsage) process.stderr.write(USAGE);
      process.exitCode = 2;
      return;
    }
    process.stderr.write(`Error: ${err && err.message ? err.message : String(err)}\n`);
    process.exitCode = 1;
  },
);
