export const STORAGE_KEYS = {
  PRICES: "fechamentoCaixaValores",
  DRAFT: "fechamentoCaixaRascunho",
};

export const SIZE_ITEMS = ["pp", "p", "m", "g", "gg"];
export const ALL_PRICE_ITEMS = [...SIZE_ITEMS, "copos"];

const ITEM_LABELS = {
  pp: "PP",
  p: "P",
  m: "M",
  g: "G",
  gg: "GG",
  copos: "Copos",
};

export const formatCurrency = (value) => {
  const safeValue = Number.isFinite(value) ? value : 0;
  return `R$ ${safeValue.toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

export const parseCurrency = (rawValue) => {
  if (typeof rawValue === "number") {
    return Number.isFinite(rawValue) ? rawValue : null;
  }

  const digits = String(rawValue ?? "").replace(/\D/g, "");
  if (!digits) {
    return null;
  }

  return parseInt(digits, 10) / 100;
};

export const attachCurrencyMask = (input) => {
  if (!input) return;

  input.addEventListener("input", () => {
    const parsed = parseCurrency(input.value);
    input.value = parsed === null || parsed === 0 && input.value.replace(/\D/g, "") === ""
      ? ""
      : formatCurrency(parsed);
  });
};

export const getSavedPrices = () => {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PRICES);
    if (!raw) return null;

    const parsed = JSON.parse(raw);
    const values = parsed?.objValores;
    if (!values || typeof values !== "object") return null;

    return values;
  } catch {
    return null;
  }
};

const savePrices = (objValores) => {
  const payload = {
    timestamp: Date.now(),
    objValores,
  };
  localStorage.setItem(STORAGE_KEYS.PRICES, JSON.stringify(payload));
};

const showAlert = (title, text, icon = "error") => {
  if (window.Swal) {
    window.Swal.fire({
      title,
      text,
      icon,
      confirmButtonText: "OK",
    });
  } else {
    window.alert(`${title}\n${text}`);
  }
};

const containerCalculos = document.querySelector("#info-container");
const containerValidator = document.querySelector("#confirmacao-dados");
const buttonConfirmation = containerValidator?.querySelector("#btn-insert");
const buttonCancelEdit = containerValidator?.querySelector("#btn-cancel-edit");
const buttonEditValues = document.querySelector("#edit-values");
const priceInputs = containerValidator?.querySelectorAll(".input-table") ?? [];

const populatePriceInputs = (prices) => {
  priceInputs.forEach((input) => {
    const key = input.dataset.item;
    const value = prices?.[key];
    input.value = Number.isFinite(value) && value > 0 ? formatCurrency(value) : "";
  });
};

const validatePriceForm = () => {
  const objValores = {};
  const emptyItems = [];
  const invalidZeroItems = [];

  priceInputs.forEach((input) => {
    const key = input.dataset.item;
    const label = ITEM_LABELS[key] ?? key.toUpperCase();
    const numericValue = parseCurrency(input.value);

    if (numericValue === null) {
      emptyItems.push(label);
      return;
    }

    if (numericValue <= 0) {
      invalidZeroItems.push(label);
      return;
    }

    objValores[key] = Math.round(numericValue * 100) / 100;
  });

  if (invalidZeroItems.length > 0) {
    return {
      validado: false,
      objValores: {},
      message: `Os valores informados devem ser maiores que R$ 0,00: ${invalidZeroItems.join(", ")}.`,
    };
  }

  const hasSizesCount = SIZE_ITEMS.filter((k) => Number.isFinite(objValores[k])).length;
  const hasCopos = Number.isFinite(objValores.copos);

  // Aceita: todos os tamanhos (com ou sem Copos) OU somente Copos
  const onlyCopos = hasCopos && hasSizesCount === 0;
  const allSizes = hasSizesCount === SIZE_ITEMS.length;

  if (!onlyCopos && !allSizes) {
    return {
      validado: false,
      objValores: {},
      message: `Preencha todos os tamanhos (PP, P, M, G, GG) ou apenas Copos. Faltando: ${emptyItems.join(", ")}.`,
    };
  }

  return { validado: true, objValores, message: "" };
};

const showCalculatorView = () => {
  containerValidator?.classList.add("hide");
  containerCalculos?.classList.remove("hide");
};

const showPriceEditorView = (allowCancel) => {
  const currentPrices = getSavedPrices();
  populatePriceInputs(currentPrices);
  buttonCancelEdit?.classList.toggle("hide", !allowCancel);
  containerCalculos?.classList.add("hide");
  containerValidator?.classList.remove("hide");
};

const initPriceConfig = () => {
  priceInputs.forEach(attachCurrencyMask);

  const savedPrices = getSavedPrices();
  if (savedPrices) {
    showCalculatorView();
  } else {
    showPriceEditorView(false);
  }

  buttonConfirmation?.addEventListener("click", () => {
    const result = validatePriceForm();
    if (!result.validado) {
      showAlert("Atenção", result.message, "error");
      return;
    }

    savePrices(result.objValores);
    showCalculatorView();
    window.dispatchEvent(
      new CustomEvent("valoresAtualizados", { detail: result.objValores })
    );
  });

  buttonEditValues?.addEventListener("click", () => {
    showPriceEditorView(Boolean(getSavedPrices()));
  });

  buttonCancelEdit?.addEventListener("click", () => {
    if (getSavedPrices()) {
      showCalculatorView();
    }
  });
};

initPriceConfig();
