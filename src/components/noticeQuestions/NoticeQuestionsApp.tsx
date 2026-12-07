import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ClipboardList,
  ExternalLink,
  AlertTriangle,
  Loader2,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Filter,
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

const C = {
  primary: '#0891b2',
  navy: '#0d2461',
  ink: '#1a2540',
  muted: '#5b6782',
  border: '#dfe6ef',
  soft: '#e6f7fb',
  warn: '#f59e0b',
};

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
function PeriodChip({ p }: { p: Period | null }) {
  if (!p) return null;
  const t = p.unit === '현재' ? '현재' : `${p.n}${p.unit}`;
  return (
    <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-black whitespace-nowrap"
      style={{ background: C.navy, color: '#fff' }}>{t}</span>
  );
}

function QuestionRow({ q }: { q: Question }) {
  return (
    <li className="py-2 border-t first:border-t-0" style={{ borderColor: C.border }}>
      <div className="flex items-start gap-2">
        <span className="text-[11px] font-black text-slate-400 w-5 shrink-0 pt-0.5">{q.no}.</span>
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <PeriodChip p={q.period} />
            {q.condition && (
              <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold"
                style={{ background: '#fef3c7', color: '#92400e' }}>
                {q.condition} 가입 시에만
              </span>
            )}
          </div>
          <p className="text-[12.5px] leading-relaxed" style={{ color: C.ink }}>{q.text}</p>
          {q.acts.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {q.acts.map(a => (
                <span key={a} className="text-[10.5px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-semibold">{a}</span>
              ))}
            </div>
          )}
          {q.diseases.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {q.diseases.map(d => (
                <span key={d} className="text-[10.5px] px-1.5 py-0.5 rounded font-semibold"
                  style={{ background: C.soft, color: C.primary }}>{d}</span>
              ))}
            </div>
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
    <div className="bg-white rounded-2xl border shadow-sm overflow-hidden" style={{ borderColor: C.border }}>
      <button type="button" onClick={onToggle} className="w-full text-left px-4 py-3 flex items-start gap-3 cursor-pointer hover:bg-slate-50">
        {verdict && (ok
          ? <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5 text-emerald-500" />
          : <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-rose-400" />)}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            {insurers.map(i => (
              <span key={i} className="text-[10px] font-black px-1.5 py-0.5 rounded" style={{ background: C.navy, color: '#fff' }}>{i}</span>
            ))}
            <span className="text-[13px] font-black" style={{ color: C.ink }}>
              {t.code || t.signature || '계약 전 알릴 의무 사항'}
            </span>
            {t.label && t.label !== t.code && (
              <span className="text-[11px] text-slate-500 font-semibold">{t.label}</span>
            )}
          </div>
          <p className="text-[11px] mt-1 font-semibold" style={{ color: C.muted }}>
            기본 질문 기간: {t.signature || '-'} · 이 질문표를 쓰는 상품 {products.length}개
          </p>
          {verdict && !ok && (
            <p className="text-[11px] mt-1 font-bold text-rose-500">
              걸리는 질문: {verdict.core.map(q => `${q.no}번`).join(', ')}
            </p>
          )}
          {verdict && Object.keys(verdict.cond).length > 0 && (
            <p className="text-[11px] mt-0.5 font-bold" style={{ color: '#b45309' }}>
              {Object.keys(verdict.cond).join(', ')}은(는) 빼고 가입해야 함
            </p>
          )}
        </div>
        {open ? <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />}
      </button>
      {open && (
        <div className="px-4 pb-4 space-y-3">
          <ul>{t.questions.map(q => <QuestionRow key={`${id}-${q.no}-${q.text.slice(0, 10)}`} q={q} />)}</ul>
          <div className="rounded-xl p-3 space-y-1.5" style={{ background: '#f8fafc' }}>
            <p className="text-[11px] font-black text-slate-500">이 질문표를 쓰는 상품 (원문 사업방법서)</p>
            {products.map(p => (
              <a key={p.docUrl + p.product} href={p.docUrl} target="_blank" rel="noreferrer"
                className="flex items-start gap-1.5 text-[11.5px] hover:underline" style={{ color: C.primary }}>
                <ExternalLink className="w-3 h-3 mt-0.5 shrink-0" />
                <span><b>{p.insurer}</b> {p.product}{p.saleStart ? ` (판매 ${p.saleStart})` : ''}</span>
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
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
    fetch('/notice-questions.json')
      .then(r => { if (!r.ok) throw new Error(String(r.status)); return r.json(); })
      .then((d: Bundle) => setData(d))
      .catch(e => setErr(`고지질문 자료를 불러오지 못했어요 (${e.message})`));
  }, []);

  // 질문표 → 상품들 (필터 적용)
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
    return <div className="p-6 rounded-2xl bg-rose-50 text-rose-600 text-sm font-bold">{err}</div>;
  }
  if (!data) {
    return <div className="p-10 flex items-center justify-center gap-2 text-slate-400 text-sm"><Loader2 className="w-4 h-4 animate-spin" />고지질문 자료 불러오는 중</div>;
  }

  const shown = tab === 'finder' ? (onlyOk && events.length ? judged.filter(g => g.v.core.length === 0) : judged) : groups;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-3 border-b border-slate-200 pb-4">
        <div>
          <h1 className="text-xl font-black text-slate-800 flex items-center gap-2">
            <ClipboardList className="w-5 h-5" style={{ color: C.primary }} />
            보험사 고지질문 비교
          </h1>
          <p className="text-xs text-slate-400 mt-1 font-semibold">
            각 보험사 공시실 사업방법서의 「계약 전 알릴 의무 사항」을 모아 질문표별로 정리했어요. 자료 기준일 {data.updatedAt}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl text-[12px] font-bold w-full md:w-auto">
          <button onClick={() => setTab('compare')} className={`px-3 py-1.5 rounded-lg cursor-pointer ${tab === 'compare' ? 'bg-white shadow-xs' : 'text-slate-500'}`} style={tab === 'compare' ? { color: C.primary } : {}}>질문표 비교</button>
          <button onClick={() => setTab('finder')} className={`px-3 py-1.5 rounded-lg cursor-pointer ${tab === 'finder' ? 'bg-white shadow-xs' : 'text-slate-500'}`} style={tab === 'finder' ? { color: C.primary } : {}}>병력으로 찾기</button>
        </div>
      </div>

      {/* 필터 */}
      <div className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: C.border }}>
        <div className="flex items-center gap-2 text-[11px] font-black text-slate-400"><Filter className="w-3.5 h-3.5" />조건</div>
        <div className="flex flex-wrap gap-1.5">
          {data.insurers.map(i => (
            <button key={i} onClick={() => toggle(insurers, i, setInsurers)}
              className="text-[11.5px] font-bold px-2.5 py-1 rounded-full border cursor-pointer"
              style={insurers.includes(i) ? { background: C.navy, color: '#fff', borderColor: C.navy } : { color: C.muted, borderColor: C.border }}>
              {i}
            </button>
          ))}
          <span className="text-[11px] text-slate-400 self-center">{insurers.length ? '' : '(전체 보험사)'}</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {KINDS.map(k => (
            <button key={k} onClick={() => toggle(kinds, k, setKinds)}
              className="text-[11.5px] font-bold px-2.5 py-1 rounded-full border cursor-pointer"
              style={kinds.includes(k) ? { background: C.primary, color: '#fff', borderColor: C.primary } : { color: C.muted, borderColor: C.border }}>
              {k}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="상품명으로 찾기 (예: 3.10.5, 새로고침, 치매)"
            className="w-full pl-9 pr-3 py-2 text-[13px] rounded-xl border outline-none focus:ring-2" style={{ borderColor: C.border }} />
        </div>
      </div>

      {tab === 'finder' && (
        <div className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: C.border }}>
          <p className="text-[12px] font-black" style={{ color: C.ink }}>고객 병력 입력</p>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
            <select value={draft.type} onChange={e => setDraft({ ...draft, type: e.target.value as EventType })}
              className="px-2 py-2 rounded-xl border text-[12.5px]" style={{ borderColor: C.border }}>
              {EVENT_TYPES.map(t => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
            <select value={draft.disease} onChange={e => setDraft({ ...draft, disease: e.target.value })}
              className="px-2 py-2 rounded-xl border text-[12.5px]" style={{ borderColor: C.border }}>
              {DISEASES.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
            <div className="flex items-center gap-1.5">
              <input type="number" min={0} max={240} value={draft.months}
                onChange={e => setDraft({ ...draft, months: Math.max(0, Number(e.target.value) || 0) })}
                className="w-20 px-2 py-2 rounded-xl border text-[12.5px]" style={{ borderColor: C.border }} />
              <span className="text-[12px] text-slate-500 font-semibold">개월 전</span>
            </div>
            <button onClick={() => setEvents([...events, { ...draft, id: Date.now() }])}
              className="flex items-center justify-center gap-1 rounded-xl text-white text-[12.5px] font-bold py-2 cursor-pointer"
              style={{ background: C.primary }}>
              <Plus className="w-4 h-4" />추가
            </button>
          </div>
          {events.length > 0 ? (
            <ul className="flex flex-wrap gap-1.5">
              {events.map(e => (
                <li key={e.id} className="flex items-center gap-1 text-[11.5px] font-bold px-2 py-1 rounded-lg" style={{ background: C.soft, color: C.navy }}>
                  {e.months}개월 전 · {e.disease} · {EVENT_TYPES.find(t => t.id === e.type)?.label}
                  <button onClick={() => setEvents(events.filter(x => x.id !== e.id))} className="cursor-pointer" title="삭제">
                    <Trash2 className="w-3.5 h-3.5 text-slate-400 hover:text-rose-500" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[11.5px] text-slate-400">예: "18개월 전 · 기타 질병·상해 · 입원". 병력을 넣으면 걸리지 않는 질문표부터 보여 줘요.</p>
          )}
          <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-slate-500 cursor-pointer select-none">
            <input type="checkbox" checked={onlyOk} onChange={e => setOnlyOk(e.target.checked)} />
            걸리지 않는 질문표만 보기
          </label>
          <div className="flex items-start gap-2 rounded-xl p-3 text-[11.5px] leading-relaxed" style={{ background: '#fffbeb', color: '#92400e' }}>
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              참고용 1차 선별이에요. 질문 문장을 기계로 나눈 결과라 빠지거나 넓게 잡힌 부분이 있을 수 있고,
              실제 가입 여부는 보험사 심사로 정해져요. 고객 안내 전에는 펼쳐서 질문 원문과 원문 PDF를 꼭 확인하세요.
            </span>
          </div>
        </div>
      )}

      <p className="text-[12px] font-bold text-slate-500">
        질문표 {shown.length}종
        {tab === 'finder' && events.length > 0 && ` (전체 ${judged.length}종 중 걸리지 않는 것 ${judged.filter(g => g.v.core.length === 0).length}종)`}
      </p>

      <div className="space-y-2.5">
        {shown.map(g => (
          <TableCard key={g.id} id={g.id} t={g.t} products={g.products}
            open={!!open[g.id]} onToggle={() => setOpen({ ...open, [g.id]: !open[g.id] })}
            verdict={tab === 'finder' && events.length ? (g as { v: ReturnType<typeof evaluate> }).v : undefined} />
        ))}
      </div>

      {tab === 'compare' && noTable.length > 0 && (
        <details className="bg-white rounded-2xl border p-4" style={{ borderColor: C.border }}>
          <summary className="text-[12px] font-bold text-slate-500 cursor-pointer">
            질문표를 아직 자동으로 못 뽑은 상품 {noTable.length}개 (원문 확인)
          </summary>
          <ul className="mt-2 space-y-1">
            {noTable.map(p => (
              <li key={p.docUrl + p.product}>
                <a href={p.docUrl} target="_blank" rel="noreferrer" className="text-[11.5px] hover:underline" style={{ color: C.primary }}>
                  <b>{p.insurer}</b> {p.product}
                </a>
              </li>
            ))}
          </ul>
          <p className="text-[11px] text-slate-400 mt-2">일반심사 상품은 대부분 회사 공통(표준) 질문표를 써서 상품 서류에 따로 실려 있지 않아요.</p>
        </details>
      )}
    </div>
  );
}
