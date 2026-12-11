import React, { useMemo, useState } from 'react';
import { Building2, Search, Phone, ExternalLink, LogIn, Printer, Copy, Check } from 'lucide-react';
import { INSURERS, Insurer } from './data';

// 보험사 바로가기: 가입설계 전산·홈페이지·대표전화 (로그인 없이 누구나)
// 디자인 지침(앵글): 본문 14px 이상, 누르는 곳 44px 이상, primary #006FB8, ink #0F2A6E, muted #46526C, border #DFE6EF, soft #E6F7FB
const C = { primary: '#006FB8', ink: '#0F2A6E', muted: '#46526C', border: '#DFE6EF', soft: '#E6F7FB' };

const telHref = (n: string) => `tel:${n.replace(/[^0-9]/g, '')}`;
const KIND_LABEL = { 생보: '생명보험', 손보: '손해보험', 공제: '공제·우체국' } as const;

function FaxRow({ it }: { it: Insurer }) {
  const [copied, setCopied] = useState(false);
  if (!it.fax && !it.faxNote) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(it.fax || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* 복사가 막힌 브라우저는 번호를 직접 보고 입력 */
    }
  };
  return (
    <div className="rounded-xl p-3 flex items-start gap-2" style={{ background: '#F8FAFC' }}>
      <Printer className="w-4 h-4 mt-0.5 shrink-0" style={{ color: C.primary }} />
      <div className="flex-1 min-w-0">
        <div className="text-sm" style={{ color: C.muted }}>보험금 청구 팩스</div>
        {it.fax && <div className="text-[15px] font-bold break-keep" style={{ color: C.ink }}>{it.fax}</div>}
        {it.faxNote && <div className="text-sm mt-0.5 break-keep" style={{ color: it.fax ? '#BE123C' : C.ink }}>{it.faxNote}</div>}
      </div>
      {it.fax && (
        <button
          onClick={copy}
          className="shrink-0 min-h-[44px] min-w-[44px] px-2 inline-flex items-center justify-center gap-1 rounded-xl border text-sm font-bold bg-white cursor-pointer"
          style={{ borderColor: C.border, color: C.ink }}
          aria-label="팩스번호 복사"
        >
          {copied ? <Check className="w-4 h-4" style={{ color: C.primary }} /> : <Copy className="w-4 h-4" />}
          {copied ? '복사됨' : '복사'}
        </button>
      )}
    </div>
  );
}

function Card({ it }: { it: Insurer }) {
  return (
    <section className="bg-white rounded-2xl border p-4 flex flex-col gap-3" style={{ borderColor: C.border }}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-black" style={{ color: C.ink }}>{it.name}</h2>
        <span className="text-xs font-bold px-2 py-0.5 rounded-md" style={{ background: C.soft, color: C.primary }}>
          {KIND_LABEL[it.kind]}
        </span>
      </div>

      {(it.design || it.home) && (
        <div className="grid grid-cols-2 gap-2">
          {it.design ? (
            <a
              href={it.design}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl text-sm font-bold text-white"
              style={{ background: C.primary }}
            >
              <LogIn className="w-4 h-4" /> 가입설계 전산
            </a>
          ) : <span />}
          {it.home ? (
            <a
              href={it.home}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl border text-sm font-bold"
              style={{ borderColor: C.border, color: C.ink }}
            >
              <ExternalLink className="w-4 h-4" /> 홈페이지
            </a>
          ) : <span />}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {it.tel && (
          <a href={telHref(it.tel)} className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-sm" style={{ borderColor: C.border, color: C.ink }}>
            <Phone className="w-4 h-4" style={{ color: C.primary }} />
            <span style={{ color: C.muted }}>대표</span> <b>{it.tel}</b>
          </a>
        )}
        {it.support && it.support !== it.tel && (
          <a href={telHref(it.support)} className="min-h-[44px] inline-flex items-center gap-1.5 px-3 rounded-xl border text-sm" style={{ borderColor: C.border, color: C.ink }}>
            <Phone className="w-4 h-4" style={{ color: C.primary }} />
            <span style={{ color: C.muted }}>지원</span> <b>{it.support}</b>
          </a>
        )}
      </div>
      <FaxRow it={it} />
      {it.note && <p className="text-sm" style={{ color: C.muted }}>{it.note}</p>}
    </section>
  );
}

export default function InsurerLinksApp() {
  const [kind, setKind] = useState<'all' | '생보' | '손보' | '공제'>('all');
  const [q, setQ] = useState('');

  const list = useMemo(() => {
    const w = q.trim().replace(/\s+/g, '').toLowerCase();
    return INSURERS.filter((i) => (kind === 'all' || i.kind === kind) && (!w || i.name.replace(/\s+/g, '').toLowerCase().includes(w)));
  }, [kind, q]);

  const life = list.filter((i) => i.kind === '생보');
  const nonLife = list.filter((i) => i.kind === '손보');
  const mutual = list.filter((i) => i.kind === '공제');

  return (
    <div className="max-w-5xl w-full mx-auto space-y-5">
      <div className="border-b pb-4" style={{ borderColor: C.border }}>
        <h1 className="text-xl font-black flex items-center gap-2" style={{ color: C.ink }}>
          <Building2 className="w-6 h-6" style={{ color: C.primary }} />
          보험사 바로가기
        </h1>
        <p className="text-sm mt-1 leading-relaxed" style={{ color: C.muted }}>
          보험사별 가입설계 전산, 홈페이지, 대표전화, 보험금 청구 팩스번호를 모았어요. 가입설계 전산은 설계사 코드로 로그인해야 들어갈 수 있어요.
          휴대폰에서는 전화번호를 누르면 바로 걸려요.
        </p>
      </div>

      <div className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: C.border }}>
        <label className="flex items-center gap-2 min-h-[44px] px-3 rounded-xl border" style={{ borderColor: C.border }}>
          <Search className="w-5 h-5 shrink-0" style={{ color: C.muted }} />
          <input
            className="flex-1 text-base outline-none bg-transparent"
            placeholder="보험사 이름 (예: 삼성, 메리츠, KB)"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </label>
        <div className="flex flex-wrap gap-2">
          {([['all', '전체'], ['생보', '생명보험'], ['손보', '손해보험'], ['공제', '공제·우체국']] as const).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setKind(v)}
              className="min-h-[44px] px-4 rounded-xl text-sm font-bold border cursor-pointer"
              style={kind === v ? { background: C.primary, color: '#fff', borderColor: C.primary } : { color: C.ink, borderColor: C.border }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {list.length === 0 && <p className="text-sm" style={{ color: C.muted }}>찾는 보험사가 없어요.</p>}

      {[['생명보험', life], ['손해보험', nonLife], ['공제·우체국', mutual]].map(([title, items]) =>
        (items as Insurer[]).length ? (
          <div key={title as string} className="space-y-3">
            <h2 className="text-base font-black" style={{ color: C.ink }}>{title as string} <span className="text-sm font-semibold" style={{ color: C.muted }}>{(items as Insurer[]).length}곳</span></h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {(items as Insurer[]).map((it) => <Card key={it.name} it={it} />)}
            </div>
          </div>
        ) : null,
      )}

      <p className="text-sm leading-relaxed" style={{ color: C.muted }}>
        주소·전화·팩스번호는 2026년 12월 기준이에요. 보험사 사정으로 바뀔 수 있으니, 팩스를 보내기 전에 한 번 더 확인하고 연결이 안 되면 대표전화로 문의해 주세요.
      </p>
    </div>
  );
}
