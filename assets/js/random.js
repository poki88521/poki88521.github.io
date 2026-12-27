(() => {
  const form = document.getElementById("random-form");
  const minInput = document.getElementById("random-min");
  const maxInput = document.getElementById("random-max");
  const countInput = document.getElementById("random-count");
  const errorEl = document.getElementById("random-error");
  const resultLabel = document.getElementById("random-result-label");
  const outputEl = document.getElementById("random-output");
  const noteEl = document.getElementById("random-note");

  function resetResult() {
    resultLabel.textContent = "随机数";
    outputEl.classList.remove("random-output--multiple");
    outputEl.replaceChildren(Object.assign(document.createElement("span"), {
      className: "random-output__item",
      textContent: "—",
    }));
    noteEl.textContent = "点击“生成随机数”按钮";
    errorEl.hidden = true;
  }

  function renderResults(numbers) {
    const multiple = numbers.length > 1;
    outputEl.classList.toggle("random-output--multiple", multiple);
    resultLabel.textContent = multiple ? `随机数（共 ${numbers.length} 个）` : "随机数";
    outputEl.replaceChildren(
      ...numbers.map((number) => {
        const item = document.createElement("span");
        item.className = "random-output__item";
        item.textContent = String(number);
        return item;
      })
    );
  }

  function randomInteger(min, max) {
    const span = max - min + 1;

    if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function" && span <= 2 ** 32) {
      const limit = Math.floor((2 ** 32) / span) * span;
      const buffer = new Uint32Array(1);
      do {
        crypto.getRandomValues(buffer);
      } while (buffer[0] >= limit);
      return min + (buffer[0] % span);
    }

    return min + Math.floor(Math.random() * span);
  }

  function showError(message) {
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function generate() {
    resetResult();

    if (minInput.value.trim() === "" || maxInput.value.trim() === "" || countInput.value.trim() === "") {
      showError("请输入最小值、最大值和生成数量。");
      return;
    }

    const min = Number(minInput.value);
    const max = Number(maxInput.value);
    const count = Number(countInput.value);

    if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)) {
      showError("最小值和最大值都必须是整数。");
      return;
    }

    if (!Number.isSafeInteger(count) || count < 1 || count > 50) {
      showError("生成数量必须是 1 到 50 之间的整数。");
      return;
    }

    if (min > max) {
      showError("最小值不能大于最大值。");
      return;
    }

    const span = max - min + 1;
    if (!Number.isSafeInteger(span)) {
      showError("输入范围过大，请缩小范围。");
      return;
    }

    renderResults(Array.from({ length: count }, () => randomInteger(min, max)));
    noteEl.textContent = `范围：${min} – ${max}，共 ${count} 个`;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    generate();
  });

  [minInput, maxInput, countInput].forEach((input) => {
    input.addEventListener("input", resetResult);
  });
})();
