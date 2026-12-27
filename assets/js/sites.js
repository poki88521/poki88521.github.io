(() => {
  const REQUIRED_HEADERS = ["网站名", "网站简介", "分类", "网址"];
  const TABLE_URL = "../data/sites.csv";

  const searchInput = document.getElementById("nav-search");
  const countEl = document.getElementById("nav-count");
  const groupsEl = document.getElementById("nav-groups");
  const emptyEl = document.getElementById("nav-empty");

  let entries = [];
  let loaded = false;

  function normalizeSiteUrl(raw) {
    const value = String(raw || "").trim();
    if (!value) return "";

    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`;
    try {
      const url = new URL(candidate);
      if (url.protocol !== "http:" && url.protocol !== "https:") return "";
      return url.href;
    } catch {
      return "";
    }
  }

  function displayHost(url) {
    try {
      return new URL(url).hostname.replace(/^www\./i, "");
    } catch {
      return url;
    }
  }

  function createSiteCard(entry) {
    const card = entry.url ? document.createElement("a") : document.createElement("div");
    card.className = entry.url ? "site-card" : "site-card site-card--plain";

    if (entry.url) {
      card.href = entry.url;
      card.target = "_blank";
      card.rel = "noopener noreferrer";
    }

    const name = document.createElement("span");
    name.className = "site-card__name";
    name.textContent = entry.name || "未命名网站";

    card.append(name);

    if (entry.description) {
      const description = document.createElement("span");
      description.className = "site-card__desc";
      description.textContent = entry.description;
      card.append(description);
    }

    const host = document.createElement("span");
    host.className = "site-card__host";
    host.textContent = entry.url ? `${displayHost(entry.url)} ↗` : "网址未填写";
    card.append(host);

    return card;
  }

  function createGroup(category, sites) {
    const section = document.createElement("section");
    section.className = "panel nav-group";

    const head = document.createElement("div");
    head.className = "panel__head";

    const headingWrap = document.createElement("div");
    const eyebrow = document.createElement("p");
    eyebrow.className = "panel__eyebrow";
    eyebrow.textContent = "CATEGORY";
    const heading = document.createElement("h2");
    heading.className = "panel__title";
    heading.textContent = category;
    headingWrap.append(eyebrow, heading);

    const count = document.createElement("span");
    count.className = "nav-group__count";
    count.textContent = `${sites.length} 个`;

    head.append(headingWrap, count);

    const body = document.createElement("div");
    body.className = "panel__body";
    const grid = document.createElement("div");
    grid.className = "site-grid";
    grid.append(...sites.map(createSiteCard));
    body.append(grid);

    section.append(head, body);
    return section;
  }

  function render() {
    if (!loaded) return;

    const query = searchInput.value.trim().toLowerCase();
    const matched = entries.filter((entry) => {
      const haystack = `${entry.name}\n${entry.description}\n${entry.category}\n${entry.url}`.toLowerCase();
      return query === "" || haystack.includes(query);
    });

    const groups = new Map();
    matched.forEach((entry) => {
      const category = entry.category || "未分类";
      if (!groups.has(category)) groups.set(category, []);
      groups.get(category).push(entry);
    });

    groupsEl.replaceChildren(...[...groups].map(([category, sites]) => createGroup(category, sites)));
    countEl.textContent = `共 ${matched.length} 个网站`;
    emptyEl.hidden = matched.length !== 0;

    if (matched.length === 0) {
      emptyEl.textContent = entries.length === 0 ? "表格里还没有网站。" : "没有找到相关网站。";
    }
  }

  function showLoadError(error) {
    loaded = false;
    searchInput.disabled = true;
    countEl.textContent = "读取失败";
    emptyEl.textContent = `表格读取失败：${error.message}。请通过 HTTP 访问页面（GitHub Pages 或本地服务器）。`;
    emptyEl.hidden = false;
  }

  async function load() {
    try {
      if (typeof window.loadCsvTable !== "function") {
        throw new Error("CSV 读取脚本未加载");
      }

      const table = await window.loadCsvTable(TABLE_URL);
      const missing = REQUIRED_HEADERS.filter((header) => !table.headers.includes(header));
      if (missing.length > 0) {
        throw new Error(`表格缺少表头：${missing.join("、")}`);
      }

      entries = table.rows
        .map((row) => ({
          name: row["网站名"] || "",
          description: row["网站简介"] || "",
          category: row["分类"] || "",
          url: normalizeSiteUrl(row["网址"] || ""),
        }))
        .filter((entry) => entry.name || entry.description || entry.category || entry.url);

      loaded = true;
      render();
    } catch (error) {
      showLoadError(error);
    }
  }

  searchInput.addEventListener("input", render);
  load();
})();
