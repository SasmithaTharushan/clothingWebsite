/* Saved items live in this browser, so guests can use them too. */
const WISH_KEY = 'pt_wishlist';

function savedIds() {
  try {
    const list = JSON.parse(localStorage.getItem(WISH_KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function toggleSaved(id) {
  const list = savedIds();
  const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  try {
    localStorage.setItem(WISH_KEY, JSON.stringify(next));
  } catch {
    notify('This browser would not save that', 'error');
    return list.includes(id);
  }
  return next.includes(id);
}

function paintSaveButton(button, saved) {
  button.setAttribute('aria-pressed', String(saved));
  button.textContent = saved ? '♥ Saved' : '♡ Save';
}
