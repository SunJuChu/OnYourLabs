import React, { useEffect, useMemo, useState } from 'react';
import { FileDown, Search, ExternalLink, AlertCircle, Loader2 } from 'lucide-react';

// 보험금 청구서 모음 (무료 구간: 로그인 없이 누구나 내려받기)
// 디자인 지침(앵글): 본문 14px 이상, 누르는 곳 44px 이상, primary #006FB8, ink #0F2A6E, muted #46526C, border #DFE6EF, soft #E6F7FB
const C = { primary: '#006FB8', ink: '#0F2A6E', muted: '#46526C', border: '#DFE6EF', soft: '#E6F7FB' };

interface Form {
  id: string;
  company: string;
  kind: string; // 생보 | 손보
  type: string; // 청구서 | 작성예시 | 부속서류
  title: string;
  site: string;
  bytes: number;
  got: string;
}

const TYPE_ORDER: Record<string, number> = { 청구서: 0, 작성예시: 1, 부속서류: 2 };
const TYPE_STYLE: Record<string, { bg: string; fg: string }> = {
  청구서: { bg: '#E6F7FB', fg: '#006FB8' },
  작성예시: { bg: '#FFF7E6', fg: '#9A5B00' },
  부속서류: { bg: '#F1F4F8', fg: '#46526C' },
};

const size = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)}MB` : `${Math.max(1, Math.round(b / 1024))}KB`);

function shownTitle(f: Form) {
  return f.type === '작성예시' && !/예시/.test(f.title) ? `${f.title.replace(/\s*\(\d+\)$/, '')} 작성예시` : f.title;
}

export default function ClaimFormsApp() {
  const [forms, setForms] = useState<Form[]>([]);
  const [updated, setUpdated] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [kind, setKind] = useState<'all' | '생보' | '손보'>('all');
  const [onlyClaim, setOnlyClaim] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    fetch('/api/claims/forms')
      .then(async (r) => {
        if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `HTTP ${r.status}`);
        return r.json();
      })
      .then((d) => {
        setForms(d.forms || []);
        setUpdated(d.updated || '');
      })
      .catch((e) => setError(e.message || '목록을 불러오지 못했어요.'))
      .finally(() => setLoading(false));
  }, []);

  const groups = useMemo(() => {
    const word = q.trim().replace(/\s+/g, '');
    const list = forms.filter(
      (f) =>
        (kind === 'all' || f.kind === kind) &&
        (!onlyClaim || f.type === '청구서') &&
        (!word || `${f.company}${f.title}${f.type}`.replace(/\s+/g, '').includes(word)),
    );
    const by = new Map<string, Form[]>();
    for (const f of list) {
      if (!by.has(f.company)) by.set(f.company, []);
      by.get(f.company)!.push(f);
    }
    return [...by.entries()]
      .map(([company, items]) => ({
        company,
        kind: items[0].kind,
        site: items[0].site,
        items: items.sort((a, b) => (TYPE_ORDER[a.type] ?? 9) - (TYPE_ORDER[b.type] ?? 9)),
      }))
      .sort((a, b) => (a.kind === b.kind ? a.company.localeCompare(b.company, 'ko') : a.kind === '생보' ? -1 : 1));
  }, [forms, kind, onlyClaim, q]);

  const companies = new Set(forms.map((f) => f.company)).size;

  return (
    <div className="max-w-5xl w-full mx-auto space-y-5">
      <div className="border-b pb-4" style={{ borderColor: C.border }}>
        <h1 className="text-xl font-black flex items-center gap-2" style={{ color: C.ink }}>
          <FileDown className="w-6 h-6" style={{ color: C.primary }} />
          보험금 청구서 모음
        </h1>
        <p className="text-sm mt-1 leading-relaxed" style={{ color: C.muted }}>
          보험사 홈페이지에 공개된 청구서 양식을 한곳에 모았어요. 로그인 없이 바로 받을 수 있어요.
          {companies > 0 && ` 지금 ${companies}개 회사, ${forms.length}개 서식이 있어요.`}
        </p>
      </div>

      <div className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: C.border }}>
        <label className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border" style={{ borderColor: C.border }}>
          <Search className="w-5 h-5 shrink-0" style={{ color: C.muted }} />
          <input
            className="flex-1 text-base outline-none bg-transparent"
            placeholder="회사나 서식 이름 (예: 삼성, 치과, 큰글씨)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['all', '전체'],
              ['생보', '생명보험'],
              ['손보', '손해보험'],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setKind(v)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-bold border cursor-pointer"
              style={kind === v ? { background: C.primary, color: '#fff', borderColor: C.primary } : { color: C.ink, borderColor: C.border }}
            >
              {label}
            </button>
          ))}
          <button
            onClick={() => setOnlyClaim(!onlyClaim)}
            className="min-h-[44px] px-4 rounded-xl text-sm font-bold border cursor-pointer"
            style={onlyClaim ? { background: C.soft, color: C.primary, borderColor: C.primary } : { color: C.ink, borderColor: C.border }}
          >
            {onlyClaim ? '✓ ' : ''}청구서만 보기
          </button>
        </div>
      </div>

      {loading && (
        <div className="flex items-center gap-2 text-sm" style={{ color: C.muted }}>
          <Loader2 className="w-5 h-5 animate-spin" /> 목록을 불러오는 중이에요…
        </div>
      )}
      {error && (
        <div className="flex gap-2 rounded-xl border p-4 text-sm" style={{ borderColor: '#FECDD3', background: '#FFF1F2', color: '#881337' }}>
          <AlertCircle className="w-5 h-5 shrink-0" /> {error}
        </div>
      )}
      {!loading && !error && groups.length === 0 && (
        <p className="text-sm" style={{ color: C.muted }}>찾는 서식이 없어요. 다른 이름으로 검색해 보세요.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {groups.map((g) => (
          <section key={g.company} className="bg-white rounded-2xl border overflow-hidden" style={{ borderColor: C.border }}>
            <header className="flex items-center justify-between gap-2 px-4 py-3 border-b" style={{ borderColor: C.border, background: '#F8FAFC' }}>
              <div className="min-w-0">
                <h2 className="text-base font-black truncate" style={{ color: C.ink }}>{g.company}</h2>
                <span className="text-sm" style={{ color: C.muted }}>{g.kind === '생보' ? '생명보험' : '손해보험'} · {g.items.length}개</span>
              </div>
              <a
                href={g.site}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 inline-flex items-center gap-1 min-h-[44px] px-2 text-sm font-semibold"
                style={{ color: C.primary }}
              >
                홈페이지 <ExternalLink className="w-4 h-4" />
              </a>
            </header>
            <ul className="divide-y" style={{ borderColor: C.border }}>
              {g.items.map((f) => {
                const t = TYPE_STYLE[f.type] || TYPE_STYLE['부속서류'];
                return (
                  <li key={f.id} className="px-4 py-3 flex items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{ background: t.bg, color: t.fg }}>{f.type}</span>
                        <span className="text-sm" style={{ color: C.muted }}>{size(f.bytes)}</span>
                      </div>
                      <p className="text-[15px] font-semibold mt-1 break-keep" style={{ color: C.ink }}>{shownTitle(f)}</p>
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <a
                        href={`/api/claims/forms?f=${f.id}&view=1`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center rounded-xl border text-sm font-bold"
                        style={{ borderColor: C.border, color: C.ink }}
                      >
                        보기
                      </a>
                      <a
                        href={`/api/claims/forms?f=${f.id}`}
                        className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center gap-1 rounded-xl text-sm font-bold text-white"
                        style={{ background: C.primary }}
                      >
                        <FileDown className="w-4 h-4" /> 받기
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <p className="text-sm leading-relaxed" style={{ color: C.muted }}>
        각 보험사 홈페이지에 공개된 양식을 그대로 옮겨 둔 것이에요{updated && ` (마지막 확인 ${updated})`}. 보험사가 양식을 바꿨을 수 있으니
        제출 전에 해당 보험사 홈페이지나 담당 설계사에게 최신 양식인지 확인해 주세요.
      </p>
    </div>
  );
}
