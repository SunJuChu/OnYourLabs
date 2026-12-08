import React, { useMemo, useState } from 'react';
import { Car, AlertCircle, RotateCcw } from 'lucide-react';
import {
  ACCIDENT_TYPES, COVERAGES, PASSENGER_TYPES, LIABILITY1_LIMIT, SOLATIUM, COVER_LIMITS,
  DEFAULT_DAILY_WAGE, calcAuto, AccidentType, Coverage, AutoInput,
} from './logic';

// 디자인 지침(앵글): 본문 14px 이상, 누르는 곳 44px 이상, primary #006FB8, ink #0F2A6E, muted #46526C, border #DFE6EF, soft #E6F7FB
const C = { primary: '#006FB8', ink: '#0F2A6E', muted: '#46526C', border: '#DFE6EF', soft: '#E6F7FB' };

const EXAMPLE: AutoInput = {
  after2023: true, after20260910: false, accidentType: 'car_car', coverage: 'none', grade: 12, passengerRate: 0,
  otherFault: 0.6, medical: 2998640, lostIncomeManual: 1230460, inpatientDays: 0,
  dailyWage: DEFAULT_DAILY_WAGE, otherManual: 40000, outpatientVisits: 0,
};

const fmt = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}원`;

function MoneyInput({ label, value, onChange, hint }: { label: string; value: number; onChange: (v: number) => void; hint?: string }) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold mb-1" style={{ color: C.ink }}>{label}</span>
      <input
        inputMode="numeric"
        className="w-full min-h-[44px] px-3 rounded-lg border text-base text-right bg-[#FFFBEA]"
        style={{ borderColor: C.border }}
        value={value ? value.toLocaleString('ko-KR') : ''}
        placeholder="0"
        onChange={(e) => onChange(Number(e.target.value.replace(/[^0-9]/g, '')) || 0)}
      />
      {hint && <span className="block text-sm mt-1" style={{ color: C.muted }}>{hint}</span>}
    </label>
  );
}

function Select<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void;
}) {
  return (
    <label className="block">
      <span className="block text-sm font-semibold mb-1" style={{ color: C.ink }}>{label}</span>
      <select
        className="w-full min-h-[44px] px-3 rounded-lg border text-base bg-[#FFFBEA]"
        style={{ borderColor: C.border }}
        value={String(value)}
        onChange={(e) => {
          const hit = options.find((o) => String(o.value) === e.target.value);
          if (hit) onChange(hit.value);
        }}
      >
        {options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
      </select>
    </label>
  );
}

function Row({ label, value, strong }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 py-2 border-b text-sm ${strong ? 'font-bold' : ''}`} style={{ borderColor: C.border, color: strong ? C.ink : C.muted }}>
      <span>{label}</span><span className="tabular-nums" style={{ color: C.ink }}>{fmt(value)}</span>
    </div>
  );
}

export default function AutoInsuranceCalcApp() {
  const [inp, setInp] = useState<AutoInput>(EXAMPLE);
  const [showTable, setShowTable] = useState(false);
  const set = <K extends keyof AutoInput>(k: K, v: AutoInput[K]) => setInp((p) => ({ ...p, [k]: v }));
  const r = useMemo(() => calcAuto(inp), [inp]);
  const singleOrPassenger = inp.accidentType === 'own_single' || inp.accidentType === 'passenger';

  return (
    <div className="flex-1 overflow-y-auto p-4 sm:p-6" style={{ color: C.ink }}>
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold flex items-center gap-2"><Car className="w-6 h-6" style={{ color: C.primary }} />자동차사고 자손·자상 청구 계산기</h2>
            <p className="text-sm mt-1" style={{ color: C.muted }}>본인이 다쳤을 때 상대 보험(대인배상), 본인 자손·자상, 본인 부담, 실손 청구 대상을 나눠 봐요. 상담용 추정치예요.</p>
          </div>
          <button onClick={() => setInp(EXAMPLE)} className="min-h-[44px] px-4 rounded-lg border text-sm font-semibold flex items-center gap-2 bg-white" style={{ borderColor: C.border, color: C.muted }}>
            <RotateCcw className="w-4 h-4" />예시 값으로
          </button>
        </div>

        <div className="grid lg:grid-cols-[380px_1fr] gap-4">
          {/* 입력 */}
          <div className="space-y-4">
            <section className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: C.border }}>
              <h3 className="text-base font-bold">사고 정보</h3>
              <div>
                <span className="block text-sm font-semibold mb-1">1. 사고 발생일</span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { a: false, b: false, l: '2022.12.31 이전' },
                    { a: true, b: false, l: '2023.01.01~2026.09.09' },
                    { a: true, b: true, l: '2026.09.10 이후' },
                  ].map((o) => (
                    <button key={o.l} onClick={() => setInp((p) => ({ ...p, after2023: o.a, after20260910: o.b }))}
                      className="min-h-[44px] px-1 rounded-lg border text-sm font-semibold leading-tight"
                      style={inp.after2023 === o.a && !!inp.after20260910 === o.b ? { borderColor: C.primary, background: C.soft, color: C.ink } : { borderColor: C.border, color: C.muted, background: '#fff' }}>
                      {o.l}
                    </button>
                  ))}
                </div>
              </div>
              <Select label="2. 사고 유형" value={inp.accidentType}
                options={ACCIDENT_TYPES.map((a) => ({ value: a.id, label: a.label }))}
                onChange={(v) => set('accidentType', v as AccidentType)} />
              <Select label="3. 본인 자손·자상 가입" value={inp.coverage}
                options={COVERAGES.map((a) => ({ value: a.id, label: a.label }))}
                onChange={(v) => set('coverage', v as Coverage)} />
              <Select label="4. 본인 부상급수" value={inp.grade}
                options={Array.from({ length: 14 }, (_, i) => ({ value: i + 1, label: `${i + 1}급` }))}
                onChange={(v) => set('grade', Number(v))} />
              {inp.accidentType === 'passenger' ? (
                <Select label="5. 동승자 감액 유형 (별표4)" value={inp.passengerRate}
                  options={PASSENGER_TYPES.map((p) => ({ value: p.rate, label: `${p.label} (${Math.round(p.rate * 100)}%)` }))}
                  onChange={(v) => set('passengerRate', Number(v))} />
              ) : !singleOrPassenger && (
                <label className="block">
                  <span className="block text-sm font-semibold mb-1">5. 상대 과실 ({Math.round(inp.otherFault * 100)}%)</span>
                  <input type="range" min={0} max={100} step={5} value={Math.round(inp.otherFault * 100)}
                    onChange={(e) => set('otherFault', Number(e.target.value) / 100)} className="w-full min-h-[44px]" style={{ accentColor: C.primary }} />
                  <span className="block text-sm" style={{ color: C.muted }}>본인 과실 {100 - Math.round(inp.otherFault * 100)}%</span>
                </label>
              )}
            </section>

            <section className="bg-white rounded-2xl border p-4 space-y-3" style={{ borderColor: C.border }}>
              <h3 className="text-base font-bold">손해액</h3>
              <MoneyInput label="치료관계비 (병원비)" value={inp.medical} onChange={(v) => set('medical', v)} />
              <label className="block">
                <span className="block text-sm font-semibold mb-1">입원일수 (넣으면 휴업손해 자동 계산)</span>
                <input inputMode="numeric" className="w-full min-h-[44px] px-3 rounded-lg border text-base text-right bg-[#FFFBEA]" style={{ borderColor: C.border }}
                  value={inp.inpatientDays || ''} placeholder="0"
                  onChange={(e) => set('inpatientDays', Number(e.target.value.replace(/[^0-9]/g, '')) || 0)} />
              </label>
              {inp.inpatientDays > 0 ? (
                <p className="text-sm" style={{ color: C.muted }}>휴업손해 {fmt(r.lostIncome)} = 입원 {inp.inpatientDays}일 × (1일 임금 × 25 ÷ 30 × 85%)</p>
              ) : (
                <MoneyInput label="휴업손해 (직접 입력)" value={inp.lostIncomeManual} onChange={(v) => set('lostIncomeManual', v)}
                  hint="실제 수입 감소를 서류로 증명할 때 그 금액의 85%를 받아요(별표1)." />
              )}
              <MoneyInput label="1일 임금 기준 (휴업 자동 계산용)" value={inp.dailyWage} onChange={(v) => set('dailyWage', v)}
                hint="엑셀 기본값: 2025년 상반기 129,945원" />
              <MoneyInput label="기타손해 (직접 입력)" value={inp.otherManual} onChange={(v) => set('otherManual', v)} />
              <label className="block">
                <span className="block text-sm font-semibold mb-1">통원 횟수 (1회 8,000원 교통비)</span>
                <input inputMode="numeric" className="w-full min-h-[44px] px-3 rounded-lg border text-base text-right bg-[#FFFBEA]" style={{ borderColor: C.border }}
                  value={inp.outpatientVisits || ''} placeholder="0"
                  onChange={(e) => set('outpatientVisits', Number(e.target.value.replace(/[^0-9]/g, '')) || 0)} />
              </label>
              <p className="text-sm" style={{ color: C.muted }}>부상 위자료 {fmt(r.solatium)} ({inp.grade}급 기준, 자동)</p>
            </section>
          </div>

          {/* 결과 */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
              {[
                { l: '상대 보험(대인) 지급', v: r.liabTotal },
                { l: '자손·자상 청구 가능', v: r.coverTotal },
                { l: '본인 부담·미보상', v: r.selfTotal },
                { l: '실손 청구 대상', v: r.silsonTarget },
              ].map((k) => (
                <div key={k.l} className="bg-white rounded-2xl border p-4" style={{ borderColor: C.border }}>
                  <div className="text-sm" style={{ color: C.muted }}>{k.l}</div>
                  <div className="text-xl font-bold mt-1 tabular-nums">{fmt(k.v)}</div>
                </div>
              ))}
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <section className="bg-white rounded-2xl border p-4" style={{ borderColor: C.border }}>
                <h3 className="text-base font-bold mb-1">병원비 {fmt(inp.medical)}</h3>
                <Row label="대인배상Ⅰ" value={r.liab1Medical} />
                <Row label="대인배상Ⅱ" value={r.liab2Medical} />
                <Row label="자손·자상" value={r.coverMedical} />
                <Row label="본인 현금부담" value={r.cashMedical} strong />
              </section>
              <section className="bg-white rounded-2xl border p-4" style={{ borderColor: C.border }}>
                <h3 className="text-base font-bold mb-1">그 외 손해 {fmt(r.otherLoss)}</h3>
                <p className="text-sm mb-1" style={{ color: C.muted }}>위자료 {fmt(r.solatium)} · 휴업 {fmt(r.lostIncome)} · 기타 {fmt(r.other)}</p>
                <Row label="과실비율 적용 계산액" value={r.otherLoss * r.ratio} />
                <Row label="병원비로 상계된 금액" value={r.offset} />
                <Row label="대인배상 실제 지급" value={r.liabOther} />
                <Row label="자손·자상" value={r.coverOther} />
                <Row label="자기과실 미보상" value={r.unpaidOther} strong />
              </section>
            </div>

            <section className="bg-white rounded-2xl border p-4" style={{ borderColor: C.border }}>
              <h3 className="text-base font-bold mb-1">예상 대비 실제 (대인 병원비)</h3>
              <Row label="과실비율만 적용한 예상 대인Ⅰ" value={r.expectedLiab1} />
              <Row label="과실비율만 적용한 예상 대인Ⅱ" value={r.expectedLiab2} />
              <Row label="과실상계 약관 적용 실제" value={r.liabMedical} strong />
              {inp.coverage !== 'none' && <p className="text-sm mt-2" style={{ color: C.muted }}>{inp.grade}급 {COVERAGES.find((c) => c.id === inp.coverage)?.label} 부상 한도: {fmt(r.coverLimit)}</p>}
            </section>

            {r.notes.length > 0 && (
              <section className="rounded-2xl border p-4 space-y-2" style={{ borderColor: '#E11D48', background: '#FFF1F2' }}>
                <h3 className="text-base font-bold flex items-center gap-2" style={{ color: '#BE123C' }}><AlertCircle className="w-5 h-5" />이 계산에서 확인할 점</h3>
                {r.notes.map((n) => <p key={n} className="text-sm" style={{ color: '#881337' }}>· {n}</p>)}
              </section>
            )}

            <section className="bg-white rounded-2xl border p-4 space-y-2 text-sm" style={{ borderColor: C.border, color: C.muted }}>
              <p>· 실손 청구 대상 = 병원비 중 본인이 낸 현금 + 병원비 우선보상으로 기타손해에서 상계된 금액이에요. 실손 표준약관은 자동차보험에서 받은 치료비를 과실상계 후 금액으로 빼요.</p>
              <p>· 상대가 무보험이면 본인의 무보험차상해·자동차상해로 병원비를 먼저 처리하고 상대에게 구상해요.</p>
              <p>· 간병비, 향후치료비, 후유장해, 성형·치아는 계산에 넣지 않았어요. 향후치료비는 2026.9.10 개정으로 1~11급에만 지급돼요.</p>
              <p>· 기준: KB손해보험 개인용자동차보험 약관(2026.12.11) 별표1·3·4·5, 자동차상해 특별약관. 다른 보험사나 옛 계약은 한도가 다를 수 있어요.</p>
              <button onClick={() => setShowTable((v) => !v)} className="min-h-[44px] px-4 rounded-lg border font-semibold bg-white" style={{ borderColor: C.border, color: C.primary }}>
                {showTable ? '급별 한도표 닫기' : '급별 한도표 보기'}
              </button>
              {showTable && (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-right border-collapse">
                    <thead><tr style={{ color: C.ink }}>
                      {['급수', '대인Ⅰ', '부상 위자료', '자손', '자상 3천', '자상 5천', '자상 1억'].map((h) => <th key={h} className="p-2 border-b" style={{ borderColor: C.border }}>{h}</th>)}
                    </tr></thead>
                    <tbody>
                      {LIABILITY1_LIMIT.map((_, i) => (
                        <tr key={i} style={i + 1 === inp.grade ? { background: C.soft } : undefined}>
                          <td className="p-2 border-b" style={{ borderColor: C.border }}>{i + 1}급</td>
                          {[LIABILITY1_LIMIT[i], SOLATIUM[i], COVER_LIMITS.jason[i], COVER_LIMITS.jasang3000[i], COVER_LIMITS.jasang5000[i], COVER_LIMITS.jasang10000[i]].map((v, j) => (
                            <td key={j} className="p-2 border-b tabular-nums" style={{ borderColor: C.border }}>{v.toLocaleString('ko-KR')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="mt-1">단위: 만원</p>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
