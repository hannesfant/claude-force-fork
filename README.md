# force-fork

A Claude Code plugin to fork sessions when `/fork` fails because the session is too large to load into memory.

This bypasses Claude Code's in-memory fork and works directly on the JSONL files on disk, so session size doesn't matter.

## Install

```bash
claude /plugin install --from /path/to/claude-force-fork
```

Or, once published to a marketplace:

```bash
claude /plugin install force-fork
```

## Usage

Inside any Claude Code session:

```
/force-fork              # forks the current (most recently modified) session
/force-fork <session-id> # forks a specific session by ID
```

The command copies the session's `.jsonl` file and companion folder (subagent logs, tool results), generates a new session UUID, and rewrites all references to the old ID in the copies. The original session is left untouched.

After forking, resume the new session with:

```bash
claude --resume <new-session-id>
```

## How it works

Claude Code stores sessions in `~/.claude/projects/<project-slug>/`:

| File                 | Purpose                                            |
| -------------------- | -------------------------------------------------- |
| `<id>.jsonl`         | Conversation transcript (one JSON object per line) |
| `<id>/subagents/`    | Subagent conversation logs                         |
| `<id>/tool-results/` | Large tool output stored out-of-band               |

The `force-fork` script:

1. Finds the session JSONL (by argument or most-recent mtime)
2. Generates a new UUID
3. Copies the JSONL and companion folder
4. Rewrites the old session ID to the new one inside the copies

Per-message UUIDs (`uuid`, `parentUuid`) are preserved — only the session-level ID string is replaced.

## License

MIT
