import type { VercelRequest, VercelResponse } from '@vercel/node';
import { gunzipSync } from 'zlib';

// GA 영업전략 자료 API
// - 자료는 저장소에 없다. Supabase Storage 비공개 버킷(GA_BUCKET, 기본 'ga-private')의
//   파일(GA_OBJECT, 기본 'ga-2612.json.gz')로만 보관하고, service_role 키(SUPABASE_SECRET_KEY)로 서버에서만 읽는다.
// - 구글 로그인 토큰을 받아 (1) 우리 OAuth 클라이언트가 발급한 토큰인지, (2) 이메일 인증된 계정인지 확인한 뒤에만 내려준다.
// - GA_ALLOWED_EMAILS(쉼표 구분)를 넣으면 그 이메일만 허용한다. 비워 두면 구글 OAuth 테스트 사용자로 승인된 계정만
//   로그인할 수 있으므로 그 계정 전체 허용.
// - 다른 api 파일처럼 이 파일 하나로 완결되게 유지한다(lib import 금지).

const cache = new Map<string, { at: number; body: Buffer }>();
const CACHE_MS = 10 * 60 * 1000;

async function loadBundle(part = ''): Promise<Buffer> {
  const hit = cache.get(part);
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.body;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY 환경변수가 없습니다.');
  const bucket = process.env.GA_BUCKET || 'ga-private';
  // part=products 이면 상품 카드 파일(우분투 서버의 ga_products.py 가 만든 것)
  const object = part === 'products' ? process.env.GA_PRODUCTS || 'ga-products.json' : process.env.GA_OBJECT || 'ga-2612.json.gz';
  const r = await fetch(`${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(object)}`, {
    headers: { Authorization: `Bearer ${key}`, apikey: key },
  });
  if (!r.ok) throw new Error(`Supabase Storage 읽기 실패 (${r.status}): ${(await r.text()).slice(0, 200)}`);
  const buf = Buffer.from(await r.arrayBuffer());
  // gzip이면 풀고, 이미 풀린 JSON이면 그대로 쓴다.
  const body = buf[0] === 0x1f && buf[1] === 0x8b ? gunzipSync(buf) : buf;
  cache.set(part, { at: Date.now(), body });
  return body;
}

interface VerifyResult {
  ok: boolean;
  email?: string;
  status?: number;
  message?: string;
}

async function verifyGoogleToken(token: string): Promise<VerifyResult> {
  const r = await fetch(`https://oauth2.googleapis.com/tokeninfo?access_token=${encodeURIComponent(token)}`);
  if (!r.ok) return { ok: false, status: 401, message: '로그인이 만료되었어요. 다시 로그인해 주세요.' };
  const info: any = await r.json();
  const clientId = process.env.VITE_GOOGLE_CLIENT_ID || '';
  if (!clientId || (info.aud !== clientId && info.azp !== clientId)) {
    return { ok: false, status: 403, message: '이 서비스의 구글 로그인으로 들어온 계정만 볼 수 있어요.' };
  }
  if (!info.email || String(info.email_verified) !== 'true') {
    return { ok: false, status: 403, message: '이메일이 확인된 구글 계정만 볼 수 있어요.' };
  }
  const allow = (process.env.GA_ALLOWED_EMAILS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (allow.length && !allow.includes(String(info.email).toLowerCase())) {
    return { ok: false, status: 403, message: '이 자료를 볼 수 있도록 승인된 계정이 아니에요.' };
  }
  return { ok: true, email: info.email };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET만 지원합니다.' });

  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: '로그인이 필요해요.' });

  try {
    const v = await verifyGoogleToken(token);
    if (!v.ok) return res.status(v.status || 403).json({ error: v.message });
    const part = String(req.query.part || '') === 'products' ? 'products' : '';
    const body = await loadBundle(part);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.status(200).send(body);
  } catch (err: any) {
    console.error('GA 자료 API 오류:', err?.message);
    const notUploaded = /\(4\d\d\)/.test(String(err?.message));
    return res.status(500).json({
      error: notUploaded
        ? '자료 파일이 아직 Supabase 보관함에 올라가 있지 않아요. 운영자에게 알려 주세요.'
        : '자료를 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
    });
  }
}
