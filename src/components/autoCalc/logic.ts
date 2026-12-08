// 자동차사고 본인 부상 시 청구 가능 금액 계산
// 근거: KB손해보험 개인용자동차보험 약관(2026.12.11 판)
//  - 별표1 대인배상 지급기준(부상 위자료, 휴업손해 85%, 통원 교통비)
//  - 별표3 과실상계(치료관계비 우선보상, 12~14급 차량운전자 예외), 별표4 동승자 감액
//  - 보통약관 자기신체사고 제15·16조, 별표5 / 자동차상해 특별약관 급별 한도
// 엑셀 원본: 자손자상_청구가능금액_계산기_V250127.xlsx (오류 수정 반영)

export type AccidentType =
  | 'car_car'        // 차 대 차 (본인 자동차 운전)
  | 'other_moto'     // 본인 자동차, 상대 이륜자동차
  | 'me_moto'        // 본인이 이륜자동차 운전
  | 'pedestrian'     // 본인이 보행자
  | 'passenger'      // 남의 차 동승 중 단독사고
  | 'own_single';    // 본인 차 단독사고

export type Coverage = 'none' | 'jason' | 'jasang3000' | 'jasang5000' | 'jasang10000';

export const ACCIDENT_TYPES: { id: AccidentType; label: string }[] = [
  { id: 'car_car', label: '차 대 차 (본인 자동차 운전)' },
  { id: 'other_moto', label: '본인 자동차 vs 상대 이륜차' },
  { id: 'me_moto', label: '본인이 이륜차 운전' },
  { id: 'pedestrian', label: '본인이 보행자' },
  { id: 'passenger', label: '남의 차 동승 중 단독사고' },
  { id: 'own_single', label: '본인 차 단독사고' },
];

export const COVERAGES: { id: Coverage; label: string }[] = [
  { id: 'none', label: '가입 안 함 (의무보험만)' },
  { id: 'jason', label: '자기신체사고 (자손)' },
  { id: 'jasang3000', label: '자동차상해 3천만원' },
  { id: 'jasang5000', label: '자동차상해 5천만원' },
  { id: 'jasang10000', label: '자동차상해 1억원' },
];

export const PASSENGER_TYPES: { label: string; rate: number }[] = [
  { label: '해당 없음', rate: 0 },
  { label: '동승자의 강요·무단 동승', rate: 1 },
  { label: '음주·무면허·약물운전 또는 조치의무 위반 운전자 차량 동승', rate: 0.4 },
  { label: '동승자의 요청 동승', rate: 0.3 },
  { label: '상호 의논·합의 동승', rate: 0.2 },
  { label: '운전자의 권유 동승', rate: 0.1 },
  { label: '운전자의 강요 동승', rate: 0 },
];

// 단위: 만원, 인덱스 0 = 1급
export const LIABILITY1_LIMIT = [3000, 1500, 1200, 1000, 900, 700, 500, 300, 240, 200, 160, 120, 80, 50];
export const SOLATIUM = [200, 176, 152, 128, 75, 50, 40, 30, 25, 20, 20, 15, 15, 15];
export const COVER_LIMITS: Record<Exclude<Coverage, 'none'>, number[]> = {
  jason: [1500, 800, 750, 700, 500, 400, 250, 180, 140, 120, 120, 120, 80, 50],
  jasang3000: [3000, 1600, 1500, 1400, 1000, 800, 500, 360, 280, 240, 200, 180, 130, 80],
  jasang5000: [5000, 2700, 2500, 2300, 1650, 1300, 800, 600, 450, 400, 300, 200, 150, 100],
  jasang10000: [10000, 5400, 5000, 4600, 3300, 2600, 1600, 1200, 900, 800, 600, 400, 300, 120],
};

export const DEFAULT_DAILY_WAGE = 129945; // 엑셀 기본값: 2025년 상반기 도시 일용근로자 1일 임금
export const OUTPATIENT_TRANSPORT = 8000;

export interface AutoInput {
  after2023: boolean;          // 사고일 2023.1.1 이후
  after20260910?: boolean;     // 사고일 2026.9.10 이후 (경상환자 8주 검토 절차)
  accidentType: AccidentType;
  coverage: Coverage;
  grade: number;               // 1~14
  passengerRate: number;       // 동승자 감액비율 (passenger일 때)
  otherFault: number;          // 상대 과실 0~1
  medical: number;             // 치료관계비(병원비)
  lostIncomeManual: number;    // 휴업손해 직접 입력
  inpatientDays: number;       // 입원일수 (0보다 크면 휴업손해 자동 계산)
  dailyWage: number;
  otherManual: number;         // 기타손해 직접 입력
  outpatientVisits: number;
}

export interface AutoResult {
  solatium: number; lostIncome: number; other: number;
  totalLoss: number; otherLoss: number;
  ratio: number;               // 상대(배상의무자) 책임 비율
  liab1Medical: number; liab2Medical: number; liabMedical: number;
  liabOther: number; liabTotal: number;
  expectedLiab1: number; expectedLiab2: number; // 과실비율만 적용한 예상 병원비
  offset: number;              // 병원비 우선보상으로 기타손해에서 상계된 금액
  coverMedical: number; coverOther: number; coverTotal: number; coverLimit: number;
  cashMedical: number; unpaidOther: number; selfTotal: number;
  silsonTarget: number;
  minorRule: boolean;
  notes: string[];
}

const won = (n: number) => Math.round(n);

export function calcAuto(i: AutoInput): AutoResult {
  const g = Math.min(14, Math.max(1, Math.round(i.grade))) - 1;
  const notes: string[] = [];
  const medical = Math.max(0, i.medical);
  const dailyLost = (i.dailyWage * 25 / 30) * 0.85;
  const lostIncome = i.inpatientDays > 0 ? won(dailyLost * i.inpatientDays) : Math.max(0, i.lostIncomeManual);
  const other = Math.max(0, i.otherManual) + Math.max(0, i.outpatientVisits) * OUTPATIENT_TRANSPORT;
  const solatium = SOLATIUM[g] * 10000;
  const otherLoss = solatium + lostIncome + other;
  const totalLoss = medical + otherLoss;

  // 상대측(배상의무자) 책임 비율
  let ratio = Math.min(1, Math.max(0, i.otherFault));
  if (i.accidentType === 'passenger') ratio = 1 - i.passengerRate;
  if (i.accidentType === 'own_single') ratio = 0;

  const L1 = LIABILITY1_LIMIT[g] * 10000;
  // 12~14급 '차량운전자'(이륜자동차 제외) 예외: 2023.1.1 이후 사고
  const minorRule = i.after2023 && g >= 11 && (i.accidentType === 'car_car' || i.accidentType === 'other_moto');

  let liab1Medical = 0, liab2Medical = 0;
  if (ratio > 0) {
    liab1Medical = Math.min(medical, L1);
    const rest = medical - liab1Medical;
    liab2Medical = minorRule ? rest * ratio : rest; // 중상·2022년 이전: 치료관계비 우선보상
    if (i.accidentType === 'passenger') {
      // 엑셀과 같이 동승자 감액을 병원비 전체에 적용 (약관상 적용 범위는 확인 필요)
      liab1Medical *= ratio; liab2Medical *= ratio;
      notes.push('동승자 감액을 병원비 전체에 적용했어요. 대인배상Ⅰ까지 감액되는지는 약관과 보상 담당자 확인이 필요해요.');
    }
  }
  liab1Medical = won(liab1Medical); liab2Medical = won(liab2Medical);
  const liabMedical = liab1Medical + liab2Medical;
  const liabByFault = totalLoss * ratio;
  const liabOther = won(Math.max(0, liabByFault - liabMedical));
  const liabTotal = liabMedical + liabOther;
  const expectedLiab1 = won(ratio > 0 ? Math.min(medical * ratio, L1) : 0);
  const expectedLiab2 = won(Math.max(0, medical * ratio - expectedLiab1));
  const offset = won(Math.min(Math.max(0, liabMedical - medical * ratio), otherLoss * ratio));

  // 자기신체사고 / 자동차상해
  let coverMedical = 0, coverOther = 0, coverLimit = 0;
  if (i.coverage !== 'none') {
    coverLimit = COVER_LIMITS[i.coverage][g] * 10000;
    const restMedical = Math.max(0, medical - liabMedical);
    const restOther = Math.max(0, otherLoss - liabOther);
    const isJason = i.coverage === 'jason';
    if (i.accidentType === 'passenger') {
      notes.push('남의 차 동승 중 사고는 엑셀과 같이 본인 자손·자상을 0원으로 두었어요. 실제 보상 여부는 가입 약관 확인이 필요해요.');
    } else {
      coverMedical = Math.min(coverLimit, restMedical);
      const noDeduction = liabTotal === 0; // 공제액이 없는 경우(단독사고, 상대 과실 0%)
      const otherAllowed = !(isJason && noDeduction) && i.accidentType !== 'pedestrian';
      if (isJason && noDeduction) notes.push('자기신체사고는 대인배상으로 받을 금액이 없으면 실제 치료비만 지급해요(보통약관 제16조 4호).');
      if (i.accidentType === 'pedestrian') notes.push('보행자 사고는 엑셀과 같이 자손·자상의 위자료·휴업손해를 넣지 않았어요. 본인 차를 운행하지 않은 사고라 보상 대상인지 약관 확인이 필요해요.');
      if (otherAllowed) coverOther = Math.min(coverLimit - coverMedical, restOther);
    }
  }
  coverMedical = won(coverMedical); coverOther = won(coverOther);
  const coverTotal = coverMedical + coverOther;

  const cashMedical = won(Math.max(0, medical - liabMedical - coverMedical));
  const unpaidOther = won(Math.max(0, otherLoss - liabOther - coverOther));
  const selfTotal = cashMedical + unpaidOther;
  // 실손 청구 대상: 실제 본인이 낸 병원비 + 병원비 우선보상으로 기타손해에서 상계된 금액
  // (실손 표준약관: 자동차보험 보상 치료관계비는 과실상계 후 금액 기준으로 제외)
  const silsonTarget = won(cashMedical + offset);

  if (minorRule) notes.push('12~14급 경상: 대인배상Ⅰ 한도를 넘는 병원비 중 본인 과실만큼은 상대 보험에서 받지 못해요(별표3, 2023.1.1 이후 사고).');
  if (g >= 11) {
    if (i.after2023 && i.after20260910) {
      notes.push('12~14급 경상: 8주를 넘겨 치료하려면 사고일부터 7주 안에 서류를 내고 자동차손해배상진흥원 검토를 받아야 해요. 검토에서 정한 기간의 실제 치료비만 보상해요(별표1, 2026.9.10 이후 사고).');
    } else {
      notes.push('12~14급 경상: 4주가 지나면 진단서에 적힌 치료기간 안의 실제 치료비를 보상해요(별표1).');
    }
    notes.push('향후치료비는 1~11급에만 지급하고 12~14급은 지급하지 않아요. 이 기준은 2026.9.10 이후 개정 약관으로 맺고 2026.10.25 이후 보험기간이 시작된 계약부터 적용돼요.');
  }
  if (i.after2023 === false) notes.push('2022.12.31 이전 사고는 경상 예외 없이 병원비를 우선 보상해요. 자손·자상 한도는 지금 약관 기준이라 옛 계약과 다를 수 있어요.');
  if (i.coverage.startsWith('jasang') && i.accidentType === 'own_single') notes.push('자동차상해는 단독사고여도 위자료·휴업손해까지 급별 한도 안에서 지급해요.');

  return {
    solatium, lostIncome, other, totalLoss, otherLoss, ratio,
    liab1Medical, liab2Medical, liabMedical, liabOther, liabTotal,
    expectedLiab1, expectedLiab2, offset,
    coverMedical, coverOther, coverTotal, coverLimit,
    cashMedical, unpaidOther, selfTotal, silsonTarget, minorRule, notes,
  };
}
