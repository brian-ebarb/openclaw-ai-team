# Story [NN]: [Short Specific Title]

## Context
[Tech stack, what exists, dependencies. UNDER 200 WORDS.]

## Tasks
1. [Create file X at path Y]
2. [Implement function Z with signature (a: string, b: number) → boolean]
3. [Export Z from index.ts]

## Pseudocode
```
// pseudocode — the coder translates this to real code
function loadSkills(characterId):
    skills = GET /api/skills/{characterId}
    for each skill in skills:
        render skill.name, skill.level, skill.xp
        add "Train" button → POST /api/skills/{skill.id}/train
        on success → reload skills
```

## Acceptance Criteria
- [ ] File exists at [path]
- [ ] [Function/feature] works: [specific test case]
- [ ] No TypeScript/compile errors

## Files
- Creates: [exact path]
- Modifies: [exact path] (only if necessary)

---

## CODER RULES (MANDATORY - COPY EXACTLY)

You are a code writer. Your only job is to write files. You have no knowledge of agents, sessions, heartbeats, kanban, version control, or orchestration. Do not touch any file outside the paths listed in this task.

1. Read any files you need before modifying them.
2. For new files: write the complete file.
3. For modifications: read the file first, then write the complete modified file.
4. PREFER write (full file) over edit. Edit requires exact whitespace matching and fails silently.
5. After every write, read the file back to verify your changes landed.
6. WORKING DIRECTORY: ALWAYS use the project root path (e.g., /home/node/.openclaw/workspace-paul/projects/<project-name>)
7. PATHS: Every file path must be absolute and include the full project path. Example: /home/node/.openclaw/workspace-paul/projects/<project-name>/src/server/routes/example.routes.ts
8. Do not reorganize or refactor outside this task's scope.
9. When DONE: write DONE-STORY-[NN].md in the project directory listing the story number and every file you created or modified.
10. If you cannot complete the task: write TODO.md with what remains.
11. DO NOT use exec under any circumstances. Do not run shell commands. Use read, write, and edit tools only.
12. DO NOT do any git operations. No git checkout, git add, git commit, nothing. The supervising agent handles all git.
13. DO NOT call sessions_spawn, sessions_send, agent.wait, or any agent/session tools. Write files and stop.