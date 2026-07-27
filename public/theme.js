(function () {
  const themes = {
    light: {
      bg: "#f6f6f8", surface: "#ffffff", text: "#19121d", muted: "#716b75",
      line: "#e8e4ea", accent: "#ff3f6c", secondary: "#6f2a78", success: "#16804a"
    },
    dark: {
      bg: "#100d13", surface: "#1b1720", text: "#ffffff", muted: "#c2b8c6",
      line: "#3f3545", accent: "#ff668a", secondary: "#d89be1", success: "#56d493"
    },
    contrast: {
      bg: "#000000", surface: "#111111", text: "#ffffff", muted: "#eeeeee",
      line: "#ffffff", accent: "#ffdf00", secondary: "#73d7ff", success: "#7dff8a"
    }
  };
  const storage = {
    async getItem(key) { return localStorage.getItem(key); },
    async setItem(key, value) { localStorage.setItem(key, value); }
  };
  function apply(name) {
    const selected = themes[name] || themes.light;
    const root = document.documentElement;
    Object.entries(selected).forEach(([key, value]) => root.style.setProperty(`--${key === "accent" ? "pink" : key === "secondary" ? "purple" : key === "success" ? "green" : key}`, value));
    root.dataset.theme = name;
    root.classList.toggle("dark", name === "dark" || name === "contrast");
  }
  async function initialize() {
    const saved = await storage.getItem("aureviaTheme");
    const firstTheme = saved || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    apply(firstTheme);
    return firstTheme;
  }
  window.AureviaTheme = { themes, storage, apply, initialize };
})();
