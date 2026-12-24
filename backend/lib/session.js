// Signs the owner in with ADMIN_PASSWORD. The session is a signed expiry time in a cookie that scripts cannot read.
const crypto = require('crypto');

const COOKIE = 'powertrack_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;
const digest = text => crypto.createHash('sha256').update(text).digest();
const same = (a, b) => crypto.timingSafeEqual(digest(String(a)), digest(String(b)));

// The key comes from the password, so a new password ends every session
const sign = expires => crypto.createHmac('sha256', digest(`powertrack-session:${process.env.ADMIN_PASSWORD}`)).update(String(expires)).digest('base64url');

const loginEnabled = () => Boolean(process.env.ADMIN_PASSWORD);
const isPassword = password => loginEnabled() && same(password, process.env.ADMIN_PASSWORD);

function cookieOptions() {
  return { httpOnly: true, sameSite: 'strict', secure: process.env.NODE_ENV === 'production', path: '/api' };
}

function startSession(res) {
  const expires = Date.now() + SESSION_MS;
  res.cookie(COOKIE, `${expires}.${sign(expires)}`, { ...cookieOptions(), maxAge: SESSION_MS });
}

const endSession = res => res.clearCookie(COOKIE, cookieOptions());

function hasSession(req) {
  if (!loginEnabled()) return false;
  const value = (req.get('cookie') || '').split(/;\s*/).find(part => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';
  const [expires, signature = ''] = value.split('.');
  return /^\d+$/.test(expires) && Number(expires) > Date.now() && same(signature, sign(expires));
}

module.exports = { loginEnabled, isPassword, startSession, endSession, hasSession };
