# OnYourLabs 인수인계 문서

작성일: 2026-10-29
새 Claude 계정에서 이 프로젝트를 이어서 작업하기 위한 맥락 정리. 새 대화를 시작할 때 이 파일을 먼저 읽게 하면 된다.

---

## 1. 프로젝트 한 줄 요약

보험 설계사(FC)용 웹 대시보드. 보험사 소식지 PDF 열람·AI 요약, 실손의료비 계산기, 약관 RAG 챗봇(수술비·자동차보험)을 한 화면에서 제공한다.

| 항목 | 값 |
|---|---|
| 배포 주소 | https://on-your-labs.vercel.app (루트는 `/landing.html`, 대시보드는 `/dashboard`) |
| GitHub | https://github.com/SunJuChu/OnYourLabs (`main` 브랜치에 push하면 Vercel 자동 배포) |
| 로컬 작업 폴더 | `C:\Users\박노언\OneDrive\바탕 화면\소식지_temp` (예전 `소식지` 폴더는 비어 있으니 쓰지 말 것) |
| Supabase 프로젝트 | `tvlpqhzdchqvjsjuqmqh` (수술비·자동차보험 RAG 공용) |
| 브랜드 색 | 딥 네이비 `#0d2461`, 틸 `#0abde3` / `#0891b2`, 오렌지 포인트 `#f59e0b`, 폰트 Noto Sans KR + Inter |

## 2. 기술 구성

- 프론트: React 19 + TypeScript + Vite + Tailwind CSS v4 (`@tailwindcss/vite`), 아이콘 lucide-react
- 배포: Vercel. `api/` 폴더의 파일이 각각 서버리스 함수가 된다.
- 로컬 개발: `npm run dev` → `server.ts`(Express + Vite 미들웨어, 포트 3000). Vercel 함수와 같은 경로를 흉내 낸다.
- AI: OpenAI(`text-embedding-3-small` 임베딩, `gpt-4o-mini` 답변) + Supabase pgvector. 소식지 요약은 Gemini(`api/gemini/analyze.ts`).

### 주요 파일

| 경로 | 역할 |
|---|---|
| `src/App.tsx` | 메인 화면. `activeView`로 소식지 / 실손계산기 / 약관챗봇 전환 |
| `src/components/Sidebar.tsx` | 사이드바 (메뉴, 데모/구글드라이브 모드, 필터) |
| `src/components/calculator/` | 실손의료비 계산기 |
| `src/components/surgeryChat/SurgeryChatApp.tsx` | 약관 챗봇 화면. 머리글에서 [수술비 \| 자동차보험] 전환 |
| `api/rag/ask.ts` | 수술비 약관 RAG (테이블 `surgery_documents`, 함수 `match_surgery_docs`) |
| `api/rag/auto.ts` | 자동차보험 약관 RAG (테이블 `auto_documents`, 함수 `match_auto_docs`) |
| `lib/rag/*.ts` | 수술비 RAG 로직. **로컬 server.ts 전용** (아래 주의사항 참고) |
| `api/drive/list.ts`, `api/proxy/pdf.ts` | 구글 드라이브 폴더(생명보험/손해보험/교육자료) PDF 목록·열람 |
| `supabase/auto_documents.sql` | 자동차보험 테이블·검색함수 생성 SQL (이미 실행 완료) |
| `scripts/auto-rag/` | 약관 PDF → 텍스트 추출 → 청크 분할 → Supabase 적재 스크립트 |
| `rag-data/kb_auto_rows.json` | 자동차보험 약관 청크 414건 (이미 Supabase에 적재 완료) |

### 환경변수 (값은 이 문서에 없음. Vercel과 로컬 `.env`에 있음)

- `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`(service_role 키) — RAG 챗봇
- `GEMINI_API_KEY` — 소식지 AI 요약
- `VITE_GOOGLE_CLIENT_ID` — 구글 로그인(드라이브 연동) 기본 클라이언트 ID
- Vercel 쪽 키는 Sensitive로 저장돼 다시 볼 수 없다. 새로 필요하면 원래 발급처(OpenAI, Supabase 대시보드)에서 받는다.
- `.env` 파일은 압축본에 넣지 않았다. 로컬 작업 시 `소식지_temp\.env`를 그대로 쓰거나 새로 만든다.

## 3. 반드시 알아둘 주의사항 (과거에 실제로 터진 문제)

1. **`api/` 파일은 자기완결형으로 유지.** `api/rag/ask.ts`가 `lib/rag/*`를 import하자 Vercel에서 함수가 즉시 죽었다(FUNCTION_INVOCATION_FAILED). 그래서 `api/rag/*.ts`는 필요한 로직을 전부 파일 안에 넣는다. `lib/rag`는 로컬 `server.ts`만 쓴다. 수술비 로직을 고치면 `api/rag/ask.ts`와 `lib/rag/*` **양쪽을 같이** 고쳐야 한다.
2. **React onClick에 함수를 그대로 넘기지 말 것.** `onClick={handleGoogleSignIn}`이 클릭 이벤트 객체를 client_id로 넘겨서 구글 로그인이 `invalid_client`로 전부 막혔다. 인자가 있는 함수는 `onClick={() => fn()}`.
3. **구글 OAuth 동의 화면은 "테스트" 모드.** 새 사용자는 Google Cloud Console에서 테스트 사용자로 추가해야 로그인된다.
4. **키는 채팅에 붙여넣지 않는다.** `.env`에 직접 넣고, Claude에게는 "넣었어"라고만 말한다. (2026-10에 OpenAI 키가 채팅에 노출돼 재발급함)
5. **Supabase 키 구분:** `role: anon`(공개용, 읽기 전용) 말고 `service_role` 키를 `SUPABASE_SECRET_KEY`에 쓴다.

## 4. 기능별 현황

### 소식지 대시보드
- 데모 모드(샘플 데이터)와 구글 드라이브 모드(드라이브 안 `생명보험`/`손해보험`/`교육자료` 폴더 PDF 자동 수집)를 제공한다.
- 2026-09: 저작권 우려로 사이드바 분류 필터의 **소식지·교안 버튼을 "준비중"으로 닫아 둠**.
- 2026-10: **변호사 상담 결과 소식지는 사용 가능**으로 정리됨.
- 2026-11-08: **소식지 버튼 열림.** 누르면 생명보험+손해보험 폴더 소식지를 모아 보여주고 교육자료는 뺀다. **교안은 계속 "준비중"**.

### 실손의료비 계산기
- `src/components/calculator/`에 구현돼 있다. 세대별 규칙은 `data/insuranceRules.ts`에 있다.

### 수술비 약관 RAG 챗봇
- 10개 보험사(DB손해보험, KB손해보험, 교보생명, 메리츠, 미래에셋생명, 삼성생명, 삼성화재, 신한라이프, 한화생명, 현대해상)의 1-5종/1-8종 수술비 특약을 다룬다.
- 데이터는 별도 `rag-pipeline` 프로젝트로 만들어 넣었다. 그 프로젝트는 이 PC에 없다.
- 2026-10-20 PR #1 반영 내용: 키워드 검색 범위 확대, 동의어 추가, 보험사 미지정 질문은 전체 보험사에서 고르게 선택, 답변에 검색 경로 표시.

### 자동차보험 약관 RAG 챗봇 (2026-10-13 추가)
- 출처: KB손해보험 개인용자동차보험 보통약관 PDF(전체 231쪽) 중 **60~89쪽**. 사용자가 이 범위를 지정했다.
  - 제59~62조(일반사항), 별표1 대인배상 지급기준(사망·부상·후유장애), 별표2 대물배상, 별표3 과실상계, 별표4 동승자 감액비율, 별표5 자기신체사고, 부표 지연이자
  - 자동차손해배상보장법 시행령 [별표1] 상해 1~14급 구분(항목 248건), [별표2] 후유장애 1~14급 구분(항목 139건), 각 적용기준·비고
- 수술비와 **데이터·검색함수·답변 지시문을 분리**했다. 화면만 하나로 쓴다.
- "○○ 몇 급?" 질문은 AI 없이 급수표에서 해당 항목을 **급수별로 전부 나열**한다. 골절·탈구 질문이면 **수술 여부에 따른 급수 조정기준**(보존치료 −2급, 핀고정 −1급, 개방성 +1급 등)을 함께 보여준다.
- 위자료·노동능력상실률 구간표처럼 PDF에서 열이 갈라진 표는 원문 짝대로 재구성했다. 자주 묻는 금액표는 독립 청크로 한 번 더 넣었다.
- 데이터를 추가할 때는 `scripts/auto-rag/extract.mjs`로 쪽 범위를 뽑고, 청크 JSON을 만든 뒤 `node --env-file=.env scripts/auto-rag/ingest.mjs <json>`으로 넣는다. id 기준 upsert라 다시 넣어도 중복되지 않는다. `chunk-kb-60-89.mjs`는 60~89쪽 배치 전용이라 다른 쪽에는 그대로 쓰지 말 것.
- 로컬 빠른 확인: `npx tsx --env-file=.env scripts/auto-rag/try.ts "질문"`

## 5. 남은 과제 (우선순위 순)

1. ~~자동차보험 짧은 질문 검색 약함~~ → **2026-11-08 해결.** `api/rag/auto.ts`에 글자 검색(IDF 가중)을 의미 검색 앞에 합치는 하이브리드 검색 추가. DB 변경 없음(약관 전체를 함수 안에서 10분 캐시).
2. ~~띄어쓰기 차이로 급수 항목 누락~~ → **2026-11-08 해결.** 급수 조회를 띄어쓰기·기호 무시 비교로 변경.
3. ~~소식지 "준비중" 해제~~ → **2026-11-08 소식지만 열림.** 교안은 유지.
4. 자동차보험 약관 추가 범위 (60~89쪽 외 본문 조항 등)는 사용자가 쪽 번호를 지정하면 진행한다.
5. 참고 아이디어: angle.im 보험 데모처럼 3단 대시보드(목표 트리 / AI 활동 피드 / 결재 대기 카드 + 하단 KPI 스파크라인)로 개편하는 것. 가능 여부만 확인했고 착수는 안 했다.

## 6. 사용자 작업 방식 메모

- **Supabase 무료 요금제는 7일간 사용이 없으면 자동 일시정지된다.** 챗봇이 "검색 실패 (521)" 오류를 내면 supabase.com 대시보드에서 프로젝트를 Restore 한다(2026-11-08에 실제 발생). 복구 직후 1분 정도는 "PGRST202" 오류가 날 수 있다.
- 2026-11-08부터 GitHub(SunJuChu)를 새 Claude 계정에도 연결해 push한다. 로컬 `소식지_temp` 폴더는 이후 커밋과 어긋날 수 있으니 로컬 작업 전에 `git pull`.

- 한국어로 대화한다. 비개발자라 단계별·클릭 위치까지 설명하는 걸 선호한다.
- 변경 후 GitHub push → Vercel 자동 배포까지 해 주는 걸 기대한다. 단, 배포 전에 외부 준비(DB, 키)가 필요하면 먼저 알려 준다.
- 큰 데이터는 사용자가 범위(PDF 쪽 번호 등)를 지정해 준다.
- 정부지원금 관계로 2026-10-29부터 약 2개월간 새 Claude 계정에서 OnYourLabs 작업을 진행한다.

## 7. GA 영업전략 메뉴 (2026-12-07, 작업 가지 `ga-strategy`)

- 사이드바 메뉴 "GA 영업전략": 소속 GA 2026년 12월 영업전략 자료(150쪽, 원문 대조 완료 보정본)를 검색·보험사별 비교·쪽별 원문 표로 보여 준다.
- **자료는 이 저장소에 넣지 않는다(공개 저장소).** Supabase Storage 비공개 버킷 `ga-private`의 `ga-2612.json.gz` 파일로만 보관하고, `api/ga/data.ts`가 `SUPABASE_SECRET_KEY`로 서버에서만 읽는다. 버킷·파일 이름은 환경변수 `GA_BUCKET`, `GA_OBJECT`로 바꿀 수 있다.
- `api/ga/data.ts`는 구글 로그인 토큰을 확인한 뒤에만 자료를 내준다: 우리 OAuth 클라이언트(`VITE_GOOGLE_CLIENT_ID`)가 발급한 토큰 + 이메일 인증 계정. `GA_ALLOWED_EMAILS`(쉼표 구분)를 넣으면 그 이메일만 허용.
- 사내 교육용 자료: 외부 공유 금지, 고객 안내자료로 사용 금지. 회사 이름은 자료에 넣지 않는다.
- 새 달 자료로 바꿀 때: 보정본에서 같은 구조의 `.json.gz`를 만들어 버킷에 올리고 `GA_OBJECT`를 바꾼다(함수 안 10분 캐시).
- 미리보기 주소에서 구글 로그인을 쓰려면 Google Cloud Console OAuth 클라이언트에 그 주소의 `/dashboard`를 리디렉션 URI로, 주소 자체를 JavaScript 원본으로 추가해야 한다.

## 8. 보험사 공시실 고지질문 자동 수집 (2026-12-07 시작, 작업 가지 `notice-questions`)

- 목표(사용자 결정): 간편고지·일반심사·유병력자 실손의 고지질문을 수술비 챗봇과 같은 10개 보험사에서 매달 자동 수집 → 보험사별 비교표, 병력 입력 시 해당 질문에 안 걸리는 상품 찾기(참고용), 원문 PDF 링크.
- 진행 순서(사용자 동의): 1단계 1회 수집+화면 → 2단계 매달 새 상품 점검 → 3단계 보험사별 완전 자동화.
- **고지질문 원문은 약관·상품요약서에는 없고 사업방법서 [별첨2] "계약 전 알릴 의무 사항"에 있다.** 특약 가입 시 추가 질문(예: 간·폐·신장 보장 가입 시 4~5번)이 붙는 경우가 있어 데이터에 "추가 질문 조건"을 둬야 한다.
- 삼성화재(완료 확인): 공시 목록은 `POST https://www.samsungfire.com/vh/data/VH.HDIF0114.do`, 폼 값 `header={"tranId":"VH.HDIF0114"}`, `body={"kwd":"간편","cate":"","from":"","to":""}`. 결과의 `saleEnDt=99991231`이 판매중. 파일 `prdfilename1`=약관, `prdfilename2`=사업방법서, `prdfilename3`=상품요약서. 2026-12 기준 '간편' 판매중 40건.
- GitHub 서버(해외) 접속 점검 결과: 삼성화재·DB손보·KB손보·메리츠화재·삼성생명·신한라이프·미래에셋생명 접속됨. **현대해상(연결 실패)·한화생명(시간 초과)·교보생명(403)은 막힘** → 이 3곳은 데스크톱 PC(`C:\MySure작업`)에서 수집하거나 수동 보완 필요.
- **2026-12-07 해결: 집 우분투 PC를 비공개 저장소 `SunJuChu/notice-collector`의 GitHub 실행기(self-hosted runner, 서비스 등록)로 연결.** 이 PC에서는 10곳 모두 접속됨(현대해상은 `curl -L` 없이 200). 수집 작업은 `runs-on: self-hosted`로 notice-collector에서 돌린다. 공개 저장소(OnYourLabs)에는 실행기를 연결하지 않는다(외부 코드 실행 위험). PC에 poppler-utils 설치됨.
- Claude 작업 환경에서는 보험사 사이트와 GitHub 결과 파일 저장소에 직접 접속이 안 된다. 그래서 수집·글자 추출은 GitHub Actions(`.github/workflows/notice-probe.yml`, `scripts/notice/`)에서 돌리고 결과는 실행 기록(로그)으로 확인한다. pdftotext(poppler-utils)로 추출하면 표 모양이 잘 유지된다.

### 8-1. 진행 현황 (2026-12-07 밤)

- **수집기 저장소 `SunJuChu/notice-collector`(비공개)**: `scripts/collect.py`(보험사별 목록→사업방법서 PDF→알릴의무 별첨 추출), `parse.py`(질문 단위 해석: 기간·의료행위·질병·"○○ 가입 시에만" 조건), `build.py`(화면용 `public/notice-questions.json`), `save.py`(실행기 PC에 git이 없어서 GitHub API로 `data/` 저장). 워크플로 `collect.yml`: scripts 수정 push 때 + 매달 1일 10시(KST) 자동 실행, `runs-on: self-hosted`(집 우분투 PC, 실행기 폴더 `~/hospital/actions-runner`).
- 완료 보험사: **삼성화재(66/79 상품), DB손보(52/72), KB손보(67/124)**. 일반심사 상품은 회사 공통 표준 질문표(표준사업방법서, 보험업감독업무시행세칙 별표14)를 써서 상품 서류에 없다 → 화면에서 "자동으로 못 뽑은 상품"으로 원문 링크만.
- 보험사별 목록 얻는 법: 삼성화재 `VH.HDIF0114.do`(위 참고), DB손보 `POST /insuPcPbanFindProductStep5_AX.do` JSON `{searchCheck:"0",keyword}` → `BIZ_MDDC_FINM`, 내려받기 `/cYakgwanDown.do?FilePath=InsProduct/<파일>`, KB손보 `POST /CG802030001.ec`(EUC-KR 폼, 10개씩 쪽) → 상세 `POST /CG802030002.ec` → 사업방법서 파일명 `_2`, 내려받기 `/CG802030003.ec?fileNm=`(파일명 EUC-KR 인코딩).
- 사이트 화면: `src/components/noticeQuestions/NoticeQuestionsApp.tsx`, 사이드바 "고지질문 비교". 자료는 `public/notice-questions.json`(공시자료에서 뽑은 질문 구조만, 원문 글자 없음). **지금은 수집기 결과를 사람이(Claude가) 복사해 넣는다. 매달 자동 반영은 아직 안 됨.**
- 남은 일: ① 나머지 7곳(현대해상·메리츠화재·삼성생명·한화생명·교보생명·신한라이프·미래에셋생명) 목록 함수 추가 ② 일반심사 표준 질문표 넣기(출처: 표준사업방법서) ③ 수집기 → 사이트 자동 반영(예: 수집기가 Supabase에 올리고 사이트 API가 읽기, Supabase 키를 notice-collector Secrets에 넣는 일은 사용자 필요) ④ 병력 검색 규칙 다듬기(설계사 검토).

## 9. 소식지 서버 전환 (2026-12-07 밤 시작)

- 소식지는 **구글 드라이브 대신 Supabase 비공개 버킷 `newsletters`**에서 보여 준다. 사용자 결정: 새 소식지는 **집 우분투 PC `~/소식지/생명보험`, `~/소식지/손해보험`(하위 폴더 허용)**에 넣는다. "교안"이 이름에 든 파일은 교육자료로 분류(사이트에서 교안은 준비중).
- 수집기 `notice-collector/scripts/newsletter.py`(워크플로 `newsletter.yml`, 매일 21시 KST + trigger/newsletter 변경 시): PDF를 `<연-월>/<내용해시>.pdf`로 올리고(48MB 넘으면 ghostscript로 줄임), Gemini Files API로 요약(모델 gemini-3.5-flash 우선), 목록·요약을 버킷의 `index.json`에 저장. 이미 요약한 파일은 건너뜀(FORCE=1이면 다시).
- 요약 지시문은 마이슈어 디자인 지침(앵글, 프로젝트 문서 design/…)에 맞춤: 근거 쪽 "(n쪽)" 표기, 과장 표현 금지, 비교·추천 금지, 합니다체.
- 사이트: `api/newsletters/list.ts`(로그인 확인 → index.json을 기존 Newsletter 모양으로), `api/newsletters/pdf.ts`(로그인 확인 → 1시간 서명 주소로 302). 앱의 'drive' 모드가 이제 서버 소식지를 뜻한다(값 이름은 그대로, 화면 글자는 "이번 달 소식지"). 구글 로그인에서 drive.readonly 권한 요청을 뺐다. 실시간 재분석 버튼은 숨김.
- 고지질문 자동 반영: 수집기 collect.yml이 `build.py` 후 `publish_notice.py`로 버킷 `notice-data/notice-questions.json`에 올리고, 사이트 `api/notice/data.ts`가 읽는다(로그인 불필요, 10분 캐시). 없으면 저장소의 public/notice-questions.json.
- notice-collector GitHub Secrets: `SUPABASE_URL`(대시보드 API URL, 끝 /rest/v1은 코드가 정리), `SUPABASE_SECRET_KEY`(새 형식 sb_secret_), `GEMINI_API_KEY`(AQ로 시작하는 새 형식, 동작 확인). `check-keys.yml`로 값 출력 없이 점검 가능.
- **2026-12-08 새벽 상태**: 12월 소식지 30개 중 20개 서버 등록, 16개 요약 완료. Gemini 키(AQ…)가 무료 한도(하루 약 20건, RESOURCE_EXHAUSTED)에 걸려 멈춤. 수집기는 한도에 걸리면 바로 멈추고 매일 21시 실행에서 남은 것을 이어서 처리한다. 한도를 늘리려면 사용자가 그 키의 Google Cloud 프로젝트에 결제를 켜야 함(비용 발생, 사용자 결정). Gemini 2.5 계열 모델은 이 키에서 404라 제외.
- 사이트 main 배포 완료(2026-12-08): 소식지 서버 전환 + 고지질문 서버 자료. **로그인한 상태의 소식지 화면은 Claude가 직접 확인하지 못했다**(구글 로그인 필요). 사용자 확인 필요.
