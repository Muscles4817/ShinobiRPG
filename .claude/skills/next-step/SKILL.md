---
name: next-step
description: Take the next task towards the goal in plan/STATUS.md, check it, update STATUS.md, open a pull request and stop.
disable-model-invocation: true
---

# Next step

Do one task towards the current goal, then stop. MJ starts this by hand; MJ merges. The rules for
the work are "How we work" and "Definition of done" in `CLAUDE.md`; this is only their order.

1. **Read where things stand** in `plan/STATUS.md`. If the goal is unconfirmed, the task is
   unclear, or it waits on MJ, stop and say what you need.
2. **Pick the task.** Take the current task, else the first proposed one. If none is proposed,
   propose the smallest step that moves the goal, in a message, and stop.
3. **Know the area.** Open the files you will change with the file tools, so their rules in
   `.claude/rules/` load; anything you will touch only by search or shell, read its rule yourself.
   Read a `docs/reference/` file when the task depends on how that thing works.
4. **Do the task, and only it**, as "How we work" says. Run the tests for what you touched as you
   go (`npx vitest run <paths>`). If player-facing text changed, update the golden transcripts
   (`npx vitest run src/test/prose -u`) and read the diff.
5. **Review once.** Run `/simplify`, then `/code-review`. `REVIEW.md` says what counts; fix real
   problems only.
6. **Check once, at the end**: `npm run check` and `npm run check:release`. Report failures as
   they are; never skip or loosen a test to get green.
7. **Update `plan/STATUS.md`** on the same branch: replace the current task with the next one,
   link this pull request rather than describing it, and add or clear what waits for MJ and what
   you noticed and left alone.
8. **Open a pull request** on a new `claude/` branch: what changed and why, how it was checked,
   and its size as "How we work" counts it. Then stop. Don't merge, and don't start the next task.
