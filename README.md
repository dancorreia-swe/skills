# skills

My set of skills for doing agentic work well: agents that take work to a finished PR while
I'm not watching, in [T3 Code](https://github.com/pingdotgg/t3code),
careful with tokens, and mixing providers (Claude, Codex, and Gemini/Neon) in the same run.

The focused PR skills are adapted from Theo Browne's
[tstack](https://github.com/t3dotgg/tstack) (MIT; see [licenses/](licenses/tstack-MIT.txt)).

**Just want it running?** Jump to [Install](#install).

## Contents

- [Principles](#principles)
- [The skills](#the-skills): three heads you say, focused skills they call, no hub
- [How it works](#how-it-works)
  - [One ticket: full send](#one-ticket-full-send)
  - [A backlog: autopilot](#a-backlog-autopilot)
  - [Short threads instead of handoffs](#short-threads-instead-of-handoffs)
  - [Model tiers](#model-tiers)
- [Install](#install)

## Principles

- **Opt-in autonomous workflows.** Say `full stop` for a ready PR, `full send` to merge, or
  `autopilot` for a backlog. Ordinary prompts and visual prototyping stay conversational
  unless asked.
- **Only gates reach you.** Production, money, secrets, destructive or outward-facing
  actions, vendor and legal choices (`autonomy.yaml`). Everything else is decided with the
  most reversible default and listed under "Decided for you".
- **Proof, not green mocks or test bloat.** A PR merges on evidence the agent observed
  itself (ephemeral repro tests are fine; `Tests kept: none` when no permanent test clears
  the repo's bar), a review that agreed, and CI green.
- **Short threads, compact first.** One thread per PR, a fresh context per helper, state in
  GitHub and a run card. Prefer compacting over handing off on normal threads.
- **Waiting is event-driven.** PR watches, delegate results and builder reports wake the
  agent; nothing polls.
- **Token efficiency and many providers, no fixed model roles.** Smaller models by default,
  stepping up on evidence; no model or family is boxed into a fixed role (designer,
  architect, reviewer, backend); any model takes on whatever work fits best, and a council
  puts one strong model per provider on the hard calls.
- **Built for T3 Code.** Each skill names the T3 tools it uses; autopilot keeps a small host
  map for its coordinator. Every thread starts on a preset model.

## The skills

Say the phrase; the head skill calls the focused ones by name. There is no shared hub
skill: each skill carries the rules it needs, and the shared data is config
(`models.yaml`, `autonomy.yaml`) in `agent-setup`.

| Head | Say | What it does | Calls |
|---|---|---|---|
| [`full-send`](skills/full-send/SKILL.md) | "full send" | One change or ticket to a merged PR, nobody watching: prove, review, file, babysit, merge. Owns the gates and decisions rules. | `review-loop` or `council`, `file-pr`, `babysit-pr`, `qa-sweep` |
| [`full-stop`](skills/full-stop/SKILL.md) | "full stop" | The same, stopping at a PR ready for you to merge (marks PR Draft + `WIP:` on any pushback). | `full-send` |
| [`autopilot`](skills/autopilot/SKILL.md) | "autopilot" | A backlog or epic to done: sizing, one builder thread per ticket, short coordinator wakes, a Light heartbeat, digests. | `full-send` / `full-stop`, `council`, `takeover` |

| Focused | Say | What it does |
|---|---|---|
| [`council`](skills/council/SKILL.md) | "council" | One strong model per available provider in parallel, looping until they agree; for Risky reviews and lasting choices. |
| [`review-loop`](skills/review-loop/SKILL.md) | "review loop" | A cross-family reviewer (any other available provider) in rounds, with a findings ledger and a 3-round budget. |
| [`file-pr`](skills/file-pr/SKILL.md) | "file a PR" | Files a concise, problem-first PR with verification proof (`Tests kept: none` when appropriate) and no attribution footers. |
| [`babysit-pr`](skills/babysit-pr/SKILL.md) | "babysit" | A PR through CI and review bots: `watch_pull_request` in T3, `pr-wait` elsewhere. |
| [`catch-up`](skills/catch-up/SKILL.md) | "catch up" | Gets you back into a stale thread: drops and settles obsolete work, or modernizes it and gives a 15-second ELI5. |
| [`takeover`](skills/takeover/SKILL.md) | "take over" | Continue a PR, branch, thread or autopilot run as its new owner, keeping credit. |
| [`modernize`](skills/modernize/SKILL.md) | "modernize" | Rebase an old PR and judge whether it should still exist. |
| [`qa-sweep`](skills/qa-sweep/SKILL.md) | "QA sweep" | Device and browser checks that settle on conditions; staging sweeps that file agent-ready issues. |
| [`leaving-pr-comments`](skills/leaving-pr-comments/SKILL.md) | (automatic) | Formats comments an agent posts on your behalf. |

| Craft | Say | What it does |
|---|---|---|
| [`khagwal-interactions`](skills/khagwal-interactions/SKILL.md) | "Khagwal-style motion" / "something vanishes / jumps" | Tactile micro-interactions with a complete exit for every entrance, a motion ledger, clip frame extraction (`scripts/clip.py`), live browser measurement (`scripts/probe.js`), and a stress list. |

| Setup | What it is for |
|---|---|
| [`agent-setup`](skills/agent-setup/SKILL.md) | Start here. Holds the config (`models.yaml`, `autonomy.yaml`) and the guard hooks; installs, checks or removes the hooks and global instructions for Claude Code and Codex, with a dry run and backups. |

## How it works

### One ticket: full send

```mermaid
flowchart TD
    T["Ticket or change"] --> B["Build<br/>smallest change, affected tests"]
    B --> P["Prove<br/>reproduce → fix → passes"]
    P --> R{"Size"}
    R -->|"XS/S, or M with<br/>fewer than 3 providers"| RL["review-loop<br/>second family, ≤3 rounds"]
    R -->|"M with 3+ providers,<br/>L, Risky"| C["council<br/>one model per provider,<br/>Heavy judge"]
    RL & C --> F["File the PR<br/>problem first, Decided for you"]
    F --> W["babysit-pr<br/>woken by CI, bots, reviews"]
    W --> G{"Merge gate<br/>proof, green, approved,<br/>up to date, no prod deploy"}
    G -->|"full send"| M(["Merged"])
    G -->|"full stop"| U(["Ready for you"])
    G -.->|"a gate"| Q["Question tool<br/>thread waits in your inbox"]
```

### A backlog: autopilot

```mermaid
flowchart LR
    F["Frontier<br/>ready tickets, no blockers"] --> S["Size<br/>plan · council · diagnose"]
    S --> L["Builder threads<br/>≤ max_builders, own worktree,<br/>full-send or full-stop"]
    L -->|"#n merged / ready / blocked"| C["Coordinator wake<br/>update run card, fill the slot"]
    C --> L
    C --> D["Digest<br/>shipped · ready · decided ·<br/>waiting · parked · next"]
    H["Heartbeat"] -.->|"idle?"| C
```

The coordinator (Heavy) never builds, reviews or babysits: each builder owns its PR and
reports one line back, and that line is the result; the coordinator does not read builder
threads. Blocked builders step up a tier and continue with `takeover`. Every PR wait goes
through `babysit-pr`, never a `sleep` loop.

### Short threads, compact first

A builder's thread lives as long as its PR, and every helper starts fresh, so most threads
end before they need rotation. When the rotation nudge fires (~250k tokens for Claude, ~190k
for Codex, or 25 orchestration rounds):

- Normal threads compact first (`full-send`, "Context"): save key notes and let it compact.
  Hand off with `takeover` only when a context is full of wrong turns or the next stretch
  genuinely needs a different model.
- An autopilot coordinator hands off (`autopilot` §5): it updates the run card and launches
  a successor that runs `takeover`.

### Model tiers

Every launch names an explicit model resolved via `orchestrator_capabilities` (so a Heavy
parent never silently spawns Heavy children). [`models.yaml`](skills/agent-setup/models.yaml)
(`~/.config/agent-setup/models.yaml` overrides it) is a lightweight tier guide, not a rigid
allowlist, and no model is assigned a fixed role.

| Tier | Claude | Codex | Gemini / Neon | For |
|---|---|---|---|---|
| **Light** | Haiku · high | `gpt-6-luna` · high | `gemini-flash-worker-agy` | XS tasks, heartbeats, summaries, mechanical sweeps, quick re-checks |
| **Mid** (default) | Sonnet · medium | `gpt-6.3-astra` · medium | `gemini-4-neon` · medium | S/M everyday implementation, testing, UI work, routine reviews |
| **Heavy** (ceiling) | Opus · high | `gpt-6.3-astra` · high | `gemini-4-neon` · high | Coordinating, judging a council, complex/ambiguous/high-stakes work or Risky changes |

## Install

Works with Claude Code, Codex and other agents that read `~/.agents/skills`.

```sh
npx skills add dancorreia-swe/skills -g -y   # install all, globally
npx skills update -g -y                      # update
```

Then ask your agent to **"set up the agent skills"**. The `agent-setup` skill picks your
models and autonomy policy, installs the guard hooks for Claude Code and Codex, and adds
the global instructions, showing every change first; it also moves hooks and instructions
left by the older `coordinating` skill. Manual route:
[MANUAL.md](skills/agent-setup/MANUAL.md).

`babysit-pr`'s `pr-wait` needs `python3` and an authenticated `gh`.
