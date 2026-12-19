// 청구서 자동 채움 핵심 (브라우저·Node 공용)
// 공통 입력값 + 회사별 칸 지도(resolved.json) + 양식 PDF → 채워진 PDF 바이트
// pdf-lib·fontkit은 밖에서 넣어준다(브라우저: 전역 PDFLib/fontkit, Node: import).
// 고객 정보는 이 함수 안에서만 쓰이고 어디로도 보내지 않는다.

const get = (obj, key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);

export async function fillClaim({ PDFLib, fontkit, formBytes, map, data = {}, fontBytes, debug = false }) {
  const { PDFDocument, PDFOperator, rgb, setCharacterSpacing, setWordSpacing } = PDFLib;
  const pdf = await PDFDocument.load(formBytes);
  pdf.registerFontkit(fontkit);
  const font = await pdf.embedFont(fontBytes, { subset: false });
  const ink = rgb(0.05, 0.15, 0.55);
  // 원본 양식이 남긴 그리기 상태(좌표 변환·글자 간격) 때문에 글자가 밀리지 않게 원본을 q…Q로 감싼다
  for (const page of pdf.getPages()) {
    const pre = pdf.context.register(pdf.context.contentStream([PDFOperator.of('q')]));
    const post = pdf.context.register(pdf.context.contentStream([PDFOperator.of('Q')]));
    page.node.wrapContentStreams(pre, post);
    page.pushOperators(setCharacterSpacing(0), setWordSpacing(0));
  }

  const missing = [];
  for (const f of map.fields) {
    const page = pdf.getPage((f.page || 1) - 1);
    const H = page.getHeight();
    if (debug) {
      const color = f.type === 'check' ? rgb(0.9, 0.3, 0.1) : f.optional ? rgb(0.6, 0.6, 0.6) : rgb(0.1, 0.5, 0.9);
      page.drawRectangle({ x: f.x, y: H - f.y - f.h, width: f.w, height: f.h, borderColor: color, borderWidth: 0.7, color, opacity: 0.12 });
      const label = f.type === 'check' ? (f.when || '') : f.key.split('.').pop();
      page.drawText(label, { x: f.x + (f.type === 'check' ? f.w + 0.5 : 1), y: H - f.y - (f.type === 'check' ? -1 : f.h - 1.5), size: 4, font, color });
      continue;
    }
    let v = get(data, f.key);
    // 수익자가 피보험자 본인이면 '상동'처럼 양식이 요구하는 글자로 대신 쓴다
    if (f.whenSelf && get(data, 'beneficiary.relation') === '본인') v = f.whenSelf;
    if (f.part != null && v != null) v = String(v).split('-')[f.part];          // 010-1234-5678 중 한 토막
    if (f.unlessIn && f.unlessIn.includes(v)) v = undefined;                     // 체크칸으로 대신 표시되는 값
    if (f.type === 'text') {
      if (v == null || v === '') { if (!f.optional) missing.push(f.key); continue; }
      let text = String(v);
      if (f.yy && /^\d{4}$/.test(text)) text = text.slice(2); // 양식에 '20'이 인쇄된 연도 칸
      const W = f.maxW ? (f.w <= 8 || f.wide ? f.maxW : Math.min(f.w, f.maxW)) : f.w;  // 'after' 방식은 w가 자리표시(8)라 maxW를 쓴다
      let size = f.size || Math.min(8.5, f.h * 0.72);
      while (size > 5 && font.widthOfTextAtSize(text, size) > W) size -= 0.25;
      if (f.slots) {   // 네모 칸이 하나씩 그려진 곳: 칸마다 한 글자
        const chars = [...text.replace(/-/g, '')].slice(0, f.slots.length);
        const sz = Math.min(size, Math.min(...f.slots.map(s => s[1])) * 0.8);
        chars.forEach((ch, i) => {
          const [sx, sw] = f.slots[i], tw1 = font.widthOfTextAtSize(ch, sz);
          page.drawText(ch, { x: sx + (sw - tw1) / 2, y: H - (f.y + f.h / 2) - sz * 0.36, size: sz, font, color: ink });
        });
        continue;
      }
      if (f.spread) {  // 한 글자씩 나뉜 칸: 칸마다 가운데 정렬
        const n = f.spread, cw = f.w / n, chars = [...text.replace(/-/g, '')].slice(0, n);
        size = Math.min(size, cw * 1.1);
        chars.forEach((ch, i) => {
          const tw1 = font.widthOfTextAtSize(ch, size);
          page.drawText(ch, { x: f.x + cw * i + (cw - tw1) / 2, y: H - (f.y + f.h / 2) - size * 0.36, size, font, color: ink });
        });
        continue;
      }
      const tw = font.widthOfTextAtSize(text, size);
      const tx = f.align === 'center' ? f.x + (W - tw) / 2 : f.align === 'right' ? f.x + W - tw - 1 : f.x;
      page.drawText(text, { x: tx, y: H - (f.y + f.h / 2) - size * 0.36, size, font, color: ink });
    } else if (f.type === 'check') {
      const on = f.whenEmpty ? (v == null || v === '') : f.whenNotIn ? (v != null && v !== '' && !f.whenNotIn.includes(v)) : Array.isArray(v) ? v.includes(f.when) : v === f.when;
      if (!on) continue;
      const s = Math.min(f.w, f.h);
      const x = f.x + s * 0.08, top = H - f.y - s * 0.12, k = s * 0.9;
      const t = Math.max(0.9, s * 0.13);
      page.drawLine({ start: { x, y: top - k * 0.55 }, end: { x: x + k * 0.33, y: top - k * 0.92 }, thickness: t, color: ink });
      page.drawLine({ start: { x: x + k * 0.33, y: top - k * 0.92 }, end: { x: x + k * 0.98, y: top + k * 0.05 }, thickness: t, color: ink });
    }
  }

  let out = pdf;
  if (Array.isArray(map.outputPages)) {
    out = await PDFDocument.create();
    (await out.copyPages(pdf, map.outputPages.map(n => n - 1))).forEach(p => out.addPage(p));
  }
  return { bytes: await out.save(), pages: out.getPageCount(), srcPages: pdf.getPageCount(), missing: [...new Set(missing)] };
}
