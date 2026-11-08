// Help / instructions modal.

export function initHelp() {
  const modal = document.getElementById('help-modal');
  const close = document.getElementById('help-close');
  if (!modal) return;
  let lastFocus = null;
  const focusables = () => Array.from(modal.querySelectorAll(
    'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
  ));
  const open = () => {
    lastFocus = document.activeElement;
    modal.classList.add('show');
    if (close && close.focus) close.focus();
  };
  const shut = () => {
    modal.classList.remove('show');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
    lastFocus = null;
  };
  // Bind every help affordance (top button next to the layer tabs is the
  // primary; older footer button stays supported if present).
  document.querySelectorAll('#help-btn-top, #help-btn').forEach(b => {
    b.addEventListener('click', open);
  });
  close.addEventListener('click', shut);
  modal.addEventListener('click', e => { if (e.target === modal) shut(); });
  document.addEventListener('keydown', e => {
    if (!modal.classList.contains('show')) return;
    if (e.key === 'Escape') { shut(); return; }
    if (e.key !== 'Tab') return;
    const items = focusables();
    if (!items.length) return;
    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !modal.contains(active))) {
      e.preventDefault(); last.focus();
    } else if (!e.shiftKey && (active === last || !modal.contains(active))) {
      e.preventDefault(); first.focus();
    }
  });
}
