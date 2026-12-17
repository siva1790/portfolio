(() => {
  const root = document.documentElement;
  const storageKey = 'captivate-access';
  // This verifier gates the interface only. GitHub Pages still serves the public project files.
  const verifier = '1a9e0be113f249e9c825a6dcd7c8dcd8954ce453da1b77e2f92dde5cbc8bcd5d';
  const accessURL = new URL('captivate-access.html', location.href);
  const caseStudyURL = new URL('captivate-case-study.html', location.href);
  const prototypeURL = new URL('captivate-design.html', location.href);

  function requestedProject() {
    const requested = new URLSearchParams(location.search).get('next');
    if (!requested) return caseStudyURL;
    try {
      const url = new URL(requested, location.href);
      const validPath = url.pathname === caseStudyURL.pathname || url.pathname === prototypeURL.pathname;
      return url.origin === location.origin && validPath ? url : caseStudyURL;
    } catch {
      return caseStudyURL;
    }
  }

  function hasAccess() {
    try {
      return sessionStorage.getItem(storageKey) === verifier;
    } catch {
      return false;
    }
  }

  if (root.hasAttribute('data-captivate-locked')) {
    if (hasAccess()) {
      root.removeAttribute('data-captivate-locked');
    } else {
      accessURL.searchParams.set('next', location.pathname + location.search + location.hash);
      location.replace(accessURL);
    }
    return;
  }

  const destination = requestedProject();
  const view = destination.searchParams.get('view');
  const back = document.querySelector('#captivate-access-back');
  if (view === '3d') {
    back.href = '3d/index.html#gallery';
    back.textContent = 'Back to 3D view';
  }
  if (hasAccess()) {
    location.replace(destination);
    return;
  }

  const form = document.querySelector('#captivate-access-form');
  const code = form.elements.code;
  const submit = form.querySelector('button');
  const error = document.querySelector('#captivate-access-error');
  form.hidden = false;

  function showError(message, invalidCode = true) {
    error.textContent = message;
    if (invalidCode) {
      code.setAttribute('aria-invalid', 'true');
      code.focus();
      code.select();
    } else {
      code.focus();
    }
  }

  code.addEventListener('input', () => {
    error.textContent = '';
    code.removeAttribute('aria-invalid');
  });

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;
    const normalized = code.value.replace(/[\s-]/g, '').toUpperCase();
    if (!/^[23456789A-HJ-NP-Z]{12}$/.test(normalized)) {
      showError('Enter the access code Sivakumar shared with you.');
      return;
    }

    submit.disabled = true;
    try {
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(normalized));
      const hash = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
      if (hash !== verifier) {
        showError('That code didn’t match. Check it and try again.');
        return;
      }
      sessionStorage.setItem(storageKey, verifier);
      location.replace(destination);
    } catch {
      showError('Access couldn’t be saved. Allow session storage for this site and try again.', false);
    } finally {
      submit.disabled = false;
    }
  });
})();
