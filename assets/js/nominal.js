(() => {
  const E24 = [1.0, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2.0, 2.2, 2.4, 2.7, 3.0, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];

  const form = document.getElementById("nominal-form");
  const valueInput = document.getElementById("nominal-value");
  const unitSelect = document.getElementById("nominal-unit");
  const errorEl = document.getElementById("nominal-error");
  const resultEl = document.getElementById("nominal-result");
  const resultValue = document.getElementById("nominal-result-value");
  const resultNote = document.getElementById("nominal-result-note");
  const tableBody = document.getElementById("nominal-table-body");

  function formatNumber(value, digits = 4) {
    return String(Number(value.toPrecision(digits)));
  }

  function formatOhms(ohms) {
    if (ohms >= 1e9) return `${formatNumber(ohms / 1e9)} GΩ`;
    if (ohms >= 1e6) return `${formatNumber(ohms / 1e6)} MΩ`;
    if (ohms >= 1e3) return `${formatNumber(ohms / 1e3)} kΩ`;
    return `${formatNumber(ohms)} Ω`;
  }

  function renderTable() {
    tableBody.replaceChildren();

    for (let offset = 0; offset < E24.length; offset += 4) {
      const row = document.createElement("tr");
      E24.slice(offset, offset + 4).forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value.toFixed(1);
        row.append(cell);
      });
      tableBody.append(row);
    }
  }

  function normalizeDecade(ohms) {
    let exponent = Math.floor(Math.log10(ohms));
    let base = 10 ** exponent;

    while (ohms / base >= 10) {
      exponent += 1;
      base *= 10;
    }
    while (ohms / base < 1) {
      exponent -= 1;
      base /= 10;
    }

    return base;
  }

  function findNearest(ohms) {
    const base = normalizeDecade(ohms);
    const candidates = [...E24.map((value) => value * base), 10 * base];
    let best = candidates[0];
    let bestError = Math.abs(best - ohms) / ohms;

    for (const candidate of candidates.slice(1)) {
      const error = Math.abs(candidate - ohms) / ohms;
      if (error < bestError - 1e-12 || (Math.abs(error - bestError) <= 1e-12 && candidate > best)) {
        best = candidate;
        bestError = error;
      }
    }

    return best;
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

  function lookup() {
    hideOutput();

    const value = Number(valueInput.value);
    const unit = Number(unitSelect.value);

    if (!Number.isFinite(value) || value <= 0) {
      showError("请输入大于 0 的目标阻值。");
      return;
    }

    const ohms = value * unit;
    const nearest = findNearest(ohms);
    const isExact = Math.abs(nearest - ohms) / ohms < 1e-9;

    resultValue.textContent = formatOhms(nearest);

    if (isExact) {
      resultNote.textContent = `目标 ${formatOhms(ohms)}；输入本身就是 5% 标称值。`;
    } else {
      const deviation = ((nearest - ohms) / ohms) * 100;
      const sign = deviation > 0 ? "+" : "";
      resultNote.textContent = `目标 ${formatOhms(ohms)}，偏差 ${sign}${deviation.toFixed(2)}%。`;
    }

    resultEl.hidden = false;
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    lookup();
  });

  [valueInput, unitSelect].forEach((control) => {
    control.addEventListener("input", hideOutput);
    control.addEventListener("change", hideOutput);
  });

  renderTable();
})();
