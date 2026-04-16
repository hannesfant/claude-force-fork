---
description: Fork the current Claude Code session by file copy (use when /fork fails because the session is too large to load)
---

Fork the current Claude Code session by copying its JSONL file and companion folder on disk, then rewriting the old session ID to a new one. Use this when the built-in `/fork` command fails because the session is too large to load into memory — this bypasses Claude Code entirely and works at any size.

Run the `force-fork.js` script (on PATH via plugin `bin/`). If `$ARGUMENTS` is empty, it auto-picks the most-recently-modified session in the current project dir (which, when you're forking the active session, is the current one). Otherwise it treats `$ARGUMENTS` as the old session ID.

```bash
node "$(which force-fork.js)" $ARGUMENTS
```

After it prints the new session ID, relay the `claude --resume <new-id>` command to the user verbatim. Do not modify or delete the original session files — leave them alone.

## How it works (for reference)

Inside `~/.claude/projects/<project-slug>/`:
- `<session-id>.jsonl` — transcript (one JSON object per line; `.sessionId` field on every line)
- `<session-id>/` — companion folder with `subagents/*.jsonl` and `tool-results/`

The script copies both, generates a new UUID, and `sed`-rewrites the old ID to the new one inside the copies only. Per-message `uuid`/`parentUuid` fields are untouched because the replacement matches only the exact session-ID string.

Forking the active session captures a snapshot at copy time — further messages in the original won't appear in the fork.
