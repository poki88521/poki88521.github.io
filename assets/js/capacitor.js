(() => {
  const capForm = document.getElementById("capacitor-form");
  const capInput = document.getElementById("cap-code");
  const capError = document.getElementById("capacitor-error");
  const capResult = document.getElementById("capacitor-result");
  const capResultCode = document.getElementById("capacitor-result-code");
  const capValue = document.getElementById("capacitor-value");

  const cutoffForm = document.getElementById("cutoff-form");
  const cutoffRField = document.querySelector('.cutoff-field[data-field="r"]');
  const cutoffCField = document.querySelector('.cutoff-field[data-field="c"]');
  const cutoffError = document.getElementById("cutoff-error");
  const cutoffResult = document.getElementById("cutoff-result");
  const cutoffValue = document.getElementById("cutoff-value");
  const cutoffFormula = document.getElementById("cutoff-formula");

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

  function superscript(value) {
    return String(value)
      .split("")
      .map((char) => SUPERSCRIPT[char] ?? char)
      .join("");
  }

  function formatNumber(value, digits = 4) {
    return String(Number(value.toPrecision(digits)));
  }

  function hideCapOutput() {
    capError.hidden = true;
    capResult.hidden = true;
  }

  function hideCutoffOutput() {
    cutoffError.hidden = true;
    cutoffResult.hidden = true;
  }

  function capacitanceResult(pF) {
    if (pF >= 1e9) return `${formatNumber(pF / 1e9)} mF`;
    if (pF >= 1e6) return `${formatNumber(pF / 1e6)} µF`;
    if (pF >= 1e3) return `${formatNumber(pF / 1e3)} nF`;
    return `${formatNumber(pF)} pF`;
  }

  function formatFrequency(hz) {
    if (hz >= 1e9) return `${formatNumber(hz / 1e9, 5)} GHz`;
    if (hz >= 1e6) return `${formatNumber(hz / 1e6, 5)} MHz`;
    if (hz >= 1e3) return `${formatNumber(hz / 1e3, 5)} kHz`;
    return `${formatNumber(hz, 5)} Hz`;
  }

  function formatPower(n) {
    if (Number.isInteger(n)) return `×10${superscript(n)}`;
    return `×10^(${formatNumber(n, 6)})`;
  }

  function convertCapCode() {
    hideCapOutput();

    const code = capInput.value.trim();
    if (!/^[1-9]\d{2}$/.test(code)) {
      capError.textContent = "请输入 3 位电容代码，首位不能是 0，例如 103、104、105。";
      capError.hidden = false;
      return;
    }

    const significant = Number(code.slice(0, 2));
    const exponent = Number(code[2]);
    const pF = significant * 10 ** exponent;

    capResultCode.textContent = `代码 ${code}`;
    capValue.textContent = capacitanceResult(pF);
    capResult.hidden = false;
  }

  function getActiveMode(field) {
    return field.querySelector('.segmented__btn[aria-pressed="true"]').dataset.mode;
  }

  function setMode(field, mode) {
    field.querySelectorAll(".segmented__btn").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.mode === mode));
    });
    field.querySelectorAll(".cutoff-control").forEach((control) => {
      control.hidden = control.dataset.mode !== mode;
    });
  }

  function setCoefficient(field, value) {
    field.querySelector(".cutoff-field__controls > .input").value = value;
  }

  function switchMode(button) {
    const field = button.closest(".cutoff-field");
    const newMode = button.dataset.mode;
    const currentMode = getActiveMode(field);
    if (newMode === currentMode) return;

    const prefixSelect = field.querySelector("select");
    const exponentInput = field.querySelector(".input--exp");
    const coefficientInput = field.querySelector(".cutoff-field__controls > .input");

    if (newMode === "exponent") {
      exponentInput.value = prefixSelect.selectedOptions[0].dataset.exponent;
    } else {
      const rawExponent = exponentInput.value.trim();
      if (rawExponent !== "" && Number.isFinite(Number(rawExponent))) {
        const currentExponent = Number(rawExponent);
        const options = [...prefixSelect.options].map((option) => ({
          value: option.value,
          exponent: Number(option.dataset.exponent),
        }));
        let nearest = options[0];

        for (const option of options.slice(1)) {
          const difference = Math.abs(option.exponent - currentExponent);
          const nearestDifference = Math.abs(nearest.exponent - currentExponent);
          if (
            difference < nearestDifference - 1e-12 ||
            (Math.abs(difference - nearestDifference) <= 1e-12 && option.exponent > nearest.exponent)
          ) {
            nearest = option;
          }
        }

        if (nearest.exponent !== currentExponent) {
          const coefficient = Number(coefficientInput.value);
          if (Number.isFinite(coefficient) && coefficient > 0) {
            setCoefficient(field, formatNumber(coefficient * 10 ** (currentExponent - nearest.exponent), 10));
          }
        }

        prefixSelect.value = nearest.value;
        exponentInput.value = String(nearest.exponent);
      }
    }

    setMode(field, newMode);
    hideCutoffOutput();
  }

  function readCutoffField(field, unit) {
    const mode = getActiveMode(field);
    const coefficient = Number(field.querySelector(".cutoff-field__controls > .input").value);
    if (!Number.isFinite(coefficient) || coefficient <= 0) return null;

    if (mode === "prefix") {
      const selected = field.querySelector("select").selectedOptions[0];
      return {
        mode,
        coefficient,
        unit,
        valueText: `${formatNumber(coefficient, 5)} ${selected.textContent}`,
        factor: Number(selected.value),
      };
    }

    const entry = field.querySelector(".input--exp");
    const rawExponent = entry.value.trim();
    if (rawExponent === "") return null;

    const exponent = Number(rawExponent);
    const factor = 10 ** exponent;
    if (!Number.isFinite(exponent) || !Number.isFinite(factor) || factor <= 0) return null;

    return {
      mode,
      coefficient,
      unit,
      valueText: `${formatNumber(coefficient, 5)} ${formatPower(exponent)} ${unit}`,
      factor,
    };
  }

  function calculateCutoff() {
    hideCutoffOutput();

    const r = readCutoffField(cutoffRField, "Ω");
    const c = readCutoffField(cutoffCField, "F");

    if (!r || !c) {
      cutoffError.textContent = "请输入大于 0 的电阻、电容数值，并确认倍率指数 n。";
      cutoffError.hidden = false;
      return;
    }

    const rOhms = r.coefficient * r.factor;
    const cFarads = c.coefficient * c.factor;
    const hz = 1 / (2 * Math.PI * rOhms * cFarads);

    if (!Number.isFinite(rOhms) || !Number.isFinite(cFarads) || !Number.isFinite(hz) || hz <= 0) {
      cutoffError.textContent = "输入的数值超出可计算范围。";
      cutoffError.hidden = false;
      return;
    }

    const formatted = formatFrequency(hz);
    cutoffValue.textContent = `≈ ${formatted}`;
    cutoffFormula.textContent = `f_c = 1 / (2π × (${r.valueText}) × (${c.valueText})) ≈ ${formatted}`;
    cutoffResult.hidden = false;
  }

  capForm.addEventListener("submit", (event) => {
    event.preventDefault();
    convertCapCode();
  });

  capInput.addEventListener("input", hideCapOutput);

  document.querySelectorAll("[data-code]").forEach((button) => {
    button.addEventListener("click", () => {
      capInput.value = button.dataset.code;
      convertCapCode();
    });
  });

  cutoffForm.addEventListener("submit", (event) => {
    event.preventDefault();
    calculateCutoff();
  });

  cutoffForm.querySelectorAll(".segmented__btn").forEach((button) => {
    button.addEventListener("click", () => switchMode(button));
  });

  cutoffForm.addEventListener("input", hideCutoffOutput);
  cutoffForm.addEventListener("change", hideCutoffOutput);
})();
