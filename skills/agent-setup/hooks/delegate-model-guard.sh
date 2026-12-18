#!/usr/bin/env bash
# PreToolUse(mcp__t3[-_]code__delegate_task): a T3 delegation must name target.model
# explicitly (resolved via orchestrator_capabilities), otherwise the child silently inherits
# the parent's model. Does not enforce a hardcoded allowlist or effort key name.
# Shared by Claude and Codex. DELEGATE_MODEL_GUARD=0 disables.
set -u
input=$(cat)
[ "${DELEGATE_MODEL_GUARD:-1}" = "0" ] && exit 0
# The helper sits next to the real script; $0 may be a ~/.claude or ~/.codex symlink.
lib=$(dirname "$0")/_model-tiers.sh
[ -r "$lib" ] || lib=$(dirname "$(readlink "$0" 2>/dev/null || printf '%s' "$0")")/_model-tiers.sh
# shellcheck source=/dev/null
. "$lib" 2>/dev/null || exit 0 # no helper: nothing to check against

sel=$(printf '%s' "$input" | jq -c '.tool_input.target // {}' 2>/dev/null)
model=$(jq -r '.model // empty' <<<"$sel")
role=$(printf '%s' "$input" | jq -r '.tool_input.role // empty' 2>/dev/null)

if [ "$role" = "review" ] && printf '%s' "$model" | grep -qiE '(-sol|-terra)($|-)'; then
  jq -n --arg m "$model" \
    '{hookSpecificOutput:{hookEventName:"PreToolUse",permissionDecision:"deny",permissionDecisionReason:("Delegate model guard: " + $m + " is not allowed for reviews (Sol/Terra are below the review floor). Use at least gpt-6.3-astra on Codex, claude-sonnet-5-5/claude-opus-5-5 on Claude, or gemini-4-neon on Antigravity.")}}'
  exit 0
fi

guard "Delegate model guard" "$model" \
  "names no target.model, so the child would inherit this thread's model" \
  "Set target.model (and effort in target.options when the model supports one)."
