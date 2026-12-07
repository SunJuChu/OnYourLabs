import type { VercelRequest, VercelResponse } from '@vercel/node';

// 소식지 원문 PDF 열기: 로그인 확인 → 비공개 버킷의 PDF에 1시간짜리 서명 주소를 만들어 그쪽으로 보낸다.
// iframe이 헤더를 못 보내므로 토큰은 주소의 token 값으로 받는다(기존 /api/proxy/pdf 와 같은 방식).
// 이 파일 하나로 완결되게 유지한다(lib import 금지).

const BUCKET = process.env.NEWSLETTER_BUCKET || 'newsletters';

function sb() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/(rest|storage|auth)\/v1.*$/, '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || '';
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY 환경변수가 없습니다.');
  const headers: Record<string, string> = { apikey: key };
  if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;
  return { url, headers };
}

async function verifyGoogleToken(token: string): Promise<boolean> {
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`);
  if (!r.ok) return false;
  const info: any = await r.json();
  const clientId = process.env.VITE_GOOGLE_CLIENT_ID || '';
  if (!clientId || (info.aud !== clientId && info.azp !== clientId)) return false;
  if (!info.email || String(info.email_verified) !== 'true') return false;
  const allow = (process.env.GA_ALLOWED_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  return !allow.length || allow.includes(String(info.email).toLowerCase());
}

function page(res: VercelResponse, status: number, msg: string) {
  res.status(status).setHeader('Content-Type', 'text/html; charset=utf-8');
  return res.send(`<!doctype html><meta charset="utf-8"><body style="font:16px/1.6 sans-serif;color:#1A2540;padding:24px">${msg}</body>`);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  const id = String(req.query.id || '');
  const token = String(req.query.token || '');
  if (!id || !token) return page(res, 400, '열 소식지를 찾지 못했어요. 목록에서 다시 골라 주세요.');
  try {
    if (!(await verifyGoogleToken(token))) return page(res, 401, '로그인이 만료되었어요. 다시 로그인한 뒤 열어 주세요.');
    const { url, headers } = sb();
    const ir = await fetch(`${url}/storage/v1/object/${BUCKET}/index.json`, { headers });
    if (!ir.ok) return page(res, 404, '소식지 목록이 아직 없어요.');
    const index: any = await ir.json();
    const f = (index.files || []).find((x: any) => x.id === id);
    if (!f || !f.path) return page(res, 404, '이 소식지의 원문 PDF는 서버에 없어요. 운영자에게 알려 주세요.');
    const sr = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${f.path}`, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: 3600 }),
    });
    if (!sr.ok) return page(res, 502, '원문 PDF를 여는 주소를 만들지 못했어요. 잠시 후 다시 시도해 주세요.');
    const { signedURL } = (await sr.json()) as { signedURL: string };
    res.setHeader('Location', `${url}/storage/v1${signedURL}`);
    return res.status(302).end();
  } catch (err: any) {
    console.error('소식지 PDF API 오류:', err?.message);
    return page(res, 500, '원문 PDF를 열지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
}
