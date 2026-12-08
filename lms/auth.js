(async () => {
  // Set synchronously, before any await: this page's own script has run. The
  // watchdog only catches a rejected/blocked script, not a slow SDK load.
  window.AIOU_PAGE_READY = true;

  const $ = (id) => document.getElementById(id);
  const notice = $('notice');
  const loginForm = $('loginForm');
  const signupForm = $('signupForm');
  let supabaseClient;
  let redirecting = false;
  // Suppresses the SIGNED_IN redirect while signUp() is still in flight, so a
  // brand-new account lands on the academic-profile wizard, not the dashboard.
  let signingUp = false;

  function showMessage(text, success = false) {
    notice.textContent = text;
    notice.classList.toggle('ok', success);
    notice.style.display = 'block';
    notice.setAttribute('role', success ? 'status' : 'alert');
  }

  function friendlyError(error) {
    const code = String(error?.code || error?.error_code || '').toLowerCase();
    const detail = String(error?.message || '').trim();
    const lower = detail.toLowerCase();

    if (code === 'invalid_credentials' || lower.includes('invalid login credentials')) {
      return 'Email ya password match nahi kar raha. Email dobara check karein ya “Forgot password?” se password reset karein.';
    }
    if (code === 'email_not_confirmed' || lower.includes('email not confirmed')) {
      return 'Aapka email abhi verify nahi hua. Inbox ya Spam folder mein confirmation email check karein.';
    }
    if (code.includes('redirect') || lower.includes('redirect url') || lower.includes('redirect_to_not_allowed')) {
      return 'Email confirmation redirect allow nahi hai. Supabase Auth > URL Configuration mein is Vercel website ka URL add karna hoga.';
    }
    if (code.includes('user_already') || lower.includes('already registered') || lower.includes('user already registered')) {
      return 'Is email se account pehle se bana hua hai. Sign In karein ya password reset karein.';
    }
    if (code.includes('weak_password') || lower.includes('password should be')) {
      return 'Password kamzor hai. Kam az kam 6 characters ka strong password use karein.';
    }
    if (code.includes('over_email_send_rate_limit') || lower.includes('rate limit')) {
      return 'Bohat zyada requests ho gayi hain. Kuch dair baad dobara koshish karein.';
    }
    if (lower.includes('failed to fetch') || lower.includes('network')) {
      return 'Internet connection ya Supabase service se rabta nahi ho raha. Connection check karke dobara try karein.';
    }
    return detail || 'Request complete nahi ho saki. Dobara koshish karein.';
  }

  function setBusy(button, busy, normalText) {
    button.disabled = busy;
    button.textContent = busy ? 'Please wait…' : normalText;
    button.setAttribute('aria-busy', String(busy));
  }

  function switchTab(name) {
    document.querySelectorAll('.tab').forEach((tab) => {
      const active = tab.dataset.tab === name;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.panel').forEach((panel) => {
      panel.classList.toggle('active', panel.id === name);
    });
    notice.style.display = 'none';
  }

  document.querySelectorAll('.tab').forEach((tab) => {
    tab.type = 'button';
    tab.setAttribute('role', 'tab');
    tab.onclick = () => switchTab(tab.dataset.tab);
  });

  document.querySelectorAll('[data-toggle]').forEach((button) => {
    button.type = 'button';
    button.setAttribute('aria-label', 'Show or hide password');
    button.onclick = () => {
      const field = $(button.dataset.toggle);
      const visible = field.type === 'password';
      field.type = visible ? 'text' : 'password';
      button.textContent = visible ? 'Hide' : 'Show';
    };
  });

  function disableForms() {
    showMessage('Login service load nahi ho saki. Page refresh karein; agar masla rahe to site administrator ko batayein.');
    loginForm.querySelector('button[type="submit"]').disabled = true;
    signupForm.querySelector('button[type="submit"]').disabled = true;
  }

  if (!window.AIOU_SUPABASE_URL ||
      !window.AIOU_SUPABASE_PUBLISHABLE_KEY ||
      !window.AIOU_SUPABASE_READY) {
    disableForms();
    return;
  }

  try {
    // One shared client, created by supabase-config.js (it owns the CDN fallback).
    supabaseClient = await window.AIOU_SUPABASE_READY;
  } catch (error) {
    supabaseClient = null;
  }
  if (!supabaseClient) {
    disableForms();
    return;
  }

  function goToDashboard() {
    if (redirecting) return;
    redirecting = true;
    window.location.replace(new URL('./dashboard.html', window.location.href).href);
  }

  function goToChangePassword() {
    if (redirecting) return;
    redirecting = true;
    window.location.replace(new URL('./change-password.html', window.location.href).href);
  }

  // Cache to avoid duplicate fetches within this page lifecycle.
  const _pwChangeCache = new Map();

  // Check if the signed-in user must change their password before accessing
  // the dashboard. Imported students have password_changed_at = NULL.
  // Fails CLOSED: a DB error is treated as "must change" so the gate
  // cannot be bypassed by a transient failure.
  async function needsPasswordChange(user) {
    if (!user || !user.id) return false;
    if (_pwChangeCache.has(user.id)) return _pwChangeCache.get(user.id);
    let result = true; // fail-closed default
    try {
      const { data, error } = await supabaseClient
        .from('profiles')
        .select('password_changed_at')
        .eq('id', user.id)
        .maybeSingle();
      if (error) throw error;
      result = !data || !data.password_changed_at;
    } catch (e) {
      console.warn('needsPasswordChange: DB error, failing closed', e);
      result = true;
    }
    _pwChangeCache.set(user.id, result);
    return result;
  }

  // Auto-redirect on a real sign-in (incl. email-confirmation callback) or an
  // existing session on page load, but only after ensureProfile has run so the
  // profile row exists before the dashboard loads.
  supabaseClient.auth.onAuthStateChange(async (event, session) => {
    if (session && (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') && !redirecting && !signingUp) {
      try { await window.AIOU_STUDENT_ONBOARDING?.ensureProfile(session.user); } catch (e) { /* non-blocking */ }
      if (await needsPasswordChange(session.user)) goToChangePassword(); else goToDashboard();
    }
  });

  supabaseClient.auth.getSession().then(async ({ data, error }) => {
    if (error) showMessage(friendlyError(error));
    else if (data?.session && !redirecting) {
      try { await window.AIOU_STUDENT_ONBOARDING?.ensureProfile(data.session.user); } catch (e) { /* non-blocking */ }
      if (await needsPasswordChange(data.session.user)) goToChangePassword(); else goToDashboard();
    }
  }).catch((error) => showMessage(friendlyError(error)));

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('loginBtn');
    const email = $('loginEmail').value.trim().toLowerCase();
    const password = $('loginPass').value;
    if (!email || !password) {
      showMessage('Email aur password dono enter karein.');
      return;
    }
    setBusy(button, true, 'Sign In');
    try {
      const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data?.session) {
        showMessage('Sign in successful. Dashboard khul raha hai…', true);
        if (!redirecting) {
          try { await window.AIOU_STUDENT_ONBOARDING?.ensureProfile(data.user); } catch (e) { /* non-blocking */ }
        }
        if (await needsPasswordChange(data.user)) goToChangePassword(); else goToDashboard();
      } else {
        showMessage('Sign in response mil gaya lekin session create nahi hui. Dobara koshish karein.');
      }
    } catch (error) {
      showMessage(friendlyError(error));
    } finally {
      if (!redirecting) setBusy(button, false, 'Sign In');
    }
  });

  signupForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    const button = $('signupBtn');
    const fullName = $('fullName').value.trim();
    const email = $('signupEmail').value.trim().toLowerCase();
    const password = $('signupPass').value;
    const confirm = $('confirmPass').value;

    if (!fullName || !email || !password || !confirm) {
      showMessage('Tamam required fields fill karein.');
      return;
    }
    if (password !== confirm) {
      showMessage('Dono passwords match nahi kar rahe.');
      $('confirmPass').focus();
      return;
    }
    if (!$('terms').checked) {
      showMessage('Account banane se pehle terms accept karein.');
      return;
    }

    signingUp = true;
    setBusy(button, true, 'Create Account');
    try {
      const emailRedirectTo = new URL('./dashboard.html', window.location.href).href;
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName },
          emailRedirectTo
        }
      });
      if (error) throw error;
      if (data?.session) {
        showMessage('Account create ho gaya. Apni institution aur board confirm karein…', true);
        if (!redirecting) {
          try { await window.AIOU_STUDENT_ONBOARDING?.ensureProfile(data.user); } catch (e) { /* non-blocking */ }
        }
        if (!redirecting) {
          redirecting = true;
          window.location.replace(new URL('./onboarding.html', window.location.href).href);
        }
      } else {
        showMessage('Account request submit ho gayi. Apne email inbox/Spam folder se confirmation link open karein, phir sign in karein.', true);
      }
    } catch (error) {
      showMessage(friendlyError(error));
    } finally {
      signingUp = false;
      if (!redirecting) setBusy(button, false, 'Create Account');
    }
  });

  $('forgot').addEventListener('click', async (event) => {
    event.preventDefault();
    const email = $('loginEmail').value.trim().toLowerCase();
    if (!email) {
      showMessage('Password reset ke liye pehle Sign In tab mein apna email enter karein.');
      $('loginEmail').focus();
      return;
    }
    const link = $('forgot');
    link.style.pointerEvents = 'none';
    link.textContent = 'Sending…';
    try {
      const redirectTo = new URL('./reset-password.html', window.location.href).href;
      const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo });
      if (error) throw error;
      showMessage('Password reset link aapke email par bhej diya gaya hai. Inbox aur Spam folder check karein.', true);
    } catch (error) {
      showMessage(friendlyError(error));
    } finally {
      link.style.pointerEvents = '';
      link.textContent = 'Forgot password?';
    }
  });
})();
