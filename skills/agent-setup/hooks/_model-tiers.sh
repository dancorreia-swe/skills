#!/usr/bin/env bash
# Sourced by delegate-model-guard.sh and thread-model-guard.sh; not a hook itself.
# Lightweight guard: only ensures an explicit model id is passed (so a Heavy parent doesn't
# silently pass its model to every child). Does NOT maintain a rigid allowlist or reject
# provider-specific effort keys (Claude: effort, Codex: reasoningEffort, Antigravity/Neon:
# thought_level, or none). Always resolve live IDs via `orchestrator_capabilities`.

if [ -z "${MODEL_TIERS_FILE:-}" ]; then
  for MODEL_TIERS_FILE in "${XDG_CONFIG_HOME:-$HOME/.config}"/{agent-setup,coordinating}/models.yaml \
    "$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/models.yaml"; do
    [ -r "$MODEL_TIERS_FILE" ] && break
  done
fi

# guard <label> <model> <no-model problem> <fix hint>: allow if a model id is named; otherwise
# print a PreToolUse deny reminding the agent to name a model from orchestrator_capabilities.
guard() {
  local label=$1 model=$2 problem=$3 hint=$4
  [ -n "$model" ] && return 0
  jq -n --arg r "$label: this call $problem. Resolve a live model ID from orchestrator_capabilities (tier guide: $MODEL_TIERS_FILE — smallest tier that fits, no fixed model roles, step up on evidence). $hint" \
    '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:$r}}'
}
