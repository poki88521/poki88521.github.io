(() => {
  const root = document.documentElement.dataset.contentRoot || "./";

  function resolve(content, path) {
    return path.split(".").reduce((value, key) => {
      if (value !== null && value !== undefined && typeof value === "object") {
        return value[key];
      }
      return undefined;
    }, content);
  }

  async function applyContent() {
    try {
      const response = await fetch(`${root}data/content.json?_=${Date.now()}`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }

      const content = await response.json();

      document.querySelectorAll("[data-content]").forEach((element) => {
        const value = resolve(content, element.dataset.content);
        if (typeof value === "string") {
          element.textContent = value;
        }
      });

      document.querySelectorAll("[data-content-placeholder]").forEach((element) => {
        const value = resolve(content, element.dataset.contentPlaceholder);
        if (typeof value === "string") {
          element.setAttribute("placeholder", value);
        }
      });

      document.documentElement.dataset.contentLoaded = "true";
    } catch (error) {
      console.warn("界面文字 JSON 未读取，继续使用 HTML 默认文字。", error);
    }
  }

  applyContent();
})();
