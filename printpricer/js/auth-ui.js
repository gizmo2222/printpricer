// Account pill, sign-in modal, and the group section inside the Defaults pane.

import { CLOUD_ENABLED, state } from './state.js?v=56';
import { toast, trapFocus, focusFirstIn, friendlyError } from './ui.js?v=56';
import { loadSpools, loadPrinters, loadProducts, loadHistory } from './storage.js?v=56';
import { doSignIn, doSignUp, doSignOut, createGroup, joinGroupByCode, leaveGroup, rotateJoinCode, cloudLoadFailed, isFirebaseLoading } from './firebase.js?v=56';

let sdkWaitDisabled = false;
export function updateAccountUI() {
  const cell = document.getElementById('account-pill');
  const who = document.getElementById('account-who');
  const cfgWarn = document.getElementById('config-warning');
  if (!cell) return;

  // Sign-in waits for the SDK (B23). Only re-enable buttons this disabled, so a
  // refresh during a busy() sign-in does not unlock a second click.
  const loading = isFirebaseLoading();
  if (loading !== sdkWaitDisabled) {
    sdkWaitDisabled = loading;
    for (const id of ['btn-signin', 'btn-signup']) {
      const btn = document.getElementById(id);
      if (btn) btn.disabled = loading;
    }
  }
  if (loading) {
    cell.classList.remove('signed-in', 'in-group');
    who.textContent = 'Connecting…';
    if (cfgWarn) cfgWarn.style.display = 'none';
    return;
  }
  if (!CLOUD_ENABLED) {
    cell.classList.remove('signed-in', 'in-group');
    who.textContent = 'Local only';
    if (cfgWarn) cfgWarn.style.display = 'block';
    return;
  }
  if (CLOUD_ENABLED && cloudLoadFailed) {
    cell.classList.remove('signed-in', 'in-group');
    who.textContent = 'Local only · cloud unavailable';
    if (cfgWarn) {
      cfgWarn.textContent = 'Cloud sync could not load (network or blocker). Your data is safe in this browser; reload to retry.';
      cfgWarn.style.display = 'block';
    }
    return;
  }
  if (cfgWarn) cfgWarn.style.display = 'none';

  if (!state.user || state.user.isAnonymous) {
    cell.classList.remove('signed-in', 'in-group');
    who.textContent = 'Local mode';
    return;
  }
  const email = state.user.email || 'Signed in';
  cell.classList.toggle('sync-error', !!state.syncError);
  const ind = document.getElementById('sync-indicator');
  if (ind && state.syncError) ind.textContent = ' · sync stopped';
  if (state.groupId && state.groupDoc) {
    cell.classList.add('signed-in', 'in-group');
    who.textContent = state.groupDoc.name || email;
  } else {
    cell.classList.add('signed-in');
    cell.classList.remove('in-group');
    who.textContent = email;
  }
}

// Codes from before the 8-character format look like ABC-DEF.
export function isLegacyJoinCode(code) {
  return String(code || '').replace(/[^A-Za-z0-9]/g, '').length === 6;
}

export function renderGroupSection() {
  const loggedOut = document.getElementById('group-content-loggedout');
  const loggedIn = document.getElementById('group-content-loggedin');
  const noGroup = document.getElementById('group-no-group');
  const inGroup = document.getElementById('group-in-group');
  if (!loggedOut) return;

  // Earn the Account & Group block-detail callout
  const callout = document.getElementById('block-detail-account');
  if (callout) {
    let label;
    if (!CLOUD_ENABLED) label = 'CLOUD OFF';
    else if (!state.user || state.user.isAnonymous) label = 'LOCAL';
    else if (state.groupId && state.groupDoc) label = `GROUP · ${state.members.length} MEMBER${state.members.length !== 1 ? 'S' : ''}`;
    else label = 'PERSONAL';
    callout.classList.add('active-info');
    callout.innerHTML = `${label}<span class="id">A</span>`;
  }

  if (!state.user || state.user.isAnonymous) {
    loggedOut.style.display = '';
    loggedIn.style.display = 'none';
    return;
  }
  loggedOut.style.display = 'none';
  loggedIn.style.display = '';
  document.getElementById('group-acct-email').textContent = state.user.email || '—';

  const acctName = document.getElementById('group-acct-name');
  if (state.groupId && state.groupDoc) {
    acctName.textContent = state.groupDoc.name;
    acctName.classList.remove('dim');
    noGroup.style.display = 'none';
    inGroup.style.display = '';
    document.getElementById('group-code-display').textContent = state.groupDoc.joinCode || '——';
    const isOwner = state.groupDoc.ownerUid === state.user.uid;
    document.getElementById('btn-rotate-code').style.display = isOwner ? '' : 'none';
    // B29: legacy 6-character codes stay valid; nudge the owner to rotate.
    document.getElementById('group-code-legacy').style.display =
      isOwner && isLegacyJoinCode(state.groupDoc.joinCode) ? '' : 'none';
    const list = document.getElementById('group-member-list');
    list.innerHTML = '';
    state.members.forEach(m => {
      const li = document.createElement('li');
      if (m.uid === state.user.uid) li.classList.add('you');
      li.textContent = m.email;
      list.appendChild(li);
    });
  } else {
    acctName.textContent = '— not in a group —';
    acctName.classList.add('dim');
    noGroup.style.display = '';
    inGroup.style.display = 'none';
  }
}

function openAccountModal() {
  const m = document.getElementById('account-modal');
  const signedIn = state.user && !state.user.isAnonymous;
  document.getElementById('auth-signin').style.display   = signedIn ? 'none' : '';
  document.getElementById('auth-signedin').style.display = signedIn ? '' : 'none';
  if (signedIn) {
    document.getElementById('signed-in-email').textContent = state.user.email || '—';
    const st = document.getElementById('sync-status');
    st.textContent = state.syncError ? 'Sync stopped · reload the page'
      : state.groupId ? 'Live · synced to group'
      : 'Signed in · not syncing yet: create or join a group in 05 Defaults';
    st.classList.toggle('error', !!state.syncError);
  }
  document.getElementById('account-modal-title').textContent = signedIn ? 'Account' : 'Sign In';
  document.getElementById('auth-error').classList.remove('show');
  if (!m.classList.contains('show')) {
    modalReturnFocus = document.activeElement && document.activeElement.focus ? document.activeElement : null;
  }
  m.classList.add('show');
  if (!releaseModalTrap) releaseModalTrap = trapFocus(m, closeAccountModal);
  focusFirstIn(m, document.getElementById('account-modal-close'));
}
let modalReturnFocus = null;
let releaseModalTrap = null;
function closeAccountModal() {
  const m = document.getElementById('account-modal');
  const wasOpen = m.classList.contains('show');
  m.classList.remove('show');
  if (releaseModalTrap) { releaseModalTrap(); releaseModalTrap = null; }
  if (wasOpen && modalReturnFocus && modalReturnFocus.focus) {
    try { modalReturnFocus.focus(); } catch { /* element gone */ }
  }
  modalReturnFocus = null;
}

// Disable a button while its async action runs so a double click cannot run it twice.
async function busy(id, label, fn) {
  const btn = document.getElementById(id);
  if (btn.disabled) return;
  const old = btn.textContent;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  btn.textContent = label;
  try { return await fn(); }
  finally {
    btn.disabled = false;
    btn.setAttribute('aria-busy', 'false');
    btn.textContent = old;
  }
}
function showAuthError(msg) {
  const el = document.getElementById('auth-error');
  el.textContent = msg;
  el.classList.add('show');
}

export function initAuthUI() {
  const pill = document.getElementById('account-pill');
  pill.addEventListener('click', openAccountModal);
  pill.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openAccountModal(); }
  });
  document.getElementById('account-modal-close').addEventListener('click', closeAccountModal);
  document.getElementById('account-modal').addEventListener('click', e => {
    if (e.target.id === 'account-modal') closeAccountModal();
  });
  document.querySelectorAll('[data-auth-tab]').forEach(b => {
    b.addEventListener('click', () => {
      document.querySelectorAll('[data-auth-tab]').forEach(x => { x.classList.remove('active'); x.setAttribute('aria-pressed', 'false'); });
      document.querySelectorAll('[data-auth-section]').forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      b.setAttribute('aria-pressed', 'true');
      document.querySelector(`[data-auth-section="${b.dataset.authTab}"]`).classList.add('active');
      document.getElementById('auth-error').classList.remove('show');
    });
  });

  // Enter in a credential field presses the matching submit button.
  [['auth-email', 'btn-signin'], ['auth-password', 'btn-signin'],
   ['signup-email', 'btn-signup'], ['signup-password', 'btn-signup']].forEach(([field, btn]) => {
    document.getElementById(field).addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); document.getElementById(btn).click(); }
    });
  });

  document.getElementById('btn-signin').addEventListener('click', () => {
    const email = document.getElementById('auth-email').value.trim();
    const password = document.getElementById('auth-password').value;
    if (!email || !password) { showAuthError('Email and password required'); return; }
    return busy('btn-signin', 'Signing in…', async () => {
      try { await doSignIn(email, password); closeAccountModal(); toast('Signed in'); }
      catch (e) { console.warn('sign-in failed', e); showAuthError(friendlyError(e, 'Sign-in failed. Please try again.')); }
    });
  });
  document.getElementById('btn-signup').addEventListener('click', () => {
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    if (!email || !password) { showAuthError('Email and password required'); return; }
    if (password.length < 8) { showAuthError('Password must be at least 8 characters'); return; }
    return busy('btn-signup', 'Creating…', async () => {
      try { await doSignUp(email, password); closeAccountModal(); toast('Account created'); }
      catch (e) { console.warn('sign-up failed', e); showAuthError(friendlyError(e, 'Could not create the account. Please try again.')); }
    });
  });
  document.getElementById('btn-stay-local').addEventListener('click', closeAccountModal);
  document.getElementById('btn-stay-local-2').addEventListener('click', closeAccountModal);
  document.getElementById('btn-signout').addEventListener('click', () => busy('btn-signout', 'Signing out…', async () => {
    await doSignOut(); closeAccountModal(); toast('Signed out');
  }));
  document.getElementById('btn-acct-signout').addEventListener('click', () => busy('btn-acct-signout', 'Signing out…', async () => {
    await doSignOut(); toast('Signed out');
  }));
  document.getElementById('group-signin-btn').addEventListener('click', openAccountModal);

  document.getElementById('btn-create-group').addEventListener('click', () => {
    const name = document.getElementById('group-create-name').value;
    return busy('btn-create-group', 'Creating…', async () => {
      try { await createGroup(name); toast('Group created · share the code'); document.getElementById('group-create-name').value = ''; }
      catch (e) { console.warn('create group failed', e); toast(friendlyError(e, 'Could not create group'), true); }
    });
  });
  document.getElementById('btn-join-group').addEventListener('click', () => {
    const code = document.getElementById('group-join-code').value;
    if (!code.trim()) { toast('Enter a code first', true); return; }
    const hasLocal = loadSpools().length || loadPrinters().length || loadProducts().length || loadHistory().length;
    if (hasLocal && !confirm('Joining replaces the spools, printers, products, archive and defaults in this browser with the group’s. Continue?')) return;
    return busy('btn-join-group', 'Joining…', async () => {
      try { await joinGroupByCode(code); toast('Joined group'); document.getElementById('group-join-code').value = ''; }
      catch (e) { console.warn('join group failed', e); toast(friendlyError(e, 'Could not join'), true); }
    });
  });
  document.getElementById('btn-leave-group').addEventListener('click', () => {
    // Owners can't leave; skip the confirm so leaveGroup's error shows at once.
    const isOwner = state.groupDoc?.ownerUid === state.user?.uid;
    if (!isOwner && !confirm('Leave this group? Your local cache stays in this browser.')) return;
    return busy('btn-leave-group', 'Leaving…', async () => {
      try { await leaveGroup(); toast('Left the group'); }
      catch (e) { console.warn('leave group failed', e); toast(friendlyError(e, 'Could not leave'), true); }
    });
  });
  document.getElementById('btn-rotate-code').addEventListener('click', () => {
    if (!confirm('Change the join code? The current code stops working at once. Everyone already in the group stays in.')) return;
    return busy('btn-rotate-code', 'Changing…', async () => {
      try { const code = await rotateJoinCode(); toast(`New join code: ${code}`); }
      catch (e) { console.warn('rotate code failed', e); toast(friendlyError(e, 'Could not change the join code'), true); }
    });
  });
  const codeEl = document.getElementById('group-code-display');
  const copyCode = e => {
    const code = ((e && e.target && e.target.textContent) || codeEl.textContent || '').trim();
    if (!code || code.includes('—')) return;
    navigator.clipboard?.writeText(code).then(() => toast('Code copied'));
  };
  codeEl.addEventListener('click', copyCode);
  codeEl.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copyCode({ target: codeEl }); }
  });
}
