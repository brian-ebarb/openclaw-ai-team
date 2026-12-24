---
name: correct-path-construction
description: Ensure subagent-created files land in the correct project directory (workspace-paul/projects/<project>/...) rather than the workspace root. Use when writing task specs or file paths for Paul projects.
---

# Skill: Correct Path Construction for Projects

## Purpose
Ensure all files created by subagents land in the CORRECT project directory, NOT workspace root.

## Correct Path Format

**ALL file paths MUST use this absolute path pattern:**

```
/home/node/.openclaw/workspace-paul/projects/<project-name>/[relative-path]
```

**Examples:**
- ❌ WRONG: `/home/node/.openclaw/workspace-paul/src/server/games/modules/adventure/index.ts`
- ✅ CORRECT: `/home/node/.openclaw/workspace-paul/projects/<project-name>/src/server/games/modules/adventure/index.ts`

- ❌ WRONG: `/home/node/.openclaw/workspace-paul/stories/story-0015.md`
- ✅ CORRECT: `/home/node/.openclaw/workspace-paul/projects/<project-name>/stories/story-0015.md`

- ❌ WRONG: `/home/node/.openclaw/workspace-paul/kanban.md`
- ✅ CORRECT: `/home/node/.openclaw/workspace-paul/projects/<project-name>/kanban.md`

## Rules

1. **NEVER** write files to `/home/node/.openclaw/workspace-paul/` directly
2. **ALWAYS** include `projects/<project-name>/` segment in absolute paths
3. **Path template for all subagent tasks:**
   ```
   BASE_PATH=/home/node/.openclaw/workspace-paul/projects/<project-name>
   TARGET_FILE=${BASE_PATH}/[your-file-path]
   ```

4. **Verify before writing:** Check that the target directory exists under `projects/<project-name>/`

## Common Mistakes to Avoid

| Mistake | Fix |
|---------|-----|
| Missing `projects/` segment | Add `projects/<project-name>/` after workspace-paul |
| Using relative paths from workspace root | Always use full absolute path starting with `/home/node/.openclaw/workspace-paul/projects/<project-name>/` |
| Typo in project name | Use the exact project name |
| Typo in workspace name (workspace-pabel) | Use exact: `workspace-paul` |

## Verification Checklist

Before any file write:
- [ ] Path starts with `/home/node/.openclaw/workspace-paul/projects/<project-name>/`
- [ ] No typos in `workspace-paul` or the project name
- [ ] Target directory exists within project folder
- [ ] NOT writing to workspace root (`/home/node/.openclaw/workspace-paul/`)

## Enforcement

If a subagent task spec doesn't include this path pattern, REJECT the task and fix the path before executing.

---

**Created:** 2026-03-12
**For:** Paul Pythonmaker (CTO) — a project
**Trigger:** Repeated path bugs (workspace-pabel typo, src/ at workspace root)
