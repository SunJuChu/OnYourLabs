// 보험사 바로가기 목록 (2026.12.11 기준, 선주님 제공 자료에서 옮김)
// design: 가입설계(설계사 전산) 주소 — 설계사 코드로 로그인해야 들어갈 수 있다.
// home: 보험사 홈페이지, tel: 대표전화, support: 지원전화
// fax: 보험금 청구 팩스, faxNote: 팩스 접수 조건(금액 한도·시간 등). 선주님 제공 표(2026.12) 기준
export interface Insurer {
  kind: '생보' | '손보' | '공제';
  name: string;
  design?: string;
  home?: string;
  tel?: string;
  support?: string;
  note?: string;
  fax?: string;
  faxNote?: string;
}

export const INSURERS: Insurer[] = [
  { kind: '생보', name: '한화생명', design: 'https://hmp.hanwhalife.com/online/ga', home: 'https://www.hanwhalife.com/index.jsp', tel: '1588-6363', support: '1800-6633', faxNote: '콜센터에서 팩스번호를 받아요' },
  { kind: '생보', name: '삼성생명', design: 'https://ga.samsunglife.com', home: 'https://www.samsunglife.com/', tel: '1588-3114', support: '02-1588-3115', faxNote: '콜센터에서 팩스번호를 받아요' },
  { kind: '생보', name: '교보생명', design: 'http://ga.kyobo.com', home: 'https://www.kyobo.com/', tel: '1588-1001', support: '1588-1636', faxNote: '콜센터에서 팩스번호를 받아요' },
  { kind: '생보', name: 'KB라이프', design: 'https://sfa.kblife.co.kr', home: 'https://www.kblife.co.kr/', tel: '1588-3374', support: '1588-3374', fax: '02-390-4629' },
  { kind: '생보', name: '신한라이프', design: 'https://ga.shinhanlife.co.kr:11043/colomga010m.msv', home: 'https://www.shinhanlife.co.kr/hp/cdha0010.do', tel: '1588-5580', support: '1522-2285', faxNote: '콜센터에서 팩스번호를 받아요 · 500만원 이하만 · 번호 받은 날만 사용 · 평일 9~18시' },
  { kind: '생보', name: '동양생명', design: 'https://1004.myangel.co.kr', home: 'https://www.myangel.co.kr/', tel: '1577-1004', support: '080-899-1004', faxNote: '가상팩스로 바뀌어 콜센터에서 팩스번호를 받아요' },
  { kind: '생보', name: '라이나생명', design: 'https://ga.lina.co.kr/html/gap/GA/GAZ910M0.html', home: 'https://www.lina.co.kr/', tel: '1588-0058', fax: '02-6944-1200', faxNote: '300만원 이하만 접수', support: '1588-2442' },
  { kind: '생보', name: '흥국생명', design: 'https://sales.heungkuklife.co.kr', home: 'https://www.heungkukdirect.com/main/0.html', tel: '1588-2288', support: '1877-7006', faxNote: '콜센터에서 팩스번호를 받아요' },
  { kind: '생보', name: 'DB생명', design: 'https://etopia.idblife.com/SSSCO00001M.mvc', home: 'https://www.idblife.com/', tel: '1588-3131', support: '02-6470-7947', fax: '0505-129-4642' },
  { kind: '생보', name: 'NH농협생명', design: 'https://sfa.nhlife.co.kr:8443/', home: 'https://www.nhlife.co.kr/main.nhl', tel: '1544-4000', support: '1544-4422', fax: '02-6971-6040' },
  { kind: '생보', name: '메트라이프생명', design: 'https://metplus.metlife.co.kr/nexacro/AgentPortal/index.jsp', home: 'https://www.metlife.co.kr/', tel: '1588-9600', support: '1588-9609', fax: '02-3469-9428' },
  { kind: '생보', name: 'iM라이프', design: 'https://fgs.imlifeins.co.kr:8443/index.jsp', home: 'https://www.dgbfnlife.com/main.do', tel: '1588-4770', support: '1588-4770', fax: '0505-083-5420', faxNote: '100만원 이하만 접수' },
  { kind: '생보', name: '미래에셋생명', design: 'http://www.loveageplan.com', home: 'https://life.miraeasset.com/', tel: '1588-0220', support: '1588-0220', faxNote: '콜센터에서 팩스번호를 받아요' },
  { kind: '생보', name: 'KDB생명', design: 'https://sfa.kdblife.co.kr', home: 'https://www.kdblife.co.kr/', tel: '1588-4040', fax: '02-2669-6500' },
  { kind: '생보', name: 'ABL생명', design: 'https://ga.abllife.co.kr/ui2/login/login.jsp', home: 'https://www.abllife.co.kr/', tel: '1588-6500', support: '1566-1002', fax: '02-3299-5750 / 02-3299-5544' },
  { kind: '생보', name: '처브라이프생명', design: 'https://esmart.chubblife.co.kr/loginView.do', home: 'https://www.chubblife.co.kr/index.do', tel: '1599-4600', support: '1599-4600', fax: '02-3480-7801 / 0505-181-4861' },
  { kind: '생보', name: '푸본현대생명', design: 'https://ez.fubonhyundai.com/wsOnl/main.jsp', home: 'https://www.fubonhyundai.com/', tel: '1577-3311', fax: '0505-106-0311' },
  { kind: '생보', name: '하나생명', design: 'https://ga.hanalife.co.kr/', home: 'https://hanalife.co.kr/', tel: '1577-1112', fax: '02-3709-8628' },
  { kind: '생보', name: 'IBK연금보험', design: 'https://sf.ibki.co.kr', home: 'https://www.ibki.co.kr/process/HP_MAIN_FRAME', tel: '1577-4117', faxNote: '콜센터에서 팩스번호를 받아요', support: '02-2270-1661' },
  { kind: '생보', name: 'AIA생명', home: 'https://www.aia.co.kr/', tel: '1588-9898', fax: '02-2021-4508 / 02-754-0761' },
  { kind: '생보', name: '(구)푸르덴셜생명', tel: '1588-3374', support: '1588-3374', note: '전산·홈페이지 주소 없음' },
  { kind: '생보', name: '오렌지라이프', tel: '1588-5005', support: '1588-5005', note: '전산·홈페이지 주소 없음', fax: '02-3782-8100', faxNote: '구 ING생명·오렌지라이프' },
  { kind: '손보', name: '한화손보', design: 'https://portal.hwgeneralins.com', home: 'https://www.hwgeneralins.com/', tel: '1566-8000', support: '1670-1882', fax: '0502-779-1004' },
  { kind: '손보', name: 'KB손보', design: 'http://sales.kbinsure.co.kr', home: 'https://www.kbinsure.co.kr/main.ec', tel: '1544-0114', support: '1544-0019', fax: '0505-136-6500 (장기) / 0505-136-6600 (일반)' },
  { kind: '손보', name: '삼성화재', design: 'https://login.samsungfire.com/connect', home: 'https://www.samsungfire.com/', tel: '1588-5114', fax: '0505-162-0872' },
  { kind: '손보', name: 'DB손보', design: 'https://www.mdbins.com', home: 'https://www.idbins.com/FWMAIV0001.do', tel: '1588-0100', support: '1566-0757', fax: '0505-181-4862', faxNote: '평일 8~20시에만 접수' },
  { kind: '손보', name: '현대해상', design: 'https://sp.hi.co.kr/websquare/websquare.html?w2xPath=/common/xml/Login.xml', home: 'https://www.hi.co.kr/', tel: '1588-5656', support: '1577-3223', fax: '0507-774-6060' },
  { kind: '손보', name: '메리츠화재', design: 'http://sales.meritzfire.com', home: 'https://www.meritzfire.com/main.do', tel: '1566-7711', support: '1577-7711', fax: '0505-021-3400 (질병) / 0505-021-3500 (상해)' },
  { kind: '손보', name: '흥국화재', design: 'http://salesup.heungkukfire.co.kr', home: 'https://www.heungkukfire.co.kr/MAW/main1.do', tel: '1688-1688', support: '1688-6997', fax: '0504-800-0700' },
  { kind: '손보', name: '롯데손보', design: 'http://lottero.lotteins.co.kr', home: 'https://www.lotteins.co.kr/index2.jsp', tel: '1588-3344', support: '1600-5182', fax: '0507-333-9999 / 02-2094-5572~6' },
  { kind: '손보', name: 'MG손보', design: 'https://mganet.mggeneralins.com/jsp/loginIndex.jsp', home: 'https://www.mggeneralins.com/HO011010DM.scp', tel: '1588-5959', support: '1577-3777', fax: '0505-088-1646~9' },
  { kind: '손보', name: 'NH농협손보', design: 'https://ss.nhfire.co.kr', home: 'https://www.nhfire.co.kr', tel: '1644-9000', support: '1644-9600', fax: '0505-060-7000' },
  { kind: '손보', name: '라이나손보', design: 'https://ga.linagi.com', home: 'https://www.acedirect.co.kr/servlets/common/commonForward.ace?target=pc/main/main&layout=type1', tel: '1566-5800', fax: '02-6742-3991~2 / 치아보험 02-6913-8482', faxNote: '구 에이스손보(처브)' },
  { kind: '손보', name: 'AIG손보', design: 'https://aigen-ga.aig.co.kr', home: 'https://www.aig.co.kr/wm/dpwmm001.html', tel: '1544-2792', support: '1600-4600', fax: '02-2011-4607' },
  { kind: '손보', name: '하나손보', design: 'https://sfa.saleshana.com/wq/login', home: 'https://www.hanainsure.co.kr', tel: '1566-3000', fax: '0504-3764-0765', support: '1600-4590' },
  { kind: '손보', name: 'AXA손보', tel: '1566-1566', faxNote: '콜센터로 문의해요' },
  { kind: '손보', name: 'BNP파리바카디프손보', home: 'https://www.cardif.co.kr/', tel: '1544-2580', fax: '02-2050-8111' },
  { kind: '손보', name: '캐롯손보', tel: '1566-0300', faxNote: '콜센터로 문의해요' },
  { kind: '공제', name: '한국교직원공제회(The-K)', tel: '1577-3400', fax: '02-3278-9696' },
  { kind: '공제', name: '우체국보험', tel: '1599-0100', faxNote: '가상팩스로 바뀌어 콜센터에서 팩스번호를 받아요' },
];
