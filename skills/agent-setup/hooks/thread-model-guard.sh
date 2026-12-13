#!/usr/bin/env bash
# PreToolUse(mcp__t3[-_]code__t3_thread_launch): a new T3 thread must set modelSelection.model
# explicitly (resolved via orchestrator_capabilities), otherwise it silently inherits the
# launcher's model. Does not enforce a hardcoded allowlist or effort key name.
# Shared by Claude and Codex. THREAD_MODEL_GUARD=0 disables.
set -u
input=$(cat)
[ "${THREAD_MODEL_GUARD:-1}" = "0" ] && exit 0
# The helper sits next to the real script; $0 may be a ~/.claude or ~/.codex symlink.
lib=$(dirname "$0")/_model-tiers.sh
[ -r "$lib" ] || lib=$(dirname "$(readlink "$0" 2>/dev/null || printf '%s' "$0")")/_model-tiers.sh
# shellcheck source=/dev/null
. "$lib" 2>/dev/null || exit 0 # no helper: nothing to check against

sel=$(printf '%s' "$input" | jq -c '.tool_input.modelSelection // {}' 2>/dev/null)
guard "Thread model guard" "$(jq -r '.model // empty' <<<"$sel")" \
  "has no modelSelection.model, so the thread would inherit this thread's model" \
  "Set modelSelection {instanceId, model, options} (include options when the model supports effort/reasoningEffort/thought_level)."
