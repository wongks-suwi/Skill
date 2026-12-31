---
name: parallel
description: Use when the user wants several things done at the same time ("ทำพร้อมกัน", "ทำหลายอย่างพร้อมกัน", "รันพร้อมกัน", "แตกซับเอเจนต์", "in parallel"), gives two or more jobs that do not need each other's results, or asks for progress or adds a job while a long one is still running.
argument-hint: "[งาน 1, งาน 2, งาน 3]"
---

# Parallel

Every independent job gets its own background subagent. The main conversation stays free, so the user can ask how things are going or add a job at any moment.

This skill is the user's standing request to use subagents: start them without asking again.

## Steps

1. **List the jobs.** Take them from the arguments. With no arguments, take the user's unfinished requests from this conversation. A job the user stopped goes on the list only if they asked for it again.
2. **Split them.** Two jobs are independent when neither needs the other's output and they write to different files. A big job with independent parts is split the same way. A job that needs another one's result is marked "waits for …".
3. **Start all independent jobs in one message**, one Agent call each, in the background, at most five at a time. Use a fork when the job needs details from this conversation, a fresh agent otherwise. Every prompt states:
   - the goal, and what finished looks like
   - the one folder it may write to (a git worktree each if they edit the same repository)
   - where its inputs are
   - what it must not touch, publish or send
   - to keep `PROGRESS.md` in its folder: percent done on the first line, then one short line per finished step
   - what to return: file paths, what it checked and how, what failed
4. **Tell the user** in their language, in a few lines, what is running and what waits for what. Then end the turn.
5. **Asked about progress?** Answer at once from the `PROGRESS.md` files and the task list.
6. **An agent finished?** Open its result and check it yourself, hand it over, then start whatever was waiting for it.

## Limits

| Situation | Do |
| --- | --- |
| Rendering, builds, full test suites | Prefix the command with `flock /tmp/heavy.lock` in every agent, so they take turns on the processor |
| Stopping a program | By process id only. `pkill chrome` or `killall node` also kills the other agents' programs |
| Two jobs change the same file | One agent does both, or worktrees and a merge at the end |
| Plan quota | Parallel agents use it faster; say so once |
| Publishing, paying, deleting, messaging people | Agents prepare it; the main conversation asks the user |

## Common mistakes

- One Agent call per message with a wait in between: that is still one job at a time.
- Working on a long job in the main conversation: the user's next message sits in a queue. Hand it to an agent.
- Passing on an agent's "done" without opening the file it made.
