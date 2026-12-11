// 보험사 바로가기 목록 (2026.12.11 기준, 선주님 제공 자료에서 옮김)
// design: 가입설계(설계사 전산) 주소 — 설계사 코드로 로그인해야 들어갈 수 있다.
// home: 보험사 홈페이지, tel: 대표전화, support: 지원전화
export interface Insurer {
  kind: '생보' | '손보';
  name: string;
  design?: string;
  home?: string;
  tel?: string;
  support?: string;
  note?: string;
}

export const INSURERS: Insurer[] = [
  { kind: '생보', name: '한화생명', design: 'https://hmp.hanwhalife.com/online/ga', home: 'https://www.hanwhalife.com/index.jsp', tel: '1588-6363', support: '1800-6633' },
  { kind: '생보', name: '삼성생명', design: 'https://ga.samsunglife.com', home: 'https://www.samsunglife.com/', tel: '1588-3114', support: '02-1588-3115' },
  { kind: '생보', name: '교보생명', design: 'http://ga.kyobo.com', home: 'https://www.kyobo.com/', tel: '1588-1001', support: '1588-1636' },
  { kind: '생보', name: 'KB라이프', design: 'https://sfa.kblife.co.kr', home: 'https://www.kblife.co.kr/', tel: '1588-3374', support: '1588-3374' },
  { kind: '생보', name: '신한라이프', design: 'https://ga.shinhanlife.co.kr:11043/colomga010m.msv', home: 'https://www.shinhanlife.co.kr/hp/cdha0010.do', tel: '1588-5580', support: '1522-2285' },
  { kind: '생보', name: '동양생명', design: 'https://1004.myangel.co.kr', home: 'https://www.myangel.co.kr/', tel: '1577-1004', support: '080-899-1004' },
  { kind: '생보', name: '라이나생명', design: 'https://ga.lina.co.kr/html/gap/GA/GAZ910M0.html', home: 'https://www.lina.co.kr/', tel: '1588-0058' },
  { kind: '생보', name: '흥국생명', design: 'https://sales.heungkuklife.co.kr', home: 'https://www.heungkukdirect.com/main/0.html', tel: '1588-2288', support: '1877-7006' },
  { kind: '생보', name: 'DB생명', design: 'https://etopia.idblife.com/SSSCO00001M.mvc', home: 'https://www.idblife.com/', tel: '1588-3131', support: '02-6470-7947' },
  { kind: '생보', name: 'NH농협생명', design: 'https://sfa.nhlife.co.kr:8443/', home: 'https://www.nhlife.co.kr/main.nhl', tel: '1544-4000', support: '1544-4422' },
  { kind: '생보', name: '메트라이프생명', design: 'https://metplus.metlife.co.kr/nexacro/AgentPortal/index.jsp', home: 'https://www.metlife.co.kr/', tel: '1588-9600', support: '1588-9609' },
  { kind: '생보', name: 'iM라이프', design: 'https://fgs.imlifeins.co.kr:8443/index.jsp', home: 'https://www.dgbfnlife.com/main.do', tel: '1588-4770', support: '1588-4770' },
  { kind: '생보', name: '미래에셋생명', design: 'http://www.loveageplan.com', home: 'https://life.miraeasset.com/', tel: '1588-0220', support: '1588-0220' },
  { kind: '생보', name: 'KDB생명', design: 'https://sfa.kdblife.co.kr', home: 'https://www.kdblife.co.kr/', tel: '1588-4040' },
  { kind: '생보', name: 'ABL생명', design: 'https://ga.abllife.co.kr/ui2/login/login.jsp', home: 'https://www.abllife.co.kr/', tel: '1588-6500', support: '1566-1002' },
  { kind: '생보', name: '처브라이프생명', design: 'https://esmart.chubblife.co.kr/loginView.do', home: 'https://www.chubblife.co.kr/index.do', tel: '1599-4600', support: '1599-4600' },
  { kind: '생보', name: '푸본현대생명', design: 'https://ez.fubonhyundai.com/wsOnl/main.jsp', home: 'https://www.fubonhyundai.com/', tel: '1577-3311' },
  { kind: '생보', name: '하나생명', design: 'https://ga.hanalife.co.kr/', home: 'https://hanalife.co.kr/', tel: '1577-1112' },
  { kind: '생보', name: 'IBK연금보험', design: 'https://sf.ibki.co.kr', home: 'https://www.ibki.co.kr/process/HP_MAIN_FRAME', tel: '1577-4117' },
  { kind: '생보', name: '(구)푸르덴셜생명', tel: '1588-3374', support: '1588-3374', note: '전산·홈페이지 주소 없음' },
  { kind: '생보', name: '오렌지라이프', tel: '1588-5005', support: '1588-5005', note: '전산·홈페이지 주소 없음' },
  { kind: '손보', name: '한화손보', design: 'https://portal.hwgeneralins.com', home: 'https://www.hwgeneralins.com/', tel: '1566-8000', support: '1670-1882' },
  { kind: '손보', name: 'KB손보', design: 'http://sales.kbinsure.co.kr', home: 'https://www.kbinsure.co.kr/main.ec', tel: '1544-0114', support: '1544-0019' },
  { kind: '손보', name: '삼성화재', design: 'https://login.samsungfire.com/connect', home: 'https://www.samsungfire.com/', tel: '1588-5114' },
  { kind: '손보', name: 'DB손보', design: 'https://www.mdbins.com', home: 'https://www.idbins.com/FWMAIV0001.do', tel: '1588-0100', support: '1566-0757' },
  { kind: '손보', name: '현대해상', design: 'https://sp.hi.co.kr/websquare/websquare.html?w2xPath=/common/xml/Login.xml', home: 'https://www.hi.co.kr/', tel: '1588-5656', support: '1577-3223' },
  { kind: '손보', name: '메리츠화재', design: 'http://sales.meritzfire.com', home: 'https://www.meritzfire.com/main.do', tel: '1566-7711', support: '1577-7711' },
  { kind: '손보', name: '흥국화재', design: 'http://salesup.heungkukfire.co.kr', home: 'https://www.heungkukfire.co.kr/MAW/main1.do', tel: '1688-1688', support: '1688-6997' },
  { kind: '손보', name: '롯데손보', design: 'http://lottero.lotteins.co.kr', home: 'https://www.lotteins.co.kr/index2.jsp', tel: '1588-3344', support: '1600-5182' },
  { kind: '손보', name: 'MG손보', design: 'https://mganet.mggeneralins.com/jsp/loginIndex.jsp', home: 'https://www.mggeneralins.com/HO011010DM.scp', tel: '1588-5959', support: '1577-3777' },
  { kind: '손보', name: 'NH농협손보', design: 'https://ss.nhfire.co.kr', home: 'https://www.nhfire.co.kr', tel: '1644-9000', support: '1644-9600' },
  { kind: '손보', name: '라이나손보', design: 'https://ga.linagi.com', home: 'https://www.acedirect.co.kr/servlets/common/commonForward.ace?target=pc/main/main&layout=type1', tel: '1566-5800' },
  { kind: '손보', name: 'AIG손보', design: 'https://aigen-ga.aig.co.kr', home: 'https://www.aig.co.kr/wm/dpwmm001.html', tel: '1544-2792', support: '1600-4600' },
  { kind: '손보', name: '하나손보', design: 'https://sfa.saleshana.com/wq/login', home: 'https://www.hanainsure.co.kr', tel: '1566-3000' },
];
