/**
 * Client-side EmailJS sender — used as a fallback when the backend's own
 * email delivery fails (PythonAnywhere proxy blocks api.emailjs.com).
 * Uses the same service/template as the web app. Keys are public by design.
 */
const EMAILJS_URL = 'https://api.emailjs.com/api/v1.0/email/send';
const SERVICE_ID = 'service_jsx06op';
const TEMPLATE_ID = 'template_epi7q0f';
const PUBLIC_KEY = '7rLQNKYr45GlbZ1ED';

export async function sendCodeEmail(
  toEmail: string,
  toName: string,
  code: string,
  kind: 'verification' | 'password reset' = 'verification'
): Promise<{ ok: boolean; detail?: string }> {
  try {
    const response = await fetch(EMAILJS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        service_id: SERVICE_ID,
        template_id: TEMPLATE_ID,
        user_id: PUBLIC_KEY,
        template_params: {
          to_email: toEmail,
          to_name: toName || toEmail.split('@')[0],
          code,
          subject: kind === 'password reset' ? 'Your BookNfix Password Reset Code' : undefined,
        },
      }),
    });

    if (response.ok) {
      return { ok: true };
    }

    // EmailJS returns plain-text / JSON error details — capture for debugging
    const raw = await response.text();
    let detail = raw;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') detail = parsed.message || raw;
    } catch {}
    console.warn(`[email] EmailJS ${response.status}:`, String(detail).slice(0, 200));
    return { ok: false, detail: `EmailJS ${response.status}` };
  } catch (e: any) {
    console.warn('[email] network error:', e?.message);
    return { ok: false, detail: 'network' };
  }
}

