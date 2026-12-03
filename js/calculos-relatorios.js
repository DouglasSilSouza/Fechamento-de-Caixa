import {
  STORAGE_KEYS,
  SIZE_ITEMS,
  formatCurrency,
  parseCurrency,
  attachCurrencyMask,
  getSavedPrices,
} from "./validar-inputs.js";

const currentDateEl = document.querySelector("#current-date");
const itemRows = document.querySelectorAll(".item-row[data-item]");
const totalVendidosTamanhosEl = document.querySelector("#qtd-vendidos-tamanhos");
const totalRestantesTamanhosEl = document.querySelector("#item-restante-subtotal");
const subtotalTamanhosEl = document.querySelector("#valores-subtotal");
const statusPulseirasEl = document.querySelector("#status-pulseiras");

const creditInput = document.querySelector("#card-credit");
const debitInput = document.querySelector("#card-debit");
const pixInput = document.querySelector("#pix");
const cashInput = document.querySelector("#cash");
const paymentInputs = [creditInput, debitInput, pixInput, cashInput];

const totalVendidoEl = document.querySelector("#total-vendido");
const totalRecebidoEl = document.querySelector("#total-recebido");
const statusCaixaEl = document.querySelector("#status-caixa");
const diferencaCaixaEl = document.querySelector("#diferenca-caixa");
const statusCaixaTextoEl = document.querySelector("#status-caixa-texto");
const sugestaoAjusteEl = document.querySelector("#sugestao-ajuste");

const MAX_AUTO_ADJUST_QTD = 5;

const btnClear = document.querySelector("#btn-clear");
const btnCopyWhatsapp = document.querySelector("#btn-copy-whatsapp");
const btnPrint = document.querySelector("#btn-print");

const btnOpenCalc = document.querySelector("#btn-open-calc");
const btnCalcFields = document.querySelectorAll(".btn-calc-field");
const calcModalEl = document.querySelector("#calc-modal");
const calcMethodTabs = calcModalEl?.querySelectorAll("[data-calc-method]") ?? [];
const calcCurrentFieldValueEl = document.querySelector("#calc-current-field-value");
const calcExpressionInput = document.querySelector("#calc-expression");
const calcAddBtn = document.querySelector("#calc-add-btn");
const calcExpressionPreviewEl = document.querySelector("#calc-expression-preview");
const calcClearListBtn = document.querySelector("#calc-clear-list");
const calcTapeEl = document.querySelector("#calc-tape");
const calcTotalEl = document.querySelector("#calc-total");
const calcAddToFieldBtn = document.querySelector("#calc-add-to-field");
const calcApplyFieldBtn = document.querySelector("#calc-apply-field");

const PAYMENT_METHODS = {
  credit: { label: "Cartão de Crédito", input: creditInput },
  debit: { label: "Cartão de Débito", input: debitInput },
  pix: { label: "PIX", input: pixInput },
  cash: { label: "Dinheiro (Voucher)", input: cashInput },
};

let paymentEntries = {
  credit: [],
  debit: [],
  pix: [],
  cash: [],
};
let activeCalcMethod = "credit";

const ITEM_NAMES = {
  pulseiras: "Pulseiras",
  pp: "PP",
  p: "P",
  m: "M",
  g: "G",
  gg: "GG",
  copos: "Copos",
};

let currentPrices = getSavedPrices() ?? {};
let lastOverSellAlertAt = 0;

const notifyToast = (title, icon = "success") => {
  if (window.Swal) {
    window.Swal.fire({
      toast: true,
      position: "top-end",
      icon,
      title,
      showConfirmButton: false,
      timer: 2600,
      timerProgressBar: true,
    });
  } else {
    window.alert(title);
  }
};

const parseNonNegativeInt = (raw) => {
  if (raw === "" || raw === null || raw === undefined) return null;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
};

const roundMoney = (val) => Math.round(val * 100) / 100;

const initDateAndTooltips = () => {
  if (currentDateEl) {
    currentDateEl.textContent = new Date().toLocaleDateString("pt-BR");
  }

  if (window.bootstrap?.Tooltip) {
    document.querySelectorAll('[data-bs-toggle="tooltip"]').forEach((el) => {
      new window.bootstrap.Tooltip(el);
    });
  }
};

const applyPricesToRows = (prices) => {
  currentPrices = prices ?? {};
  const hasAnySizePrice = SIZE_ITEMS.some(
    (key) => Number.isFinite(currentPrices[key]) && currentPrices[key] > 0
  );

  itemRows.forEach((row) => {
    const key = row.dataset.item;
    const adquiridoInput = row.querySelector(".item-adquirido");
    const vendidoInput = row.querySelector(".item-vendido");
    const unitPriceEl = row.querySelector(".item-unit-price");

    const isEnabled =
      key === "pulseiras"
        ? hasAnySizePrice
        : Number.isFinite(currentPrices[key]) && currentPrices[key] > 0;

    if (unitPriceEl && key !== "pulseiras") {
      unitPriceEl.textContent = isEnabled ? formatCurrency(currentPrices[key]) : "—";
    }

    row.classList.toggle("row-disabled", !isEnabled);
    if (adquiridoInput) adquiridoInput.disabled = !isEnabled;
    if (vendidoInput) vendidoInput.disabled = !isEnabled;

    if (!isEnabled) {
      if (adquiridoInput) adquiridoInput.value = "";
      if (vendidoInput) vendidoInput.value = "";
    }
  });
};

const saveDraft = () => {
  const items = {};
  itemRows.forEach((row) => {
    const key = row.dataset.item;
    const adquirido = row.querySelector(".item-adquirido")?.value ?? "";
    const vendido = row.querySelector(".item-vendido")?.value ?? "";
    items[key] = { adquirido, vendido };
  });

  const payments = {
    credit: creditInput?.value ?? "",
    debit: debitInput?.value ?? "",
    pix: pixInput?.value ?? "",
    cash: cashInput?.value ?? "",
  };

  localStorage.setItem(
    STORAGE_KEYS.DRAFT,
    JSON.stringify({ items, payments, paymentEntries })
  );
};

const restoreDraft = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.DRAFT);
    if (!raw) return;

    const draft = JSON.parse(raw);
    if (draft?.items) {
      itemRows.forEach((row) => {
        const key = row.dataset.item;
        const saved = draft.items[key];
        const adquiridoInput = row.querySelector(".item-adquirido");
        const vendidoInput = row.querySelector(".item-vendido");
        if (!saved) return;

        if (adquiridoInput && !adquiridoInput.disabled) {
          adquiridoInput.value = saved.adquirido ?? "";
        }
        if (vendidoInput && !vendidoInput.disabled) {
          vendidoInput.value = saved.vendido ?? "";
        }
      });
    }

    if (draft?.payments) {
      if (creditInput) creditInput.value = draft.payments.credit ?? "";
      if (debitInput) debitInput.value = draft.payments.debit ?? "";
      if (pixInput) pixInput.value = draft.payments.pix ?? "";
      if (cashInput) cashInput.value = draft.payments.cash ?? "";
    }

    if (draft?.paymentEntries && typeof draft.paymentEntries === "object") {
      Object.keys(paymentEntries).forEach((key) => {
        const arr = draft.paymentEntries[key];
        if (Array.isArray(arr)) {
          paymentEntries[key] = arr.filter((n) => Number.isInteger(n));
        }
      });
    }
  } catch {
    // Ignora rascunho corrompido
  }
};

const updatePulseirasStatus = (vendidosPulseiras, somaVendidosTamanhos, hasSizeInput) => {
  if (!statusPulseirasEl) return;

  statusPulseirasEl.classList.remove("status-neutral", "status-ok", "status-error");

  const hasPulseiras = vendidosPulseiras !== null;
  if (!hasPulseiras && !hasSizeInput) {
    statusPulseirasEl.classList.add("status-neutral");
    statusPulseirasEl.innerHTML = `
      <i class="bi bi-dash-circle"></i>
      <span>Informe as quantidades vendidas de Pulseiras e dos tamanhos PP–GG para conferir.</span>
    `;
    return;
  }

  const pulseirasQtd = vendidosPulseiras ?? 0;

  if (pulseirasQtd === somaVendidosTamanhos) {
    statusPulseirasEl.classList.add("status-ok");
    statusPulseirasEl.innerHTML = `
      <i class="bi bi-check-circle-fill"></i>
      <span>Conferência de pulseiras OK: ${pulseirasQtd} pulseira(s) vendida(s) = ${somaVendidosTamanhos} item(ns) vendido(s) em PP–GG.</span>
    `;
    return;
  }

  const diff = pulseirasQtd - somaVendidosTamanhos;
  const diffLabel =
    diff > 0
      ? `${diff} pulseira(s) vendida(s) a mais do que os tamanhos PP–GG`
      : `${Math.abs(diff)} item(ns) vendido(s) em PP–GG a mais do que as pulseiras`;

  statusPulseirasEl.classList.add("status-error");
  statusPulseirasEl.innerHTML = `
    <i class="bi bi-exclamation-triangle-fill"></i>
    <span>Divergência: Pulseiras vendidas (${pulseirasQtd}) ≠ Soma PP–GG (${somaVendidosTamanhos}) — ${diffLabel}.</span>
  `;
};

const updateFinancialSummary = (totalVendido) => {
  const credito = parseCurrency(creditInput?.value) ?? 0;
  const debito = parseCurrency(debitInput?.value) ?? 0;
  const pix = parseCurrency(pixInput?.value) ?? 0;
  const dinheiro = parseCurrency(cashInput?.value) ?? 0;

  const totalRecebido = roundMoney(credito + debito + pix + dinheiro);
  const totalVendidoRounded = roundMoney(totalVendido);
  const diferenca = roundMoney(totalRecebido - totalVendidoRounded);

  if (totalVendidoEl) totalVendidoEl.textContent = formatCurrency(totalVendidoRounded);
  if (totalRecebidoEl) totalRecebidoEl.textContent = formatCurrency(totalRecebido);

  if (!statusCaixaEl || !diferencaCaixaEl || !statusCaixaTextoEl) {
    return { totalVendidoRounded, totalRecebido, diferenca };
  }

  statusCaixaEl.classList.remove("cash-neutral", "cash-ok", "cash-surplus", "cash-shortage");

  if (totalVendidoRounded === 0 && totalRecebido === 0) {
    statusCaixaEl.classList.add("cash-neutral");
    diferencaCaixaEl.textContent = formatCurrency(0);
    statusCaixaTextoEl.textContent = "Aguardando lançamento de vendas e pagamentos.";
  } else if (diferenca === 0) {
    statusCaixaEl.classList.add("cash-ok");
    diferencaCaixaEl.textContent = formatCurrency(0);
    statusCaixaTextoEl.textContent = "Caixa fechou exato! Total recebido confere com o vendido.";
  } else if (diferenca > 0) {
    statusCaixaEl.classList.add("cash-surplus");
    diferencaCaixaEl.textContent = `+ ${formatCurrency(diferenca)}`;
    statusCaixaTextoEl.textContent = `Sobra de ${formatCurrency(diferenca)} no caixa.`;
  } else {
    statusCaixaEl.classList.add("cash-shortage");
    diferencaCaixaEl.textContent = `- ${formatCurrency(Math.abs(diferenca))}`;
    statusCaixaTextoEl.textContent = `Falta de ${formatCurrency(Math.abs(diferenca))} para fechar o caixa.`;
  }

  return { totalVendidoRounded, totalRecebido, diferenca };
};

const findAutoAdjustments = ({ diffQtd, diffMoneyCents, itemsState }) => {
  if (diffMoneyCents === 0) {
    return { status: "none", options: [] };
  }

  const activeSizes = SIZE_ITEMS.filter(
    (key) => itemsState[key]?.enabled && itemsState[key].priceCents > 0
  );

  // Caso bônus: mesma quantidade, mas tamanho trocado (troca simples 1 para 1)
  if (diffQtd === 0) {
    const swapOptions = [];
    for (const fromKey of activeSizes) {
      if (itemsState[fromKey].maxRemove < 1) continue;
      for (const toKey of activeSizes) {
        if (fromKey === toKey || itemsState[toKey].maxAdd < 1) continue;
        const deltaCents = itemsState[toKey].priceCents - itemsState[fromKey].priceCents;
        if (deltaCents === diffMoneyCents) {
          swapOptions.push({
            changes: { [fromKey]: -1, [toKey]: 1 },
            netQtd: 0,
            netCents: deltaCents,
          });
        }
      }
    }
    return {
      status: swapOptions.length > 0 ? "swap" : "none",
      options: swapOptions.slice(0, 3),
    };
  }

  // Caso principal: diferença de quantidade e dinheiro precisam apontar para o mesmo sentido
  const sameDirection =
    (diffQtd > 0 && diffMoneyCents > 0) || (diffQtd < 0 && diffMoneyCents < 0);
  if (!sameDirection) {
    return { status: "none", options: [] };
  }

  const absQtd = Math.abs(diffQtd);
  const absMoney = Math.abs(diffMoneyCents);
  const isAdd = diffQtd > 0;

  if (absQtd > MAX_AUTO_ADJUST_QTD) {
    return { status: "limit_exceeded", options: [] };
  }

  const solutions = [];
  const currentCounts = {};

  const backtrack = (idx, remainingQtd, remainingCents) => {
    if (solutions.length >= 100) return;

    if (remainingQtd === 0) {
      if (remainingCents === 0) {
        const changes = {};
        for (const [k, count] of Object.entries(currentCounts)) {
          if (count > 0) {
            changes[k] = isAdd ? count : -count;
          }
        }
        solutions.push({
          changes,
          netQtd: diffQtd,
          netCents: diffMoneyCents,
        });
      }
      return;
    }

    if (idx >= activeSizes.length) return;

    const key = activeSizes[idx];
    const state = itemsState[key];
    const maxAllowed = Math.min(
      remainingQtd,
      isAdd ? state.maxAdd : state.maxRemove
    );

    for (let count = 0; count <= maxAllowed; count += 1) {
      const nextCents = remainingCents - count * state.priceCents;
      if (nextCents < 0) break;

      if (count > 0) {
        currentCounts[key] = count;
      } else {
        delete currentCounts[key];
      }
      backtrack(idx + 1, remainingQtd - count, nextCents);
    }
    delete currentCounts[key];
  };

  backtrack(0, absQtd, absMoney);

  solutions.sort((a, b) => {
    const keysDiff = Object.keys(a.changes).length - Object.keys(b.changes).length;
    if (keysDiff !== 0) return keysDiff;
    return 0;
  });

  return {
    status: solutions.length > 0 ? (isAdd ? "add" : "remove") : "none",
    options: solutions.slice(0, 3),
  };
};

const applyAdjustment = (changes) => {
  Object.entries(changes).forEach(([key, delta]) => {
    const input = document.querySelector(`.item-row[data-item="${key}"] .item-vendido`);
    if (!input || input.disabled) return;
    const current = parseNonNegativeInt(input.value) ?? 0;
    const next = Math.max(0, current + delta);
    input.value = String(next);
  });

  recalculateAll();
  notifyToast("Ajuste aplicado! Confira os totais atualizados.", "success");
};

const renderAdjustmentSuggestions = ({
  diffQtd,
  diffMoneyCents,
  totalRecebido,
  hasPulseirasInput,
  itemsState,
}) => {
  if (!sugestaoAjusteEl) return;

  if (!hasPulseirasInput || totalRecebido <= 0 || diffMoneyCents === 0) {
    sugestaoAjusteEl.classList.add("hide");
    sugestaoAjusteEl.innerHTML = "";
    return;
  }

  const result = findAutoAdjustments({ diffQtd, diffMoneyCents, itemsState });

  if (result.status === "limit_exceeded") {
    sugestaoAjusteEl.classList.remove("hide");
    sugestaoAjusteEl.innerHTML = `
      <div class="suggestion-warning">
        <i class="bi bi-exclamation-circle-fill"></i>
        <span>
          A diferença de ${Math.abs(diffQtd)} item(ns) excede o limite de ${MAX_AUTO_ADJUST_QTD} itens para ajuste automático. Faça a conferência manual.
        </span>
      </div>
    `;
    return;
  }

  if (result.status === "none" || result.options.length === 0) {
    sugestaoAjusteEl.classList.add("hide");
    sugestaoAjusteEl.innerHTML = "";
    return;
  }

  const titleText =
    result.status === "swap"
      ? "Sugestão de troca de tamanho para fechar o caixa"
      : "Sugestão automática para fechar pulseiras e caixa";

  const descText =
    result.status === "swap"
      ? "As quantidades já conferem, mas há diferença no valor que pode ser corrigida com uma troca simples:"
      : "Com base nas pulseiras vendidas e nos pagamentos recebidos, encontramos combinação(ões) exata(s) para zerar a diferença:";

  sugestaoAjusteEl.innerHTML = `
    <div class="suggestion-header">
      <i class="bi bi-magic"></i>
      <span>${titleText}</span>
    </div>
    <p class="suggestion-desc">${descText}</p>
    <div class="suggestion-list"></div>
  `;

  const listEl = sugestaoAjusteEl.querySelector(".suggestion-list");

  result.options.forEach((opt) => {
    const itemEl = document.createElement("div");
    itemEl.className = "suggestion-item";

    const parts = Object.entries(opt.changes).map(([key, delta]) => {
      const sign = delta > 0 ? "+" : "";
      const moneyImpact = formatCurrency(Math.abs(delta) * (itemsState[key].priceCents / 100));
      const moneySign = delta > 0 ? "+" : "-";
      return `${sign}${delta} ${ITEM_NAMES[key]} (${moneySign}${moneyImpact})`;
    });

    const netMoneySign = opt.netCents > 0 ? "+" : "-";
    const netQtdSign = opt.netQtd > 0 ? "+" : "";
    const metaText =
      opt.netQtd === 0
        ? `Troca de tamanho (0 item líquido) • Impacto no vendido: ${netMoneySign}${formatCurrency(Math.abs(opt.netCents) / 100)}`
        : `Ajuste líquido: ${netQtdSign}${opt.netQtd} item(ns) • Impacto no vendido: ${netMoneySign}${formatCurrency(Math.abs(opt.netCents) / 100)}`;

    const textWrap = document.createElement("div");
    textWrap.innerHTML = `
      <span class="suggestion-item-text">${parts.join(", ")}</span>
      <span class="suggestion-item-meta">${metaText}</span>
    `;

    const applyBtn = document.createElement("button");
    applyBtn.type = "button";
    applyBtn.className = "btn btn-sm btn-warning fw-semibold";
    applyBtn.innerHTML = `<i class="bi bi-check2 me-1"></i> Aplicar ajuste`;
    applyBtn.addEventListener("click", () => applyAdjustment(opt.changes));

    itemEl.appendChild(textWrap);
    itemEl.appendChild(applyBtn);
    listEl.appendChild(itemEl);
  });

  sugestaoAjusteEl.classList.remove("hide");
};

const recalculateAll = (changedInput = null) => {
  let totalVendidosTamanhos = 0;
  let totalRestantesTamanhos = 0;
  let subtotalTamanhos = 0;
  let subtotalCopos = 0;
  let vendidosPulseiras = null;
  let hasAnySizeRestante = false;
  let hasAnySizeSoldInput = false;
  const itemsState = {};

  itemRows.forEach((row) => {
    const key = row.dataset.item;
    const adquiridoInput = row.querySelector(".item-adquirido");
    const vendidoInput = row.querySelector(".item-vendido");
    const restanteInput = row.querySelector(".item-restante");
    const subtotalInput = row.querySelector(".item-subtotal");

    if (adquiridoInput?.disabled && vendidoInput?.disabled) {
      if (restanteInput) restanteInput.value = "";
      if (subtotalInput) subtotalInput.value = "";
      if (SIZE_ITEMS.includes(key)) {
        itemsState[key] = { enabled: false, priceCents: 0, maxAdd: 0, maxRemove: 0 };
      }
      return;
    }

    const adquirido = parseNonNegativeInt(adquiridoInput?.value);
    let vendido = parseNonNegativeInt(vendidoInput?.value);

    // Impede valores negativos digitados manualmente
    if (adquiridoInput && adquiridoInput.value !== "" && adquirido === null) {
      adquiridoInput.value = "";
    }
    if (vendidoInput && vendidoInput.value !== "" && vendido === null) {
      vendidoInput.value = "";
    }

    if (adquirido !== null && vendido !== null && vendido > adquirido) {
      if (changedInput === vendidoInput) {
        vendidoInput.value = "";
        vendido = null;
      }
      if (restanteInput) restanteInput.value = "";
      if (subtotalInput) subtotalInput.value = "";

      const now = Date.now();
      if (now - lastOverSellAlertAt > 1200) {
        lastOverSellAlertAt = now;
        notifyToast(
          `Em ${ITEM_NAMES[key]}, a quantidade vendida não pode ser maior que a adquirida.`,
          "warning"
        );
      }
      return;
    }

    // Restante
    if (adquirido !== null && vendido !== null) {
      const restante = adquirido - vendido;
      if (restanteInput) restanteInput.value = String(restante);
      if (SIZE_ITEMS.includes(key)) {
        totalRestantesTamanhos += restante;
        hasAnySizeRestante = true;
      }
    } else if (restanteInput) {
      restanteInput.value = "";
    }

    if (key === "pulseiras") {
      vendidosPulseiras = vendido;
      return;
    }

    const unitPrice = Number.isFinite(currentPrices[key]) ? currentPrices[key] : 0;
    const vendidoQtd = vendido ?? 0;
    const itemSubtotal = roundMoney(vendidoQtd * unitPrice);

    if (subtotalInput) {
      subtotalInput.value = vendido !== null ? formatCurrency(itemSubtotal) : "";
    }

    if (key === "copos") {
      subtotalCopos = roundMoney(subtotalCopos + itemSubtotal);
    } else {
      if (vendido !== null) hasAnySizeSoldInput = true;
      totalVendidosTamanhos += vendidoQtd;
      subtotalTamanhos = roundMoney(subtotalTamanhos + itemSubtotal);
      itemsState[key] = {
        enabled: true,
        priceCents: Math.round(unitPrice * 100),
        maxAdd: adquirido !== null ? Math.max(0, adquirido - vendidoQtd) : MAX_AUTO_ADJUST_QTD,
        maxRemove: vendidoQtd,
      };
    }
  });

  if (totalVendidosTamanhosEl) {
    totalVendidosTamanhosEl.value = hasAnySizeSoldInput ? String(totalVendidosTamanhos) : "";
  }
  if (totalRestantesTamanhosEl) {
    totalRestantesTamanhosEl.value = hasAnySizeRestante ? String(totalRestantesTamanhos) : "";
  }
  if (subtotalTamanhosEl) {
    subtotalTamanhosEl.value = hasAnySizeSoldInput ? formatCurrency(subtotalTamanhos) : "";
  }

  updatePulseirasStatus(vendidosPulseiras, totalVendidosTamanhos, hasAnySizeSoldInput);
  const { totalRecebido, diferenca } = updateFinancialSummary(
    roundMoney(subtotalTamanhos + subtotalCopos)
  );

  renderAdjustmentSuggestions({
    diffQtd: (vendidosPulseiras ?? 0) - totalVendidosTamanhos,
    diffMoneyCents: Math.round(diferenca * 100),
    totalRecebido,
    hasPulseirasInput: vendidosPulseiras !== null,
    itemsState,
  });

  saveDraft();
};

const buildWhatsappReport = () => {
  const now = new Date();
  const dataHora = `${now.toLocaleDateString("pt-BR")} às ${now.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  })}`;

  const lines = [`*FECHAMENTO DE CAIXA*`, `Data: ${dataHora}`, ""];
  lines.push("*CONTROLE DE ITENS*");

  let totalVendidosTamanhos = 0;
  let totalRestantesTamanhos = 0;
  let subtotalTamanhos = 0;
  let subtotalCopos = 0;
  let pulseirasVendidas = 0;

  itemRows.forEach((row) => {
    const key = row.dataset.item;
    const adquiridoInput = row.querySelector(".item-adquirido");
    const vendidoInput = row.querySelector(".item-vendido");
    if (adquiridoInput?.disabled && vendidoInput?.disabled) return;

    const adq = parseNonNegativeInt(adquiridoInput?.value) ?? 0;
    const ven = parseNonNegativeInt(vendidoInput?.value) ?? 0;
    const rest = Math.max(0, adq - ven);

    if (key === "pulseiras") {
      pulseirasVendidas = ven;
      lines.push(`• Pulseiras: Adq ${adq} | Vend ${ven} | Rest ${rest}`);
      return;
    }

    const price = currentPrices[key] ?? 0;
    const sub = roundMoney(ven * price);

    if (key === "copos") {
      subtotalCopos = roundMoney(subtotalCopos + sub);
      lines.push(`• Copos (${formatCurrency(price)}): Adq ${adq} | Vend ${ven} | Rest ${rest} | ${formatCurrency(sub)}`);
    } else {
      totalVendidosTamanhos += ven;
      totalRestantesTamanhos += rest;
      subtotalTamanhos = roundMoney(subtotalTamanhos + sub);
      lines.push(
        `• ${ITEM_NAMES[key]} (${formatCurrency(price)}): Adq ${adq} | Vend ${ven} | Rest ${rest} | ${formatCurrency(sub)}`
      );
    }
  });

  const pulseiraCheck =
    pulseirasVendidas === totalVendidosTamanhos
      ? `OK (${pulseirasVendidas} = ${totalVendidosTamanhos})`
      : `DIVERGÊNCIA (Pulseiras ${pulseirasVendidas} ≠ PP–GG ${totalVendidosTamanhos})`;

  lines.push("");
  lines.push(`Subtotal PP–GG: ${totalVendidosTamanhos} vendidos | ${totalRestantesTamanhos} restantes | ${formatCurrency(subtotalTamanhos)}`);
  lines.push(`Conferência Pulseiras: ${pulseiraCheck}`);

  const credito = parseCurrency(creditInput?.value) ?? 0;
  const debito = parseCurrency(debitInput?.value) ?? 0;
  const pix = parseCurrency(pixInput?.value) ?? 0;
  const dinheiro = parseCurrency(cashInput?.value) ?? 0;

  const totalVendido = roundMoney(subtotalTamanhos + subtotalCopos);
  const totalRecebido = roundMoney(credito + debito + pix + dinheiro);
  const diferenca = roundMoney(totalRecebido - totalVendido);

  let statusCaixa = "Caixa fechou exato (R$ 0,00)";
  if (diferenca > 0) statusCaixa = `Sobra de ${formatCurrency(diferenca)}`;
  if (diferenca < 0) statusCaixa = `Falta de ${formatCurrency(Math.abs(diferenca))}`;

  lines.push("");
  lines.push("*PAGAMENTOS*");
  lines.push(`• Crédito: ${formatCurrency(credito)}`);
  lines.push(`• Débito: ${formatCurrency(debito)}`);
  lines.push(`• PIX: ${formatCurrency(pix)}`);
  lines.push(`• Dinheiro (Voucher): ${formatCurrency(dinheiro)}`);
  lines.push("");
  lines.push("*RESUMO FINAL*");
  lines.push(`• Total Vendido: ${formatCurrency(totalVendido)}`);
  lines.push(`• Total Recebido: ${formatCurrency(totalRecebido)}`);
  lines.push(`• Status: ${statusCaixa}`);

  return lines.join("\n");
};

const copyTextToClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();
  document.execCommand("copy");
  document.body.removeChild(textarea);
};

const handleClearClosing = async () => {
  let confirmed = true;
  if (window.Swal) {
    const res = await window.Swal.fire({
      title: "Limpar fechamento?",
      text: "Isso apagará as quantidades e pagamentos informados (os preços unitários serão mantidos).",
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Sim, limpar",
      cancelButtonText: "Cancelar",
    });
    confirmed = res.isConfirmed;
  } else {
    confirmed = window.confirm("Limpar todas as quantidades e pagamentos informados?");
  }

  if (!confirmed) return;

  itemRows.forEach((row) => {
    const adq = row.querySelector(".item-adquirido");
    const ven = row.querySelector(".item-vendido");
    if (adq) adq.value = "";
    if (ven) ven.value = "";
  });

  paymentInputs.forEach((input) => {
    if (input) input.value = "";
  });

  paymentEntries = { credit: [], debit: [], pix: [], cash: [] };

  localStorage.removeItem(STORAGE_KEYS.DRAFT);
  recalculateAll();
  notifyToast("Fechamento limpo com sucesso.", "info");
};

const normalizeNumberToken = (token) => {
  if (token.includes(",") && token.includes(".")) {
    return Number.parseFloat(token.replace(/\./g, "").replace(",", "."));
  }
  if (token.includes(",")) {
    return Number.parseFloat(token.replace(",", "."));
  }
  if (/^\d{1,3}(\.\d{3})+$/.test(token)) {
    return Number.parseFloat(token.replace(/\./g, ""));
  }
  return Number.parseFloat(token);
};

const parseExpressionTerms = (raw) => {
  const cleaned = String(raw ?? "").replace(/R\$/gi, "").trim();
  if (!cleaned) {
    return { valid: true, empty: true, terms: [], sumCents: 0 };
  }

  if (/[^0-9.,+\-\s]/.test(cleaned)) {
    return { valid: false, empty: false, terms: [], sumCents: 0 };
  }

  const compact = cleaned.replace(/\s+/g, "");
  if (!/^[+-]?\d+(?:[.,]\d+)?(?:[+-]\d+(?:[.,]\d+)?)*$/.test(compact)) {
    return { valid: false, empty: false, terms: [], sumCents: 0 };
  }

  const tokenRegex = /([+-]?)(\d+(?:[.,]\d+)?)/g;
  const terms = [];
  let sumCents = 0;
  let match;

  while ((match = tokenRegex.exec(compact)) !== null) {
    const sign = match[1] === "-" ? -1 : 1;
    const numeric = normalizeNumberToken(match[2]);
    if (!Number.isFinite(numeric)) {
      return { valid: false, empty: false, terms: [], sumCents: 0 };
    }
    const cents = sign * Math.round(numeric * 100);
    if (cents !== 0) {
      terms.push(cents);
      sumCents += cents;
    }
  }

  return { valid: true, empty: false, terms, sumCents };
};

const renderCalcModal = () => {
  const methodInfo = PAYMENT_METHODS[activeCalcMethod];
  const entries = paymentEntries[activeCalcMethod] ?? [];
  const currentFieldValue = parseCurrency(methodInfo?.input?.value) ?? 0;

  calcMethodTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.calcMethod === activeCalcMethod);
  });

  if (calcCurrentFieldValueEl) {
    calcCurrentFieldValueEl.textContent = formatCurrency(currentFieldValue);
  }

  if (calcAddToFieldBtn) {
    calcAddToFieldBtn.classList.toggle("hide", currentFieldValue <= 0);
  }

  if (calcTapeEl) {
    calcTapeEl.innerHTML = "";
    if (entries.length === 0) {
      calcTapeEl.innerHTML = `<span class="calc-tape-empty">Nenhuma parcela adicionada ainda.</span>`;
    } else {
      entries.forEach((cents, idx) => {
        const chip = document.createElement("span");
        chip.className = `calc-chip${cents < 0 ? " calc-chip-negative" : ""}`;
        const sign = cents < 0 ? "-" : "+";
        chip.textContent = `${sign} ${formatCurrency(Math.abs(cents) / 100)}`;

        const removeBtn = document.createElement("button");
        removeBtn.type = "button";
        removeBtn.className = "calc-chip-remove";
        removeBtn.setAttribute("aria-label", "Remover parcela");
        removeBtn.innerHTML = "&times;";
        removeBtn.addEventListener("click", () => {
          paymentEntries[activeCalcMethod].splice(idx, 1);
          saveDraft();
          renderCalcModal();
        });

        chip.appendChild(removeBtn);
        calcTapeEl.appendChild(chip);
      });
    }
  }

  const tapeCents = entries.reduce((acc, v) => acc + v, 0);
  const expr = parseExpressionTerms(calcExpressionInput?.value ?? "");

  if (calcExpressionPreviewEl) {
    calcExpressionPreviewEl.classList.remove("text-danger", "text-success");
    if (expr.empty) {
      calcExpressionPreviewEl.textContent =
        "Pressione Enter ou clique em Adicionar para incluir na lista.";
    } else if (!expr.valid) {
      calcExpressionPreviewEl.classList.add("text-danger");
      calcExpressionPreviewEl.textContent =
        "Expressão inválida. Use apenas números com + ou - (ex: 15 + 10 + 120 + 30).";
    } else {
      const combinedCents = tapeCents + expr.sumCents;
      const exprSign = expr.sumCents < 0 ? "- " : "";
      calcExpressionPreviewEl.classList.add("text-success");
      calcExpressionPreviewEl.textContent = `Expressão: ${exprSign}${formatCurrency(
        Math.abs(expr.sumCents) / 100
      )} • Total com a lista: ${
        combinedCents < 0 ? "- " : ""
      }${formatCurrency(Math.abs(combinedCents) / 100)}`;
    }
  }

  const displayTotalCents = !expr.empty && expr.valid ? tapeCents + expr.sumCents : tapeCents;
  if (calcTotalEl) {
    const sign = displayTotalCents < 0 ? "- " : "";
    calcTotalEl.textContent = `${sign}${formatCurrency(Math.abs(displayTotalCents) / 100)}`;
  }
};

const addCurrentExpressionToTape = () => {
  const expr = parseExpressionTerms(calcExpressionInput?.value ?? "");
  if (!expr.valid) {
    notifyToast("Expressão inválida. Use valores separados por + ou -.", "warning");
    return false;
  }
  if (expr.empty || expr.terms.length === 0) {
    return false;
  }

  paymentEntries[activeCalcMethod].push(...expr.terms);
  if (calcExpressionInput) calcExpressionInput.value = "";
  saveDraft();
  renderCalcModal();
  return true;
};

const applyCalcToField = (mode = "replace") => {
  const rawExpr = calcExpressionInput?.value ?? "";
  if (rawExpr.trim() !== "") {
    const expr = parseExpressionTerms(rawExpr);
    if (!expr.valid) {
      notifyToast("Corrija a expressão antes de aplicar.", "warning");
      return;
    }
    if (expr.terms.length > 0) {
      paymentEntries[activeCalcMethod].push(...expr.terms);
      if (calcExpressionInput) calcExpressionInput.value = "";
    }
  }

  const methodInfo = PAYMENT_METHODS[activeCalcMethod];
  const entries = paymentEntries[activeCalcMethod] ?? [];
  const tapeCents = entries.reduce((acc, v) => acc + v, 0);

  if (tapeCents < 0) {
    notifyToast("O total calculado não pode ser negativo.", "warning");
    renderCalcModal();
    return;
  }

  const existingCents = Math.round((parseCurrency(methodInfo?.input?.value) ?? 0) * 100);
  const finalCents = mode === "add" ? existingCents + tapeCents : tapeCents;

  if (methodInfo?.input) {
    methodInfo.input.value = finalCents > 0 ? formatCurrency(finalCents / 100) : "";
  }

  recalculateAll();
  renderCalcModal();

  if (calcModalEl && window.bootstrap?.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(calcModalEl).hide();
  }

  notifyToast(
    `${methodInfo?.label ?? "Pagamento"} atualizado: ${formatCurrency(finalCents / 100)}`,
    "success"
  );
};

const openCalcModal = (method = "credit") => {
  activeCalcMethod = PAYMENT_METHODS[method] ? method : "credit";
  if (calcExpressionInput) calcExpressionInput.value = "";
  renderCalcModal();

  if (calcModalEl && window.bootstrap?.Modal) {
    window.bootstrap.Modal.getOrCreateInstance(calcModalEl).show();
  }
};

const init = () => {
  initDateAndTooltips();
  applyPricesToRows(currentPrices);
  restoreDraft();

  itemRows.forEach((row) => {
    const adq = row.querySelector(".item-adquirido");
    const ven = row.querySelector(".item-vendido");
    [adq, ven].forEach((input) => {
      input?.addEventListener("input", () => recalculateAll(input));
    });
  });

  paymentInputs.forEach((input) => {
    attachCurrencyMask(input);
    input?.addEventListener("input", () => recalculateAll(input));
  });

  window.addEventListener("valoresAtualizados", (event) => {
    applyPricesToRows(event.detail);
    recalculateAll();
  });

  btnClear?.addEventListener("click", handleClearClosing);

  btnCopyWhatsapp?.addEventListener("click", async () => {
    try {
      const report = buildWhatsappReport();
      await copyTextToClipboard(report);
      notifyToast("Resumo copiado! Cole no WhatsApp.", "success");
    } catch {
      notifyToast("Não foi possível copiar automaticamente.", "error");
    }
  });

  btnPrint?.addEventListener("click", () => {
    window.print();
  });

  btnOpenCalc?.addEventListener("click", () => openCalcModal(activeCalcMethod));
  btnCalcFields.forEach((btn) => {
    btn.addEventListener("click", () => openCalcModal(btn.dataset.calcTarget));
  });

  calcMethodTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeCalcMethod = tab.dataset.calcMethod;
      renderCalcModal();
      calcExpressionInput?.focus();
    });
  });

  calcExpressionInput?.addEventListener("input", renderCalcModal);
  calcExpressionInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCurrentExpressionToTape();
    }
  });

  calcAddBtn?.addEventListener("click", () => {
    addCurrentExpressionToTape();
    calcExpressionInput?.focus();
  });

  calcClearListBtn?.addEventListener("click", () => {
    paymentEntries[activeCalcMethod] = [];
    if (calcExpressionInput) calcExpressionInput.value = "";
    saveDraft();
    renderCalcModal();
    calcExpressionInput?.focus();
  });

  calcApplyFieldBtn?.addEventListener("click", () => applyCalcToField("replace"));
  calcAddToFieldBtn?.addEventListener("click", () => applyCalcToField("add"));

  calcModalEl?.addEventListener("shown.bs.modal", () => {
    calcExpressionInput?.focus();
  });

  recalculateAll();
};

init();
