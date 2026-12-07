#!/usr/bin/env bash
# 보험사 공시실 접속 점검 (GitHub Actions에서 실행)
set -u
mkdir -p out
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36"

echo "== 1. 보험사 홈페이지 접속 ==" | tee out/summary.txt
while IFS='|' read -r name url; do
  code=$(curl -s -o /dev/null -w '%{http_code} %{time_total}s' -A "$UA" -L --max-time 20 "$url" || echo "ERR")
  printf '%-10s %-45s %s\n' "$name" "$url" "$code" | tee -a out/summary.txt
done <<'EOF'
삼성화재|https://www.samsungfire.com/vh/page/VH.HPIF0103.do
DB손보|https://www.idbins.com/FWMAIV0001.do
KB손보|https://www.kbinsure.co.kr/CG802010001.ec
현대해상|https://www.hi.co.kr/
메리츠화재|https://www.meritzfire.com/
삼성생명|https://www.samsunglife.com/
한화생명|https://www.hanwhalife.com/
교보생명|https://www.kyobo.com/
신한라이프|https://www.shinhanlife.co.kr/
미래에셋생명|https://life.miraeasset.com/
EOF

echo "" | tee -a out/summary.txt
echo "== 2. 삼성화재 공시 목록 데이터 ('간편' 검색) ==" | tee -a out/summary.txt
curl -s -A "$UA" --max-time 30 \
  -H 'Content-Type: application/x-www-form-urlencoded; charset=UTF-8' \
  -H 'Referer: https://www.samsungfire.com/vh/page/VH.HPIF0103.do' \
  --data-urlencode 'header={"tranId":"VH.HDIF0114"}' \
  --data-urlencode 'body={"kwd":"간편","cate":"","from":"","to":""}' \
  https://www.samsungfire.com/vh/data/VH.HDIF0114.do -o out/samsungfire_list.json
python3 - <<'PY' | tee -a out/summary.txt
import json
try:
    d = json.load(open('out/samsungfire_list.json', encoding='utf-8'))
    lst = d['responseMessage']['body']['data']['list']
    sel = [x for x in lst if x.get('saleEnDt') == '99991231']
    print(f"전체 {len(lst)}건, 판매중 {len(sel)}건")
    for x in sel[:5]:
        print(' -', x['prdName'], x.get('prdfilename2'))
except Exception as e:
    print('목록 해석 실패:', e)
    print(open('out/samsungfire_list.json', encoding='utf-8', errors='replace').read()[:500])
PY

echo "" | tee -a out/summary.txt
echo "== 3. 삼성화재 사업방법서 1건 내려받기 + 글자 추출 ==" | tee -a out/summary.txt
F=/publication/pdf/ZPB402050_0_20261012_file2.pdf
curl -s -A "$UA" --max-time 60 -o out/sample.pdf "https://www.samsungfire.com$F"
ls -l out/sample.pdf | tee -a out/summary.txt
file out/sample.pdf | tee -a out/summary.txt
command -v pdftotext >/dev/null || (sudo apt-get -qq update && sudo apt-get -qq install -y poppler-utils >/dev/null)
pdftotext -layout out/sample.pdf out/sample.txt && wc -l out/sample.txt | tee -a out/summary.txt
grep -n -E '별첨|알릴 ?의무' out/sample.txt | head -30 | tee -a out/summary.txt
echo "---- [별첨2] 본문 ----"
python3 - <<'PY'
import re
t = open('out/sample.txt', encoding='utf-8', errors='replace').read()
# 목차가 아닌 실제 본문의 [별첨2] 시작 위치 = 마지막 등장 지점
starts = [m.start() for m in re.finditer(r'\[\s*별첨\s*2\s*\]', t)]
if not starts:
    print('별첨2 없음')
else:
    s = starts[-1]
    nxt = re.search(r'\[\s*별첨\s*3\s*\]', t[s+10:])
    e = s + 10 + nxt.start() if nxt else s + 12000
    print(t[s:e][:12000])
PY
