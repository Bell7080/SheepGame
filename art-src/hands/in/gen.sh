# bash gen.sh <hands-1|hands-2|hands-3|cards>  (응태 PC의 Codex CLI로 시트 한 장)
unset OPENAI_API_KEY CODEX_API_KEY
O='D:/목원대 게임잼/hand-art'; n=$1; mkdir -p "$O/logs"
C=$(ls "$LOCALAPPDATA"/OpenAI/Codex/bin/*/codex.exe | tail -1)
[ -e "$O/$n.png" ] && { echo "$n.png already exists"; exit 1; }
timeout 900 "$C" exec -m gpt-6.2-sol --skip-git-repo-check -s workspace-write -C "$O" --json -o "$O/logs/$n.last.txt" -i "$O/style.png" -i "$O/leaders.png" - < "$O/prompt-$n.txt" > "$O/logs/$n.jsonl" 2> "$O/logs/$n.err"; echo "$n exit $?"
ls -l "$O/$n.png"
