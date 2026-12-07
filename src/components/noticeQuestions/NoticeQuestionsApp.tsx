import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Plus,
  X,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

// 보험사 공시실 고지질문(계약 전 알릴 의무 사항) 비교·병력 검색 화면
// 자료: /notice-questions.json (집 PC 수집기 SunJuChu/notice-collector 가 사업방법서 [별첨]에서 추출)
// 공개 공시자료에서 뽑은 질문 구조만 담고, 원문 판단은 항상 원문 PDF로 확인하게 한다.

interface Period { n: number; unit: '개월' | '년' | '현재' }
interface Question {
  no: number;
  text: string;
  period: Period | null;
  acts: string[];
  diseases: string[];
  condition: string | null;
  notes: string[];
}
interface QTable { code: string; label: string; signature: string; questions: Question[] }
interface Product {
  insurer: string;
  product: string;
  kind: string;
  saleStart: string;
  docUrl: string;
  tables: string[];
}
interface Bundle { updatedAt: string; insurers: string[]; tables: Record<string, QTable>; products: Product[] }

// 색은 마이슈어 디자인 지침(앵글, 2026-12-07) 3절 토큰 값을 따른다.
// OnYourLabs에는 아직 토큰 파일이 없어 이 화면 안에 상수로 둔다.
const C = {
  primary: '#006FB8',      // 버튼·링크·포커스
  primaryHover: '#005A96',
  inkDeep: '#0F2A6E',      // 제목 잉크
  ink: '#1A2540',          // 본문
  muted: '#46526C',        // 보조 글자
  border: '#DFE6EF',
  input: '#C3CEDC',
  soft: '#E6F7FB',         // 옅은 강조(선택 상태)
  mutedBg: '#EBF0F5',
  canvas: '#F4F7FA',
  verify: '#047857',
  caution: '#E11D48',
  cautionInk: '#BE123C',
  cautionText: '#881337',
  cautionSoft: '#FFF1F2',
};

// 2026-12-07 → 2026.12.07 (지침 D-DATA-20·21)
const dot = (d: string) => (d || '').replace(/^(\d{4})-?(\d{2})-?(\d{2}).*$/, '$1.$2.$3');

const KINDS = ['간편고지', '일반심사', '유병력자실손', '실손'];

// ---------- 병력 검색 규칙 ----------
const EVENT_TYPES = [
  { id: 'hosp', label: '입원' },
  { id: 'surg', label: '수술' },
  { id: 'diag', label: '진단(질병확정진단)' },
  { id: 'drug', label: '투약(약 처방)' },
  { id: 'treat', label: '치료(통원 등)' },
  { id: 'opinion', label: '입원·수술 필요 소견' },
  { id: 'recheck', label: '추가검사(재검사) 소견' },
  { id: 'suspect', label: '질병의심소견' },
] as const;
type EventType = (typeof EVENT_TYPES)[number]['id'];

const DISEASES = [
  '기타 질병·상해', '암', '협심증', '심근경색', '뇌졸중(뇌출혈·뇌경색)', '간경화', '심장판막증',
  '고혈압', '당뇨', '이상지질혈증', '치매·경도인지장애', '파킨슨병', 'B형·C형간염', '만성신장질환', 'COPD',
];
// 질병 선택값 → 질문표 질병명에서 찾을 낱말
const DISEASE_KEYS: Record<string, string[]> = {
  '암': ['암', '악성'],
  '협심증': ['협심증'],
  '심근경색': ['심근경색'],
  '뇌졸중(뇌출혈·뇌경색)': ['뇌졸중', '뇌출혈', '뇌경색'],
  '간경화': ['간경화'],
  '심장판막증': ['심장판막'],
  '고혈압': ['고혈압'],
  '당뇨': ['당뇨'],
  '이상지질혈증': ['이상지질', '고지혈'],
  '치매·경도인지장애': ['치매', '인지'],
  '파킨슨병': ['파킨슨'],
  'B형·C형간염': ['간염'],
  '만성신장질환': ['신장', '신부전', '투석', '사구체'],
  'COPD': ['폐쇄성', 'COPD'],
};
// 질문 문장에만 질병이 적혀 있는 경우를 잡기 위한 낱말
const TEXT_DISEASE_HINTS = ['치매', '인지', '파킨슨', '간염', '고혈압', '당뇨', '이상지질', '암으로', '신장', '폐쇄성'];

interface HEvent { id: number; type: EventType; months: number; disease: string }

function periodMonths(p: Period | null): number | null {
  if (!p) return null;
  if (p.unit === '현재') return 0;
  return p.unit === '년' ? p.n * 12 : p.n;
}

function actMatches(acts: string[], text: string, type: EventType): boolean {
  const all = acts.length ? acts : [text];
  const has = (f: (a: string) => boolean) => all.some(f);
  switch (type) {
    case 'hosp': return has(a => a.includes('입원') && !a.includes('소견'));
    case 'surg': return has(a => a.includes('수술') && !a.includes('소견'));
    case 'diag': return has(a => (a.includes('진단') || a.includes('확정')) && !a.includes('소견'));
    case 'drug': return has(a => a.includes('투약'));
    case 'treat': return has(a => a.includes('치료'));
    case 'opinion': return has(a => /(입원|수술)\s*필요\s*소견/.test(a));
    case 'recheck': return has(a => /추가검사|재검사/.test(a));
    case 'suspect': return has(a => a.includes('의심'));
  }
}

function diseaseMatches(q: Question, disease: string): boolean {
  const keys = DISEASE_KEYS[disease];
  const listed = q.diseases;
  if (listed.length) {
    if (!keys) return false; // '기타 질병'은 목록에 없는 병
    return listed.some(d => keys.some(k => d.includes(k)));
  }
  const textHints = TEXT_DISEASE_HINTS.filter(h => q.text.includes(h));
  if (textHints.length) {
    // '…치매로 진단 받은 적이…' 처럼 문장에 특정 병이 정해진 질문
    if (!keys) return false;
    return keys.some(k => q.text.includes(k));
  }
  return true; // 질병을 가리지 않는 질문(모든 질병·상해)
}

function hitQuestion(q: Question, e: HEvent): boolean {
  const pm = periodMonths(q.period);
  if (pm === null) return false;
  if (pm === 0) return false; // '현재 ~ 있습니까' 류(이식 장기 등)는 병력 입력으로 판단하지 않음
  if (e.months > pm) return false;
  return actMatches(q.acts, q.text, e.type) && diseaseMatches(q, e.disease);
}

function evaluate(t: QTable, events: HEvent[]) {
  const core: Question[] = [];
  const cond: Record<string, Question[]> = {};
  for (const q of t.questions) {
    if (!events.some(e => hitQuestion(q, e))) continue;
    if (q.condition) (cond[q.condition] ||= []).push(q);
    else core.push(q);
  }
  return { core, cond };
}

// ---------- 작은 표시 조각 ----------
function periodText(p: Period | null) {
  if (!p) return '';
  return p.unit === '현재' ? '현재' : `최근 ${p.n}${p.unit}`;
}

function QuestionRow({ q }: { q: Question }) {
  return (
    <li className="py-3 border-t first:border-t-0" style={{ borderColor: C.border }}>
      <div className="flex items-start gap-3">
        <span className="text-[15px] font-bold w-6 shrink-0 tabular-nums" style={{ color: C.muted }}>{q.no}.</span>
        <div className="space-y-1.5 min-w-0">
          <p className="text-sm font-semibold" style={{ color: C.inkDeep }}>
            {periodText(q.period)}
            {q.condition && <span style={{ color: C.muted }}> · {q.condition}을(를) 넣을 때만 묻는 질문</span>}
          </p>
          <p className="text-base leading-relaxed" style={{ color: C.ink }}>{q.text}</p>
          {q.acts.length > 0 && (
            <p className="text-[15px]" style={{ color: C.muted }}>의료행위: {q.acts.join(', ')}</p>
          )}
          {q.diseases.length > 0 && (
            <p className="text-[15px]" style={{ color: C.muted }}>해당 질병: {q.diseases.join(', ')}</p>
          )}
        </div>
      </div>
    </li>
  );
}

function TableCard({ id, t, products, open, onToggle, verdict }: {
  id: string; t: QTable; products: Product[]; open: boolean; onToggle: () => void;
  verdict?: { core: Question[]; cond: Record<string, Question[]> };
}) {
  const insurers = Array.from(new Set(products.map(p => p.insurer)));
  const ok = verdict && verdict.core.length === 0;
  return (
    <div className="bg-white rounded-2xl overflow-hidden"
      style={{ boxShadow: '0 1px 2px 0 rgb(15 42 110 / 0.06), 0 0 0 1px rgb(15 42 110 / 0.05)' }}>
      <button type="button" onClick={onToggle} aria-expanded={open}
        className="w-full text-left px-5 py-4 flex items-start gap-3 cursor-pointer min-h-[44px] hover:bg-[#F4F7FA]">
        <div className="flex-1 min-w-0 space-y-1">
          <p className="text-sm font-semibold" style={{ color: C.muted }}>{insurers.join(', ')}</p>
          <p className="text-lg font-bold" style={{ color: C.inkDeep }}>
            {t.code || t.signature || '계약 전 알릴 의무 사항'}
            {t.label && t.label !== t.code && (
              <span className="text-[15px] font-semibold ml-2" style={{ color: C.muted }}>{t.label}</span>
            )}
          </p>
          <p className="text-[15px]" style={{ color: C.muted }}>
            기본 질문 기간 {t.signature || '-'}, 이 질문표를 쓰는 상품 {products.length}개
          </p>
          {verdict && (ok ? (
            <p className="text-[15px] font-bold flex items-center gap-1.5" style={{ color: C.verify }}>
              <CheckCircle2 className="w-5 h-5" />입력한 병력에 걸리는 기본 질문이 없어요
            </p>
          ) : (
            <p className="text-[15px] font-bold" style={{ color: C.ink }}>
              걸리는 질문 {verdict.core.map(q => `${q.no}번`).join(', ')}
            </p>
          ))}
          {verdict && Object.keys(verdict.cond).length > 0 && (
            <p className="text-[15px]" style={{ color: C.ink }}>
              {Object.keys(verdict.cond).join(', ')}은(는) 넣으면 추가 질문에 걸려요
            </p>
          )}
        </div>
        {open ? <ChevronUp className="w-5 h-5 shrink-0 mt-1" style={{ color: C.muted }} aria-hidden />
          : <ChevronDown className="w-5 h-5 shrink-0 mt-1" style={{ color: C.muted }} aria-hidden />}
      </button>
      {open && (
        <div className="px-5 pb-5 space-y-4">
          <ul>{t.questions.map(q => <QuestionRow key={`${id}-${q.no}-${q.text.slice(0, 10)}`} q={q} />)}</ul>
          <div className="space-y-2">
            <p className="text-sm font-semibold" style={{ color: C.muted }}>이 질문표를 쓰는 상품 (원문 사업방법서)</p>
            <ul className="space-y-1">
              {products.map(p => (
                <li key={p.docUrl + p.product}>
                  <a href={p.docUrl} target="_blank" rel="noreferrer"
                    className="flex items-start gap-2 text-[15px] underline underline-offset-2 py-1.5 min-h-[44px]"
                    style={{ color: C.primary }}>
                    <ExternalLink className="w-5 h-5 shrink-0" aria-hidden />
                    <span>{p.insurer} {p.product}{p.saleStart ? ` (판매 시작 ${dot(p.saleStart)})` : ''}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

// 거르기 단추: 활성은 옅은 파랑 (지침 D-COMP-06·07)
function FilterChip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className="text-[15px] font-semibold px-4 min-h-[44px] rounded-lg border cursor-pointer"
      style={on ? { background: C.soft, color: C.primary, borderColor: C.primary } : { background: '#fff', color: C.muted, borderColor: C.input }}>
      {children}
    </button>
  );
}

// ---------- 본 화면 ----------
export default function NoticeQuestionsApp() {
  const [data, setData] = useState<Bundle | null>(null);
  const [err, setErr] = useState('');
  const [tab, setTab] = useState<'compare' | 'finder'>('compare');
  const [insurers, setInsurers] = useState<string[]>([]);
  const [kinds, setKinds] = useState<string[]>(['간편고지']);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const [events, setEvents] = useState<HEvent[]>([]);
  const [draft, setDraft] = useState<Omit<HEvent, 'id'>>({ type: 'hosp', months: 24, disease: '기타 질병·상해' });
  const [onlyOk, setOnlyOk] = useState(true);

  useEffect(() => {
    // 매달 자동 갱신되는 서버 자료를 먼저 읽고, 없으면 저장소에 넣어 둔 자료를 쓴다
    const get = (u: string) => fetch(u).then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); });
    get('/api/notice/data').catch(() => get('/notice-questions.json'))
      .then((d: Bundle) => setData(d))
      .catch(() => setErr('고지질문 자료를 불러오지 못했어요. 잠시 뒤 화면을 새로 고쳐 주세요.'));
  }, []);

  const groups = useMemo(() => {
    if (!data) return [] as { id: string; t: QTable; products: Product[] }[];
    const kw = q.trim();
    const map = new Map<string, Product[]>();
    for (const p of data.products) {
      if (insurers.length && !insurers.includes(p.insurer)) continue;
      if (kinds.length && !kinds.includes(p.kind)) continue;
      if (kw && !p.product.includes(kw) && !p.insurer.includes(kw)) continue;
      for (const id of p.tables) {
        if (!data.tables[id]) continue;
        if (!map.has(id)) map.set(id, []);
        map.get(id)!.push(p);
      }
    }
    return Array.from(map.entries())
      .map(([id, products]) => ({ id, t: data.tables[id], products }))
      .sort((a, b) => (a.products[0].insurer + a.t.signature).localeCompare(b.products[0].insurer + b.t.signature, 'ko'));
  }, [data, insurers, kinds, q]);

  const noTable = useMemo(() => {
    if (!data) return [] as Product[];
    return data.products.filter(p => p.tables.length === 0
      && (!insurers.length || insurers.includes(p.insurer))
      && (!kinds.length || kinds.includes(p.kind)));
  }, [data, insurers, kinds]);

  const judged = useMemo(() => {
    if (tab !== 'finder') return [];
    return groups.map(g => ({ ...g, v: evaluate(g.t, events) }))
      .sort((a, b) => a.v.core.length - b.v.core.length);
  }, [groups, events, tab]);

  const toggle = (arr: string[], v: string, set: (x: string[]) => void) =>
    set(arr.includes(v) ? arr.filter(x => x !== v) : [...arr, v]);

  if (err) {
    return (
      <div role="alert" className="p-5 rounded-xl border bg-white text-base" style={{ borderColor: '#B42318', color: '#B42318' }}>{err}</div>
    );
  }
  if (!data) {
    return (
      <div className="p-10 flex items-center justify-center gap-2 text-base" style={{ color: C.muted }}>
        <Loader2 className="w-5 h-5 animate-spin" aria-hidden />고지질문 자료를 불러오는 중이에요
      </div>
    );
  }

  const shown = tab === 'finder' ? (onlyOk && events.length ? judged.filter(g => g.v.core.length === 0) : judged) : groups;
  const okCount = judged.filter(g => g.v.core.length === 0).length;
  const fieldCls = 'px-3 min-h-[44px] rounded-lg border text-base bg-white';

  return (
    <div className="space-y-6" style={{ color: C.ink }}>
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 pb-5 border-b" style={{ borderColor: C.border }}>
        <div className="space-y-1.5">
          <h1 className="text-[26px] font-extrabold tracking-tight" style={{ color: C.inkDeep }}>보험사 고지질문 비교</h1>
          <p className="text-[15px]" style={{ color: C.muted }}>
            보험사 공시실 사업방법서의 「계약 전 알릴 의무 사항」을 질문표별로 모았어요. 자료 기준일 {dot(data.updatedAt)}
          </p>
        </div>
        <div role="tablist" className="grid grid-cols-2 gap-1 p-1 rounded-xl w-full xl:w-auto shrink-0" style={{ background: C.mutedBg }}>
          {([['compare', '질문표 비교'], ['finder', '병력으로 찾기']] as const).map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className="px-4 min-h-[44px] rounded-lg text-[15px] font-semibold cursor-pointer whitespace-nowrap"
              style={tab === k ? { background: '#fff', color: C.inkDeep, boxShadow: '0 1px 2px 0 rgb(15 42 110 / 0.06)' } : { color: C.muted }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* 조건 */}
      <section className="space-y-3">
        <div className="relative">
          <Search className="w-5 h-5 absolute left-3 top-3" style={{ color: C.muted }} aria-hidden />
          <input value={q} onChange={e => setQ(e.target.value)} aria-label="상품명으로 찾기"
            placeholder="상품명으로 찾기 (예: 3.10.5, 새로고침, 치매)"
            className={`w-full pl-10 ${fieldCls}`} style={{ borderColor: C.input }} />
        </div>
        <div className="flex flex-wrap gap-2" aria-label="보험사">
          {data.insurers.map(i => (
            <FilterChip key={i} on={insurers.includes(i)} onClick={() => toggle(insurers, i, setInsurers)}>{i}</FilterChip>
          ))}
        </div>
        <div className="flex flex-wrap gap-2" aria-label="상품 종류">
          {KINDS.map(k => (
            <FilterChip key={k} on={kinds.includes(k)} onClick={() => toggle(kinds, k, setKinds)}>{k}</FilterChip>
          ))}
        </div>
        <p className="text-sm" style={{ color: C.muted }}>보험사를 고르지 않으면 모든 보험사를 보여 줘요.</p>
      </section>

      {tab === 'finder' && (
        <section className="bg-white rounded-2xl p-5 space-y-4"
          style={{ boxShadow: '0 1px 2px 0 rgb(15 42 110 / 0.06), 0 0 0 1px rgb(15 42 110 / 0.05)' }}>
          <h2 className="text-lg font-bold" style={{ color: C.inkDeep }}>고객 병력 넣기</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-4 gap-3">
            <label className="flex flex-col gap-1 text-sm font-semibold" style={{ color: C.muted }}>
              무엇을 받았나요
              <select value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value as EventType })}
                className={fieldCls} style={{ borderColor: C.input, color: C.ink }}>
                {EVENT_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold" style={{ color: C.muted }}>
              어떤 병으로
              <select value={draft.disease} onChange={e => setDraft({ ...draft, disease: e.target.value })}
                className={fieldCls} style={{ borderColor: C.input, color: C.ink }}>
                {DISEASES.map(d => <option key={d} value={d}>{d}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm font-semibold" style={{ color: C.muted }}>
              몇 개월 전
              <input type="number" inputMode="numeric" min={0} max={240} value={draft.months}
                onChange={e => setDraft({ ...draft, months: Math.max(0, Number(e.target.value) || 0) })}
                className={fieldCls} style={{ borderColor: C.input, color: C.ink }} />
            </label>
            <div className="flex items-end">
              <button type="button" onClick={() => setEvents([...events, { ...draft, id: Date.now() }])}
                className="w-full flex items-center justify-center gap-1.5 rounded-lg text-white text-base font-semibold min-h-[48px] cursor-pointer hover:opacity-95"
                style={{ background: C.primary }}>
                <Plus className="w-5 h-5" aria-hidden />병력 넣기
              </button>
            </div>
          </div>
          {events.length > 0 ? (
            <ul className="space-y-1">
              {events.map(e => (
                <li key={e.id} className="flex items-center justify-between gap-2 text-base border-b py-1.5" style={{ borderColor: C.border }}>
                  <span>{e.months}개월 전 {EVENT_TYPES.find(t => t.id === e.type)?.label} ({e.disease})</span>
                  <button type="button" onClick={() => setEvents(events.filter(x => x.id !== e.id))}
                    className="flex items-center gap-1 text-[15px] font-semibold min-h-[44px] px-2 cursor-pointer" style={{ color: C.primary }}>
                    <X className="w-5 h-5" aria-hidden />빼기
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[15px]" style={{ color: C.muted }}>
              예를 들어 18개월 전에 입원했다면 "입원", "기타 질병·상해", 18을 넣어 주세요. 넣은 병력에 걸리지 않는 질문표부터 보여 줘요.
            </p>
          )}
          <label className="flex items-center gap-2 text-[15px] cursor-pointer select-none min-h-[44px]">
            <input type="checkbox" className="w-5 h-5" checked={onlyOk} onChange={e => setOnlyOk(e.target.checked)} />
            걸리지 않는 질문표만 보기
          </label>
          <div className="flex items-start gap-2 rounded-xl p-4 border" style={{ background: C.cautionSoft, borderColor: C.caution }}>
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: C.cautionInk }} aria-hidden />
            <div className="space-y-1">
              <p className="text-[15px] font-bold" style={{ color: C.cautionInk }}>유의사항</p>
              <p className="text-[15px] leading-relaxed" style={{ color: C.cautionText }}>
                질문 문장을 기계로 나눈 참고용 1차 선별이에요. 빠지거나 넓게 잡힌 질문이 있을 수 있고, 실제 가입 여부는 보험사 심사로 정해져요.
                고객에게 말하기 전에 질문표를 펼쳐 원문과 원문 PDF를 꼭 확인해 주세요.
              </p>
            </div>
          </div>
        </section>
      )}

      <p className="text-[15px] font-semibold" style={{ color: C.muted }}>
        {tab === 'finder' && events.length > 0
          ? `질문표 ${judged.length}종 중 걸리지 않는 질문표 ${okCount}종`
          : `질문표 ${shown.length}종`}
      </p>

      {shown.length === 0 ? (
        <p className="text-base py-6" style={{ color: C.muted }}>
          {q.trim() ? `'${q.trim()}'에 맞는 질문표가 없어요.` : '이 조건에 맞는 질문표가 없어요.'}
        </p>
      ) : (
        <div className="space-y-3">
          {shown.map(g => (
            <TableCard key={g.id} id={g.id} t={g.t} products={g.products}
              open={!!open[g.id]} onToggle={() => setOpen({ ...open, [g.id]: !open[g.id] })}
              verdict={tab === 'finder' && events.length ? (g as { v: ReturnType<typeof evaluate> }).v : undefined} />
          ))}
        </div>
      )}

      {tab === 'compare' && noTable.length > 0 && (
        <details className="rounded-xl border bg-white p-5" style={{ borderColor: C.border }}>
          <summary className="text-[15px] font-semibold cursor-pointer min-h-[44px] flex items-center" style={{ color: C.inkDeep }}>
            질문표를 자동으로 못 뽑은 상품 {noTable.length}개
          </summary>
          <p className="text-[15px] mt-2" style={{ color: C.muted }}>
            일반심사 상품은 대부분 회사 공통 질문표를 써서 상품 서류에 따로 실려 있지 않아요. 원문에서 확인해 주세요.
          </p>
          <ul className="mt-2">
            {noTable.map(p => (
              <li key={p.docUrl + p.product}>
                <a href={p.docUrl} target="_blank" rel="noreferrer"
                  className="block text-[15px] underline underline-offset-2 py-2" style={{ color: C.primary }}>
                  {p.insurer} {p.product}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
