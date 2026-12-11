import React, { useState } from 'react';
import { GoogleUser } from '../types';
import {
  FolderLock,
  Layers,
  FileText,
  Info,
  LogOut,
  Search,
  Filter,
  HelpCircle,
  CheckCircle,
  Database,
  ExternalLink,
  Activity,
  Stethoscope,
  Bookmark,
  X,
  LayoutDashboard,
  Calculator,
  MessageCircleQuestion,
  BookOpenCheck,
  ClipboardList,
  Car,
  FileDown,
  Building2,
} from 'lucide-react';

interface SidebarProps {
  mode: 'demo' | 'drive';
  setMode: (mode: 'demo' | 'drive') => void;
  activeView: 'newsletters' | 'calculator' | 'surgery-chat' | 'ga-strategy' | 'notice-questions' | 'auto-calc' | 'claim-forms' | 'insurer-links';
  setActiveView: (view: 'newsletters' | 'calculator' | 'surgery-chat' | 'ga-strategy' | 'notice-questions' | 'auto-calc' | 'claim-forms' | 'insurer-links') => void;
  googleUser: GoogleUser | null;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  selectedCategory: 'all' | '생명보험' | '손해보험' | '교육자료' | '소식지';
  setSelectedCategory: (cat: 'all' | '생명보험' | '손해보험' | '교육자료' | '소식지') => void;
  selectedInsurer: string;
  setSelectedInsurer: (insurer: string) => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  insurersList: string[];
  hasLifeFolder: boolean;
  hasNonLifeFolder: boolean;
  hasEduFolder: boolean;
  refreshing: boolean;
  onRefresh: () => void;
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({
  mode,
  setMode,
  activeView,
  setActiveView,
  googleUser,
  onGoogleSignIn,
  onGoogleSignOut,
  selectedCategory,
  setSelectedCategory,
  selectedInsurer,
  setSelectedInsurer,
  searchTerm,
  setSearchTerm,
  insurersList,
  hasLifeFolder,
  hasNonLifeFolder,
  hasEduFolder,
  refreshing,
  onRefresh,
  isOpen,
  onClose,
}: SidebarProps) {
  const [showSetupHelp, setShowSetupHelp] = useState(false);
  const [showKcdHelper, setShowKcdHelper] = useState(false);
  const [kcdSearchTerm, setKcdSearchTerm] = useState('');
  const [activeKcdCategory, setActiveKcdCategory] = useState<'all' | 'cancer' | 'brain' | 'heart'>('all');

  const kcdFastData = [
    { code: 'C16', name: '위암 (위의 악성 신생물)', type: 'cancer' },
    { code: 'C34', name: '폐암 (기관지 및 폐)', type: 'cancer' },
    { code: 'C50', name: '유방암', type: 'cancer' },
    { code: 'D01', name: '대장점막내암 (제자리암)', type: 'cancer' },
    { code: 'I63', name: '뇌경색증 (설계다빈도)', type: 'brain' },
    { code: 'I60', name: '지주막하출혈', type: 'brain' },
    { code: 'I61', name: '뇌내출혈', type: 'brain' },
    { code: 'I20', name: '협심증 (보장분석 필수)', type: 'heart' },
    { code: 'I21', name: '급성 심근경색증', type: 'heart' },
    { code: 'I25', name: '만성 허혈성 심장병', type: 'heart' },
  ];

  // KCD-9 공식 포털(kcd9.do)은 완전 클라이언트사이드 검색 방식이라
  // URL 파라미터로 검색어를 자동 채워 넣는 딥링크가 불가능하다.
  // 대신 검색어를 클립보드에 복사해두고 포털을 새 탭으로 열어,
  // 사용자가 포털 검색창에 붙여넣기만 하면 되도록 한 단계를 덜어준다.
  const openKcd9Search = async (term: string) => {
    try {
      await navigator.clipboard.writeText(term);
    } catch {
      // 클립보드 접근이 막힌 환경이면 복사는 건너뛰고 포털만 연다.
    }
    window.open('https://www.koicd.kr/kcd/kcd9.do', '_blank', 'noopener,noreferrer');
  };

  return (
    <>
      {/* Mobile-only backdrop, closes the drawer on tap */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-30 md:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed md:static inset-y-0 left-0 z-40 w-80 max-w-[85vw] bg-slate-50 text-slate-800 border-r border-slate-200/60 flex flex-col h-full overflow-y-auto select-none font-sans transform transition-transform duration-300 ease-in-out md:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
      {/* OnYourLabs Brand Header */}
      <div className="px-5 py-5 border-b border-[#1a4a9e]/20 flex flex-col gap-1.5 bg-[#0d2461]">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-gradient-to-br from-[#0abde3] to-[#0891b2] rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-cyan-900/30">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <div className="flex-1">
            <h1 className="text-sm font-black tracking-tight text-white leading-tight">
              OnYourLabs
            </h1>
            <p className="text-[10px] text-[#0abde3] font-semibold">Insurance PDF Explorer</p>
          </div>
          <button
            onClick={onClose}
            className="md:hidden text-white/60 hover:text-white transition cursor-pointer p-1"
            aria-label="메뉴 닫기"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex items-center justify-between mt-1 text-[9px] font-mono text-white/30">
          <span>Analysis & Future Research</span>
          <span className="text-[#f59e0b]/70">v2.0 포털</span>
        </div>
      </div>

      <div className="p-5 space-y-5 flex-1">
        {/* Primary Navigation: switch between newsletter dashboard and calculator */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/60 shadow-sm space-y-3">
          <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
            📌 메뉴 이동
          </label>
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setActiveView('newsletters')}
              className={`py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'newsletters'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              소식지
            </button>
            <button
              onClick={() => setActiveView('calculator')}
              className={`py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'calculator'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              실손계산기
            </button>
            <button
              onClick={() => setActiveView('surgery-chat')}
              className={`py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'surgery-chat'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <MessageCircleQuestion className="w-3.5 h-3.5" />
              약관챗봇
            </button>
            <button
              onClick={() => setActiveView('ga-strategy')}
              className={`py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'ga-strategy'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <BookOpenCheck className="w-3.5 h-3.5" />
              GA 영업전략
            </button>
            <button
              onClick={() => setActiveView('notice-questions')}
              className={`col-span-2 py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'notice-questions'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              고지질문 비교
            </button>
            <button
              onClick={() => setActiveView('auto-calc')}
              className={`col-span-2 py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'auto-calc'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              자동차사고 자손·자상 계산
            </button>
            <button
              onClick={() => setActiveView('claim-forms')}
              className={`col-span-2 py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'claim-forms'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <FileDown className="w-3.5 h-3.5" />
              보험금 청구서 모음
            </button>
            <button
              onClick={() => setActiveView('insurer-links')}
              className={`col-span-2 py-1.5 text-[11px] font-bold rounded-lg transition px-1.5 text-center cursor-pointer flex items-center justify-center gap-1 ${
                activeView === 'insurer-links'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              보험사 바로가기
            </button>
          </div>
        </div>

        {/* Step 1: Mode Configuration */}
        <div className="bg-white p-4.5 rounded-2xl border border-slate-200/60 shadow-sm space-y-3">
          <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
            ⚙️ 작동 방식 설정
          </label>
          <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-xl">
            <button
              onClick={() => setMode('demo')}
              className={`py-1.5 text-xs font-bold rounded-lg transition px-2 text-center cursor-pointer ${
                mode === 'demo'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              ✨ 데모 모드
            </button>
            <button
              onClick={() => setMode('drive')}
              className={`py-1.5 text-xs font-bold rounded-lg transition px-2 text-center cursor-pointer ${
                mode === 'drive'
                  ? 'bg-white text-[#0891b2] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              📚 이번 달 소식지
            </button>
          </div>
        </div>

        {/* Google Drive Auth Panel */}
        {mode === 'drive' && (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-4.5 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700 block">
                소식지 로그인
              </span>
              <span className={`text-[9px] px-2 py-0.5 rounded-full font-extrabold uppercase transition flex items-center gap-1 ${
                googleUser 
                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' 
                  : 'bg-amber-50 text-amber-600 border border-amber-100'
              }`}>
                {googleUser ? (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    연결됨
                  </>
                ) : (
                  <>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                    로그인 전
                  </>
                )}
              </span>
            </div>

            {googleUser ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2.5 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  <img
                    src={googleUser.picture || "https://lh3.googleusercontent.com/a/default-user=s40"}
                    alt={googleUser.name}
                    className="w-8 h-8 rounded-full border border-slate-200"
                    referrerPolicy="no-referrer"
                  />
                  <div className="overflow-hidden">
                    <p className="text-xs font-bold text-slate-800 truncate">{googleUser.name}</p>
                    <p className="text-[10px] text-slate-400 truncate">{googleUser.email}</p>
                  </div>
                </div>

                <p className="text-[12px] text-slate-500 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                  {hasLifeFolder || hasNonLifeFolder ? '서버에 올라온 이번 달 소식지를 보고 있어요.' : '아직 서버에 올라온 소식지가 없어요.'}
                </p>

                <div className="flex gap-1.5">
                  <button
                    onClick={onRefresh}
                    disabled={refreshing}
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-2 px-3 rounded-xl text-xs font-bold transition cursor-pointer text-center disabled:opacity-50 shadow-sm"
                  >
                    {refreshing ? "불러오는 중..." : "🔄 목록 새로 고침"}
                  </button>
                  <button
                    onClick={onGoogleSignOut}
                    className="bg-slate-50 hover:bg-slate-100 text-slate-600 p-2 rounded-xl border border-slate-200 transition cursor-pointer"
                    title="로그아웃"
                  >
                    <LogOut className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-slate-500 leading-relaxed text-left">
                  승인된 구글 계정으로 로그인하면 이번 달 보험사 소식지 원문과 요약을 볼 수 있어요.
                </p>
                <button
                  onClick={() => onGoogleSignIn()}
                  className="w-full bg-gradient-to-r from-[#0d2461] to-[#0abde3] hover:from-[#0a1e52] hover:to-[#0891b2] text-white py-2.5 px-3 rounded-xl text-xs font-bold items-center justify-center gap-2 flex transition cursor-pointer shadow-md shadow-cyan-200"
                >
                  <svg className="w-4 h-4 text-white" viewBox="0 0 48 48">
                    <path fill="currentColor" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"></path>
                    <path fill="currentColor" opacity="0.9" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"></path>
                    <path fill="currentColor" opacity="0.8" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"></path>
                    <path fill="currentColor" opacity="0.95" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"></path>
                  </svg>
                  <span>구글로 로그인하기</span>
                </button>
              </div>
            )}
          </div>
        )}

        {activeView === 'newsletters' && (
        <>
        {/* Step 2: Main Filters */}
        <div className="bg-white border border-slate-200/60 rounded-2xl p-4.5 space-y-4 shadow-sm">
          <label className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest block">
            🔍 데이터 필터설정
          </label>

          {/* Search Term */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Search className="w-3.5 h-3.5 text-slate-400" />
              소식지 제목 검색
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="예: 삼성생명, 5월..."
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-[#0abde3] focus:bg-white transition"
            />
          </div>

          {/* Category Filter */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-slate-400" />
              분류 그룹 필터
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {([
                { value: 'all', label: '전체', icon: '📁' },
                { value: '생명보험', label: '생명보험', icon: '🧬' },
                { value: '손해보험', label: '손해보험', icon: '🛡️' },
                { value: '교육자료', label: '교육자료', icon: '📚' },
                { value: '소식지', label: '소식지', icon: '📰' },
              ] as const).map(cat => (
                <button
                  key={cat.value}
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`py-1.5 px-2 rounded-xl text-[11px] font-bold text-left transition cursor-pointer border ${
                    selectedCategory === cat.value
                      ? 'bg-[#0d2461] text-white border-[#0d2461] shadow-sm'
                      : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#0abde3] hover:text-[#0891b2]'
                  }`}
                >
                  {cat.icon} {cat.label}
                </button>
              ))}
              {/* 준비중 항목 (교안은 저작권 확인 전까지 닫아 둠) */}
              {[
                { label: '교안', icon: '📖' },
              ].map(item => (
                <button
                  key={item.label}
                  disabled
                  className="py-1.5 px-2 rounded-xl text-[11px] font-bold text-left border bg-slate-50 text-slate-300 border-slate-100 cursor-not-allowed relative overflow-hidden"
                >
                  <span className="opacity-50">{item.icon} {item.label}</span>
                  <span className="absolute top-0.5 right-1 text-[8px] font-black text-amber-500 bg-amber-50 px-1 py-0.5 rounded-full border border-amber-100 leading-none">준비중</span>
                </button>
              ))}
            </div>
          </div>

          {/* Insurer Filter */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-500 flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-slate-400" />
              보장 보험사 지정
            </span>
            <select
              value={selectedInsurer}
              onChange={(e) => setSelectedInsurer(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-xl px-2 py-1.5 text-xs text-slate-800 cursor-pointer focus:outline-none focus:bg-white transition"
            >
              <option value="all">🏢 전체 보험사 대상</option>
              {insurersList.map(inf => (
                <option key={inf} value={inf}>{inf}</option>
              ))}
            </select>
          </div>
        </div>

        {/* KCD-9 질병사인분류 연동 도우미 한국어 위젯 */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 space-y-3 shadow-sm" id="kcd-helper-widget">
          <div className="flex items-center justify-between border-b border-rose-50 pb-2">
            <span className="text-xs font-black text-slate-800 flex items-center gap-1.5">
              <Stethoscope className="w-4 h-4 text-[#0891b2]" />
              🩺 KCD-9 질병코드 연동기
            </span>
            <button
              onClick={() => setShowKcdHelper(!showKcdHelper)}
              className="text-[10px] text-slate-400 font-bold hover:text-slate-700 transition cursor-pointer"
            >
              {showKcdHelper ? "간단히" : "도움말"}
            </button>
          </div>

          <div className="space-y-2.5">
            <p className="text-[11px] text-slate-500 leading-relaxed font-semibold">
              KCD 9차(2026.1.1 시행, 국가 공식 최신 기준) 표준 공식 포털 연계 위젯입니다. 검색어를 입력하면 클립보드에 복사되니, 포털이 열리면 검색창에 붙여넣기(Ctrl+V) 해주세요.
            </p>

            {/* Quick Link Button */}
            <a
              href="https://www.koicd.kr/kcd/kcd9.do"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border border-slate-200 hover:border-slate-300 transition text-[#0891b2] cursor-pointer"
            >
              <span className="text-[11px] font-extrabold text-slate-700 flex items-center gap-1">
                KCD-9차 공식 포털 바로가기
              </span>
              <ExternalLink className="w-3.5 h-3.5 text-[#0891b2]" />
            </a>

            {/* Simulated Search & Outer Portal Action */}
            <div className="space-y-1.5 bg-slate-50/70 p-3 rounded-xl border border-slate-150">
              <span className="text-[10px] font-black text-slate-400 block uppercase tracking-wider">
                🔍 질병코드 / 검색어
              </span>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={kcdSearchTerm}
                  onChange={(e) => setKcdSearchTerm(e.target.value)}
                  placeholder="예: 암, 뇌경색, 협심증..."
                  className="flex-1 bg-white border border-slate-200 rounded-lg px-2.5 py-1 text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
                />
                <button
                  onClick={() => {
                    if (!kcdSearchTerm.trim()) {
                      alert("검색어를 입력해 주세요!");
                      return;
                    }
                    openKcd9Search(kcdSearchTerm.trim());
                  }}
                  className="bg-[#0abde3] hover:bg-[#0891b2] text-white font-extrabold px-3 py-1 rounded-lg text-xs transition cursor-pointer shrink-0"
                >
                  포털 검색
                </button>
              </div>
              <p className="text-[9px] text-slate-400 leading-relaxed">
                * KCD-9 포털은 자동검색 딥링크를 지원하지 않아, 검색어가 클립보드에 복사됩니다. 새 탭이 열리면 검색창에 붙여넣어 주세요.
              </p>
            </div>

            {/* 3대 질병 다빈도 퀵 매칭보드 */}
            <div className="space-y-2 bg-slate-50/50 p-3 rounded-xl border border-slate-150">
              <div className="flex items-center justify-between border-b border-slate-100 pb-1.5">
                <span className="text-[10px] font-black text-slate-500 flex items-center gap-1.5 select-none">
                  <Bookmark className="w-3 h-3 text-[#0891b2]" />
                  3대 질병 다빈도 담보 코드
                </span>
                <span className="text-[9px] text-[#0891b2] font-mono font-bold uppercase font-bold">kcd-9차</span>
              </div>

              {/* Category mini Tabs */}
              <div className="grid grid-cols-4 gap-0.5 bg-slate-100 p-0.5 rounded-lg select-none">
                {(['all', 'cancer', 'brain', 'heart'] as const).map(cat => (
                  <button
                    key={cat}
                    onClick={() => setActiveKcdCategory(cat)}
                    className={`text-[9px] font-black py-0.5 rounded transition cursor-pointer ${
                      activeKcdCategory === cat
                        ? 'bg-[#0abde3] text-white font-bold'
                        : 'text-slate-400 hover:text-slate-700 font-bold'
                    }`}
                  >
                    {cat === 'all' ? '전체' : cat === 'cancer' ? '암' : cat === 'brain' ? '뇌' : '심장'}
                  </button>
                ))}
              </div>

              {/* Filtered Code Items list */}
              <div className="max-h-[140px] overflow-y-auto space-y-1 pr-1 scrollbar-thin">
                {kcdFastData
                  .filter(item => activeKcdCategory === 'all' || item.type === activeKcdCategory)
                  .map((item, id) => (
                    <div
                      key={id}
                      onClick={() => {
                        setKcdSearchTerm(item.code);
                        openKcd9Search(item.code);
                      }}
                      className="flex items-center justify-between p-1.5 bg-white border border-slate-100 rounded-lg hover:border-cyan-200 hover:bg-[#0abde3]/5 transition text-left cursor-pointer group"
                      title="클릭 시 코드가 복사되고 공식 포털이 열립니다 (붙여넣기로 원문 조회)"
                    >
                      <div className="flex items-center gap-1.5 text-left">
                        <span className={`text-[9px] leading-none font-black px-1.5 py-0.5 rounded ${
                          item.type === 'cancer' ? 'bg-orange-50 text-orange-600' :
                          item.type === 'brain' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                        }`}>
                          {item.code}
                        </span>
                        <span className="text-[10px] text-slate-600 font-semibold truncate max-w-[130px]">
                          {item.name}
                        </span>
                      </div>
                      <ExternalLink className="w-2.5 h-2.5 text-slate-300 group-hover:text-[#0891b2] transition" />
                    </div>
                  ))}
              </div>
            </div>

            {/* Extra Help section */}
            {showKcdHelper && (
              <div className="bg-slate-50 border border-slate-150 p-2.5 rounded-xl text-[10px] text-slate-500 leading-relaxed space-y-1.5 font-sans animate-fade-in text-left">
                <p className="font-bold text-[#0891b2] flex items-center gap-1">
                  <span>💡</span> KCD 매칭 가이드:
                </p>
                <p>
                  한국표준질병사인분류(KCD-9, 2026.1.1 시행)는 보험금 청구 및 담보 심사 기준이 되는 핵심 분류체계입니다.
                </p>
                <div className="space-y-0.5 pl-1.5 border-l border-slate-200">
                  <p>• <span className="font-bold text-slate-700">C코드</span>: 일반암, 고액암 등 악성종양</p>
                  <p>• <span className="font-bold text-slate-700">D코드</span>: 유사암, 소액암에 주로 해당하는 경계성/제자리암 및 양성종양</p>
                  <p>• <span className="font-bold text-slate-700">I코드</span>: 뇌혈관 및 심장질환 보장 범위 심사 핵심</p>
                </div>
              </div>
            )}
          </div>
        </div>
        </>
        )}

        {/* Set up help Card inside styling — 소식지를 서버에서 보여 주면서 드라이브 폴더 안내는 숨김 */}
        <div className="hidden bg-[#262730] p-4.5 rounded-2xl shadow-md text-slate-200">
          <button
            onClick={() => setShowSetupHelp(!showSetupHelp)}
            className="w-full flex items-center justify-between text-xs font-bold text-white hover:text-[#0abde3] transition-colors py-1 cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-[#0abde3]" />
              드라이브 폴더 가이드
            </span>
            <span className="text-[9px] font-mono bg-white/10 px-1.5 py-0.5 rounded">{showSetupHelp ? "닫기" : "보기"}</span>
          </button>
          
          {showSetupHelp && (
            <div className="mt-3 text-[11px] text-slate-300 leading-relaxed space-y-2.5 font-sans border-t border-white/10 pt-3">
              <p className="font-bold text-[#0891b2]">📁 내 드라이브 연동 구조:</p>
              <ol className="list-decimal pl-4 space-y-1.5 text-slate-300">
                <li>
                  구글 드라이브에 <strong className="text-white">생명보험</strong>, <strong className="text-white">손해보험</strong>, <strong className="text-white">교육자료</strong> 폴더를 만듭니다.
                </li>
                <li>
                  그 아래에 각 보험사 월간 PDF 안내자료를 업로드합니다.
                </li>
                <li>
                  로그인 완료 즉시 보드와 자동 연동을 지원합니다.
                </li>
              </ol>
              <p className="text-slate-400 text-[10px] italic">
                * 띄어쓰기 없이 폴더명을 지정하십시오.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* OnYourLabs Footer */}
      <div className="p-4 border-t border-[#0d2461]/10 bg-[#0d2461] text-center">
        <p className="text-[10px] text-white/40 font-mono flex items-center justify-center gap-1">
          Made with <span className="text-[#0abde3] animate-pulse">❤</span> OnYourLabs
        </p>
        <p className="text-[9px] text-white/30">
          Analysis & Future Research
        </p>
      </div>
      </aside>
    </>
  );
}
