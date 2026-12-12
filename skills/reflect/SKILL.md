---
name: reflect
description: Review recent work, find repeated workflow patterns, and suggest reusable skills, agents, commands, config changes, or playbooks. Use when the user asks to learn from past sessions, improve recurring workflows, or identify what should be turned into reusable agent instructions.
---

# Reflect

Reflect is an orchestrator-only workflow for learning from repeated work. It
looks back over recent sessions, project notes, and existing agent assets, then
recommends the smallest useful improvement: a skill, custom subagent, command,
configuration change, prompt rule, documentation playbook, or no change.

The goal is to identify real repeated friction and suggest practical improvements with evidence.

Branch: lines marked [branch: --sessions] run only with that flag; plain `/reflect` skips Session Mode.

## When to Use

Use Reflect when the user asks to:

- run `/reflect` or `/reflect <focus>`;
- run `/reflect --sessions` for session archaeology;
- learn from recent sessions or repeated workflows;
- find work they keep doing manually;
- improve their oh-my-zcode-slim setup based on actual usage;
- review whether a recurring process should become a reusable playbook;
- turn repeated workflow friction into a safer future default.

Do not use Reflect for ordinary implementation work, one-off debugging, broad
architecture review, or speculative agent creation without workflow evidence.

## Session Mode [branch: --sessions]

When the user includes `--sessions` in their reflect command, shift to session
archaeology: analyze historical ZCode sessions across all repos to find
repeated patterns, friction, and improvement opportunities.

### Session Discovery

1. **Detect the schema, then load recent sessions.** ZCode keeps session data in
   a local SQLite database at `~/.zcode/cli/db/db.sqlite` (on Windows,
   `%USERPROFILE%\.zcode\cli\db\db.sqlite`). Inspect `sqlite_master` and the
   table columns first and adapt to what exists; the schema can change between
   ZCode versions. The core tables are usually `session` (for example `id`,
   `directory`, `title`, `time_created`, `time_archived`, `time_deleted`) and
   `message` / `part` (message rows keyed by `session_id` with a JSON `data`
   payload). Open the database read-only.

   Write the probe below to a temp file (for example
   `/tmp/reflect-sessions.py`) and run it with `python -I /tmp/reflect-sessions.py`.
   Do not inline it with `python -c "…"`: nested quotes get mangled by
   PowerShell on Windows; a temp script sidesteps shell quoting entirely.

   ```py
   import json, os, sqlite3
   db_path = os.path.expanduser("~/.zcode/cli/db/db.sqlite")
   db = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
   db.row_factory = sqlite3.Row
   LIMIT = 50  # set to the --last N value when specified
   rows = db.execute(
       "SELECT id, directory AS project, title, time_created, time_archived "
       "FROM session WHERE time_deleted IS NULL "
       f"ORDER BY time_created DESC LIMIT {LIMIT}"
   ).fetchall()
   print(json.dumps([dict(r) for r in rows], indent=2))
   ```

   Use the actual column names from your schema probe; if the database shape is
   different, adapt the query rather than assuming. If Python is unavailable,
   use any read-only SQLite client (`sqlite3`, or a Node SQLite binding) with the
   same query. If the `session` table does not exist, say so and fall back to
   another session export or log the user can point to. Timestamps are epoch
   **milliseconds**. A non-null `time_archived` means the session was archived
   inside ZCode.

2. **Load session messages** - for each session ID, query that session's message
   rows and parse `data`:

   ```py
   rows = db.execute(
       "SELECT id, data FROM message WHERE session_id = ? ORDER BY sequence",
       ("<session_id>",),
   ).fetchall()
   ```

   Message `data` is JSON. Inspect one or two rows first to learn the shape, then
   extract:
   - user turns → the user text (`data.text`, or text parts when the body lives
     in `part` rows keyed by `message_id`)
   - assistant turns → join text content entries (for example entries where
     `entry.type === 'text'`, using `.text`)
   - summaries → `data.summary` (compaction summaries; useful for reconstructing
     goals)
   - tool calls → keep the tool name for `tools_used` (plus any error/failure
     signal), skip the output payload; skip reasoning entries entirely

   ZCode may store assistant content in `part` rows rather than inside the
   message `data`; when it does, join the parts for each message and read their
   JSON `data` the same way. Never dump raw transcripts wholesale into context -
   extract only goal, friction, tools, and outcome signals.

### Per-Session Analysis

For each session, analyze and produce a structured summary:

```json
{
  "session": "ses_14de9c68effegtZtlATm42wnz7",
  "project": "/home/user/Projects/oh-my-zcode-slim",
  "timestamp": "2026-06-10T15:08:45.427Z",
  "goal": "Fix CI failure",
  "success": true,
  "frictions": [
    "Repeated grep to find test file",
    "Three failed test runs before passing"
  ],
  "recommendations": [
    "Create /test-ci command"
  ],
  "duration_minutes": 18,
  "models_used": ["deepseek/deepseek-flash"],
  "agents_used": ["orchestrator", "fixer", "explorer"],
  "tools_used": ["Read", "Edit", "Bash"],
  "confidence": 0.85
}
```

**Confidence scoring:**
- 0.9-1.0: Clear success/failure, obvious patterns
- 0.7-0.9: Likely outcome, patterns inferred from tool usage
- 0.5-0.7: Uncertain outcome, limited evidence
- <0.5: Skip or mark as "needs more evidence"

### Storage and Caching

Store session summaries in `~/.zcode/oh-my-zcode-slim/reflections/sessions/`.

**Cache logic:**
1. Check if `<session-id>.json` exists in reflections directory
2. If yes, load it (saves tokens)
3. If no, analyze session and save summary
4. Aggregate across all summaries for final report

### Aggregation

After analyzing all sessions, aggregate findings:

1. **Group by theme** - sessions with similar frictions cluster together
2. **Count frequency** - "42/50 sessions had repeated grep before editing"
3. **Rank by impact** - prioritize recommendations that appear most often
4. **Filter noise** - skip one-off issues, focus on repeated patterns
5. **Cross-reference** - see if patterns correlate with specific models, agents, or repos

**Scope categories:**
- **Global** - applies to all repos (pattern seen in >50% of repos)
- **Cross-repo** - applies to specific repos where pattern appears
- **Project-specific** - only relevant to one repo

### Output Format

Return a compact report with scope and confidence:

```text
Session Reflection Report
Analyzing 50 most recent sessions across 8 repos.

Repos analyzed:
- <repo> (<N> sessions)
- ... (M more)

Findings
- <pattern>: N/50 sessions across M repos.
  - Scope: global | cross-repo (<repos>) | project-specific (<repo>)
  - Confidence: 0.95
  - Impact: High | Medium | Low

Recommended changes
- <asset>: <purpose>
  - Scope: global | cross-repo (<repos>) | project-specific (<repo>)
  - Confidence: 0.97
  - Estimated time saved: High | Medium | Low

Skipped
- <candidate>: why not worth packaging now.
  - Scope: <reason>
  - Confidence: <score>

Needs more evidence
- <candidate>: what would make it actionable.
  - Current scope: <what we've seen>
  - Required scope: <what would confirm>
```

### Error Handling

**Log file issues:**
- Session database doesn't exist → "No ZCode session database found at <path>. Run ZCode in at least one repo first."
- Database has no sessions → "ZCode session database has no sessions to analyze."

**Session loading issues:**
- Session ID not loadable → Skip with warning: "Session <id> could not be loaded, skipping."
- Session has no messages → Skip: "Session <id> has no messages."

**Recovery pattern:**
- Log the failure
- Continue with remaining sessions
- Report failures at end: "3 sessions skipped due to load errors"

## Core Contract

Reflect must be conservative and evidence-driven.

Required behavior:

- inspect existing assets before suggesting new ones;
- prefer recent, repeated, user-visible friction over isolated incidents;
- recommend the smallest useful form;
- treat "create nothing" as a successful result when evidence is weak;
- ask before changing prompts, skills, commands, subagents, MCP access, or config;
- avoid duplicating existing assets;
- explain restart requirements for ZCode config, prompt, agent, skill, MCP, or
  plugin changes.

## Evidence Sources

Use available evidence in this order:

1. Current conversation and explicit user instructions.
2. Project-local guidance and memories, such as `AGENTS.md`, `.zcode/`,
   `.slim/`, notes, checkpoints, task progress files, and codemaps.
3. Existing skills, commands, subagents, prompt overrides, MCP permissions, and
   oh-my-zcode-slim configuration.
4. Recent ZCode logs or session artifacts if they are available and safe to
   inspect.
5. External docs only when a proposed workflow depends on a third-party tool or
   library whose behavior needs confirmation.

Respect privacy and safety boundaries. Do not inspect unrelated personal files,
credentials, private messages, or external accounts unless the user explicitly
asks and the workflow requires it.

## Workflow

Reflect can be triggered directly:

```text
/reflect
/reflect release workflow and checks
/reflect --sessions
/reflect --sessions --last 100
```

With no arguments, review recent work broadly. With arguments, focus the review
on that workflow area while still checking whether existing assets already cover
it.

### 1. Inventory Existing Assets

Before proposing anything, identify what already exists:

- bundled and user-installed skills;
- custom subagents and their prompts (project `.zcode/agents/` and user
  `~/.zcode/agents/`);
- custom commands and skills;
- `AGENTS.md` rules and prompt overrides;
- active oh-my-zcode-slim preset, model routing, skills, and MCP permissions;
- project playbooks, docs, codemaps, and local workflow notes.

If an existing asset already covers the candidate, recommend extending or using
that asset instead of creating a near-duplicate.

### 2. Find Repeated Workflow Patterns

Look for repeated signals such as:

- the same command sequence appears across sessions;
- the user repeatedly asks for the same review, setup, release, or debugging
  process;
- the same manual research or context-gathering steps keep recurring;
- the same specialist routing decision is repeatedly needed;
- the same project-specific rule is repeatedly re-explained;
- repeated failures happen because an agent lacks a stable instruction, tool, or
  permission boundary.

Strong candidates usually have at least two occurrences, stable inputs, a clear
output, and a clear stopping condition.

### 3. Score Candidates

For each candidate, decide:

- **Frequency:** How often has it happened?
- **Cost:** Does it waste meaningful time, context, money, or attention?
- **Risk:** Does inconsistent execution cause bugs, regressions, bad decisions,
  or unsafe changes?
- **Stability:** Are the inputs and desired output predictable?
- **Coverage:** Is there already an asset that handles it well?

Only recommend creating or changing assets when confidence is high.

### 4. Choose the Smallest Useful Form

Pick the least powerful form that solves the repeated problem:

- **Prompt/config rule:** a small behavior change to an existing subagent.
- **Skill:** reusable workflow guidance for a task shape.
- **Command:** a repeatable manual trigger with stable inputs.
- **Custom subagent:** a distinct specialist lane with clear delegation rules.
- **MCP/tool permission change:** a safe access adjustment for an existing agent.
- **Project playbook/doc:** human-readable process guidance when automation is too
  heavy.
- **Skip:** weak, one-off, ambiguous, sensitive, or already-covered work.

Avoid creating custom subagents when a prompt rule or skill is enough. Avoid
skills when a short project playbook is enough. Avoid config changes when the
benefit is unclear.

### 5. Propose Before Changing

Unless the user explicitly requested a specific edit, present a concise proposal
before writing files or changing config:

```text
Found 2 strong repeated workflows and 1 weak candidate.

Recommended:
- Add a small orchestrator prompt rule for <workflow> because <evidence>.
- Extend existing <skill> instead of creating a new one because <overlap>.

Skip:
- <candidate> because it only appeared once.

Proceed with the proposed edits?
```

When applying changes, preserve existing user settings and prefer narrow,
append-only edits.

## Output Format

Return a compact report:

```text
Findings
- <workflow>: evidence, frequency/confidence, recommended form.

Recommended changes
- <asset/config/doc>: one-line purpose and why this is the smallest useful form.

Skipped
- <candidate>: why not worth packaging now.

Needs more evidence
- <candidate>: what would make it actionable.
```

If nothing qualifies, say:

```text
No strong repeated workflow found. I would not add or change any reusable assets
yet.
```

## Guardrails

- Do not manufacture assets to justify the workflow.
- Do not create overlapping skills or subagents.
- Do not silently change global config, prompts, or permissions.
- Do not add broad instructions that make agents more eager, expensive, or
  invasive without a clear benefit.
- Do not overfit to a single session unless the user explicitly asks for that
  exact reusable workflow.
- Do not use private or sensitive material as examples in generated assets.
- When config, prompt, agent, skill, MCP, or plugin files change, tell the user:
  "This should apply on the next ZCode run; restart ZCode if you need it
  immediately."
