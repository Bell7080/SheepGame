# bash gen.sh <hands-1|hands-2|hands-3|cards>  (응태 PC의 Codex CLI로 시트 한 장)
unset OPENAI_API_KEY CODEX_API_KEY
O='D:/목원대 게임잼/hand-art'; n=$1; mkdir -p "$O/logs"
# real-*은 원화의 손을 모은 real.png만, 나머지는 옛 참고 그림 둘을 본다
case $n in real-*) R='-i real.png';; *) R='-i style.png -i leaders.png';; esac; cd "$O"
C=$(ls "$LOCALAPPDATA"/OpenAI/Codex/bin/*/codex.exe | tail -1)
[ -e "$O/$n.png" ] && { echo "$n.png already exists"; exit 1; }
timeout 900 "$C" exec -m gpt-6.2-sol --skip-git-repo-check -s workspace-write -C "$O" --json -o "$O/logs/$n.last.txt" $R - < "$O/prompt-$n.txt" > "$O/logs/$n.jsonl" 2> "$O/logs/$n.err"; echo "$n exit $?"
ls -l "$O/$n.png"
