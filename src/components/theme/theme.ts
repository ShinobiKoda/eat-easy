export type Theme = "system" | "light" | "dark";

export const THEME_KEY = "theme";

/**
 * Runs in <head> before the page paints, so there is no light flash for dark-mode users.
 * Follows the system setting unless the person picked light or dark, and keeps following
 * it live when the system switches. Exposes window.__setTheme for the switcher.
 */
export const themeScript = `(() => {
  const key = ${JSON.stringify(THEME_KEY)};
  const media = matchMedia("(prefers-color-scheme: dark)");
  const read = () => { try { return localStorage.getItem(key) || "system"; } catch { return "system"; } };
  const apply = (theme) => {
    const dark = theme === "dark" || (theme === "system" && media.matches);
    document.documentElement.classList.toggle("dark", dark);
    document.documentElement.dataset.theme = theme;
  };
  apply(read());
  media.addEventListener("change", () => { if (read() === "system") apply(read()); });
  window.__setTheme = (theme) => {
    try { theme === "system" ? localStorage.removeItem(key) : localStorage.setItem(key, theme); } catch {}
    apply(theme);
  };
})();`;
