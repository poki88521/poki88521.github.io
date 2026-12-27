(() => {
  const COLORS = [
    { id: "black", name: "黑", hex: "#151917", digit: 0, tolerance: null, exponent: 0 },
    { id: "brown", name: "棕", hex: "#7a4a24", digit: 1, tolerance: 1, exponent: 1 },
    { id: "red", name: "红", hex: "#d84335", digit: 2, tolerance: 2, exponent: 2 },
    { id: "orange", name: "橙", hex: "#f08a24", digit: 3, tolerance: null, exponent: 3 },
    { id: "yellow", name: "黄", hex: "#f2d53c", digit: 4, tolerance: null, exponent: 4 },
    { id: "green", name: "绿", hex: "#3ca25a", digit: 5, tolerance: 0.5, exponent: 5 },
    { id: "blue", name: "蓝", hex: "#3970d6", digit: 6, tolerance: 0.25, exponent: 6 },
    { id: "violet", name: "紫", hex: "#8d5bd0", digit: 7, tolerance: 0.1, exponent: 7 },
    { id: "gray", name: "灰", hex: "#9aa19e", digit: 8, tolerance: 0.05, exponent: 8 },
    { id: "white", name: "白", hex: "#f5f5f0", digit: 9, tolerance: null, exponent: 9 },
    { id: "gold", name: "金", hex: "#d4ad6b", digit: null, tolerance: 5, exponent: -1 },
    { id: "silver", name: "银", hex: "#c9d0cd", digit: null, tolerance: 10, exponent: -2 },
  ];

  const MODES = {
    4: {
      roles: ["digit", "digit", "multiplier", "tolerance"],
      labels: ["第一环", "第二环", "倍率", "误差"],
      vars: ["a", "b", "n", "e"],
      toleranceIds: ["gold", "silver"],
      formula: "R = (10a + b) × 10ⁿ Ω，±e%",
    },
    5: {
      roles: ["digit", "digit", "digit", "multiplier", "tolerance"],
      labels: ["第一环", "第二环", "第三环", "倍率", "误差"],
      vars: ["a", "b", "c", "n", "e"],
      toleranceIds: ["brown", "red", "green", "blue", "violet", "gray", "gold", "silver"],
      formula: "R = (100a + 10b + c) × 10ⁿ Ω，±e%",
    },
  };

  const SUPERSCRIPT = {
    "-": "⁻",
    0: "⁰",
    1: "¹",
    2: "²",
    3: "³",
    4: "⁴",
    5: "⁵",
    6: "⁶",
    7: "⁷",
    8: "⁸",
    9: "⁹",
  };

  const bandList = document.getElementById("band-list");
  const errorEl = document.getElementById("resistor-error");
  const resultEl = document.getElementById("resistor-result");
  const resultLabel = document.getElementById("resistor-result-label");
  const resultValue = document.getElementById("resistor-value");
  const resultTolerance = document.getElementById("resistor-tolerance");
  const resultFormula = document.getElementById("resistor-formula");
  const confirmButton = document.getElementById("resistor-confirm");
  const formulaLine = document.getElementById("resistor-formula-line");
  const colorTableBody = document.getElementById("color-table-body");

  const reverseForm = document.getElementById("resistor-reverse-form");
  const reverseValue = document.getElementById("reverse-value");
  const reverseUnit = document.getElementById("reverse-unit");
  const reverseRings = document.getElementById("reverse-rings");
  const reverseError = document.getElementById("reverse-error");
  const reverseResult = document.getElementById("reverse-result");
  const reverseResultLabel = document.getElementById("reverse-result-label");
  const reverseResultBands = document.getElementById("reverse-result-bands");
  const reverseResultNote = document.getElementById("reverse-result-note");

  const smdForm = document.getElementById("smd-form");
  const smdInput = document.getElementById("smd-code");
  const smdError = document.getElementById("smd-error");
  const smdResult = document.getElementById("smd-result");
  const smdValue = document.getElementById("smd-value");
  const smdNote = document.getElementById("smd-note");

  let mode = 4;
  let selected = [null, null, null, null];

  function superscript(value) {
    return String(value)
      .split("")
      .map((char) => SUPERSCRIPT[char] ?? char)
      .join("");
  }

  function formatNumber(value, digits = 4) {
    return String(Number(value.toPrecision(digits)));
  }

  function formatMultiplier(exponent) {
    if (exponent === -1) return "×0.1";
    if (exponent === -2) return "×0.01";
    return `×10${superscript(exponent)}`;
  }

  function allowedColors(role, index) {
    if (role === "digit") {
      return COLORS.filter((color) => color.digit !== null && !(index === 0 && color.id === "black"));
    }
    if (role === "multiplier") return COLORS;
    return MODES[mode].toleranceIds
      .map((id) => COLORS.find((color) => color.id === id))
      .filter(Boolean);
  }

  function hideOutput() {
    errorEl.hidden = true;
    resultEl.hidden = true;
  }

  function showError(message) {
    resultEl.hidden = true;
    errorEl.textContent = message;
    errorEl.hidden = false;
  }

  function renderBands() {
    const definition = MODES[mode];
    formulaLine.textContent = definition.formula;
    bandList.replaceChildren();

    definition.roles.forEach((role, index) => {
      const band = document.createElement("div");
      band.className = "band";
      band.dataset.index = String(index);

      const label = document.createElement("div");
      label.className = "band__label";
      label.append(document.createTextNode(`${definition.labels[index]} `));
      const variable = document.createElement("span");
      variable.className = "band__var";
      variable.textContent = definition.vars[index];
      label.append(variable);

      const swatches = document.createElement("div");
      swatches.className = "band__swatches";

      allowedColors(role, index).forEach((color) => {
        const button = document.createElement("button");
        button.className = "swatch";
        button.type = "button";
        button.dataset.color = color.id;
        button.setAttribute("aria-pressed", String(selected[index] === color.id));

        const chip = document.createElement("span");
        chip.className = "swatch__chip";
        chip.style.setProperty("--swatch", color.hex);

        const name = document.createElement("span");
        name.className = "swatch__name";
        name.textContent = color.name;

        button.append(chip, name);
        swatches.append(button);
      });

      band.append(label, swatches);
      bandList.append(band);
    });
  }

  function renderColorTable() {
    colorTableBody.replaceChildren();

    COLORS.forEach((color) => {
      const row = document.createElement("tr");

      const colorCell = document.createElement("th");
      colorCell.scope = "row";
      const dot = document.createElement("span");
      dot.className = "color-dot";
      dot.style.setProperty("--swatch", color.hex);
      colorCell.append(dot, document.createTextNode(color.name));

      const digitCell = document.createElement("td");
      digitCell.textContent = color.digit === null ? "—" : String(color.digit);

      const multiplierCell = document.createElement("td");
      multiplierCell.textContent = formatMultiplier(color.exponent);

      const toleranceCell = document.createElement("td");
      toleranceCell.textContent = color.tolerance === null ? "—" : `±${formatNumber(color.tolerance)}%`;

      row.append(colorCell, digitCell, multiplierCell, toleranceCell);
      colorTableBody.append(row);
    });
  }

  function formatOhms(ohms) {
    if (ohms >= 1e9) return `${formatNumber(ohms / 1e9)} GΩ`;
    if (ohms >= 1e6) return `${formatNumber(ohms / 1e6)} MΩ`;
    if (ohms >= 1e3) return `${formatNumber(ohms / 1e3)} kΩ`;
    return `${formatNumber(ohms)} Ω`;
  }

  function confirmSelection() {
    if (selected.some((colorId) => colorId === null)) {
      showError(`请先为 ${mode} 个色环都选择颜色。`);
      return;
    }

    const colors = selected.map((colorId) => COLORS.find((color) => color.id === colorId));
    const digitColors = colors.slice(0, mode === 4 ? 2 : 3);
    const multiplier = colors[digitColors.length];
    const tolerance = colors[colors.length - 1];
    const digits = digitColors.map((color) => color.digit).join("");
    const rawValue = Number(digits);
    const ohms = rawValue * 10 ** multiplier.exponent;

    resultLabel.textContent = `${mode} 环电阻`;
    resultValue.textContent = formatOhms(ohms);
    resultTolerance.textContent = `±${formatNumber(tolerance.tolerance)}%`;
    resultFormula.textContent = `${rawValue} × 10${superscript(multiplier.exponent)} Ω = ${formatOhms(ohms)}`;
    errorEl.hidden = true;
    resultEl.hidden = false;
  }

  bandList.addEventListener("click", (event) => {
    const button = event.target.closest(".swatch");
    if (!button) return;

    const band = button.closest(".band");
    const index = Number(band.dataset.index);
    selected[index] = button.dataset.color;

    band.querySelectorAll(".swatch").forEach((swatch) => {
      swatch.setAttribute("aria-pressed", String(swatch === button));
    });

    hideOutput();
  });

  document.querySelectorAll(".segmented__btn").forEach((button) => {
    button.addEventListener("click", () => {
      const nextMode = Number(button.dataset.mode);
      if (nextMode === mode) return;

      mode = nextMode;
      selected = new Array(MODES[mode].roles.length).fill(null);

      document.querySelectorAll(".segmented__btn").forEach((modeButton) => {
        modeButton.setAttribute("aria-pressed", String(modeButton === button));
      });

      hideOutput();
      renderBands();
    });
  });

  confirmButton.addEventListener("click", confirmSelection);

  function seriesDigits(count, significantDigits) {
    const set = new Set();
    const scale = 10 ** (significantDigits - 1);
    for (let index = 0; index < count; index += 1) {
      set.add(Math.round(10 ** (index / count) * scale));
    }
    return set;
  }

  const E24_2 = new Set([
    10, 11, 12, 13, 15, 16, 18, 20, 22, 24, 27, 30, 33, 36, 39, 43, 47, 51, 56, 62, 68, 75, 82, 91,
  ]);
  const E24_3 = new Set([...E24_2].map((value) => value * 10));
  const E48_3 = seriesDigits(48, 3);
  const E96_3 = seriesDigits(96, 3);
  const E192_3 = seriesDigits(192, 3);
  const NOMINAL_5 = new Set([...E24_3, ...E48_3, ...E96_3, ...E192_3]);
  const EIA96_VALUES = [...E96_3].sort((a, b) => a - b);
  const EIA96_MULTIPLIERS = {
    A: 0,
    B: 1,
    C: 2,
    D: 3,
    E: 4,
    F: 5,
    G: 6,
    H: 7,
    X: -1,
    Y: -2,
    Z: -3,
  };

  function normalizeDigits(ohms, significantDigits) {
    if (!Number.isFinite(ohms) || ohms <= 0) return null;

    let exponent = Math.floor(Math.log10(ohms));
    let power = exponent - (significantDigits - 1);
    let scaled = ohms / 10 ** power;
    let digits = Math.round(scaled);

    if (Math.abs(scaled - digits) > 1e-7) return null;

    if (digits >= 10 ** significantDigits) {
      power += 1;
      digits = Math.round(ohms / 10 ** power);
    }

    if (Math.abs(ohms - digits * 10 ** power) > Math.max(1e-9, Math.abs(ohms) * 1e-9)) {
      return null;
    }

    return { digits, exponent: power };
  }

  function hideReverseOutput() {
    reverseError.hidden = true;
    reverseResult.hidden = true;
  }

  function showReverseError(message) {
    reverseResult.hidden = true;
    reverseError.textContent = message;
    reverseError.hidden = false;
  }

  function convertToBands() {
    hideReverseOutput();

    const value = Number(reverseValue.value);
    const unit = Number(reverseUnit.value);
    const ringCount = Number(reverseRings.value);

    if (!Number.isFinite(value) || value <= 0) {
      showReverseError("请输入大于 0 的电阻值。");
      return;
    }

    const ohms = value * unit;
    const significantDigits = ringCount === 4 ? 2 : 3;
    const normalized = normalizeDigits(ohms, significantDigits);

    if (!normalized) {
      showReverseError(`这个阻值无法精确写成 ${significantDigits} 位有效数字的标称阻值。`);
      return;
    }

    if (normalized.exponent < -2 || normalized.exponent > 9) {
      showReverseError("这个阻值的倍率超出当前色环可表示的范围。");
      return;
    }

    const allowed = ringCount === 4 ? E24_2 : NOMINAL_5;
    if (!allowed.has(normalized.digits)) {
      const series = ringCount === 4 ? "E24" : "E24 / E48 / E96 / E192";
      showReverseError(`这个阻值不是 ${ringCount} 环色环支持的标称值（${series}）。`);
      return;
    }

    const digitColors = String(normalized.digits)
      .split("")
      .map((digit) => COLORS.find((color) => color.digit === Number(digit)));
    const multiplierColor = COLORS.find((color) => color.exponent === normalized.exponent);
    const toleranceColor = COLORS.find((color) => color.id === (ringCount === 4 ? "gold" : "brown"));
    const rings = [...digitColors, multiplierColor, toleranceColor];

    reverseResultLabel.textContent = `${formatOhms(ohms)} → ${ringCount} 环色环`;
    reverseResultBands.replaceChildren(
      ...rings.map((color) => {
        const band = document.createElement("span");
        band.className = "result-band";
        const dot = document.createElement("span");
        dot.className = "color-dot";
        dot.style.setProperty("--swatch", color.hex);
        band.append(dot, document.createTextNode(color.name));
        return band;
      })
    );
    reverseResultNote.textContent = `默认误差：${ringCount === 4 ? "金（±5%）" : "棕（±1%）"}`;
    reverseResult.hidden = false;
  }

  reverseForm.addEventListener("submit", (event) => {
    event.preventDefault();
    convertToBands();
  });

  [reverseValue, reverseUnit, reverseRings].forEach((control) => {
    control.addEventListener("input", hideReverseOutput);
    control.addEventListener("change", hideReverseOutput);
  });

  function hideSmdOutput() {
    smdError.hidden = true;
    smdResult.hidden = true;
  }

  function showSmdError(message) {
    smdResult.hidden = true;
    smdError.textContent = message;
    smdError.hidden = false;
  }

  function decodeSmdCode(rawCode) {
    const code = rawCode.trim().toUpperCase();
    if (!code) return null;

    if (/^0+$/.test(code) && code.length <= 4) {
      return { ohms: 0, note: "0Ω 跳线" };
    }

    let match = /^(\d{2})([A-HXYZ])$/.exec(code);
    if (match) {
      const index = Number(match[1]);
      if (index < 1 || index > 96) return null;

      const base = EIA96_VALUES[index - 1];
      const exponent = EIA96_MULTIPLIERS[match[2]];
      if (!Number.isFinite(base) || !Number.isFinite(exponent)) return null;

      return {
        ohms: base * 10 ** exponent,
        note: `EIA-96：${match[1]} → ${base}，${match[2]} → ×10${superscript(exponent)}`,
      };
    }

    match = /^(\d*)([RKM])(\d*)$/.exec(code);
    if (match) {
      const integer = match[1];
      const fraction = match[3];
      if (!integer && !fraction) return null;

      const marker = match[2];
      const multiplier = marker === "R" ? 1 : marker === "K" ? 1e3 : 1e6;
      const value = Number(`${integer || "0"}.${fraction || "0"}`);
      const ohms = value * multiplier;
      if (!Number.isFinite(ohms)) return null;

      return { ohms, note: `${marker} 小数点记法` };
    }

    if (/^\d{3}$/.test(code)) {
      const significant = Number(code.slice(0, 2));
      const exponent = Number(code[2]);
      return {
        ohms: significant * 10 ** exponent,
        note: `3 位数字码：${significant} × 10${superscript(exponent)} Ω`,
      };
    }

    if (/^\d{4}$/.test(code)) {
      const significant = Number(code.slice(0, 3));
      const exponent = Number(code[3]);
      return {
        ohms: significant * 10 ** exponent,
        note: `4 位数字码：${significant} × 10${superscript(exponent)} Ω`,
      };
    }

    return null;
  }

  function convertSmdCode() {
    hideSmdOutput();

    const code = smdInput.value.trim();
    if (!code) {
      showSmdError("请输入贴片电阻代码。");
      return;
    }

    const decoded = decodeSmdCode(code);
    if (!decoded) {
      showSmdError("无法识别的贴片代码。支持 3/4 位数字码、R/K/M 小数点记法和 EIA-96（如 01C）。");
      return;
    }

    smdValue.textContent = formatOhms(decoded.ohms);
    smdNote.textContent = decoded.note;
    smdResult.hidden = false;
  }

  smdForm.addEventListener("submit", (event) => {
    event.preventDefault();
    convertSmdCode();
  });

  smdInput.addEventListener("input", hideSmdOutput);

  renderColorTable();
  renderBands();
})();
