(function () {
  const config = window.modelConfig;

  if (!config) {
    throw new Error("model-config.js 未加载。");
  }

  const form = document.getElementById("calculator-form");
  const predictButton = document.getElementById("predict-button");
  const resetButton = document.getElementById("reset-button");
  const tabs = Array.from(document.querySelectorAll(".tab"));
  const panels = Array.from(document.querySelectorAll(".tab-panel"));
  const titleMap = {
    graphical: "图形摘要",
    numerical: "数值摘要",
    model: "模型摘要"
  };

  const outputRefs = {
    appTitle: document.getElementById("app-title"),
    appSubtitle: document.getElementById("app-subtitle"),
    modelBadge: document.getElementById("model-badge"),
    headlineProbability: document.getElementById("headline-probability"),
    riskLevel: document.getElementById("risk-level"),
    riskDescription: document.getElementById("risk-description"),
    linearPredictor: document.getElementById("linear-predictor"),
    totalPoints: document.getElementById("total-points"),
    meterPercent: document.getElementById("meter-percent"),
    riskMeterBar: document.getElementById("risk-meter-bar"),
    contributionChart: document.getElementById("contribution-chart"),
    numericalPrediction: document.getElementById("numerical-prediction"),
    numericalSummaryText: document.getElementById("numerical-summary-text"),
    equationName: document.getElementById("equation-name"),
    equationPreview: document.getElementById("equation-preview"),
    numericalTableBody: document.getElementById("numerical-table-body"),
    modelName: document.getElementById("model-name"),
    modelDescription: document.getElementById("model-description"),
    targetPopulation: document.getElementById("target-population"),
    outcomeLabel: document.getElementById("outcome-label"),
    coefficientList: document.getElementById("coefficient-list"),
    modelNotes: document.getElementById("model-notes"),
    resultTitle: document.getElementById("result-title")
  };

  function fallback(value, defaultValue) {
    return value === null || typeof value === "undefined" ? defaultValue : value;
  }

  function getAllFields() {
    const fields = [];
    config.sections.forEach((section) => {
      section.fields.forEach((field) => {
        fields.push(field);
      });
    });
    return fields;
  }

  function setupMeta() {
    document.title = config.meta.title;
    outputRefs.appTitle.textContent = config.meta.title;
    outputRefs.appSubtitle.textContent = config.meta.subtitle;
    outputRefs.modelBadge.textContent = config.meta.badge;
    outputRefs.equationName.textContent = config.predictor.equationLabel;
    outputRefs.equationPreview.textContent = config.predictor.equationPreview;
    outputRefs.modelName.textContent = config.meta.modelName;
    outputRefs.modelDescription.textContent = config.meta.description;
    outputRefs.targetPopulation.textContent = config.meta.targetPopulation;
    outputRefs.outcomeLabel.textContent = config.meta.outcomeLabel;
    outputRefs.modelNotes.textContent = config.meta.notes.join("\n");
    renderCoefficientSummary();
  }

  function createFieldMarkup(field) {
    const wrapper = document.createElement("div");
    wrapper.className = "form-field";
    wrapper.dataset.fieldId = field.id;

    if (field.type === "number") {
      wrapper.innerHTML = `
        <div class="field-label-row">
          <label for="${field.id}">${field.label}</label>
          <span class="field-unit">${field.unit || ""}</span>
        </div>
        <input
          id="${field.id}"
          name="${field.id}"
          type="number"
          min="${fallback(field.min, "")}"
          max="${fallback(field.max, "")}"
          step="${fallback(field.step, "any")}"
          value="${fallback(field.default, "")}"
        />
        ${field.help ? `<p class="field-help">${field.help}</p>` : ""}
      `;
      return wrapper;
    }

    if (field.type === "select") {
      const options = field.options
        .map(
          (option) => `
            <option value="${option.value}" ${
              option.value === field.default ? "selected" : ""
            }>
              ${option.label}
            </option>
          `
        )
        .join("");
      wrapper.innerHTML = `
        <div class="field-label-row">
          <label for="${field.id}">${field.label}</label>
          <span class="field-unit">${field.unit || ""}</span>
        </div>
        <select id="${field.id}" name="${field.id}">
          ${options}
        </select>
        ${field.help ? `<p class="field-help">${field.help}</p>` : ""}
      `;
      return wrapper;
    }

    if (field.type === "radio") {
      const choices = field.options
        .map(
          (option, index) => `
            <label class="choice-chip" for="${field.id}-${index}">
              <input
                id="${field.id}-${index}"
                type="radio"
                name="${field.id}"
                value="${option.value}"
                ${option.value === field.default ? "checked" : ""}
              />
              <span>${option.label}</span>
            </label>
          `
        )
        .join("");

      wrapper.innerHTML = `
        <div class="field-label-row">
          <span class="field-legend">${field.label}</span>
          <span class="field-unit">${field.unit || ""}</span>
        </div>
        <div class="choice-grid">
          ${choices}
        </div>
        ${field.help ? `<p class="field-help">${field.help}</p>` : ""}
      `;
      return wrapper;
    }

    throw new Error(`暂不支持字段类型: ${field.type}`);
  }

  function renderForm() {
    const fragment = document.createDocumentFragment();

    config.sections.forEach((section) => {
      const sectionEl = document.createElement("section");
      sectionEl.className = "field-section";

      const title = document.createElement("h3");
      title.className = "field-section-title";
      title.textContent = section.title;
      sectionEl.appendChild(title);

      section.fields.forEach((field) => {
        sectionEl.appendChild(createFieldMarkup(field));
      });

      fragment.appendChild(sectionEl);
    });

    form.innerHTML = "";
    form.appendChild(fragment);
  }

  function getFieldDefinition(fieldId) {
    const fields = getAllFields();
    return fields.find((field) => field.id === fieldId);
  }

  function getRawFormValues() {
    const values = {};

    config.sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.type === "number") {
          const input = document.getElementById(field.id);
          values[field.id] = input.value === "" ? null : Number(input.value);
          return;
        }

        if (field.type === "select") {
          values[field.id] = document.getElementById(field.id).value;
          return;
        }

        if (field.type === "radio") {
          const checked = form.querySelector(`input[name="${field.id}"]:checked`);
          values[field.id] = checked ? checked.value : null;
        }
      });
    });

    return values;
  }

  function resolveFieldValue(field, rawValue) {
    if (field.type === "number") {
      const contribution =
        typeof field.contribution === "function"
          ? field.contribution(rawValue)
          : (field.coefficient || 0) * Number(rawValue || 0);
      return {
        inputText: fallback(rawValue, "--"),
        encodedValue: Number(rawValue || 0),
        contribution,
        sortKey: Math.abs(contribution)
      };
    }

    const selected = field.options.find((option) => option.value === rawValue) || field.options[0];
    const encodedValue =
      typeof selected.encoded !== "undefined" ? selected.encoded : selected.value;
    const contribution =
      typeof selected.contribution === "function"
        ? selected.contribution(rawValue)
        : typeof selected.contribution !== "undefined"
          ? Number(selected.contribution || 0)
          : Number(field.coefficient || 0) * Number(encodedValue || 0);

    return {
      inputText: selected ? selected.label : "--",
      encodedValue: encodedValue,
      contribution: contribution,
      sortKey: Math.abs(Number(contribution || 0))
    };
  }

  function logistic(value) {
    return 1 / (1 + Math.exp(-value));
  }

  function getPrediction(linearPredictor) {
    if (config.predictor.type === "logistic") {
      return logistic(linearPredictor);
    }

    if (typeof config.predictor.transform === "function") {
      return config.predictor.transform(linearPredictor);
    }

    return linearPredictor;
  }

  function getRiskBand(probability) {
    return (
      config.predictor.riskBands.find((band) => probability <= band.max) ||
      config.predictor.riskBands[config.predictor.riskBands.length - 1]
    );
  }

  function formatPercent(value) {
    return `${(value * 100).toFixed(1)}%`;
  }

  function computeResult() {
    const rawValues = getRawFormValues();
    const details = [];
    let linearPredictor = Number(config.predictor.intercept || 0);

    Object.keys(rawValues).forEach((fieldId) => {
      const field = getFieldDefinition(fieldId);
      const detail = resolveFieldValue(field, rawValues[fieldId]);
      linearPredictor += detail.contribution;
      details.push({
        id: fieldId,
        label: field.label,
        ...detail
      });
    });

    const probability = getPrediction(linearPredictor);
    const band = getRiskBand(probability);
    const maxContribution = Math.max(
      ...details.map((detail) => Math.abs(detail.contribution)),
      0.0001
    );
    const totalPoints = details.reduce(
      (sum, detail) => sum + (Math.abs(detail.contribution) / maxContribution) * 25,
      0
    );

    return {
      probability,
      band,
      linearPredictor,
      totalPoints,
      details: details.sort((a, b) => b.sortKey - a.sortKey)
    };
  }

  function renderContributionChart(details) {
    if (!details.length) {
      outputRefs.contributionChart.innerHTML =
        '<div class="empty-state">暂无可显示的变量贡献。</div>';
      return;
    }

    const maxAbs = Math.max(...details.map((detail) => Math.abs(detail.contribution)), 0.0001);

    outputRefs.contributionChart.innerHTML = details
      .map((detail) => {
        const width = (Math.abs(detail.contribution) / maxAbs) * 50;
        const isPositive = detail.contribution >= 0;
        const left = isPositive ? 50 : 50 - width;
        const value = detail.contribution.toFixed(3);

        return `
          <div class="contribution-row">
            <div class="contribution-label">${detail.label}</div>
            <div class="contribution-track">
              <div class="contribution-zero"></div>
              <div
                class="contribution-bar ${isPositive ? "positive" : "negative"}"
                style="left:${left}%; width:${width}%;"
              ></div>
            </div>
            <div class="contribution-value">${value}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderNumericalTable(details) {
    outputRefs.numericalTableBody.innerHTML = details
      .map(
        (detail) => `
          <tr>
            <td>${detail.label}</td>
            <td>${detail.inputText}</td>
            <td>${detail.encodedValue}</td>
            <td><strong>${detail.contribution.toFixed(3)}</strong></td>
          </tr>
        `
      )
      .join("");
  }

  function renderCoefficientSummary() {
    const items = [];
    items.push(`
      <div class="coefficient-item">
        <span>Intercept</span>
        <strong>${Number(config.predictor.intercept || 0).toFixed(3)}</strong>
      </div>
    `);

    config.sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (typeof field.coefficient !== "undefined") {
          const suffix = field.type === "number" ? " / unit" : "";
          items.push(`
            <div class="coefficient-item">
              <span>${field.label}</span>
              <strong>${Number(field.coefficient || 0).toFixed(3)}${suffix}</strong>
            </div>
          `);
          return;
        }

        field.options.forEach((option) => {
          items.push(`
            <div class="coefficient-item">
              <span>${field.label}: ${option.label}</span>
              <strong>${Number(option.contribution || 0).toFixed(3)}</strong>
            </div>
          `);
        });
      });
    });

    items.push(
      '<p class="coefficient-note">若你有正式模型结果，我可以把这里替换为真实系数、OR/HR、95%CI 与变量注释。</p>'
    );

    outputRefs.coefficientList.innerHTML = items.join("");
  }

  function renderResult() {
    const result = computeResult();
    outputRefs.headlineProbability.textContent = formatPercent(result.probability);
    outputRefs.riskLevel.textContent = result.band.label;
    outputRefs.riskDescription.textContent = result.band.description;
    outputRefs.linearPredictor.textContent = result.linearPredictor.toFixed(3);
    outputRefs.totalPoints.textContent = result.totalPoints.toFixed(1);
    outputRefs.meterPercent.textContent = formatPercent(result.probability);
    outputRefs.riskMeterBar.style.width = `${Math.min(result.probability * 100, 100)}%`;
    outputRefs.numericalPrediction.textContent = formatPercent(result.probability);
    outputRefs.numericalSummaryText.textContent = `模型预测 ${
      config.meta.outcomeLabel
    } 为 ${formatPercent(result.probability)}，当前分层为“${result.band.label}”。`;
    renderContributionChart(result.details);
    renderNumericalTable(result.details);
  }

  function activateTab(tabName) {
    tabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.tab === tabName);
    });

    panels.forEach((panel) => {
      panel.classList.toggle("active", panel.dataset.panel === tabName);
    });

    outputRefs.resultTitle.textContent = titleMap[tabName] || "结果输出";
  }

  function resetForm() {
    config.sections.forEach((section) => {
      section.fields.forEach((field) => {
        if (field.type === "number" || field.type === "select") {
          document.getElementById(field.id).value = fallback(field.default, "");
          return;
        }

        if (field.type === "radio") {
          const target = form.querySelector(
            `input[name="${field.id}"][value="${field.default}"]`
          );
          if (target) {
            target.checked = true;
          }
        }
      });
    });

    renderResult();
  }

  function bindEvents() {
    predictButton.addEventListener("click", renderResult);
    resetButton.addEventListener("click", resetForm);

    tabs.forEach((tab) => {
      tab.addEventListener("click", () => activateTab(tab.dataset.tab));
    });

    form.addEventListener("change", renderResult);
    form.addEventListener("input", (event) => {
      if (event.target.matches('input[type="number"]')) {
        renderResult();
      }
    });
  }

  renderForm();
  setupMeta();
  bindEvents();
  renderResult();
})();
