import type { VercelRequest, VercelResponse } from '@vercel/node';

// 소식지 목록·요약 API (구글 드라이브 연동을 대신한다)
// - 소식지 PDF와 요약은 집 PC 수집기(SunJuChu/notice-collector, scripts/newsletter.py)가
//   Supabase Storage 비공개 버킷 'newsletters'에 올린다. 목록은 같은 버킷의 index.json.
// - 구글 로그인 토큰을 확인한 뒤에만 내려준다(GA 자료 API와 같은 규칙).
// - 다른 api 파일처럼 이 파일 하나로 완결되게 유지한다(lib import 금지).

const BUCKET = process.env.NEWSLETTER_BUCKET || 'newsletters';
let cache: { at: number; body: any } | null = null;
const CACHE_MS = 5 * 60 * 1000;

function sb() {
  const url = (process.env.SUPABASE_URL || '').replace(/\/(rest|storage|auth)\/v1.*$/, '').replace(/\/$/, '');
  const key = process.env.SUPABASE_SECRET_KEY || '';
  if (!url || !key) throw new Error('SUPABASE_URL / SUPABASE_SECRET_KEY 환경변수가 없습니다.');
  const headers: Record<string, string> = { apikey: key };
  if (!key.startsWith('sb_')) headers.Authorization = `Bearer ${key}`;
  return { url, headers };
}

async function loadIndex(): Promise<any> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.body;
  const { url, headers } = sb();
  const r = await fetch(`${url}/storage/v1/object/${BUCKET}/index.json`, { headers });
  if (r.status === 400 || r.status === 404) return { updatedAt: '', files: [] };
  if (!r.ok) throw new Error(`Supabase Storage 읽기 실패 (${r.status})`);
  const body = await r.json();
  cache = { at: Date.now(), body };
  return body;
}

async function verifyGoogleToken(token: string): Promise<{ ok: boolean; status?: number; message?: string }> {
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
  const allow = (process.env.GA_ALLOWED_EMAILS || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
  if (allow.length && !allow.includes(String(info.email).toLowerCase())) {
    return { ok: false, status: 403, message: '소식지를 볼 수 있도록 승인된 계정이 아니에요.' };
  }
  return { ok: true };
}

const PENDING = {
  title: '요약을 만드는 중이에요',
  highlights: ['이 소식지의 요약이 아직 준비되지 않았어요. 원문 PDF 탭에서 먼저 확인해 주세요.'],
  mainProducts: [],
  salesPoint: '',
  notes: '',
};

const dot = (s: string) => (s || '').replace(/^(\d{4})-(\d{2})-(\d{2})/, '$1.$2.$3');

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'private, no-store');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET만 지원합니다.' });
  const auth = String(req.headers.authorization || '');
  const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
  if (!token) return res.status(401).json({ error: '로그인이 필요해요.' });

  try {
    const v = await verifyGoogleToken(token);
    if (!v.ok) return res.status(v.status || 403).json({ error: v.message });
    const index = await loadIndex();
    const files = (index.files || []).map((f: any) => {
      const s = f.summary || PENDING;
      return {
        id: f.id,
        name: f.name,
        folder: f.folder,
        insurer: f.insurer,
        publishMonth: f.publishMonth,
        size: f.size + (f.pages ? `, ${f.pages}쪽` : ''),
        modifiedTime: dot(f.modifiedTime || ''),
        hasPdf: !!f.path,
        summary: {
          title: s.title || f.name,
          highlights: s.highlights || [],
          mainProducts: s.mainProducts || [],
          salesPoint: s.salesPoint || '',
          notes: s.notes || '',
        },
      };
    });
    return res.status(200).json({
      success: true,
      updatedAt: index.updatedAt || '',
      files,
      hasLifeFolder: files.some((f: any) => f.folder === '생명보험'),
      hasNonLifeFolder: files.some((f: any) => f.folder === '손해보험'),
      hasEduFolder: files.some((f: any) => f.folder === '교육자료'),
    });
  } catch (err: any) {
    console.error('소식지 목록 API 오류:', err?.message);
    return res.status(500).json({ error: '소식지 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.' });
  }
}
