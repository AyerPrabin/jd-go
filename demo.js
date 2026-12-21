// Public preview. No Supabase client or real authentication is loaded.
const LIVE = false
const demoRole = () => ['Personal','Business'].find(role=>sessionStorage.getItem('jdgoDemoRole')===role)
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
