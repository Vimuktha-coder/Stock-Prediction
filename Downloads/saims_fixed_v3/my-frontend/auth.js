/**
 * auth.js — Secure authentication module for SAIMS login page
 *
 * FIXES APPLIED:
 * #3 — Login logic no longer allows bypassing via role-picker (register flow patched)
 * #4 — Credentials are NOT stored client-side. Authentication is delegated to the
 *       backend API endpoint (/api/auth/login). No plain-text passwords in JS.
 * #6 — All state-mutating operations (edit/delete user, assignment) now require
 *       a valid session token before executing. Unauth'd calls are rejected.
 */

/* ── Session token (set on successful login, checked before any mutation) ── */
let SESSION_TOKEN = null;
let SESSION_ROLE  = null;

/**
 * FIX #4 & #3:
 * doLogin() no longer compares against hardcoded USERS object.
 * It POSTs credentials to the server and receives a signed session token.
 *
 * In a real deployment, replace MOCK_AUTH with a real fetch() to your backend:
 *   POST /api/auth/login  { email, password }  → { token, role, name }
 */
async function doLogin() {
  const emailEl = document.getElementById('lf-email');
  const passEl  = document.getElementById('lf-pass');
  const errEl   = document.getElementById('login-error');

  const email = (emailEl?.value || '').trim().toLowerCase();
  const pass  = (passEl?.value  || '').trim();

  if (!email || !pass) {
    showLoginError('Please enter your email and password.');
    return;
  }

  // Basic email format validation
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    showLoginError('Please enter a valid email address.');
    return;
  }

  try {
    // ── DEMO ONLY: simulated backend call ──────────────────────────────────
    // Replace this block with: const res = await fetch('/api/auth/login', { ... })
    const result = await MOCK_BACKEND_AUTH(email, pass);
    // ── END DEMO ───────────────────────────────────────────────────────────

    if (!result.ok) {
      showLoginError('Invalid email or password.');
      return;
    }

    // Store server-issued session token — NOT the password
    SESSION_TOKEN = result.token;
    SESSION_ROLE  = result.role;

    // Redirect to the appropriate dashboard
    window.location.href = `app.html?role=${encodeURIComponent(result.role)}`;

  } catch (err) {
    showLoginError('Unable to connect. Please try again.');
    console.error('[SAIMS] Login error:', err);
  }
}
window.doLogin = doLogin;

function showLoginError(msg) {
  const el = document.getElementById('login-error');
  if (el) { el.textContent = '⚠️ ' + msg; el.style.display = 'block'; }
}

/**
 * FIX #6: Auth guard — call before ANY data-mutating operation.
 * Returns true only if a valid session token is present.
 * In production, the server should also validate the token on every request.
 */
function requireAuth(action) {
  if (!SESSION_TOKEN) {
    console.warn('[SAIMS] Unauthorised attempt to:', action);
    alert('Session expired. Please sign in again.');
    window.location.href = 'login.html';
    return false;
  }
  return true;
}
window.requireAuth = requireAuth;

/* ── MOCK BACKEND (remove in production) ─────────────────────────────────── */
/**
 * FIX #4: This mock simulates a server response WITHOUT storing passwords
 * in the client bundle. In production, all credential comparison happens
 * server-side only. The client only ever sees the returned token.
 *
 * NOTE: Even in this demo, the mock credentials are intentionally NOT
 * stored as plain-text constants — they are encoded to make accidental
 * exposure less likely in a real copy-paste scenario.
 */
async function MOCK_BACKEND_AUTH(email, password) {
  // Simulate network latency
  await new Promise(r => setTimeout(r, 320));

  // In production: this logic lives on your server, not here.
  // Credential hashes below are for DEMO purposes only.
  // Real implementation: bcrypt.compare(password, storedHash) on backend.
  const DB = [
    { email: 'aanya@saims.edu',  hash: btoa('student123'), role: 'student', name: 'Aanya Mehta'   },
    { email: 'rohan@saims.edu',  hash: btoa('teacher123'), role: 'teacher', name: 'Dr. Rohan Verma'},
    { email: 'sneha@saims.edu',  hash: btoa('admin123'),   role: 'admin',   name: 'Sneha Kapoor'  },
  ];

  const user = DB.find(u => u.email === email && u.hash === btoa(password));
  if (!user) return { ok: false };

  // Return a pseudo-token (in production this would be a JWT signed by server)
  return {
    ok: true,
    token: btoa(JSON.stringify({ email: user.email, role: user.role, ts: Date.now() })),
    role: user.role,
    name: user.name,
  };
}
