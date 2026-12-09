import { NextResponse } from 'next/server';
import {
  getProfile,
  saveMessage,
  newId,
  newToken,
  saveTokenIndex,
  saveSentIndex,
  aliasFromId,
  ipHash,
  hitLimit,
} from '@/lib/store';
import { currentUserId } from '@/lib/auth';
import { getUserById } from '@/lib/users';
import { HANDLE_RE, cleanLine, cleanText, moderate } from '@/lib/safety';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_MEDIA = 4;

function cleanMedia(raw, handle) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  for (const item of raw.slice(0, MAX_MEDIA)) {
    if (!item) continue;
    const url = String(item.url || '');
    const mime = String(item.mime || '').slice(0, 60);
    const kind =
      item.kind === 'audio' ? 'audio' : item.kind === 'image' ? 'image' : item.kind === 'video' ? 'video' : '';
    if (!kind) continue;
    if (!/^https:\/\/[a-z0-9.-]+\.blob\.vercel-storage\.com\//i.test(url)) continue;
    if (!url.includes(`/u/${handle}/media/`)) continue;
    if (kind === 'image' && !/^image\//.test(mime)) continue;
    if (kind === 'audio' && !/^audio\//.test(mime)) continue;
    if (kind === 'video' && !/^video\//.test(mime)) continue;
    out.push({ url, kind, mime, bytes: Number(item.bytes) || 0 });
  }
  return out;
}

export async function POST(req, { params }) {
  const { handle } = await params;
  if (!HANDLE_RE.test(handle)) {
    return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  }

  const profile = await getProfile(handle);
  if (!profile) {
    return NextResponse.json({ error: 'صفحة مش موجودة' }, { status: 404 });
  }
  if (profile.paused) {
    return NextResponse.json({ error: 'الاستقبال متوقف على الصفحة دي دلوقتي.' }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'طلب غير صالح' }, { status: 400 });
  }

  const media = cleanMedia(body.media, handle);
  const text = cleanText(body.text, 400);
  if (!text && !media.length) {
    return NextResponse.json({ error: 'اكتب همستك الأول.' }, { status: 400 });
  }
  if (text && text.length < 2 && !media.length) {
    return NextResponse.json({ error: 'اكتب همستك الأول.' }, { status: 400 });
  }

  if (text) {
    const verdict = moderate(text);
    if (!verdict.ok) {
      return NextResponse.json({ error: verdict.reason }, { status: 400 });
    }
  }

  const ip = ipHash(req);
  const allowed = await hitLimit(handle, ip, 6, 60);
  if (!allowed) {
    return NextResponse.json(
      { error: 'وصلت حد الرسايل من الجهاز ده. جرّب تاني بعد شوية.' },
      { status: 429 }
    );
  }

  let authorName = '';
  let authorHandle = '';
  let authorUid = '';
  if (body.signed === true) {
    const uid = await currentUserId();
    const user = uid ? await getUserById(uid) : null;
    if (user) authorUid = user.uid;
    if (user && user.handle) {
      const senderProfile = await getProfile(String(user.handle));
      const shownName =
        senderProfile && senderProfile.name
          ? String(senderProfile.name)
          : user.name
            ? String(user.name)
            : '';
      authorName = shownName.slice(0, 40);
      authorHandle = String(user.handle).slice(0, 20);
    }
  }

  const gender = body.aliasGender === 'f' ? 'f' : 'm';
  const aliasName = cleanLine(body.aliasName, 18);
  if (aliasName) {
    const aliasVerdict = moderate(aliasName);
    if (!aliasVerdict.ok) {
      return NextResponse.json({ error: aliasVerdict.reason }, { status: 400 });
    }
  }
  const messageId = newId();
  const message = {
    id: messageId,
    text,
    createdAt: Date.now(),
    status: 'new',
    reply: '',
    repliedAt: null,
    privateReply: '',
    privateReplyAt: null,
    ipHash: ip,
    media,
    authorName,
    authorHandle,
    authorUid,
    authorGender: authorName ? '' : gender,
    authorAlias: authorName ? '' : aliasName || aliasFromId(messageId, gender === 'f'),
  };
  await saveMessage(handle, message);

  // A private follow-up link so the sender can come back and read a reply
  // without the site ever storing who they are.
  const token = newToken();
  await saveTokenIndex(token, handle, message.id);
  if (authorUid) await saveSentIndex(authorUid, handle, message.id);

  return NextResponse.json({ ok: true, token });
}
