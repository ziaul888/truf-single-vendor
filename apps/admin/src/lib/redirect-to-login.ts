/** Sends the browser to /login, remembering the current page so login can return to it. */
export function redirectToLogin() {
  if (typeof window === "undefined" || window.location.pathname === "/login") return;
  const { pathname, search, hash } = window.location;
  const from = encodeURIComponent(`${pathname}${search}${hash}`);
  window.location.href = `/login?from=${from}`;
}
