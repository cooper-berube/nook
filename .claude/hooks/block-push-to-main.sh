#!/usr/bin/env bash
# PreToolUse hook (Bash): refuse any `git push` that would update main.
# Every change must go through a pull request from its own branch.
#
# Blocks:
#   - an explicit refspec targeting main (main, HEAD:main, x:refs/heads/main,
#     +main, ...)
#   - --all / --mirror (they push main too)
#   - a push with no refspec while the current branch is main
set -euo pipefail

input=$(cat)
cmd=$(jq -r '.tool_input.command // ""' <<<"$input")
cwd=$(jq -r '.cwd // ""' <<<"$input")
[[ -n "$cwd" ]] || cwd=$PWD

deny() {
  echo "Blocked: $1 Never push to main. Create a new branch" \
    "(git switch -c <name>), push that, and open a pull request." >&2
  exit 2
}

# Split the command into simple segments on && || ; | and newlines.
segments=$(sed -E 's/(&&|\|\||;|\|)/\n/g' <<<"$cmd")

while IFS= read -r seg; do
  # shellcheck disable=SC2206 # word splitting is the point here
  words=($seg)
  # `git` must be the command word (after any VAR=x or wrapper like env),
  # so prose such as a commit message mentioning "git push" is ignored.
  git_i=-1
  for i in "${!words[@]}"; do
    w=${words[$i]}
    if [[ "$w" == git || "$w" == */git ]]; then
      git_i=$i
      break
    fi
    case "$w" in
      *=* | env | command | sudo | time | nohup | exec) ;;
      *) break ;;
    esac
  done
  ((git_i >= 0)) || continue

  push_i=-1
  dir=$cwd
  j=$((git_i + 1))
  while ((j < ${#words[@]})); do
    w=${words[$j]}
    case "$w" in
      push) push_i=$j; break ;;
      -C) dir=${words[$((j + 1))]:-$cwd}; j=$((j + 2)); continue ;;
      -c | --git-dir | --work-tree) j=$((j + 2)); continue ;;
      -*) j=$((j + 1)); continue ;;
      *) break ;;
    esac
  done
  ((push_i >= 0)) || continue

  positional=()
  for w in "${words[@]:$((push_i + 1))}"; do
    w=${w//\"/}
    w=${w//\'/}
    case "$w" in
      --all | --mirror) deny "'git push $w' would push main." ;;
      -*) ;;
      *) positional+=("$w") ;;
    esac
  done

  branch=$(git -C "$dir" rev-parse --abbrev-ref HEAD 2>/dev/null || true)

  # positional[0] is the remote; anything after it is a refspec.
  if ((${#positional[@]} > 1)); then
    for ref in "${positional[@]:1}"; do
      dst=${ref##*:}
      dst=${dst#+}
      dst=${dst#refs/heads/}
      if [[ "$dst" == main ]]; then
        deny "'$ref' targets main."
      fi
      # `git push origin HEAD` on main pushes main.
      if [[ "$dst" == HEAD || "$dst" == @ ]] && [[ "$branch" == main ]]; then
        deny "you are on main, so '$ref' would update main."
      fi
    done
  else
    if [[ "$branch" == main ]]; then
      deny "you are on main, so this push would update main."
    fi
  fi
done <<<"$segments"

exit 0
