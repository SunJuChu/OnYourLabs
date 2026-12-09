import React, { useEffect, useMemo, useState } from 'react';
import { Loader2, Search, X } from 'lucide-react';

// GA 영업전략 자료를 '상품' 기준으로 보는 화면
// - 맨 위: 보험사 × 고지 유형 표 (어느 회사에서 어떤 고지로 어떤 상품을 파는지)
// - 상품을 누르면 상품 카드: 요약, 고지 유형, 바뀐 점, 가입 조건, 주요 보장, 인수·심사, 상담 포인트 (모든 줄에 원문 쪽 번호)
// 자료: /api/ga/data?part=products (우분투 서버 ga_products.py 가 Gemini로 정리, 시책·수수료는 뺌)
// 디자인 지침: 본문 14px 이상, 누르는 곳 44px 이상

const C = { primary: '#006FB8', ink: '#0F2A6E', muted: '#46526C', border: '#DFE6EF', soft: '#E6F7FB', bg: '#F4F7FA' };

type Line = { t: string; p: number };
export interface GaProduct {
  company: string; product: string; category: string; summary: string; notices: string[];
  changes: Line[]; join: Line[]; underwriting: Line[]; points: Line[];
  coverages: { name: string; amount?: string; note?: string; p: number }[];
  pages: number[];
}
interface Bundle { meta: { title?: string; asof?: string; made?: string }; products: GaProduct[] }

// 고지 유형 이름 다듬기: '간편고지 3.10.5' / '3-10-5' → '간편 3.10.5'
export function normNotice(s: string): string {
  const t = s.replace(/\s+/g, ' ').trim();
  // 3.10.5 / 3-10-5 / 3.N.5 / 3N5 / 355 / 385 / 5.10.10 같은 표기를 하나로
  let m = t.match(/(\d)\s*[.\-·,]\s*(N|\d{1,2})\s*[.\-·,]\s*(\d{1,2})/i) || t.match(/(?<![\d.])(\d)(N|\d)(\d)(?![\d.])/i);
  if (m) {
    const code = `${m[1]}.${m[2].toUpperCase()}.${m[3]}`;
    return m[1] === '3' ? `간편 ${code}` : `일반심사 ${code}`;
  }
  if (/일반|표준체|정상/.test(t) && !/간편/.test(t)) return '일반심사';
  if (/건강체/.test(t)) return '건강체';
  if (/무심사|무고지/.test(t)) return '무심사';
  if (/초경증/.test(t)) return '초경증 간편';
  if (/간편|유병/.test(t)) return '간편 (유형 표기 없음)';
  return t;
}
const noticeOrder = (n: string) => {
  if (n === '일반심사') return [0, 0];
  if (n === '건강체') return [0, 1];
  if (n.startsWith('일반심사 ')) return [0, 2];
  if (n === '간편 3.N.5') return [1, 1];
  const m = n.match(/간편 3\.(\d{1,2})\.(\d{1,2})/);
  if (m) return [1, -Number(m[1]) * 100 - Number(m[2])]; // 3.10.5 → 3.5.5 → 3.2.5 → 3.0.5 순
  if (/초경증/.test(n)) return [2, 0];
  if (n === '무심사') return [4, 0];
  return [3, 0];
};

function Chip({ p, onOpen }: { p: number; onOpen: (p: number) => void }) {
  return (
    <button type="button" onClick={() => onOpen(p)} className="ml-1.5 inline-flex items-center rounded-md px-2 py-0.5 text-sm font-bold whitespace-nowrap cursor-pointer hover:opacity-80" style={{ background: C.soft, color: C.primary }}>
      {p}쪽
    </button>
  );
}

function Block({ title, lines, onOpen }: { title: string; lines: Line[]; onOpen: (p: number) => void }) {
  if (!lines.length) return null;
  return (
    <section>
      <h4 className="text-sm font-black mb-1.5" style={{ color: C.ink }}>{title}</h4>
      <ul className="space-y-1.5">
        {lines.map((l, i) => (
          <li key={i} className="text-[15px] leading-relaxed" style={{ color: C.ink }}>· {l.t}<Chip p={l.p} onOpen={onOpen} /></li>
        ))}
      </ul>
    </section>
  );
}

export default function GaProductsView({ token, onOpenPage }: { token: string; onOpenPage: (p: number) => void }) {
  const [data, setData] = useState<Bundle | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [cat, setCat] = useState('');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<GaProduct | null>(null);

  useEffect(() => {
    let alive = true;
    fetch('/api/ga/data?part=products', { headers: { Authorization: `Bearer ${token}` } })
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error || `불러오지 못했어요 (${r.status})`);
        return j as Bundle;
      })
      .then((j) => alive && setData(j))
      .catch((e) => alive && setErr(e.message));
    return () => { alive = false; };
  }, [token]);

  const products = useMemo(() => (data?.products || []).filter((p) => p.company || p.product), [data]);
  const cats = useMemo(() => {
    const m = new Map<string, number>();
    products.forEach((p) => m.set(p.category || '기타', (m.get(p.category || '기타') || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  }, [products]);

  const filtered = useMemo(() => {
    const toks = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return products.filter((p) => {
      if (cat && (p.category || '기타') !== cat) return false;
      if (!toks.length) return true;
      const hay = [p.company, p.product, p.category, p.summary, ...p.notices, ...p.coverages.map((c) => c.name), ...p.join.map((x) => x.t), ...p.underwriting.map((x) => x.t)].join(' ').toLowerCase();
      return toks.every((t) => hay.includes(t));
    });
  }, [products, cat, q]);

  const matrix = useMemo(() => {
    const cos: string[] = Array.from(new Set<string>(filtered.map((p) => p.company || '(보험사 미상)'))).sort();
    const nset = new Set<string>();
    const cell = new Map<string, GaProduct[]>();
    filtered.forEach((p) => {
      const ns: string[] = p.notices.length ? Array.from(new Set<string>(p.notices.map(normNotice))) : ['고지 유형 원문에 없음'];
      ns.forEach((n) => {
        nset.add(n);
        const k = `${n}|${p.company || '(보험사 미상)'}`;
        if (!cell.has(k)) cell.set(k, []);
        cell.get(k)!.push(p);
      });
    });
    const notices: string[] = Array.from(nset).sort((a, b) => {
      const x = noticeOrder(a), y = noticeOrder(b);
      return x[0] - y[0] || x[1] - y[1] || a.localeCompare(b);
    });
    return { cos, notices, cell };
  }, [filtered]);

  if (err) {
    const pending = /보관함|올라가/.test(err);
    return (
      <div className="rounded-2xl border p-5 text-[15px]" style={{ borderColor: C.border, color: C.muted }}>
        {pending ? '상품 정리 자료를 서버에서 만들고 있어요. 끝나면 여기서 보험사·고지 유형별 상품을 볼 수 있어요.' : err}
      </div>
    );
  }
  if (!data) return <div className="flex items-center gap-2 text-[15px] p-5" style={{ color: C.muted }}><Loader2 className="w-5 h-5 animate-spin" />상품 정리 자료를 불러오는 중…</div>;
  if (!products.length) return <div className="rounded-2xl border p-5 text-[15px]" style={{ borderColor: C.border, color: C.muted }}>상품 정리 자료를 서버에서 만들고 있어요. 조금 뒤에 다시 열어 주세요.</div>;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border bg-white p-4 space-y-3" style={{ borderColor: C.border }}>
        <p className="text-[15px]" style={{ color: C.muted }}>
          어느 보험사에서 어떤 고지로 어떤 상품을 파는지 한눈에 봐요. 상품을 누르면 가입 조건·보장·심사 기준이 나와요. 시책·수수료는 넣지 않았어요.
        </p>
        <div className="flex flex-wrap gap-2">
          {['', ...cats].map((c) => (
            <button key={c || 'all'} type="button" onClick={() => setCat(c)}
              className="min-h-[44px] px-4 rounded-full border text-sm font-bold cursor-pointer"
              style={cat === c ? { borderColor: C.primary, background: C.soft, color: C.ink } : { borderColor: C.border, color: C.muted, background: '#fff' }}>
              {c || '전체'}
            </button>
          ))}
        </div>
        <label className="flex items-center gap-2 min-h-[44px] rounded-lg border px-3" style={{ borderColor: C.border }}>
          <Search className="w-5 h-5" style={{ color: C.muted }} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="보험사, 상품명, 담보로 찾기 (예: 3.5.5 암, 치매 간병)"
            className="flex-1 text-[15px] outline-none bg-transparent" />
        </label>
      </div>

      {/* 휴대폰: 고지 유형별 카드를 세로로 (옆으로 넓은 표 대신) */}
      <div className="md:hidden space-y-3">
        {matrix.notices.map((n) => (
          <details key={n} open={matrix.notices.length <= 4} className="rounded-2xl border bg-white" style={{ borderColor: C.border }}>
            <summary className="min-h-[48px] px-4 flex items-center justify-between cursor-pointer text-base font-black" style={{ color: C.ink }}>
              {n}
              <span className="text-sm font-bold" style={{ color: C.muted }}>
                {matrix.cos.reduce((t, co) => t + (matrix.cell.get(`${n}|${co}`)?.length || 0), 0)}개
              </span>
            </summary>
            <div className="px-3 pb-3 space-y-3">
              {matrix.cos.filter((co) => matrix.cell.get(`${n}|${co}`)?.length).map((co) => (
                <div key={co}>
                  <div className="text-sm font-black mb-1" style={{ color: C.primary }}>{co}</div>
                  {(matrix.cell.get(`${n}|${co}`) || []).map((p, i) => (
                    <button key={i} type="button" onClick={() => setSel(p)}
                      className="block w-full text-left min-h-[44px] px-3 py-2 mb-1 rounded-lg border text-[15px] leading-snug cursor-pointer"
                      style={{ borderColor: C.border, color: C.ink }}>
                      <span className="font-bold">{p.product}</span>
                      <span className="block text-sm" style={{ color: C.muted }}>{p.category}</span>
                    </button>
                  ))}
                </div>
              ))}
            </div>
          </details>
        ))}
      </div>

      {/* PC: 보험사 × 고지 유형 표 */}
      <div className="hidden md:block rounded-2xl border bg-white overflow-x-auto" style={{ borderColor: C.border }}>
        <table className="min-w-full text-sm border-collapse">
          <thead>
            <tr style={{ background: C.bg }}>
              <th className="sticky left-0 z-10 px-3 py-3 text-left font-black border-b whitespace-nowrap" style={{ background: C.bg, borderColor: C.border, color: C.ink }}>고지 유형</th>
              {matrix.cos.map((co) => <th key={co} className="px-3 py-3 text-left font-black border-b whitespace-nowrap" style={{ borderColor: C.border, color: C.ink }}>{co}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.notices.map((n) => (
              <tr key={n} className="border-b align-top" style={{ borderColor: C.border }}>
                <td className="sticky left-0 bg-white px-3 py-3 font-bold whitespace-nowrap" style={{ color: C.ink }}>{n}</td>
                {matrix.cos.map((co) => {
                  const list = matrix.cell.get(`${n}|${co}`) || [];
                  return (
                    <td key={co} className="px-2 py-2 min-w-[170px]">
                      {list.length ? list.map((p, i) => (
                        <button key={i} type="button" onClick={() => setSel(p)}
                          className="block w-full text-left min-h-[44px] px-2 py-1.5 mb-1 rounded-lg border text-sm leading-snug cursor-pointer hover:bg-[#E6F7FB]"
                          style={{ borderColor: C.border, color: C.ink }}>
                          <span className="font-bold">{p.product}</span>
                          <span className="block text-[13px]" style={{ color: C.muted }}>{p.category}</span>
                        </button>
                      )) : <span style={{ color: '#c3cedc' }}>·</span>}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-sm" style={{ color: C.muted }}>
        고지 유형은 자료에 적힌 대로 AI가 정리한 것이에요. 판매 전 원문 쪽과 보험사 상품설명서로 꼭 확인해 주세요.
        {data.meta.made ? ` (정리일 ${data.meta.made})` : ''}
      </p>

      {sel && (
        <div className="fixed inset-0 z-50 bg-black/40 flex justify-end" onClick={() => setSel(null)}>
          <div className="w-full md:max-w-xl h-full overflow-y-auto bg-white p-4 md:p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-sm font-bold" style={{ color: C.primary }}>{sel.company} · {sel.category}</div>
                <h3 className="text-xl font-black mt-0.5" style={{ color: C.ink }}>{sel.product}</h3>
              </div>
              <button type="button" onClick={() => setSel(null)} className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border cursor-pointer" style={{ borderColor: C.border }} aria-label="닫기">
                <X className="w-5 h-5" />
              </button>
            </div>
            {sel.notices.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {Array.from(new Set<string>(sel.notices.map(normNotice))).map((n) => <span key={n} className="rounded-full px-3 py-1 text-sm font-bold" style={{ background: C.soft, color: C.ink }}>{n}</span>)}
              </div>
            )}
            {sel.summary && <p className="text-[15px] leading-relaxed" style={{ color: C.ink }}>{sel.summary}</p>}
            <Block title="이번에 바뀐 점" lines={sel.changes} onOpen={(p) => { setSel(null); onOpenPage(p); }} />
            <Block title="가입 조건" lines={sel.join} onOpen={(p) => { setSel(null); onOpenPage(p); }} />
            {sel.coverages.length > 0 && (
              <section>
                <h4 className="text-sm font-black mb-1.5" style={{ color: C.ink }}>주요 보장</h4>
                <table className="w-full text-sm border-collapse">
                  <tbody>
                    {sel.coverages.map((c, i) => (
                      <tr key={i} className="border-b align-top" style={{ borderColor: C.border }}>
                        <td className="py-2 pr-2 font-semibold text-[15px]" style={{ color: C.ink }}>{c.name}</td>
                        <td className="py-2 pr-2 text-[15px] whitespace-nowrap font-bold" style={{ color: C.ink }}>{c.amount || ''}</td>
                        <td className="py-2 text-sm" style={{ color: C.muted }}>{c.note || ''}<Chip p={c.p} onOpen={(p) => { setSel(null); onOpenPage(p); }} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            <Block title="인수·심사 기준" lines={sel.underwriting} onOpen={(p) => { setSel(null); onOpenPage(p); }} />
            <Block title="상담할 때 알아둘 점" lines={sel.points} onOpen={(p) => { setSel(null); onOpenPage(p); }} />
            <p className="text-sm pt-2 border-t" style={{ color: C.muted, borderColor: C.border }}>
              원문 쪽: {sel.pages.map((p) => <Chip key={p} p={p} onOpen={(x) => { setSel(null); onOpenPage(x); }} />)}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
