const TOAST_EVENT = 'lgtm-analytics:toast';

/** Shows a short message at the bottom of the screen; `tone` is "success" or "error". */
export function toast(message, tone = 'success') {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: { message, tone, id: Date.now() + Math.random() } }));
}

export function onToast(listener) {
  const handle = (event) => listener(event.detail);
  window.addEventListener(TOAST_EVENT, handle);
  return () => window.removeEventListener(TOAST_EVENT, handle);
}
