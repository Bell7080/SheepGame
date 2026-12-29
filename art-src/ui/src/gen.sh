# bash gen.sh <시트 이름>  (응태 PC의 Codex CLI로 시트 한 장. 이 폴더에서 돌린다)
unset OPENAI_API_KEY CODEX_API_KEY
O=$(pwd -W); n=$1; mkdir -p "$O/logs"; C=$(ls "$LOCALAPPDATA"/OpenAI/Codex/bin/*/codex.exe | tail -1)
R=style.png; [ -e "$O/$n-ref.png" ] && R=$n-ref.png
[ -e "$O/$n.png" ] && { echo "$n.png already exists"; exit 1; }
timeout 900 "$C" exec -m gpt-6.2-sol --skip-git-repo-check -s workspace-write -C "$O" --json -o "$O/logs/$n.last.txt" -i "$O/$R" - < "$O/prompt-$n.txt" > "$O/logs/$n.jsonl" 2> "$O/logs/$n.err"; echo "$n exit $?"
ls -l "$O/$n.png"
