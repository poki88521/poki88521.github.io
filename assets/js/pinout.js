(() => {
  const REQUIRED_HEADERS = ["芯片名", "芯片类型", "基本信息", "图片路径"];
  const TABLE_URL = "../../data/pinout.csv";
  const ROOT_URL = new URL("../../", window.location.href);

  const searchInput = document.getElementById("pinout-search");
  const countEl = document.getElementById("pinout-count");
  const listEl = document.getElementById("pinout-list");
  const emptyEl = document.getElementById("pinout-empty");

  let entries = [];
  let loaded = false;

  function resolveImagePath(path) {
    if (!path) return "";
    try {
      return new URL(path, ROOT_URL).href;
    } catch {
      return "";
    }
  }

  function render() {
    if (!loaded) return;

    const query = searchInput.value.trim().toLowerCase();
    const matched = entries.filter((entry) => {
      const haystack = `${entry.name}\n${entry.type}\n${entry.info}`.toLowerCase();
      return query === "" || haystack.includes(query);
    });

    listEl.replaceChildren(...matched.map(createPost));
    countEl.textContent = `共 ${matched.length} 条芯片资料`;
    emptyEl.hidden = matched.length !== 0;

    if (matched.length === 0) {
      emptyEl.textContent = entries.length === 0 ? "表格里还没有芯片资料。" : "没有找到相关芯片资料。";
    }
  }

  function createPost(entry) {
    const article = document.createElement("article");
    article.className = "panel pinout-post";

    const head = document.createElement("div");
    head.className = "panel__head";
    const headingWrap = document.createElement("div");
    const heading = document.createElement("h2");
    heading.className = "panel__title";
    heading.textContent = entry.name || "未命名芯片";
    headingWrap.append(heading);
    head.append(headingWrap);

    const body = document.createElement("div");
    body.className = "panel__body";

    if (entry.type) {
      const type = document.createElement("p");
      type.className = "pinout-post__type";
      type.textContent = entry.type;
      body.append(type);
    }

    if (entry.info) {
      const text = document.createElement("p");
      text.className = "pinout-post__text";
      text.textContent = entry.info;
      body.append(text);
    }

    const imageUrl = resolveImagePath(entry.image);
    if (imageUrl) {
      const image = document.createElement("img");
      image.className = "pinout-post__image";
      image.src = imageUrl;
      image.alt = entry.name ? `${entry.name} 引脚图` : "芯片引脚图";
      image.loading = "lazy";
      image.decoding = "async";
      body.append(image);
    }

    article.append(head, body);
    return article;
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
          name: row["芯片名"] || "",
          type: row["芯片类型"] || "",
          info: row["基本信息"] || "",
          image: row["图片路径"] || "",
        }))
        .filter((entry) => entry.name || entry.type || entry.info || entry.image);

      loaded = true;
      render();
    } catch (error) {
      showLoadError(error);
    }
  }

  searchInput.addEventListener("input", render);
  load();
})();
