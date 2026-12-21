// JD Go database + login helpers. Plain fetch to Supabase REST and Auth, no library.
// Demo mode when db/config.js has no url/key.
const JDDB = window.JDGO_DB || {}
const LIVE = !!(JDDB.url && JDDB.key)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')

// ---- login session (kept on this device) ----
const SKEY = 'jdgoSession'
const getSession = () => { try { return JSON.parse(localStorage.getItem(SKEY)) } catch { return null } }
function keepSession(j) {
  if (!j || !j.access_token) return null
  const s = { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: j.expires_at || Math.floor(Date.now() / 1000) + (j.expires_in || 3600), user: { id: j.user?.id, email: j.user?.email, phone: j.user?.phone, meta: j.user?.user_metadata || {} } }
  localStorage.setItem(SKEY, JSON.stringify(s)); return s
}
function forget() { ['jdgoProfile', 'jdgoNepal', 'jdgoCart', 'jdgoCartSig', SKEY].forEach(k => localStorage.removeItem(k)) }

async function authCall(path, body) {
  const r = await fetch(JDDB.url + '/auth/v1/' + path, { method: 'POST', headers: { apikey: JDDB.key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) {
    const m = (j.msg || j.error_description || j.message || '').toLowerCase()
    throw new Error(m.includes('already') ? 'This email already has an account. Sign in instead.'
      : m.includes('invalid login') ? 'Wrong phone/email or password.'
      : m.includes('not confirmed') ? 'Please open the link in your email first.'
      : m.includes('rate') ? 'Too many tries. Wait a few minutes.'
      : m.includes('expired') || m.includes('invalid otp') || m.includes('token has') ? 'Wrong or old code. Ask for a new code.'
      : m.includes('sms') || m.includes('phone provider') ? 'Could not send the SMS code. Try email, or try again later.'
      : m.includes('database error') ? 'Some details are not right. Check name, phone and address.'
      : 'Could not continue. Check your internet and try again.')
  }
  return j
}
// Login can be an email or a Nepali mobile. cred = { email } or { phone: '98XXXXXXXX' }
const e164 = p => '+977' + p
const credBody = c => c.phone ? { phone: e164(c.phone) } : { email: c.email }
// returns 'in' (signed in now), 'email' (open the email link first) or 'code' (type the SMS code next)
async function authSignUp(cred, password, meta) {
  const j = await authCall('signup', { ...credBody(cred), password, data: meta })
  return keepSession(j) ? 'in' : cred.phone ? 'code' : 'email'
}
async function authSignIn(cred, password) { keepSession(await authCall('token?grant_type=password', { ...credBody(cred), password })) }
// SMS code: confirm a new phone account, or sign in when the password is forgotten
async function authSendCode(phone) { await authCall('otp', { phone: e164(phone), create_user: false }) }
async function authVerify(phone, code) { if (!keepSession(await authCall('verify', { type: 'sms', phone: e164(phone), token: code }))) throw new Error('Wrong or old code. Ask for a new code.') }
async function authSignOut() {
  const s = getSession(); forget()
  if (LIVE && s) fetch(JDDB.url + '/auth/v1/logout', { method: 'POST', headers: { apikey: JDDB.key, Authorization: 'Bearer ' + s.access_token } }).catch(() => {})
}
// a fresh token, or null when signed out / expired for good
async function token() {
  let s = getSession(); if (!s || !LIVE) return null
  if (s.expires_at - 60 > Date.now() / 1000) return s.access_token
  try { s = keepSession(await authCall('token?grant_type=refresh_token', { refresh_token: s.refresh_token })); return s.access_token }
  catch { forget(); return null }
}
async function headers() { return { apikey: JDDB.key, Authorization: 'Bearer ' + ((await token()) || JDDB.key), 'Content-Type': 'application/json' } }

// Which login types are switched on (config.js). Phone needs a JD Go SMS account, Google needs a Google OAuth client.
const FEAT = { sms: LIVE && !!JDDB.sms, google: LIVE && !!JDDB.google }
// Google (or other) sign-in: Supabase sends the person back here with the tokens in the URL hash
function authOAuth(provider) {
  sessionStorage.setItem('jdgoOAuth', crypto.randomUUID())   // proves the login was started from this page
  location.href = JDDB.url + '/auth/v1/authorize?provider=' + provider + '&redirect_to=' + encodeURIComponent(location.origin + location.pathname) }
async function authFromHash() {
  const h = new URLSearchParams(location.hash.slice(1))
  if (!h.get('access_token') && !h.get('error_description')) return false
  history.replaceState(null, '', location.pathname)
  const started = sessionStorage.getItem('jdgoOAuth'); sessionStorage.removeItem('jdgoOAuth')
  if (!FEAT.google || !started) throw new Error('Sign in link not accepted. Press Continue with Google again.')
  if (h.get('error_description')) throw new Error('Sign in was cancelled or failed. Try again.')
  const at = h.get('access_token')
  const r = await fetch(JDDB.url + '/auth/v1/user', { headers: { apikey: JDDB.key, Authorization: 'Bearer ' + at } })
  if (!r.ok) throw new Error('Could not finish sign in. Try again.')
  keepSession({ access_token: at, refresh_token: h.get('refresh_token'), expires_at: +h.get('expires_at') || 0, expires_in: +h.get('expires_in') || 3600, user: await r.json() })
  return true
}

// ---- data ----
// Insert one row. Guests cannot read rows back, so ask for no reply body.
async function dbSend(table, row) {
  if (!LIVE) return false
  const r = await fetch(JDDB.url + '/rest/v1/' + table, { method: 'POST', headers: { ...(await headers()), Prefer: 'return=minimal' }, body: JSON.stringify(row) })
  if (!r.ok) throw new Error('Could not send. Check your internet and try again.')
  return true
}
async function dbGet(path) {
  if (!LIVE) return null
  const r = await fetch(JDDB.url + '/rest/v1/' + path, { headers: await headers() })
  if (!r.ok) return null
  return r.json()
}
// Approved dishes and rooms for one city. Fetched once per page load / city change, never polled.
const dbListings = city => dbGet('listings?select=id,kind,name,business_name,price,type,max_guests,details,image_url&city=eq.' + encodeURIComponent(city) + '&order=sort,id&limit=200')
// Signed-in user's own rows (RLS only returns their own)
async function dbMe() {
  const s = getSession(); if (!s) return null
  const p = await dbGet('profiles?select=role,name,phone,city&limit=1'); if (!p) return undefined   // undefined = could not load, null = no profile yet
  const me = p[0] || null; if (me) localStorage.setItem('jdgoProfile', JSON.stringify(me)); return me
}
// Google users have no profile yet: they add name, phone and city once
async function dbSaveProfile(p) {
  const s = getSession(); if (!s) throw new Error('Please sign in again.')
  const r = await fetch(JDDB.url + '/rest/v1/profiles', { method: 'POST', headers: { ...(await headers()), Prefer: 'return=minimal' }, body: JSON.stringify({ id: s.user.id, ...p }) })
  if (!r.ok) throw new Error('Could not save. Check your name and phone.')
}
const dbMyBusinesses = () => dbGet('partners?select=id,created_at,kind,business_name,status&order=id.desc&limit=10')
const dbMyOrders = () => dbGet('requests?select=id,created_at,kind,details,total,status&order=created_at.desc&limit=20')
const cachedProfile = () => { try { return JSON.parse(localStorage.getItem('jdgoProfile')) } catch { return null } }
