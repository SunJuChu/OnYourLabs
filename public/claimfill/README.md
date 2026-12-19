# 청구서 시험 페이지(/claim-test.html) 부품
- fillcore.mjs : 채우기 핵심 (notice-collector/tools/claimfill 과 같은 코드)
- maps/*.json : 회사별 칸 좌표 (resolve.py 결과, 원본 양식 sha256 포함)
- forms/*.pdf : 보험사 홈페이지에 공개된 빈 청구서 (좌표를 만든 바로 그 파일)
- kr-subset.ttf : Noto Sans CJK KR 일부 (SIL Open Font License 1.1)
- lib/ : pdf-lib (MIT), @pdf-lib/fontkit (MIT) — 외부 CDN 없이 우리 서버에서 제공
고객 정보는 브라우저 안에서만 쓰이고 서버로 보내지 않는다.
