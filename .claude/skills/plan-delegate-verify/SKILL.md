---
name: plan-delegate-verify
description: Save tokens on big jobs by splitting the work across models. The strongest model (this session) plans the project, cheaper subagents (Sonnet or Haiku) do the building, and the strongest model checks every result before it is accepted. Use for "plan then delegate", "use a cheaper model for the work", "stop burning tokens", "advisor mode", or any multi-step build, refactor, migration or content batch with three or more separable pieces of work. Not for a quick fix or a single small edit: do those directly.
---

# Plan → Delegate → Verify

The expensive model is good at judgment: deciding what to build, spotting what is wrong.
Typing out the code or text is the cheap part. So the session's own model plans and
reviews, and cheaper subagents do the typing.

```
 Strongest model (you)        Cheaper model (subagents)       Strongest model (you)
 ┌──────────────┐  briefs     ┌──────────────────┐  results   ┌──────────────┐
 │ 1. PLAN      │ ──────────▶ │ 2. EXECUTE       │ ─────────▶ │ 3. VERIFY    │
 │ tasks + tests│             │ one task each    │            │ pass / fix   │
 └──────────────┘             └──────────────────┘            └──────┬───────┘
        ▲                       fix brief (max 2 rounds)             │
        └────────────────────────────────────────────────────────────┘
```

## 0. Check the setup

- This skill only pays off if the session model is the strongest one available
  (Fable or Opus). If it is Sonnet or Haiku, tell the user in one line to switch with
  `/model` for the planning and review, then go on.
- If the whole job is under ~3 small steps, skip the skill and just do it.

## 1. PLAN (you, strongest model)

Read only what you need to understand the job. Then write `PLAN.md` in the scratchpad
(not the repo, unless the user wants it kept) with:

1. **Goal** in one or two sentences, and what "done" means.
2. **Tasks**, each one:
   - `id` and a short title
   - **Files** it may touch (and files it must not)
   - **Brief**: exactly what to do, the patterns to copy (point at a file and line),
     names, signatures and edge cases. Write it for a capable worker who has never
     seen this repo or this chat.
   - **Acceptance checks**: commands to run (tests, typecheck, lint, a script) and the
     concrete things that must be true.
   - **Model tier** (see the table below)
   - **Depends on**: ids of tasks that must land first
3. **Order**: which tasks can run in parallel (no shared files) and which in sequence.

Show the plan to the user in a short summary (task list + tiers) and go ahead unless
they asked to approve it first.

### Picking the tier

| Work | Model |
|---|---|
| Mechanical: renames, boilerplate, moving code, formatting, filling in tests from a spec, data cleanup | `haiku` |
| Normal building: features, components, endpoints, refactors with a clear pattern, docs, copy | `sonnet` |
| Tricky but well-briefed: concurrency, security-sensitive code, hard algorithms, wide refactors | `opus` (only when you are Fable; otherwise do it yourself) |
| Architecture, ambiguous requirements, anything you could not brief precisely | do it yourself — don't delegate |

If you can't write a precise brief for a task, that's a sign it still needs planning,
not a cheaper model.

## 2. DELEGATE (cheaper subagents)

For each task, launch the `Agent` tool with:

- `model`: the tier from the plan (`haiku`, `sonnet` or `opus`)
- `subagent_type`: `general-purpose` (never `fork`: a fork ignores `model` and runs on
  the expensive one)
- `description`: the task title
- `prompt`: the brief, using this template:

```
You are implementing one task of a larger plan. Do only this task.

GOAL: <one line on the overall project, for context>
TASK <id>: <title>
FILES YOU MAY CHANGE: <list>
DO NOT CHANGE: <list, or "anything else">
INSTRUCTIONS:
<the brief from PLAN.md>
FOLLOW THESE EXISTING PATTERNS: <file:line references>
WHEN DONE, RUN: <acceptance commands>
REPORT BACK:
- files changed, with a one-line summary each
- the exact output (pass/fail) of each command above
- anything you were unsure about or could not do — do not guess silently
Do not commit or push.
```

- Launch tasks that share no files in parallel (several `Agent` calls in one message).
  Run dependent tasks only after the one before has passed verification.
- If tasks touch overlapping files and must run together, give each
  `isolation: "worktree"` and merge after review.
- Don't redo a delegated task yourself while it runs; wait for the result.

## 3. VERIFY (you, strongest model)

Never accept a worker's report on its word. For each finished task:

1. Look at the real change: `git diff -- <files>` (or read the output files).
2. Run the acceptance commands yourself.
3. Review against the brief: correct logic, edge cases, follows the patterns, nothing
   touched outside its files, no leftover TODOs, debug output or invented APIs.
4. Decide:
   - **Pass** → mark it done in `PLAN.md`.
   - **Small fix** (a few lines) → fix it yourself; that's cheaper than another round.
   - **Bigger problem** → send a fix brief to the same worker with `SendMessage`
     (it keeps its context): what's wrong, where, and what right looks like.
     At most **2 fix rounds** per task; after that do it yourself or re-plan the task.

When every task has passed, do one last pass over the whole change: run the full test
suite / build, check the pieces fit together, and only then commit (if the user asked).

## 4. Report

Tell the user briefly:
- what was built, task by task, and which model did each
- what failed review and how it was fixed
- the final test/build result, quoted plainly — if something still fails, say so

## Rules of thumb

- Plan and review are where your tokens go. Don't read whole files the worker will
  read anyway; point the worker at them.
- One task = one focused outcome a worker can finish and test alone.
- Smaller, sharper briefs beat bigger models.
- Also works outside code: research (Sonnet gathers, you judge), content batches
  (Haiku drafts variants from your outline, you pick and edit), data cleanup.
