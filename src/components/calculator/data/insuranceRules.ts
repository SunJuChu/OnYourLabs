import { InsuranceGeneration, HospitalLevel } from '../types';

export interface GenerationInfo {
  id: InsuranceGeneration;
  title: string;
  subtitle: string;
  period: string;
  badge: string;
  description: string;
  coveredRate: string;
  uncoveredRate: string;
  minDeductibleText: string;
  keyFeatures: string[];
  color: string;
}

export const GENERATION_INFOS: Record<InsuranceGeneration, GenerationInfo> = {
  '1gen': {
    id: '1gen',
    title: '1세대 실손보험',
    subtitle: '구(舊)실손 / 표준화 이전',
    period: '~ 2009년 9월 가입',
    badge: '회사·상품별 상이',
    description: '표준약관 이전 상품이라 보험사·상품마다 다릅니다. 계산값은 손해보험사 일반형 예시이며, 증권과 약관 확인이 필요합니다.',
    coveredRate: '100%',
    uncoveredRate: '100%',
    minDeductibleText: '통원 5,000원 ~ 10,000원 (약제 5,000원)',
    keyFeatures: [
      '표준약관 없음: 보장 비율·공제금액은 보험사·상품 약관으로 확인',
      '손해보험사 상품은 입원 자기부담이 없는 경우가 많고, 생명보험사 상품은 80% 보장이 많았음 (예시)',
      '도수치료·주사·MRI도 일반 비급여와 같이 보장'
    ],
    color: 'border-blue-500 bg-blue-50/50 text-blue-900 dark:bg-blue-950/30 dark:text-blue-200'
  },
  '2gen': {
    id: '2gen',
    title: '2세대 실손보험',
    subtitle: '표준화 실손 (선택형/표준형)',
    period: '2009년 10월 ~ 2017년 3월',
    badge: '급여/비급여 80~90% 보장',
    description: '2009.10~2012.12 가입은 입원 자기부담 10%·통원 정액 공제. 2013.1 이후 가입은 표준형(20%)과 선택형(10%)으로 나뉩니다.',
    coveredRate: '80% ~ 90%',
    uncoveredRate: '80% ~ 90%',
    minDeductibleText: '통원 의원 1만 / 병원 1.5만 / 상급 2만 (표준형은 20%와 비교해 큰 금액)',
    keyFeatures: [
      '표준약관(보험업감독업무시행세칙 별표15) 적용으로 보험사 간 보장 구조 통일',
      '2009.10~2012.12 가입: 입원 90% 보상, 통원 정액 공제(의원 1만·병원 1.5만·상급 2만, 약국 8천)',
      '2013.1~2017.3 가입 표준형: 입원 80%, 통원은 정액 공제와 20% 중 큰 금액, 약국은 8천원과 20% 중 큰 금액',
      '2013.1~2017.3 가입 선택형: 입원 90%, 통원·약국은 정액 공제',
      '입원 자기부담이 1년에 200만원을 넘으면 넘는 부분은 보상'
    ],
    color: 'border-indigo-500 bg-indigo-50/50 text-indigo-900 dark:bg-indigo-950/30 dark:text-indigo-200'
  },
  '3gen': {
    id: '3gen',
    title: '3세대 실손보험',
    subtitle: '착한실손',
    period: '2017년 4월 ~ 2021년 6월',
    badge: '3대 특약 30% 분리',
    description: '기본형은 2세대 후기와 같은 표준형(20%)/선택형(10%) 구조이고, 도수치료·비급여 주사·MRI는 특약으로 분리돼 30% 공제합니다.',
    coveredRate: '80% ~ 90%',
    uncoveredRate: '80% ~ 90%',
    minDeductibleText: '기본: 정액 공제(표준형은 20%와 비교) / 특약: 2만원과 30% 중 큰 금액',
    keyFeatures: [
      '3대 비급여(도수치료·체외충격파·증식치료 / 비급여 주사 / MRI·MRA) 특약 분리',
      '특약은 1회당 2만원과 30% 중 큰 금액 공제',
      '연간 한도: 도수치료 등 350만원·50회, 비급여 주사 250만원·50회, MRI 300만원'
    ],
    color: 'border-sky-500 bg-sky-50/50 text-sky-900 dark:bg-sky-950/30 dark:text-sky-200'
  },
  '4gen': {
    id: '4gen',
    title: '4세대 실손보험',
    subtitle: '맞춤형 주계약+특약 (개편 실손)',
    period: '2021년 7월 ~ 5세대 출시 전',
    badge: '급여 20% / 비급여 30%',
    description: '주계약(급여 20%) 및 특약(비급여 30%) 완전 분리. 비급여 이용량에 따라 할인/할증 적용.',
    coveredRate: '80% (본인부담 20%)',
    uncoveredRate: '70% (본인부담 30%)',
    minDeductibleText: '급여: 1만~2만 vs 20% / 비급여: 3만 vs 30%',
    keyFeatures: [
      '급여 20%: 통원은 의원·병원·약국 1만원, 종합병원·상급종합 2만원과 비교해 큰 금액',
      '비급여 30%: 통원은 3만원과 30% 중 큰 금액 (연 100회)',
      '3대 비급여: 1회당 3만원과 30% 중 큰 금액 (도수 등 350만원·50회, 주사 250만원·50회, MRI 300만원)',
      '비급여 지급보험금에 따른 할인/할증제도 (1단계 할인 ~ 5단계 300% 할증)',
      '도수치료 10회마다 증상 개선 확인 시 연간 최대 50회 보장'
    ],
    color: 'border-emerald-500 bg-emerald-50/50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200'
  },
  '5gen': {
    id: '5gen',
    title: '5세대 실손보험',
    subtitle: '최신 개정 실손 (2025년~)',
    period: '2025년 이후 개정 가입자',
    badge: '비급여 차등 강화 (30~50%)',
    description: '과잉 비급여 관리 강화. 급여 20~30%, 비급여 30~50% 차등 공제 (중증 질환 예외).',
    coveredRate: '70% ~ 80%',
    uncoveredRate: '50% ~ 70%',
    minDeductibleText: '급여: 1만~2만 vs 20% / 비급여: 3만~5만 vs 30~50%',
    keyFeatures: [
      '비급여 항목 실질 관리 강화 및 과등 치료 공제율 30~50% 확대',
      '중증 및 희귀난치 질환자는 본인부담 완화 (급여 20% 유지)',
      '의료쇼핑 방지 및 합리적 보험료 유지를 위한 최신 구조',
      '최대 환급률은 치료 항목별 의학적 필요성에 따라 정밀 차등'
    ],
    color: 'border-purple-500 bg-purple-50/50 text-purple-900 dark:bg-purple-950/30 dark:text-purple-200'
  }
};

export const HOSPITAL_LEVEL_INFOS: Record<HospitalLevel, { name: string; subtext: string; minDeductibles: Record<InsuranceGeneration, number> }> = {
  clinic: {
    name: '의원급 (동네병원)',
    subtext: '의원, 치과의원, 한의원, 보건소 등',
    minDeductibles: {
      '1gen': 5000,
      '2gen': 10000,
      '3gen': 10000,
      '4gen': 10000,
      '5gen': 10000,
    }
  },
  hospital: {
    name: '병원 / 종합병원',
    subtext: '일반 병원, 종합병원, 한방병원 등',
    minDeductibles: {
      '1gen': 8000,
      '2gen': 15000,
      '3gen': 15000,
      '4gen': 10000,
      '5gen': 15000,
    }
  },
  tertiary: {
    name: '상급종합병원',
    subtext: '대학병원, 지정 상급종합병원 (47개소)',
    minDeductibles: {
      '1gen': 10000,
      '2gen': 20000,
      '3gen': 20000,
      '4gen': 20000,
      '5gen': 20000,
    }
  }
};

export const FAQS = [
  {
    question: '실손보험 급여와 비급여의 차이는 무엇인가요?',
    answer: '급여는 국민건강보험 혜택이 적용되는 진료 항목이며, 비급여는 건강보험이 적용되지 않아 환자가 전액 부담하는 항목(예: 도수치료, 상급병실료 차액 등)입니다. 실손보험에서는 세대별로 급여와 비급여의 자기부담률이 다르게 차감됩니다.'
  },
  {
    question: '병원급별 최소 공제액이란 무엇인가요?',
    answer: '통원 1회마다 빼는 금액입니다. 2·3세대는 의원 1만원, 병원·종합병원 1.5만원, 상급종합병원 2만원이고, 표준형은 진료비의 20%와 비교해 큰 금액을 뺍니다. 4세대 급여는 종합병원 미만 1만원, 종합병원 이상 2만원입니다.'
  },
  {
    question: '3대 특약(도수치료, 비급여 주사, MRI)은 어떻게 계산되나요?',
    answer: '3세대(2017년 4월~)는 1회당 2만원과 30% 중 큰 금액, 4세대는 3만원과 30% 중 큰 금액을 공제합니다. 연간 한도는 도수치료·체외충격파·증식치료 350만원·50회, 비급여 주사 250만원·50회, MRI 300만원입니다.'
  },
  {
    question: '실손보험 청구 시 어떤 서류가 필요한가요?',
    answer: '기본적으로 진료비 계산서/영수증, 진료비 세부내역서가 필요합니다. 비급여 주사는 보험사 심사에서 인정되지 않는 경우가 많아, 계산 결과는 인정됐을 때를 가정한 금액이며, 입원 시에는 입퇴원확인서(진단명 포함)가 필요합니다.'
  },
  {
    question: '4세대 실손의 비급여 할인·할증 제도가 무엇인가요?',
    answer: '4세대 실손 가입자는 직전 1년간 비급여 지급보험금이 0원이면 보험료가 할인되며, 100만원 이상 청구 시 금액 구간에 따라 비급여 보험료가 100%~300% 할증되는 차등제도가 적용됩니다 (단, 1~2급 중증질환자 제외).'
  }
];
