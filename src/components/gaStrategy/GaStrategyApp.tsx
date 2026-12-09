import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  ShieldCheck,
  Lock,
  FileText,
  Table2,
  ImageIcon,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  LogIn,
  Loader2,
  Rows3,
  Package,
} from 'lucide-react';
import GaProductsView from './GaProductsView';

// GA 영업전략 자료 검색·비교 화면
// 디자인 기준: 마이슈어 화면 프로토타입의 색과 장치(근거 쪽 번호 칩, 검수 표시, 유의사항 상자)를 참고.
// 자료는 /api/ga/data 에서 구글 로그인 확인 후에만 받아 온다. 이 파일에는 자료 내용이 없다.

type Cell = [number, number, number, number, string, string]; // r0, r1, c0, c1, text, color
interface GaTable { p: number; t: number; rows: number; cols: number; cells: Cell[] }
interface GaPage { p: number; topic: string; sub: string; body: string; pics: string[] }
type Rec = [number, number, string, string, string, string, string, string, string]; // p,t,co,prod,row,col,val,unit,src
interface GaBundle {
  meta: { title: string; asof: string; pages: number; verified: string; note: string };
  pages: GaPage[];
  tables: GaTable[];
  records: Rec[];
}

interface Props {
  googleAccessToken: string | null;
  onGoogleSignIn: () => void;
}

const C = {
  primary: '#006fb8',
  navy: '#0f2a6e',
  ink: '#1a2540',
  muted: '#46526c',
  border: '#dfe6ef',
  soft: '#e6f7fb',
  bg: '#f4f7fa',
};

function PageChip({ p, onClick }: { p: number; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap cursor-pointer transition hover:opacity-80"
      style={{ background: C.soft, color: C.primary }}
      title="이 쪽 원문 보기"
    >
      {p}쪽
    </button>
  );
}

function SrcBadge({ src }: { src: string }) {
  if (src === 'pic')
    return (
      <span className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap" style={{ background: '#fffbeb', color: '#b45309' }}>
        <ImageIcon className="w-3 h-3" /> 그림 판독
      </span>
    );
  if (src === 'logo')
    return (
      <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold whitespace-nowrap" style={{ background: '#ebf0f5', color: C.muted }}>
        로고 판독
      </span>
    );
  return null;
}

function OriginalTable({ table }: { table: GaTable }) {
  const grid = useMemo(() => {
    const anchors = new Map<string, Cell>();
    const covered = new Set<string>();
    for (const c of table.cells) {
      const [r0, r1, c0, c1] = c;
      const k = `${r0}:${c0}`;
      if (anchors.has(k) && anchors.get(k)![4]) continue;
      anchors.set(k, c);
      for (let r = r0; r < r1; r++) for (let cc = c0; cc < c1; cc++) if (r !== r0 || cc !== c0) covered.add(`${r}:${cc}`);
    }
    return { anchors, covered };
  }, [table]);

  const rows = [];
  for (let r = 0; r < table.rows; r++) {
    const tds = [];
    for (let c = 0; c < table.cols; c++) {
      const k = `${r}:${c}`;
      const cell = grid.anchors.get(k);
      if (!cell) {
        if (!grid.covered.has(k)) tds.push(<td key={k} className="border px-1.5 py-1" style={{ borderColor: C.border }} />);
        continue;
      }
      const [r0, r1, c0, c1, text, color] = cell;
      tds.push(
        <td
          key={k}
          rowSpan={r1 - r0}
          colSpan={c1 - c0}
          className="border px-1.5 py-1 text-center align-middle leading-snug"
          style={{ borderColor: C.border, background: color || undefined }}
        >
          {text}
        </td>
      );
    }
    rows.push(<tr key={r}>{tds}</tr>);
  }
  return (
    <div className="overflow-x-auto rounded-xl border bg-white" style={{ borderColor: C.border }}>
      <table className="min-w-full border-collapse text-[11.5px]" style={{ color: C.ink }}>
        <tbody>{rows}</tbody>
      </table>
    </div>
  );
}

export default function GaStrategyApp({ googleAccessToken, onGoogleSignIn }: Props) {
  const [data, setData] = useState<GaBundle | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'products' | 'search' | 'page'>('products');
  const [query, setQuery] = useState('');
  const [company, setCompany] = useState('');
  const [section, setSection] = useState('');
  const [pivot, setPivot] = useState(false);
  const [page, setPage] = useState<number>(35);
  const [showBody, setShowBody] = useState(false);

  useEffect(() => {
    if (!googleAccessToken || data) return;
    let alive = true;
    setLoading(true);
    setError(null);
    fetch('/api/ga/data', { headers: { Authorization: `Bearer ${googleAccessToken}` } })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `자료를 불러오지 못했어요 (${r.status})`);
        return j as GaBundle;
      })
      .then((j) => alive && setData(j))
      .catch((e) => alive && setError(e.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [googleAccessToken, data]);

  const pageMap = useMemo(() => new Map((data?.pages || []).map((p) => [p.p, p])), [data]);

  // 영업전략 묶음: 주제 앞 번호 묶음이 아니라 '이달의 영업전략' 장 제목 쪽을 기준으로 나눈다.
  const sections = useMemo(() => {
    if (!data) return [] as { name: string; from: number; to: number }[];
    const marks: { name: string; from: number }[] = [
      { name: '판매 순위·뉴스', from: 1 },
      { name: '보험사별 판매포인트', from: 13 },
      { name: '연말 이슈', from: 27 },
      { name: '① 암 신약·비급여', from: 34 },
      { name: '② 순환계 질환', from: 51 },
      { name: '③ 치매·간병', from: 66 },
      { name: '④ 수술비', from: 84 },
      { name: '⑤ 유병자 고지유형', from: 98 },
      { name: '⑥ 운전자·상해', from: 112 },
      { name: '⑦ 비과세 연금', from: 123 },
      { name: '⑧ 상속·종신', from: 132 },
      { name: '⑨ 기타 (입원비·어린이·치아 등)', from: 141 },
    ];
    return marks.map((m, i) => ({ name: m.name, from: m.from, to: (marks[i + 1]?.from ?? data.meta.pages + 1) - 1 }));
  }, [data]);

  const companies = useMemo(() => {
    if (!data) return [] as string[];
    const cnt = new Map<string, number>();
    for (const r of data.records) if (r[2]) cnt.set(r[2], (cnt.get(r[2]) || 0) + 1);
    return [...cnt.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  }, [data]);

  const results = useMemo(() => {
    if (!data) return [] as Rec[];
    const toks = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    const sec = sections.find((s) => s.name === section);
    if (!toks.length && !company && !sec) return [];
    return data.records.filter((r) => {
      if (company && r[2] !== company) return false;
      if (sec && (r[0] < sec.from || r[0] > sec.to)) return false;
      if (!toks.length) return true;
      const hay = `${r[2]} ${r[3]} ${r[4]} ${r[5]} ${r[6]} ${pageMap.get(r[0])?.topic || ''}`.toLowerCase();
      return toks.every((t) => hay.includes(t));
    });
  }, [data, query, company, section, sections, pageMap]);

  const pivotTable = useMemo(() => {
    if (!pivot) return null;
    const cos: string[] = [];
    const rowsMap = new Map<string, { p: number; label: string; vals: Map<string, Rec> }>();
    for (const r of results.slice(0, 3000)) {
      const co = r[2] || '(보험사 없음)';
      if (!cos.includes(co)) cos.push(co);
      const colRest = r[5].split(' > ').filter((x) => x && x !== r[2] && !x.includes(r[2] || '\u0000')).join(' > ');
      const label = [r[4], colRest].filter(Boolean).join(' · ');
      const key = `${r[0]}|${label}`;
      if (!rowsMap.has(key)) rowsMap.set(key, { p: r[0], label, vals: new Map() });
      const row = rowsMap.get(key)!;
      if (!row.vals.has(co)) row.vals.set(co, r);
    }
    return { cos: cos.slice(0, 12), rows: [...rowsMap.values()].slice(0, 400) };
  }, [pivot, results]);

  const openPage = (p: number) => {
    setPage(p);
    setTab('page');
    setShowBody(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // ---- 로그인 전 ----
  if (!googleAccessToken) {
    return (
      <div className="max-w-xl mx-auto mt-10 rounded-2xl border bg-white p-8 text-center shadow-sm" style={{ borderColor: C.border, color: C.ink }}>
        <div className="mx-auto mb-4 w-12 h-12 rounded-xl flex items-center justify-center" style={{ background: C.soft, color: C.primary }}>
          <Lock className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-black">GA 영업전략은 승인된 계정만 볼 수 있어요</h2>
        <p className="mt-2 text-sm" style={{ color: C.muted }}>
          사내 교육용 자료라 구글 로그인으로 승인된 보험설계사 계정을 확인한 뒤에만 열려요.
        </p>
        <button
          type="button"
          onClick={() => onGoogleSignIn()}
          className="mt-5 inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white cursor-pointer transition hover:opacity-90"
          style={{ background: C.primary }}
        >
          <LogIn className="w-4 h-4" /> 구글로 로그인
        </button>
      </div>
    );
  }

  if (loading || (!data && !error)) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-sm" style={{ color: C.muted }}>
        <Loader2 className="w-4 h-4 animate-spin" /> 자료를 확인하고 있어요…
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="max-w-xl mx-auto mt-10 rounded-2xl border p-6 text-sm" style={{ borderColor: '#fecdd3', background: '#fff1f2', color: '#881337' }}>
        <div className="flex items-center gap-2 font-black">
          <AlertTriangle className="w-4 h-4" /> 자료를 열 수 없어요
        </div>
        <p className="mt-2">{error}</p>
        <button
          type="button"
          onClick={() => onGoogleSignIn()}
          className="mt-4 inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold text-white cursor-pointer"
          style={{ background: C.primary }}
        >
          <LogIn className="w-3.5 h-3.5" /> 다시 로그인
        </button>
      </div>
    );
  }

  const cur = pageMap.get(page);
  const curTables = data.tables.filter((t) => t.p === page);
  const curSection = sections.find((s) => page >= s.from && page <= s.to);

  return (
    <div className="space-y-5" style={{ color: C.ink }}>
      {/* 머리 영역 */}
      <div className="rounded-2xl p-5 text-white" style={{ background: C.navy }}>
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1" style={{ background: '#ecfdf5', color: '#047857' }}>
            <ShieldCheck className="w-3.5 h-3.5" /> 원문 대조 완료 {data.meta.pages}/{data.meta.pages}쪽
          </span>
          <span className="rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,.12)', color: '#c9d4ee' }}>
            작성기준 {data.meta.asof}
          </span>
          <span className="rounded-full px-2.5 py-1" style={{ background: 'rgba(255,255,255,.12)', color: '#c9d4ee' }}>
            값 {data.records.length.toLocaleString()}개 · 표 {data.tables.length}개
          </span>
        </div>
        <h1 className="mt-3 text-xl md:text-2xl font-black">{data.meta.title}</h1>
        <p className="mt-1 text-sm" style={{ color: '#c9d4ee' }}>
          보험사·담보·연령으로 찾고, 모든 값은 원문 쪽 번호로 바로 확인해요.
        </p>
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold" style={{ background: '#fff1f2', color: '#be123c' }}>
          <AlertTriangle className="w-3.5 h-3.5" /> {data.meta.note} · 고객 안내자료로 쓰지 마세요
        </p>
      </div>

      {/* 탭 */}
      <div className="inline-flex rounded-xl p-1 gap-1" style={{ background: '#ebf0f5' }}>
        {[
          { k: 'products', label: '보험사·고지별 상품', icon: <Package className="w-4 h-4" /> },
          { k: 'search', label: '검색·비교', icon: <Search className="w-4 h-4" /> },
          { k: 'page', label: '쪽별 원문 보기', icon: <FileText className="w-4 h-4" /> },
        ].map((t) => (
          <button
            key={t.k}
            type="button"
            onClick={() => setTab(t.k as any)}
            className="inline-flex items-center gap-1.5 rounded-lg px-4 min-h-[44px] text-sm font-bold cursor-pointer transition"
            style={tab === t.k ? { background: '#fff', color: C.primary, boxShadow: '0 1px 2px rgba(0,0,0,.06)' } : { color: C.muted }}
          >
            {t.icon}
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'products' && googleAccessToken ? (
        <GaProductsView token={googleAccessToken} onOpenPage={openPage} />
      ) : tab === 'search' ? (
        <div className="space-y-4">
          {/* 검색 조건 */}
          <div className="rounded-2xl border bg-white p-4 grid gap-3 md:grid-cols-[1fr_200px_220px_auto] items-end" style={{ borderColor: C.border }}>
            <label className="block">
              <span className="text-[11px] font-bold" style={{ color: C.muted }}>
                찾을 말 (띄어 쓰면 모두 포함)
              </span>
              <div className="mt-1 flex items-center gap-2 rounded-xl border px-3 py-2" style={{ borderColor: '#c3cedc' }}>
                <Search className="w-4 h-4" style={{ color: C.muted }} />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="예: 간병인 50세, 표적항암, 환급률"
                  className="w-full outline-none text-sm bg-transparent"
                />
              </div>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold" style={{ color: C.muted }}>보험사</span>
              <select value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm bg-white cursor-pointer" style={{ borderColor: '#c3cedc' }}>
                <option value="">전체</option>
                {companies.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-[11px] font-bold" style={{ color: C.muted }}>영업전략</span>
              <select value={section} onChange={(e) => setSection(e.target.value)} className="mt-1 w-full rounded-xl border px-3 py-2 text-sm bg-white cursor-pointer" style={{ borderColor: '#c3cedc' }}>
                <option value="">전체</option>
                {sections.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name} ({s.from}~{s.to}쪽)
                  </option>
                ))}
              </select>
            </label>
            <button
              type="button"
              onClick={() => setPivot((v) => !v)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold cursor-pointer border transition"
              style={pivot ? { background: C.primary, color: '#fff', borderColor: C.primary } : { background: '#fff', color: C.primary, borderColor: C.primary }}
              title="같은 항목을 보험사별로 나란히 놓아 비교해요"
            >
              <Rows3 className="w-4 h-4" /> 보험사별 비교
            </button>
          </div>

          {!query.trim() && !company && !section ? (
            <div className="rounded-2xl border bg-white p-6 text-sm" style={{ borderColor: C.border, color: C.muted }}>
              <p className="font-bold" style={{ color: C.ink }}>이렇게 찾아보세요</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {['간병인 50세', '뇌혈관', '표적항암', '환급률', '3.10.5', '치아 크라운', '운전자 벌금'].map((ex) => (
                  <button
                    key={ex}
                    type="button"
                    onClick={() => setQuery(ex)}
                    className="rounded-full border px-3 py-1 text-xs font-bold cursor-pointer hover:opacity-80"
                    style={{ borderColor: C.border, color: C.primary, background: C.soft }}
                  >
                    {ex}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border bg-white overflow-hidden" style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between px-4 py-3 border-b text-xs" style={{ borderColor: C.border, color: C.muted }}>
                <span>
                  <b style={{ color: C.ink }}>{results.length.toLocaleString()}</b>개 값 찾음
                  {results.length > 500 && !pivot ? ' · 앞 500개만 보여요. 조건을 더 좁혀 보세요.' : ''}
                </span>
                <span className="hidden md:inline">쪽 번호를 누르면 원문 표가 열려요</span>
              </div>

              {pivot && pivotTable ? (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-xs border-collapse">
                    <thead>
                      <tr style={{ background: C.bg }}>
                        <th className="sticky left-0 z-10 px-3 py-2 text-left font-bold border-b" style={{ background: C.bg, borderColor: C.border }}>
                          항목
                        </th>
                        {pivotTable.cos.map((co) => (
                          <th key={co} className="px-3 py-2 text-left font-bold border-b whitespace-nowrap" style={{ borderColor: C.border }}>
                            {co}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {pivotTable.rows.map((row, i) => (
                        <tr key={i} className="border-b" style={{ borderColor: C.border }}>
                          <td className="sticky left-0 bg-white px-3 py-2 align-top min-w-[220px]">
                            <div className="flex items-start gap-1.5">
                              <PageChip p={row.p} onClick={() => openPage(row.p)} />
                              <span className="leading-snug">{row.label || '-'}</span>
                            </div>
                          </td>
                          {pivotTable.cos.map((co) => {
                            const r = row.vals.get(co);
                            return (
                              <td key={co} className="px-3 py-2 align-top whitespace-nowrap font-semibold">
                                {r ? (
                                  <span className="inline-flex items-center gap-1">
                                    {r[6]}
                                    {r[8] !== 'text' && <SrcBadge src={r[8]} />}
                                  </span>
                                ) : (
                                  <span style={{ color: '#c3cedc' }}>·</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <ul className="divide-y" style={{ borderColor: C.border }}>
                  {results.slice(0, 500).map((r, i) => (
                    <li key={i} className="px-4 py-2.5 grid gap-1 md:grid-cols-[56px_150px_1fr_180px] md:items-center text-sm">
                      <div>
                        <PageChip p={r[0]} onClick={() => openPage(r[0])} />
                      </div>
                      <div className="font-bold text-[13px]">{r[2] || <span style={{ color: '#94a3b8' }}>-</span>}</div>
                      <div className="text-[12.5px] leading-snug" style={{ color: C.muted }}>
                        {r[3] && <span className="font-semibold" style={{ color: C.ink }}>{r[3]} · </span>}
                        {[r[4], r[5]].filter(Boolean).join(' · ')}
                      </div>
                      <div className="flex items-center gap-1.5 md:justify-end font-black text-[13px]">
                        <span>
                          {r[6]}
                          {r[7] && !/[원%]$/.test(r[6]) ? <span className="ml-0.5 text-[11px] font-bold" style={{ color: C.muted }}>{r[7]}</span> : null}
                        </span>
                        {r[8] !== 'text' && <SrcBadge src={r[8]} />}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
          {/* 목차 */}
          <aside className="rounded-2xl border bg-white p-3 max-h-[75vh] overflow-y-auto" style={{ borderColor: C.border }}>
            {sections.map((s) => (
              <div key={s.name} className="mb-2">
                <div className="px-2 py-1 text-[11px] font-black" style={{ color: C.navy }}>
                  {s.name}
                </div>
                {data.pages
                  .filter((pg) => pg.p >= s.from && pg.p <= s.to)
                  .map((pg) => (
                    <button
                      key={pg.p}
                      type="button"
                      onClick={() => openPage(pg.p)}
                      className="w-full text-left rounded-lg px-2 py-1 text-[12px] leading-snug cursor-pointer transition flex gap-1.5"
                      style={pg.p === page ? { background: C.soft, color: C.primary, fontWeight: 700 } : { color: C.ink }}
                    >
                      <span className="w-7 shrink-0 tabular-nums" style={{ color: C.muted }}>
                        {pg.p}
                      </span>
                      <span className="truncate">{pg.topic || '(제목 없음)'}</span>
                    </button>
                  ))}
              </div>
            ))}
          </aside>

          {/* 본문 */}
          <section className="space-y-4 min-w-0">
            <div className="rounded-2xl border bg-white p-5" style={{ borderColor: C.border }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold" style={{ color: C.muted }}>
                  <PageChip p={page} />
                  {curSection?.name}
                </div>
                <div className="flex gap-1">
                  <button type="button" disabled={page <= 1} onClick={() => openPage(page - 1)} className="rounded-lg border p-1.5 cursor-pointer disabled:opacity-30" style={{ borderColor: C.border }} aria-label="이전 쪽">
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button type="button" disabled={page >= data.meta.pages} onClick={() => openPage(page + 1)} className="rounded-lg border p-1.5 cursor-pointer disabled:opacity-30" style={{ borderColor: C.border }} aria-label="다음 쪽">
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <h2 className="mt-2 text-lg font-black">{cur?.topic || '(제목 없음)'}</h2>
              {cur?.sub && <p className="text-sm" style={{ color: C.muted }}>{cur.sub}</p>}
              <p className="mt-2 inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold" style={{ background: '#ecfdf5', color: '#047857' }}>
                <ShieldCheck className="w-3.5 h-3.5" /> 원문 대조 완료
              </p>
            </div>

            {curTables.map((t) => (
              <div key={`${t.p}-${t.t}`} className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold" style={{ color: C.muted }}>
                  <Table2 className="w-4 h-4" /> 표 {t.t} · 원본 모양 그대로
                </div>
                <OriginalTable table={t} />
              </div>
            ))}

            {cur && cur.pics.length > 0 && (
              <div className="rounded-2xl border p-4" style={{ borderColor: '#fde68a', background: '#fffbeb' }}>
                <div className="flex items-center gap-1.5 text-xs font-black" style={{ color: '#78350f' }}>
                  <ImageIcon className="w-4 h-4" /> 그림 속 글자 (사람이 읽어 옮김 · 중요한 숫자는 원본으로 한 번 더 확인)
                </div>
                <ul className="mt-2 space-y-1 text-[13px]" style={{ color: '#78350f' }}>
                  {cur.pics.map((x, i) => (
                    <li key={i}>• {x}</li>
                  ))}
                </ul>
              </div>
            )}

            {cur && (
              <div className="rounded-2xl border bg-white" style={{ borderColor: C.border }}>
                <button type="button" onClick={() => setShowBody((v) => !v)} className="w-full flex items-center justify-between px-4 py-3 text-sm font-bold cursor-pointer">
                  <span className="inline-flex items-center gap-1.5">
                    <FileText className="w-4 h-4" /> 이 쪽 본문 전체 (원본 글자 그대로)
                  </span>
                  <span style={{ color: C.primary }}>{showBody ? '접기' : '펼치기'}</span>
                </button>
                {showBody && (
                  <pre className="px-4 pb-4 whitespace-pre-wrap break-words text-[12.5px] leading-relaxed font-sans" style={{ color: C.ink }}>
                    {cur.body}
                  </pre>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
