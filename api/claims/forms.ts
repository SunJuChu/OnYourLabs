import type { VercelRequest, VercelResponse } from '@vercel/node';

// 보험금 청구서 모음 API (무료 구간: 로그인 없이 누구나)
// - 우분투 실행기(notice-collector/scripts/claim_forms.py)가 보험사 홈페이지에 공개된 청구서를 받아
//   Supabase 보관함 'claim-forms'에 <id>.pdf 로 올리고, 화면용 목록을 public.json 으로 만든다.
// - GET /api/claims/forms           → 목록(public.json)
// - GET /api/claims/forms?f=<id>    → 5분짜리 내려받기 주소로 보낸다(큰 PDF도 Vercel을 거치지 않음)
//   &view=1 이면 브라우저에서 바로 열고, 아니면 '회사_서식이름.pdf'로 저장된다.
// - 목록에 있는 id만 내려준다. 다른 파일(index.json 등)은 내주지 않는다.
// - 다른 api 파일처럼 이 파일 하나로 완결되게 유지한다(lib import 금지).

const BUCKET = process.env.CLAIM_BUCKET || 'claim-forms';
let cache: { at: number; body: string } | null = null;
const CACHE_MS = 10 * 60 * 1000;

function env() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY 환경변수가 없습니다.');
  return { url, key };
}

async function loadList(): Promise<string> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.body;
  const { url, key } = env();
  const r = await fetch(`${url}/storage/v1/object/${BUCKET}/public.json`, {
    headers: { Authorization: `Bearer ${key}`, apikey: key },
  });
  if (!r.ok) throw new Error(`목록 읽기 실패 (${r.status})`);
  const body = await r.text();
  cache = { at: Date.now(), body };
  return body;
}

function safeName(s: string) {
  return s.replace(/[\\/:*?"<>|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET만 지원합니다.' });
  try {
    const list = await loadList();
    const f = String(req.query.f || '');
    if (!f) {
      res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=3600');
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(200).send(list);
    }
    if (!/^[0-9a-f]{16}$/.test(f)) return res.status(400).json({ error: '잘못된 서식 번호예요.' });
    const item = (JSON.parse(list).forms || []).find((x: any) => x.id === f);
    if (!item) return res.status(404).json({ error: '없는 서식이에요.' });

    const { url, key } = env();
    const r = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${f}.pdf`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 300 }),
    });
    if (!r.ok) throw new Error(`내려받기 주소 만들기 실패 (${r.status})`);
    const j: any = await r.json();
    const signed = String(j.signedURL || j.signedUrl || '');
    if (!signed) throw new Error('내려받기 주소가 비어 있어요.');
    const base = signed.startsWith('http') ? signed : `${url}/storage/v1${signed.startsWith('/') ? '' : '/'}${signed}`;
    const view = String(req.query.view || '') === '1';
    const name = `${safeName(item.company)}_${safeName(item.title)}.pdf`;
    const target = view ? base : `${base}${base.includes('?') ? '&' : '?'}download=${encodeURIComponent(name)}`;
    res.setHeader('Cache-Control', 'no-store');
    return res.redirect(302, target);
  } catch (err: any) {
    console.error('청구서 API 오류:', err?.message);
    return res.status(500).json({ error: '청구서를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' });
  }
}
