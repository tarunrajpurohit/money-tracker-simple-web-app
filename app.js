(() => {
  "use strict";

  const STORAGE_KEY = "pocket_ledger_entries_v1";
  const EXPENSES_KEY = "pocket_ledger_expenses_v1";
  const GOALS_KEY = "pocket_ledger_goals_v1";
  const EMIS_KEY = "pocket_ledger_emis_v1";
  const COLLAPSED_KEY = "pocket_ledger_collapsed_v1";
  const PIN_HASH_KEY = "pocket_ledger_pin_hash_v1";
  const BIOMETRIC_KEY = "pocket_ledger_biometric_v1";
  const CURRENCY_KEY = "pocket_ledger_currency_v1";
  const THEME_KEY = "pocket_ledger_theme_v1";
  const DEFAULT_EXPENSE_CATEGORIES = ["Food", "Bills", "Travel", "Shopping", "Health", "Other"];

  let currencySymbol = loadCurrency();
  let themeChoice = loadTheme();

  // State
  let entries = loadEntries();
  let expenses = loadExpenses();
  let goals = loadGoals();
  let emis = loadEmis();
  let collapsedGroups = loadCollapsedGroups();

  let activeView = "home";
  let sheetMode = "own"; // "own" | "debt" | "expense" | "goal"
  let activeFilter = "all";
  let searchQuery = "";
  let expenseSearchQuery = "";
  let importMode = "merge";

  let editingId = null;
  let editingGroupKey = null;
  let editingExpenseId = null;
  let editingGoalId = null;
  let editingEmiId = null;
  let addingGoalSavingsId = null;

  let lastDeleted = null;
  let toastTimer = null;
  let clearConfirmTimer = null;
  let isClearArmed = false;
  let activeMenuTrigger = null;

  // DOM references — Navigation & Header
  const headerTitle = document.getElementById("headerTitle");
  const navEmisBtn = document.getElementById("navEmisBtn");
  const emiNavBadge = document.getElementById("emiNavBadge");
  const clearAllBtn = document.getElementById("clearAllBtn");
  const navItems = document.querySelectorAll(".nav-item");
  const navAddBtn = document.getElementById("navAddBtn");
  const tabViews = {
    home: document.getElementById("viewHome"),
    backup: document.getElementById("viewBackup"),
    expenses: document.getElementById("viewExpenses"),
    goals: document.getElementById("viewGoals"),
    emis: document.getElementById("viewEmis")
  };

  // DOM references — Home
  const shareReceiptBtn = document.getElementById("shareReceiptBtn");
  const netBalanceValue = document.getElementById("netBalanceValue");
  const barOwn = document.getElementById("barOwn");
  const barDebt = document.getElementById("barDebt");
  const totalOwnValue = document.getElementById("totalOwnValue");
  const totalDebtValue = document.getElementById("totalDebtValue");

  const filterTabs = document.querySelectorAll(".filter-tab");
  const countAll = document.getElementById("countAll");
  const countOwn = document.getElementById("countOwn");
  const countDebt = document.getElementById("countDebt");
  const searchToggleBtn = document.getElementById("searchToggleBtn");
  const searchRow = document.getElementById("searchRow");
  const searchInput = document.getElementById("searchInput");

  const ledgerBody = document.getElementById("ledgerBody");
  const ledgerFoot = document.getElementById("ledgerFoot");
  const filteredTotalLabel = document.getElementById("filteredTotalLabel");
  const filteredTotalValue = document.getElementById("filteredTotalValue");
  const emptyState = document.getElementById("emptyState");
  const emptyTitle = document.getElementById("emptyTitle");

  // DOM references — Backup
  const backupSummaryMeta = document.getElementById("backupSummaryMeta");
  const exportCsvBtn = document.getElementById("exportCsvBtn");
  const copyCsvBtn = document.getElementById("copyCsvBtn");
  const sampleCsvBtn = document.getElementById("sampleCsvBtn");
  const importFileInput = document.getElementById("importFileInput");
  const importTextarea = document.getElementById("importTextarea");
  const modeButtons = document.querySelectorAll(".mode-option[data-import-mode]");
  const importApplyBtn = document.getElementById("importApplyBtn");
  const backupStatus = document.getElementById("backupStatus");
  const exportJsonBtn = document.getElementById("exportJsonBtn");
  const shareJsonBtn = document.getElementById("shareJsonBtn");
  const currencyButtons = document.querySelectorAll(".mode-option[data-currency]");
  const themeButtons = document.querySelectorAll(".mode-option[data-theme-choice]");

  // DOM references — Expenses
  const expensesTotalValue = document.getElementById("expensesTotalValue");
  const expensesMonthValue = document.getElementById("expensesMonthValue");
  const expensesChartCard = document.getElementById("expensesChartCard");
  const expensesChartBars = document.getElementById("expensesChartBars");
  const expenseSearchInput = document.getElementById("expenseSearchInput");
  const expensesBody = document.getElementById("expensesBody");
  const expensesFoot = document.getElementById("expensesFoot");
  const expensesFilteredTotal = document.getElementById("expensesFilteredTotal");
  const expensesEmptyState = document.getElementById("expensesEmptyState");
  const expensesEmptyTitle = document.getElementById("expensesEmptyTitle");

  // DOM references — Goals
  const goalsSavedValue = document.getElementById("goalsSavedValue");
  const goalsTargetMeta = document.getElementById("goalsTargetMeta");
  const goalsBarFill = document.getElementById("goalsBarFill");
  const goalsList = document.getElementById("goalsList");
  const goalsEmptyState = document.getElementById("goalsEmptyState");

  // DOM references — Goal SIP Planner
  const sipToggleBtn = document.getElementById("sipToggleBtn");
  const sipPlannerBody = document.getElementById("sipPlannerBody");
  const sipPreviewLine = document.getElementById("sipPreviewLine");
  const sipGoalSelect = document.getElementById("sipGoalSelect");
  const sipTargetInput = document.getElementById("sipTargetInput");
  const sipYearsInput = document.getElementById("sipYearsInput");
  const sipRateInput = document.getElementById("sipRateInput");
  const sipMonthlyValue = document.getElementById("sipMonthlyValue");
  const sipInvestedBar = document.getElementById("sipInvestedBar");
  const sipInvestedMeta = document.getElementById("sipInvestedMeta");
  const sipReturnsMeta = document.getElementById("sipReturnsMeta");
  const sipCreateGoalBtn = document.getElementById("sipCreateGoalBtn");

  // DOM references — Bottom Sheet & Shared Overlays
  const entrySection = document.getElementById("entrySection");
  const sheetBackdrop = document.getElementById("sheetBackdrop");
  const sheetCloseBtn = document.getElementById("sheetCloseBtn");
  const sheetTitle = document.getElementById("sheetTitle");
  const entryForm = document.getElementById("entryForm");
  const modeSwitchButtons = document.querySelectorAll(".sheet-mode-switch .type-option");
  const entryTitleInput = document.getElementById("entryTitle");
  const sheetGroupWrap = document.getElementById("sheetGroupWrap");
  const entryGroupInput = document.getElementById("entryGroup");
  const groupSuggestions = document.getElementById("groupSuggestions");
  const expenseCategoryChips = document.getElementById("expenseCategoryChips");
  const sheetLedgerExtras = document.getElementById("sheetLedgerExtras");
  const entryDueDateInput = document.getElementById("entryDueDate");
  const entryNoteInput = document.getElementById("entryNote");
  const sheetSavedWrap = document.getElementById("sheetSavedWrap");
  const entrySavedInput = document.getElementById("entrySaved");
  const sheetEmiExtras = document.getElementById("sheetEmiExtras");
  const emiMonthsInput = document.getElementById("emiMonthsInput");
  const emiPaidInput = document.getElementById("emiPaidInput");
  const emiDueDayInput = document.getElementById("emiDueDayInput");
  const entryAmountInput = document.getElementById("entryAmount");

  // DOM references — EMIs
  const emiMonthlyTotalValue = document.getElementById("emiMonthlyTotalValue");
  const emiRemainingTotalValue = document.getElementById("emiRemainingTotalValue");
  const emiMonthStatusValue = document.getElementById("emiMonthStatusValue");
  const emiMonthBarFill = document.getElementById("emiMonthBarFill");
  const emisList = document.getElementById("emisList");
  const emisEmptyState = document.getElementById("emisEmptyState");
  const formError = document.getElementById("formError");

  const rowMenu = document.getElementById("rowMenu");
  const undoToast = document.getElementById("undoToast");
  const toastText = document.getElementById("toastText");
  const undoBtn = document.getElementById("undoBtn");

  function normalizeText(value) {
    if (typeof value !== "string") return "";
    return value.trim().replace(/\s+/g, " ");
  }

  function makeGroupKey(type, groupName) {
    return type + ":" + groupName.toLowerCase();
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return y + "-" + m + "-" + day;
  }

  function formatShortDate(iso) {
    if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return "";
    const [y, m, d] = iso.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    if (Number.isNaN(dt.getTime())) return "";
    return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" }).format(dt);
  }

  function createId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function loadCurrency() {
    const saved = localStorage.getItem(CURRENCY_KEY);
    return saved === null ? "₹" : saved;
  }

  function loadTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  }

  function applyTheme(choice) {
    themeChoice = choice === "light" || choice === "dark" ? choice : "system";
    localStorage.setItem(THEME_KEY, themeChoice);
    const prefersDark =
      window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const resolved = themeChoice === "system" ? (prefersDark ? "dark" : "light") : themeChoice;
    document.documentElement.setAttribute("data-theme", resolved);
    themeButtons.forEach((btn) => {
      const active = btn.dataset.themeChoice === themeChoice;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function renderCurrencyButtons() {
    currencyButtons.forEach((btn) => {
      const active = (btn.dataset.currency || "") === currencySymbol;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function formatMoney(amount, includeNegative = false) {
    const whole = Math.trunc(Math.abs(amount));
    const formatted = new Intl.NumberFormat(undefined, {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(whole);
    const withSymbol = currencySymbol ? currencySymbol + formatted : formatted;
    if (includeNegative && amount < 0) return "-" + withSymbol;
    return withSymbol;
  }

  function sanitizeEntries(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .filter(
        (item) =>
          item &&
          typeof item.title === "string" &&
          item.title.trim() &&
          (item.type === "own" || item.type === "debt") &&
          typeof item.amount === "number" &&
          Number.isFinite(item.amount) &&
          item.amount > 0
      )
      .map((item) => ({
        id: typeof item.id === "string" && item.id ? item.id : createId(),
        type: item.type,
        title: item.title.trim().slice(0, 80),
        group: normalizeText(item.group).slice(0, 40),
        dueDate:
          typeof item.dueDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.dueDate)
            ? item.dueDate
            : "",
        note: normalizeText(item.note).slice(0, 120),
        amount: Math.round(item.amount * 100) / 100,
        createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === "number" ? item.updatedAt : Date.now()
      }));
  }

  function sanitizeExpenses(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .filter(
        (item) =>
          item &&
          typeof item.title === "string" &&
          item.title.trim() &&
          typeof item.amount === "number" &&
          Number.isFinite(item.amount) &&
          item.amount > 0
      )
      .map((item) => ({
        id: typeof item.id === "string" && item.id ? item.id : createId(),
        title: item.title.trim().slice(0, 80),
        category: normalizeText(item.category).slice(0, 40),
        amount: Math.round(item.amount * 100) / 100,
        date: typeof item.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(item.date) ? item.date : todayIso(),
        createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === "number" ? item.updatedAt : Date.now()
      }));
  }

  function sanitizeGoals(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .filter(
        (item) =>
          item &&
          typeof item.title === "string" &&
          item.title.trim() &&
          typeof item.target === "number" &&
          Number.isFinite(item.target) &&
          item.target > 0
      )
      .map((item) => ({
        id: typeof item.id === "string" && item.id ? item.id : createId(),
        title: item.title.trim().slice(0, 80),
        saved:
          typeof item.saved === "number" && Number.isFinite(item.saved) && item.saved >= 0
            ? Math.round(item.saved * 100) / 100
            : 0,
        target: Math.round(item.target * 100) / 100,
        createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
        updatedAt: typeof item.updatedAt === "number" ? item.updatedAt : Date.now()
      }));
  }

  function sanitizeEmis(rawList) {
    if (!Array.isArray(rawList)) return [];
    return rawList
      .filter(
        (item) =>
          item &&
          typeof item.title === "string" &&
          item.title.trim() &&
          typeof item.amount === "number" &&
          Number.isFinite(item.amount) &&
          item.amount > 0
      )
      .map((item) => {
        const totalMonths =
          Number.isFinite(item.totalMonths) && item.totalMonths >= 1
            ? Math.min(480, Math.round(item.totalMonths))
            : 12;
        const paidMonths =
          Number.isFinite(item.paidMonths) && item.paidMonths >= 0
            ? Math.min(totalMonths, Math.round(item.paidMonths))
            : 0;
        const dueDay =
          Number.isFinite(item.dueDay) && item.dueDay >= 1 && item.dueDay <= 31
            ? Math.round(item.dueDay)
            : 5;
        return {
          id: typeof item.id === "string" && item.id ? item.id : createId(),
          title: item.title.trim().slice(0, 80),
          amount: Math.round(item.amount * 100) / 100,
          totalMonths,
          paidMonths,
          dueDay,
          lastPaidMonth:
            typeof item.lastPaidMonth === "string" && /^\d{4}-\d{2}$/.test(item.lastPaidMonth)
              ? item.lastPaidMonth
              : "",
          createdAt: typeof item.createdAt === "number" ? item.createdAt : Date.now(),
          updatedAt: typeof item.updatedAt === "number" ? item.updatedAt : Date.now()
        };
      });
  }

  function loadJson(key) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function saveJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore quota errors
    }
  }

  function loadEntries() {
    return sanitizeEntries(loadJson(STORAGE_KEY));
  }

  function saveEntries() {
    saveJson(STORAGE_KEY, entries);
  }

  function loadExpenses() {
    return sanitizeExpenses(loadJson(EXPENSES_KEY));
  }

  function saveExpenses() {
    saveJson(EXPENSES_KEY, expenses);
  }

  function loadGoals() {
    return sanitizeGoals(loadJson(GOALS_KEY));
  }

  function saveGoals() {
    saveJson(GOALS_KEY, goals);
  }

  function loadEmis() {
    return sanitizeEmis(loadJson(EMIS_KEY));
  }

  function saveEmis() {
    saveJson(EMIS_KEY, emis);
  }

  function loadCollapsedGroups() {
    const parsed = loadJson(COLLAPSED_KEY);
    return Array.isArray(parsed) ? new Set(parsed.filter((k) => typeof k === "string")) : new Set();
  }

  function saveCollapsedGroups() {
    saveJson(COLLAPSED_KEY, Array.from(collapsedGroups));
  }

  // SVG icons (16px, stroke 1.5)
  function makeIcon(paths, extraClass = "") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "16");
    svg.setAttribute("height", "16");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "1.5");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");
    if (extraClass) svg.setAttribute("class", extraClass);
    paths.forEach((d) => {
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", d);
      svg.appendChild(path);
    });
    return svg;
  }

  const ICONS = {
    plus: () => makeIcon(["M12 5v14", "M5 12h14"]),
    chevron: () => makeIcon(["m9 18 6-6-6-6"], "group-chevron"),
    more: () => {
      const svg = makeIcon([]);
      [5, 12, 19].forEach((cy) => {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("cx", "12");
        c.setAttribute("cy", String(cy));
        c.setAttribute("r", "1.25");
        c.setAttribute("fill", "currentColor");
        c.setAttribute("stroke", "none");
        svg.appendChild(c);
      });
      return svg;
    },
    edit: () =>
      makeIcon([
        "M12 20h9",
        "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"
      ]),
    trash: () =>
      makeIcon([
        "M3 6h18",
        "M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",
        "M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"
      ]),
    check: () => makeIcon(["M20 6 9 17l-5-5"]),
    cancel: () => makeIcon(["M18 6 6 18", "M6 6l12 12"])
  };

  // Row dropdown menu
  function closeRowMenu() {
    if (rowMenu.hidden) return;
    rowMenu.hidden = true;
    rowMenu.textContent = "";
    activeMenuTrigger = null;
  }

  function openRowMenu(triggerBtn, items) {
    if (!rowMenu.hidden && activeMenuTrigger === triggerBtn) {
      closeRowMenu();
      return;
    }

    rowMenu.textContent = "";
    activeMenuTrigger = triggerBtn;

    for (const item of items) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "row-menu-item" + (item.danger ? " is-danger" : "");
      btn.setAttribute("role", "menuitem");
      btn.appendChild(item.icon());
      const labelSpan = document.createElement("span");
      labelSpan.textContent = item.label;
      btn.appendChild(labelSpan);
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        closeRowMenu();
        item.onSelect();
      });
      rowMenu.appendChild(btn);
    }

    rowMenu.style.visibility = "hidden";
    rowMenu.hidden = false;

    const rect = triggerBtn.getBoundingClientRect();
    const menuRect = rowMenu.getBoundingClientRect();
    const gap = 4;
    const rightAlignedLeft = Math.max(8, rect.right - menuRect.width);
    const fitsBelow = rect.bottom + gap + menuRect.height <= window.innerHeight - 76;
    const topPos = fitsBelow ? rect.bottom + gap : Math.max(8, rect.top - gap - menuRect.height);

    rowMenu.style.left = rightAlignedLeft + "px";
    rowMenu.style.top = topPos + "px";
    rowMenu.style.visibility = "visible";
  }

  document.addEventListener("click", (e) => {
    if (!rowMenu.hidden && !rowMenu.contains(e.target) && e.target !== activeMenuTrigger) {
      closeRowMenu();
    }
  });
  window.addEventListener("scroll", closeRowMenu, true);
  window.addEventListener("resize", closeRowMenu);

  // Navigation & Topbar
  const VIEW_TITLES = {
    home: "Pocket Ledger",
    backup: "Import / Export",
    expenses: "Expenses",
    goals: "Goals",
    emis: "EMIs"
  };

  function updateClearButton() {
    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    isClearArmed = false;
    clearAllBtn.textContent = "Clear";

    if (activeView === "home") clearAllBtn.hidden = entries.length === 0;
    else if (activeView === "expenses") clearAllBtn.hidden = expenses.length === 0;
    else if (activeView === "goals") clearAllBtn.hidden = goals.length === 0;
    else if (activeView === "emis") clearAllBtn.hidden = emis.length === 0;
    else clearAllBtn.hidden = true;
  }

  function setActiveView(view) {
    if (!tabViews[view]) return;
    activeView = view;
    closeRowMenu();

    Object.entries(tabViews).forEach(([key, el]) => {
      el.hidden = key !== view;
    });

    navItems.forEach((btn) => {
      const isCurrent = btn.dataset.nav === view;
      btn.classList.toggle("is-active", isCurrent);
      if (isCurrent) btn.setAttribute("aria-current", "page");
      else btn.removeAttribute("aria-current");
    });

    if (navEmisBtn) {
      const isEmis = view === "emis";
      navEmisBtn.classList.toggle("is-active", isEmis);
      navEmisBtn.setAttribute("aria-pressed", String(isEmis));
    }

    headerTitle.textContent = VIEW_TITLES[view] || "Pocket Ledger";
    updateClearButton();

    if (view === "backup") renderBackupMeta();
  }

  if (navEmisBtn) {
    navEmisBtn.addEventListener("click", () => {
      setActiveView(activeView === "emis" ? "home" : "emis");
    });
  }

  navItems.forEach((btn) => {
    btn.addEventListener("click", () => {
      setActiveView(btn.dataset.nav);
    });
  });

  // Bottom Sheet (opens only on + click, hidden otherwise)
  function getGroupNamesForType(type) {
    const seen = new Map();
    for (const item of entries) {
      if (item.type !== type || !item.group) continue;
      const lower = item.group.toLowerCase();
      if (!seen.has(lower)) seen.set(lower, item.group);
    }
    return Array.from(seen.values());
  }

  function getExpenseCategories() {
    const seen = new Map();
    for (const name of DEFAULT_EXPENSE_CATEGORIES) {
      seen.set(name.toLowerCase(), name);
    }
    for (const item of expenses) {
      if (!item.category) continue;
      const lower = item.category.toLowerCase();
      if (!seen.has(lower)) seen.set(lower, item.category);
    }
    return Array.from(seen.values());
  }

  function renderCategoryChips() {
    if (!expenseCategoryChips) return;
    expenseCategoryChips.textContent = "";
    if (sheetMode !== "expense") {
      expenseCategoryChips.hidden = true;
      return;
    }
    const current = entryGroupInput.value.trim().toLowerCase();
    for (const name of getExpenseCategories().slice(0, 8)) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "category-chip" + (current === name.toLowerCase() ? " is-active" : "");
      chip.textContent = name;
      chip.addEventListener("click", () => {
        entryGroupInput.value = name;
        renderCategoryChips();
        entryAmountInput.focus();
      });
      expenseCategoryChips.appendChild(chip);
    }
    expenseCategoryChips.hidden = false;
  }

  function renderSuggestions() {
    groupSuggestions.textContent = "";
    const names =
      sheetMode === "expense"
        ? getExpenseCategories()
        : sheetMode === "own" || sheetMode === "debt"
          ? getGroupNamesForType(sheetMode)
          : [];
    for (const name of names) {
      const option = document.createElement("option");
      option.value = name;
      groupSuggestions.appendChild(option);
    }
    renderCategoryChips();
  }

  function setSheetMode(mode) {
    sheetMode = ["own", "debt", "expense", "goal", "emi"].includes(mode) ? mode : "own";
    modeSwitchButtons.forEach((b) => {
      const active = b.dataset.mode === sheetMode;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-checked", String(active));
    });

    if (sheetMode === "goal") {
      sheetTitle.textContent = "New goal";
      sheetGroupWrap.hidden = true;
      if (sheetLedgerExtras) sheetLedgerExtras.hidden = true;
      if (sheetEmiExtras) sheetEmiExtras.hidden = true;
      sheetSavedWrap.hidden = false;
      entryAmountInput.placeholder = "Target";
    } else if (sheetMode === "emi") {
      sheetTitle.textContent = "New EMI";
      sheetGroupWrap.hidden = true;
      if (sheetLedgerExtras) sheetLedgerExtras.hidden = true;
      if (sheetEmiExtras) sheetEmiExtras.hidden = false;
      sheetSavedWrap.hidden = true;
      entryAmountInput.placeholder = "Monthly EMI";
    } else if (sheetMode === "expense") {
      sheetTitle.textContent = "New expense";
      sheetGroupWrap.hidden = false;
      entryGroupInput.placeholder = "Category";
      if (sheetLedgerExtras) sheetLedgerExtras.hidden = true;
      if (sheetEmiExtras) sheetEmiExtras.hidden = true;
      sheetSavedWrap.hidden = true;
      entryAmountInput.placeholder = "Amount";
    } else {
      sheetTitle.textContent = sheetMode === "debt" ? "New debt" : "New entry";
      sheetGroupWrap.hidden = false;
      entryGroupInput.placeholder = "Group";
      if (sheetLedgerExtras) sheetLedgerExtras.hidden = false;
      if (sheetEmiExtras) sheetEmiExtras.hidden = true;
      sheetSavedWrap.hidden = true;
      entryAmountInput.placeholder = "Amount";
    }

    formError.hidden = true;
    renderSuggestions();
  }

  function isSheetOpen() {
    return entrySection.classList.contains("is-open");
  }

  function openSheet(modeOverride) {
    closeRowMenu();
    if (modeOverride) {
      setSheetMode(modeOverride);
    } else if (activeView === "expenses") {
      setSheetMode("expense");
    } else if (activeView === "goals") {
      setSheetMode("goal");
    } else if (activeView === "emis") {
      setSheetMode("emi");
    } else {
      setSheetMode("own");
    }

    entrySection.classList.add("is-open");
    entrySection.setAttribute("aria-hidden", "false");
    sheetBackdrop.hidden = false;
    navAddBtn.classList.add("is-open");
    navAddBtn.setAttribute("aria-expanded", "true");

    requestAnimationFrame(() => entryTitleInput.focus());
  }

  function closeSheet() {
    entrySection.classList.remove("is-open");
    entrySection.setAttribute("aria-hidden", "true");
    sheetBackdrop.hidden = true;
    navAddBtn.classList.remove("is-open");
    navAddBtn.setAttribute("aria-expanded", "false");
    formError.hidden = true;

    if (document.activeElement && entrySection.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  navAddBtn.addEventListener("click", () => {
    if (isSheetOpen()) {
      closeSheet();
    } else {
      entryGroupInput.value = "";
      entrySavedInput.value = "";
      if (entryDueDateInput) entryDueDateInput.value = "";
      if (entryNoteInput) entryNoteInput.value = "";
      openSheet();
    }
  });

  sheetBackdrop.addEventListener("click", closeSheet);
  sheetCloseBtn.addEventListener("click", closeSheet);

  modeSwitchButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      entryGroupInput.value = "";
      setSheetMode(btn.dataset.mode);
      entryTitleInput.focus();
    });
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!rowMenu.hidden) {
        closeRowMenu();
        return;
      }
      if (isSheetOpen()) {
        closeSheet();
      }
    }
  });

  entryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = entryTitleInput.value.trim();
    const amount = Number.parseFloat(entryAmountInput.value);

    if (!title) {
      formError.textContent = "Enter a title";
      formError.hidden = false;
      entryTitleInput.focus();
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      formError.textContent =
        sheetMode === "goal" ? "Enter a target above 0" : "Enter an amount above 0";
      formError.hidden = false;
      entryAmountInput.focus();
      return;
    }

    const now = Date.now();
    const cleanAmount = Math.round(amount * 100) / 100;

    if (sheetMode === "goal") {
      const savedRaw = Number.parseFloat(entrySavedInput.value);
      const saved =
        Number.isFinite(savedRaw) && savedRaw >= 0 ? Math.round(savedRaw * 100) / 100 : 0;

      goals.unshift({
        id: createId(),
        title,
        saved,
        target: cleanAmount,
        createdAt: now,
        updatedAt: now
      });
      saveGoals();
      if (activeView !== "goals") setActiveView("goals");
    } else if (sheetMode === "emi") {
      const monthsRaw = Number.parseInt(emiMonthsInput ? emiMonthsInput.value : "", 10);
      const paidRaw = Number.parseInt(emiPaidInput ? emiPaidInput.value : "", 10);
      const dueRaw = Number.parseInt(emiDueDayInput ? emiDueDayInput.value : "", 10);
      const totalMonths = Number.isFinite(monthsRaw) && monthsRaw >= 1 ? Math.min(480, monthsRaw) : 12;
      const paidMonths =
        Number.isFinite(paidRaw) && paidRaw >= 0 ? Math.min(totalMonths, paidRaw) : 0;
      const dueDay =
        Number.isFinite(dueRaw) && dueRaw >= 1 && dueRaw <= 31 ? dueRaw : 5;

      emis.unshift({
        id: createId(),
        title,
        amount: cleanAmount,
        totalMonths,
        paidMonths,
        dueDay,
        lastPaidMonth: "",
        createdAt: now,
        updatedAt: now
      });
      saveEmis();
      if (activeView !== "emis") setActiveView("emis");
    } else if (sheetMode === "expense") {
      const category = normalizeText(entryGroupInput.value);
      expenses.unshift({
        id: createId(),
        title,
        category,
        amount: cleanAmount,
        date: todayIso(),
        createdAt: now,
        updatedAt: now
      });
      saveExpenses();
      if (activeView !== "expenses") setActiveView("expenses");
    } else {
      const group = normalizeText(entryGroupInput.value);
      const dueDate =
        entryDueDateInput && /^\d{4}-\d{2}-\d{2}$/.test(entryDueDateInput.value)
          ? entryDueDateInput.value
          : "";
      const note = entryNoteInput ? normalizeText(entryNoteInput.value).slice(0, 120) : "";
      entries.unshift({
        id: createId(),
        type: sheetMode,
        title,
        group,
        dueDate,
        note,
        amount: cleanAmount,
        createdAt: now,
        updatedAt: now
      });
      if (group) {
        collapsedGroups.delete(makeGroupKey(sheetMode, group));
        saveCollapsedGroups();
      }
      saveEntries();
      if (activeView !== "home") setActiveView("home");
    }

    entryTitleInput.value = "";
    entryAmountInput.value = "";
    entrySavedInput.value = "";
    if (entryDueDateInput) entryDueDateInput.value = "";
    if (entryNoteInput) entryNoteInput.value = "";
    if (emiMonthsInput) emiMonthsInput.value = "";
    if (emiPaidInput) emiPaidInput.value = "";
    if (emiDueDayInput) emiDueDayInput.value = "";
    renderAll();
    closeSheet();
  });

  [entryTitleInput, entryAmountInput, entrySavedInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (!formError.hidden) formError.hidden = true;
    });
  });

  // Home Ledger Logic
  function getFilteredEntries() {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (activeFilter !== "all" && entry.type !== activeFilter) return false;
      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        (entry.group && entry.group.toLowerCase().includes(q))
      );
    });
  }

  function renderSummary() {
    let totalOwn = 0;
    let totalDebt = 0;
    let ownCount = 0;
    let debtCount = 0;

    for (const item of entries) {
      if (item.type === "own") {
        totalOwn += item.amount;
        ownCount += 1;
      } else {
        totalDebt += item.amount;
        debtCount += 1;
      }
    }

    const net = totalOwn - totalDebt;
    const gross = totalOwn + totalDebt;

    netBalanceValue.textContent = formatMoney(net, true);
    netBalanceValue.classList.toggle("is-positive", net > 0);
    netBalanceValue.classList.toggle("is-negative", net < 0);

    totalOwnValue.textContent = formatMoney(totalOwn);
    totalDebtValue.textContent = formatMoney(totalDebt);

    countAll.textContent = String(entries.length);
    countOwn.textContent = String(ownCount);
    countDebt.textContent = String(debtCount);

    if (gross === 0) {
      barOwn.style.transform = "scaleX(0)";
      barDebt.style.transform = "scaleX(0)";
    } else {
      const ownRatio = totalOwn / gross;
      const debtRatio = totalDebt / gross;
      barOwn.style.transform = `scaleX(${ownRatio.toFixed(4)})`;
      barDebt.style.transform = `scaleX(${debtRatio.toFixed(4)})`;
    }
  }

  function renderTable() {
    const visible = getFilteredEntries();
    ledgerBody.textContent = "";

    if (entries.length === 0) {
      ledgerFoot.hidden = true;
      emptyState.hidden = false;
      emptyTitle.textContent = "No entries yet";
      return;
    }

    if (visible.length === 0) {
      ledgerFoot.hidden = true;
      emptyState.hidden = false;
      emptyTitle.textContent = "No matching entries";
      return;
    }

    emptyState.hidden = true;
    ledgerFoot.hidden = false;

    let visibleNet = 0;
    let visibleSum = 0;
    const isSearching = searchQuery.trim().length > 0;

    const blocks = [];
    const groupMap = new Map();

    for (const entry of visible) {
      visibleNet += entry.type === "own" ? entry.amount : -entry.amount;
      visibleSum += entry.amount;

      if (entry.group) {
        const key = makeGroupKey(entry.type, entry.group);
        let bucket = groupMap.get(key);
        if (!bucket) {
          bucket = {
            kind: "group",
            key,
            type: entry.type,
            name: entry.group,
            items: [],
            subtotal: 0
          };
          groupMap.set(key, bucket);
          blocks.push(bucket);
        }
        bucket.items.push(entry);
        bucket.subtotal += entry.amount;
      } else {
        blocks.push({ kind: "single", entry });
      }
    }

    for (const block of blocks) {
      if (block.kind === "single") {
        const entry = block.entry;
        ledgerBody.appendChild(
          editingId === entry.id ? buildEditingRow(entry, false) : buildReadRow(entry, false)
        );
        continue;
      }

      const isExpanded = isSearching || !collapsedGroups.has(block.key);
      ledgerBody.appendChild(
        editingGroupKey === block.key
          ? buildEditingGroupRow(block, isExpanded)
          : buildGroupRow(block, isExpanded)
      );

      if (isExpanded) {
        for (const child of block.items) {
          ledgerBody.appendChild(
            editingId === child.id ? buildEditingRow(child, true) : buildReadRow(child, true)
          );
        }
      }
    }

    filteredTotalValue.classList.remove("amount-own", "amount-debt");
    if (activeFilter === "own") {
      filteredTotalLabel.textContent = "Total";
      filteredTotalValue.textContent = formatMoney(visibleSum);
      filteredTotalValue.classList.add("amount-own");
    } else if (activeFilter === "debt") {
      filteredTotalLabel.textContent = "Total";
      filteredTotalValue.textContent = formatMoney(visibleSum);
      filteredTotalValue.classList.add("amount-debt");
    } else {
      filteredTotalLabel.textContent = "Net";
      filteredTotalValue.textContent = formatMoney(visibleNet);
      if (visibleNet > 0) filteredTotalValue.classList.add("amount-own");
      else if (visibleNet < 0) filteredTotalValue.classList.add("amount-debt");
    }
  }

  function buildGroupRow(bucket, isExpanded) {
    const tr = document.createElement("tr");
    tr.className = "group-row" + (isExpanded ? " is-expanded" : "");
    tr.dataset.groupKey = bucket.key;

    const tdTitle = document.createElement("td");
    tdTitle.className = "col-title";
    const heading = document.createElement("span");
    heading.className = "group-heading";
    const dot = document.createElement("span");
    dot.className = "dot " + (bucket.type === "own" ? "dot-own" : "dot-debt");
    dot.setAttribute("aria-hidden", "true");
    const nameSpan = document.createElement("span");
    nameSpan.className = "group-name";
    nameSpan.textContent = bucket.name;
    const countSpan = document.createElement("span");
    countSpan.className = "group-count";
    countSpan.textContent = String(bucket.items.length);
    heading.append(ICONS.chevron(), dot, nameSpan, countSpan);
    tdTitle.appendChild(heading);

    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountSpan = document.createElement("span");
    amountSpan.className =
      "amount-value " + (bucket.type === "own" ? "amount-own" : "amount-debt");
    amountSpan.textContent = formatMoney(bucket.subtotal);
    tdAmount.appendChild(amountSpan);

    const tdActions = document.createElement("td");
    tdActions.className = "col-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn";
    menuBtn.title = "Actions";
    menuBtn.setAttribute("aria-label", "Actions for " + bucket.name);
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.appendChild(ICONS.more());
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(menuBtn, [
        {
          label: "Add",
          icon: ICONS.plus,
          onSelect: () => {
            entryGroupInput.value = bucket.name;
            openSheet(bucket.type);
          }
        },
        {
          label: "Rename",
          icon: ICONS.edit,
          onSelect: () => {
            editingId = null;
            editingGroupKey = bucket.key;
            renderTable();
          }
        },
        {
          label: "Delete",
          icon: ICONS.trash,
          danger: true,
          onSelect: () => deleteGroup(bucket.key)
        }
      ]);
    });

    actionsWrap.appendChild(menuBtn);
    tdActions.appendChild(actionsWrap);

    tr.addEventListener("click", () => {
      if (collapsedGroups.has(bucket.key)) collapsedGroups.delete(bucket.key);
      else collapsedGroups.add(bucket.key);
      saveCollapsedGroups();
      renderTable();
    });

    tr.append(tdTitle, tdAmount, tdActions);
    return tr;
  }

  function buildEditingGroupRow(bucket, isExpanded) {
    const tr = document.createElement("tr");
    tr.className = "group-row is-editing" + (isExpanded ? " is-expanded" : "");
    tr.dataset.groupKey = bucket.key;

    const tdTitle = document.createElement("td");
    tdTitle.className = "col-title";
    const stack = document.createElement("div");
    stack.className = "group-edit-stack";
    const dot = document.createElement("span");
    dot.className = "dot " + (bucket.type === "own" ? "dot-own" : "dot-debt");
    dot.setAttribute("aria-hidden", "true");
    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "edit-input";
    nameInput.value = bucket.name;
    nameInput.maxLength = 40;
    nameInput.placeholder = "Group";
    nameInput.setAttribute("aria-label", "Rename group");
    stack.append(ICONS.chevron(), dot, nameInput);
    tdTitle.appendChild(stack);

    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountSpan = document.createElement("span");
    amountSpan.className =
      "amount-value " + (bucket.type === "own" ? "amount-own" : "amount-debt");
    amountSpan.textContent = formatMoney(bucket.subtotal);
    tdAmount.appendChild(amountSpan);

    const tdActions = document.createElement("td");
    tdActions.className = "col-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const commitRename = () => {
      const nextName = normalizeText(nameInput.value);
      const now = Date.now();
      for (const item of entries) {
        if (item.group && makeGroupKey(item.type, item.group) === bucket.key) {
          item.group = nextName;
          item.updatedAt = now;
        }
      }
      if (nextName) {
        const nextKey = makeGroupKey(bucket.type, nextName);
        if (collapsedGroups.has(bucket.key)) {
          collapsedGroups.delete(bucket.key);
          collapsedGroups.add(nextKey);
          saveCollapsedGroups();
        }
      } else {
        collapsedGroups.delete(bucket.key);
        saveCollapsedGroups();
      }
      saveEntries();
      editingGroupKey = null;
      renderAll();
    };

    const cancelRename = () => {
      editingGroupKey = null;
      renderTable();
    };

    nameInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitRename();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancelRename();
      }
    });

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "icon-btn is-save";
    saveBtn.title = "Save";
    saveBtn.setAttribute("aria-label", "Save group name");
    saveBtn.appendChild(ICONS.check());
    saveBtn.addEventListener("click", commitRename);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "icon-btn";
    cancelBtn.title = "Cancel";
    cancelBtn.setAttribute("aria-label", "Cancel");
    cancelBtn.appendChild(ICONS.cancel());
    cancelBtn.addEventListener("click", cancelRename);

    actionsWrap.append(saveBtn, cancelBtn);
    tdActions.appendChild(actionsWrap);

    tr.append(tdTitle, tdAmount, tdActions);
    requestAnimationFrame(() => {
      nameInput.focus();
      nameInput.select();
    });
    return tr;
  }

  function buildReadRow(entry, isGroupedChild) {
    const tr = document.createElement("tr");
    if (isGroupedChild) tr.className = "is-grouped-child";
    tr.dataset.id = entry.id;

    const tdTitle = document.createElement("td");
    tdTitle.className = "col-title";
    const titleSpan = document.createElement("span");
    titleSpan.className = "title-text";
    titleSpan.textContent = entry.title;
    tdTitle.appendChild(titleSpan);

    if (entry.dueDate || entry.note) {
      const metaSpan = document.createElement("span");
      metaSpan.className = "entry-submeta";
      const parts = [];
      if (entry.dueDate) {
        const isOverdue = entry.dueDate < todayIso();
        const dueSpan = document.createElement("span");
        if (isOverdue) dueSpan.className = "entry-due-overdue";
        dueSpan.textContent = (isOverdue ? "Overdue " : "Due ") + formatShortDate(entry.dueDate);
        metaSpan.appendChild(dueSpan);
      }
      if (entry.note) {
        if (entry.dueDate) metaSpan.appendChild(document.createTextNode(" · "));
        metaSpan.appendChild(document.createTextNode(entry.note));
      }
      tdTitle.appendChild(metaSpan);
    }

    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountSpan = document.createElement("span");
    amountSpan.className =
      "amount-value " + (entry.type === "own" ? "amount-own" : "amount-debt");
    amountSpan.textContent = formatMoney(entry.amount);
    tdAmount.appendChild(amountSpan);

    const tdActions = document.createElement("td");
    tdActions.className = "col-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn";
    menuBtn.title = "Actions";
    menuBtn.setAttribute("aria-label", "Actions for " + entry.title);
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.appendChild(ICONS.more());
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(menuBtn, [
        {
          label: "Edit",
          icon: ICONS.edit,
          onSelect: () => {
            editingGroupKey = null;
            editingId = entry.id;
            renderTable();
          }
        },
        {
          label: "Delete",
          icon: ICONS.trash,
          danger: true,
          onSelect: () => deleteEntry(entry.id)
        }
      ]);
    });

    actionsWrap.appendChild(menuBtn);
    tdActions.appendChild(actionsWrap);

    tr.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      editingGroupKey = null;
      editingId = entry.id;
      renderTable();
    });

    tr.append(tdTitle, tdAmount, tdActions);
    return tr;
  }

  function buildEditingRow(entry, isGroupedChild) {
    const tr = document.createElement("tr");
    tr.className = "is-editing" + (isGroupedChild ? " is-grouped-child" : "");
    tr.dataset.id = entry.id;

    const tdTitle = document.createElement("td");
    tdTitle.className = "col-title";
    const titleStack = document.createElement("div");
    titleStack.className = "edit-title-stack";

    const select = document.createElement("select");
    select.className = "edit-select";
    select.setAttribute("aria-label", "Edit entry type");
    const optOwn = document.createElement("option");
    optOwn.value = "own";
    optOwn.textContent = "I own";
    const optDebt = document.createElement("option");
    optDebt.value = "debt";
    optDebt.textContent = "Debt";
    select.append(optOwn, optDebt);
    select.value = entry.type;

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "edit-input edit-input-title";
    titleInput.value = entry.title;
    titleInput.maxLength = 80;
    titleInput.setAttribute("aria-label", "Edit title");

    const groupInput = document.createElement("input");
    groupInput.type = "text";
    groupInput.className = "edit-input edit-input-group";
    groupInput.value = entry.group || "";
    groupInput.placeholder = "Group";
    groupInput.maxLength = 40;
    const rowDatalistId = "edit-groups-" + entry.id;
    const rowDatalist = document.createElement("datalist");
    rowDatalist.id = rowDatalistId;
    const syncRowDatalist = () => {
      rowDatalist.textContent = "";
      for (const name of getGroupNamesForType(select.value)) {
        const opt = document.createElement("option");
        opt.value = name;
        rowDatalist.appendChild(opt);
      }
    };
    syncRowDatalist();
    select.addEventListener("change", syncRowDatalist);
    groupInput.setAttribute("list", rowDatalistId);
    groupInput.setAttribute("aria-label", "Edit group");

    const dueInput = document.createElement("input");
    dueInput.type = "date";
    dueInput.className = "edit-input edit-input-group";
    dueInput.value = entry.dueDate || "";
    dueInput.setAttribute("aria-label", "Edit due date");

    const noteInput = document.createElement("input");
    noteInput.type = "text";
    noteInput.className = "edit-input edit-input-group";
    noteInput.value = entry.note || "";
    noteInput.placeholder = "Note";
    noteInput.maxLength = 120;
    noteInput.setAttribute("aria-label", "Edit note");

    titleStack.append(select, titleInput, groupInput, dueInput, noteInput, rowDatalist);
    tdTitle.appendChild(titleStack);

    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountInput = document.createElement("input");
    amountInput.type = "number";
    amountInput.className = "edit-input edit-input-amount";
    amountInput.value = String(Math.trunc(entry.amount) || entry.amount);
    amountInput.step = "any";
    amountInput.min = "0.01";
    amountInput.inputMode = "decimal";
    amountInput.setAttribute("aria-label", "Edit amount");
    tdAmount.appendChild(amountInput);

    const tdActions = document.createElement("td");
    tdActions.className = "col-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const commitEdit = () => {
      const nextTitle = titleInput.value.trim();
      const nextAmount = Number.parseFloat(amountInput.value);

      titleInput.classList.toggle("is-invalid", !nextTitle);
      amountInput.classList.toggle(
        "is-invalid",
        !Number.isFinite(nextAmount) || nextAmount <= 0
      );

      if (!nextTitle) {
        titleInput.focus();
        return;
      }
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        amountInput.focus();
        return;
      }

      const target = entries.find((item) => item.id === entry.id);
      if (target) {
        target.type = select.value === "debt" ? "debt" : "own";
        target.title = nextTitle;
        target.group = normalizeText(groupInput.value);
        target.dueDate = /^\d{4}-\d{2}-\d{2}$/.test(dueInput.value) ? dueInput.value : "";
        target.note = normalizeText(noteInput.value).slice(0, 120);
        target.amount = Math.round(nextAmount * 100) / 100;
        target.updatedAt = Date.now();
        saveEntries();
      }
      editingId = null;
      renderAll();
    };

    const cancelEdit = () => {
      editingId = null;
      renderTable();
    };

    const onKeyDown = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commitEdit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancelEdit();
      }
    };

    select.addEventListener("keydown", onKeyDown);
    titleInput.addEventListener("keydown", onKeyDown);
    groupInput.addEventListener("keydown", onKeyDown);
    dueInput.addEventListener("keydown", onKeyDown);
    noteInput.addEventListener("keydown", onKeyDown);
    amountInput.addEventListener("keydown", onKeyDown);

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "icon-btn is-save";
    saveBtn.title = "Save";
    saveBtn.setAttribute("aria-label", "Save");
    saveBtn.appendChild(ICONS.check());
    saveBtn.addEventListener("click", commitEdit);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "icon-btn";
    cancelBtn.title = "Cancel";
    cancelBtn.setAttribute("aria-label", "Cancel");
    cancelBtn.appendChild(ICONS.cancel());
    cancelBtn.addEventListener("click", cancelEdit);

    actionsWrap.append(saveBtn, cancelBtn);
    tdActions.appendChild(actionsWrap);

    tr.append(tdTitle, tdAmount, tdActions);
    requestAnimationFrame(() => {
      titleInput.focus();
      titleInput.select();
    });
    return tr;
  }

  function deleteEntry(id) {
    const index = entries.findIndex((item) => item.id === id);
    if (index === -1) return;
    const [removed] = entries.splice(index, 1);
    if (editingId === id) editingId = null;
    saveEntries();
    renderAll();
    showUndoToast("Removed", { kind: "entry", item: removed, index });
  }

  function deleteGroup(key) {
    const snapshot = entries.slice();
    const nextEntries = entries.filter(
      (item) => !(item.group && makeGroupKey(item.type, item.group) === key)
    );
    if (nextEntries.length === entries.length) return;
    entries = nextEntries;
    editingId = null;
    editingGroupKey = null;
    collapsedGroups.delete(key);
    saveCollapsedGroups();
    saveEntries();
    renderAll();
    showUndoToast("Removed", { kind: "entries", items: snapshot });
  }

  filterTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      activeFilter = tab.dataset.filter || "all";
      editingId = null;
      editingGroupKey = null;
      filterTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("is-active", active);
        t.setAttribute("aria-selected", String(active));
      });
      renderTable();
    });
  });

  searchToggleBtn.addEventListener("click", () => {
    const opening = searchRow.hidden;
    searchRow.hidden = !opening;
    searchToggleBtn.classList.toggle("is-active", opening);
    searchToggleBtn.setAttribute("aria-expanded", String(opening));
    if (opening) {
      searchInput.focus();
    } else if (searchQuery) {
      searchQuery = "";
      searchInput.value = "";
      renderTable();
    }
  });

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderTable();
  });

  // Expenses Logic
  function renderExpenses() {
    const monthPrefix = todayIso().slice(0, 7);
    let total = 0;
    let monthTotal = 0;

    for (const item of expenses) {
      total += item.amount;
      if (item.date && item.date.startsWith(monthPrefix)) {
        monthTotal += item.amount;
      }
    }

    expensesTotalValue.textContent = formatMoney(total);
    expensesMonthValue.textContent = formatMoney(monthTotal);
    renderExpensesChart(monthPrefix, monthTotal);

    const q = expenseSearchQuery.trim().toLowerCase();
    const visible = expenses.filter((item) => {
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        (item.category && item.category.toLowerCase().includes(q))
      );
    });

    expensesBody.textContent = "";

    if (expenses.length === 0) {
      expensesFoot.hidden = true;
      expensesEmptyState.hidden = false;
      expensesEmptyTitle.textContent = "No expenses yet";
      return;
    }

    if (visible.length === 0) {
      expensesFoot.hidden = true;
      expensesEmptyState.hidden = false;
      expensesEmptyTitle.textContent = "No matching expenses";
      return;
    }

    expensesEmptyState.hidden = true;
    expensesFoot.hidden = false;

    let visibleSum = 0;
    for (const item of visible) {
      visibleSum += item.amount;
      expensesBody.appendChild(
        editingExpenseId === item.id ? buildEditingExpenseRow(item) : buildExpenseRow(item)
      );
    }

    expensesFilteredTotal.textContent = formatMoney(visibleSum);
  }

  function renderExpensesChart(monthPrefix, monthTotal) {
    if (!expensesChartCard || !expensesChartBars) return;
    const byCategory = new Map();
    for (const item of expenses) {
      if (!item.date || !item.date.startsWith(monthPrefix)) continue;
      const cat = item.category || "Uncategorized";
      byCategory.set(cat, (byCategory.get(cat) || 0) + item.amount);
    }

    if (byCategory.size === 0 || monthTotal <= 0) {
      expensesChartCard.hidden = true;
      expensesChartBars.textContent = "";
      return;
    }

    const sorted = Array.from(byCategory.entries()).sort((a, b) => b[1] - a[1]);
    expensesChartBars.textContent = "";
    for (const [cat, amount] of sorted.slice(0, 6)) {
      const pct = Math.max(2, Math.round((amount / monthTotal) * 100));
      const row = document.createElement("div");
      row.className = "chart-row";

      const head = document.createElement("div");
      head.className = "chart-row-head";
      const catEl = document.createElement("span");
      catEl.className = "chart-cat";
      catEl.textContent = cat;
      const valEl = document.createElement("span");
      valEl.className = "chart-val";
      valEl.textContent = formatMoney(amount) + " (" + pct + "%)";
      head.append(catEl, valEl);

      const track = document.createElement("div");
      track.className = "chart-track";
      const fill = document.createElement("div");
      fill.className = "chart-fill";
      fill.style.width = pct + "%";
      track.appendChild(fill);

      row.append(head, track);
      expensesChartBars.appendChild(row);
    }
    expensesChartCard.hidden = false;
  }

  function buildExpenseRow(item) {
    const tr = document.createElement("tr");
    tr.dataset.id = item.id;

    const tdTitle = document.createElement("td");
    tdTitle.className = "col-title";
    const titleSpan = document.createElement("span");
    titleSpan.className = "title-text";
    titleSpan.textContent = item.title;
    tdTitle.appendChild(titleSpan);

    const parts = [];
    if (item.category) parts.push(item.category);
    const shortDate = formatShortDate(item.date);
    if (shortDate) parts.push(shortDate);
    if (parts.length > 0) {
      const metaSpan = document.createElement("span");
      metaSpan.className = "expense-submeta";
      metaSpan.textContent = parts.join(" · ");
      tdTitle.appendChild(metaSpan);
    }

    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountSpan = document.createElement("span");
    amountSpan.className = "amount-value amount-debt";
    amountSpan.textContent = formatMoney(item.amount);
    tdAmount.appendChild(amountSpan);

    const tdActions = document.createElement("td");
    tdActions.className = "col-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn";
    menuBtn.title = "Actions";
    menuBtn.setAttribute("aria-label", "Actions for " + item.title);
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.appendChild(ICONS.more());
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(menuBtn, [
        {
          label: "Edit",
          icon: ICONS.edit,
          onSelect: () => {
            editingExpenseId = item.id;
            renderExpenses();
          }
        },
        {
          label: "Delete",
          icon: ICONS.trash,
          danger: true,
          onSelect: () => deleteExpense(item.id)
        }
      ]);
    });

    actionsWrap.appendChild(menuBtn);
    tdActions.appendChild(actionsWrap);

    tr.addEventListener("dblclick", (e) => {
      if (e.target.closest("button")) return;
      editingExpenseId = item.id;
      renderExpenses();
    });

    tr.append(tdTitle, tdAmount, tdActions);
    return tr;
  }

  function buildEditingExpenseRow(item) {
    const tr = document.createElement("tr");
    tr.className = "is-editing";

    const tdTitle = document.createElement("td");
    tdTitle.className = "col-title";
    const stack = document.createElement("div");
    stack.className = "edit-title-stack";

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "edit-input edit-input-title";
    titleInput.value = item.title;
    titleInput.maxLength = 80;
    titleInput.setAttribute("aria-label", "Edit title");

    const catInput = document.createElement("input");
    catInput.type = "text";
    catInput.className = "edit-input edit-input-group";
    catInput.value = item.category || "";
    catInput.placeholder = "Category";
    catInput.maxLength = 40;
    catInput.setAttribute("aria-label", "Edit category");

    stack.append(titleInput, catInput);
    tdTitle.appendChild(stack);

    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountInput = document.createElement("input");
    amountInput.type = "number";
    amountInput.className = "edit-input edit-input-amount";
    amountInput.value = String(Math.trunc(item.amount) || item.amount);
    amountInput.step = "any";
    amountInput.min = "0.01";
    amountInput.inputMode = "decimal";
    amountInput.setAttribute("aria-label", "Edit amount");
    tdAmount.appendChild(amountInput);

    const tdActions = document.createElement("td");
    tdActions.className = "col-actions";
    const actionsWrap = document.createElement("div");
    actionsWrap.className = "row-actions";

    const commit = () => {
      const nextTitle = titleInput.value.trim();
      const nextAmount = Number.parseFloat(amountInput.value);

      titleInput.classList.toggle("is-invalid", !nextTitle);
      amountInput.classList.toggle(
        "is-invalid",
        !Number.isFinite(nextAmount) || nextAmount <= 0
      );

      if (!nextTitle) {
        titleInput.focus();
        return;
      }
      if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
        amountInput.focus();
        return;
      }

      const target = expenses.find((x) => x.id === item.id);
      if (target) {
        target.title = nextTitle;
        target.category = normalizeText(catInput.value);
        target.amount = Math.round(nextAmount * 100) / 100;
        target.updatedAt = Date.now();
        saveExpenses();
      }
      editingExpenseId = null;
      renderAll();
    };

    const cancel = () => {
      editingExpenseId = null;
      renderExpenses();
    };

    const onKey = (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        commit();
      } else if (e.key === "Escape") {
        e.preventDefault();
        cancel();
      }
    };

    titleInput.addEventListener("keydown", onKey);
    catInput.addEventListener("keydown", onKey);
    amountInput.addEventListener("keydown", onKey);

    const saveBtn = document.createElement("button");
    saveBtn.type = "button";
    saveBtn.className = "icon-btn is-save";
    saveBtn.title = "Save";
    saveBtn.setAttribute("aria-label", "Save");
    saveBtn.appendChild(ICONS.check());
    saveBtn.addEventListener("click", commit);

    const cancelBtn = document.createElement("button");
    cancelBtn.type = "button";
    cancelBtn.className = "icon-btn";
    cancelBtn.title = "Cancel";
    cancelBtn.setAttribute("aria-label", "Cancel");
    cancelBtn.appendChild(ICONS.cancel());
    cancelBtn.addEventListener("click", cancel);

    actionsWrap.append(saveBtn, cancelBtn);
    tdActions.appendChild(actionsWrap);

    tr.append(tdTitle, tdAmount, tdActions);
    requestAnimationFrame(() => {
      titleInput.focus();
      titleInput.select();
    });
    return tr;
  }

  function deleteExpense(id) {
    const index = expenses.findIndex((item) => item.id === id);
    if (index === -1) return;
    const [removed] = expenses.splice(index, 1);
    if (editingExpenseId === id) editingExpenseId = null;
    saveExpenses();
    renderAll();
    showUndoToast("Removed", { kind: "expense", item: removed, index });
  }

  expenseSearchInput.addEventListener("input", () => {
    expenseSearchQuery = expenseSearchInput.value;
    renderExpenses();
  });

  // Goals Logic
  function renderGoals() {
    let totalSaved = 0;
    let totalTarget = 0;

    for (const goal of goals) {
      totalSaved += goal.saved;
      totalTarget += goal.target;
    }

    goalsSavedValue.textContent = formatMoney(totalSaved);
    goalsTargetMeta.textContent = formatMoney(totalTarget) + " target";

    const overallRatio = totalTarget > 0 ? Math.min(1, totalSaved / totalTarget) : 0;
    goalsBarFill.style.transform = `scaleX(${overallRatio.toFixed(4)})`;

    goalsList.textContent = "";

    syncSipGoalOptions();
    renderSipPlanner();

    if (goals.length === 0) {
      goalsEmptyState.hidden = false;
      return;
    }

    goalsEmptyState.hidden = true;

    for (const goal of goals) {
      goalsList.appendChild(buildGoalCard(goal));
    }
  }

  function syncSipGoalOptions() {
    if (!sipGoalSelect) return;
    const prev = sipGoalSelect.value;
    sipGoalSelect.textContent = "";
    const customOpt = document.createElement("option");
    customOpt.value = "";
    customOpt.textContent = "Custom target";
    sipGoalSelect.appendChild(customOpt);

    for (const goal of goals) {
      const opt = document.createElement("option");
      opt.value = goal.id;
      const rem = Math.max(0, goal.target - goal.saved);
      opt.textContent =
        goal.title + " (" + formatMoney(rem > 0 ? rem : goal.target) + ")";
      sipGoalSelect.appendChild(opt);
    }

    if (prev && goals.some((g) => g.id === prev)) {
      sipGoalSelect.value = prev;
    } else {
      sipGoalSelect.value = "";
    }
  }

  function renderSipPlanner() {
    if (!sipTargetInput || !sipYearsInput || !sipRateInput) return;
    const target = Number.parseFloat(sipTargetInput.value);
    const years = Number.parseFloat(sipYearsInput.value);
    const rate = Number.parseFloat(sipRateInput.value);

    if (sipCreateGoalBtn && sipGoalSelect) {
      sipCreateGoalBtn.hidden = Boolean(sipGoalSelect.value);
    }

    if (!Number.isFinite(target) || target <= 0 || !Number.isFinite(years) || years <= 0) {
      if (sipMonthlyValue) sipMonthlyValue.textContent = formatMoney(0) + " / mo";
      if (sipInvestedMeta) sipInvestedMeta.textContent = "Invested: " + formatMoney(0);
      if (sipReturnsMeta) sipReturnsMeta.textContent = "Returns: " + formatMoney(0);
      if (sipInvestedBar) sipInvestedBar.style.transform = "scaleX(0)";
      if (sipPreviewLine) sipPreviewLine.textContent = "Calculate monthly savings for any goal";
      return;
    }

    const months = Math.max(1, Math.round(years * 12));
    const safeRate = Number.isFinite(rate) && rate >= 0 ? rate : 0;
    const monthlyRate = safeRate / 12 / 100;

    let monthly = 0;
    if (monthlyRate === 0) {
      monthly = target / months;
    } else {
      const factor = Math.pow(1 + monthlyRate, months) - 1;
      monthly = factor > 0 ? (target * monthlyRate) / factor : target / months;
    }

    const invested = monthly * months;
    const returns = Math.max(0, target - invested);
    const investedRatio = target > 0 ? Math.min(1, invested / target) : 0;

    if (sipMonthlyValue) sipMonthlyValue.textContent = formatMoney(Math.ceil(monthly)) + " / mo";
    if (sipInvestedMeta) sipInvestedMeta.textContent = "Invested: " + formatMoney(Math.round(invested));
    if (sipReturnsMeta) sipReturnsMeta.textContent = "Returns: " + formatMoney(Math.round(returns));
    if (sipInvestedBar) sipInvestedBar.style.transform = `scaleX(${investedRatio.toFixed(4)})`;
    if (sipPreviewLine) {
      sipPreviewLine.textContent =
        formatMoney(Math.ceil(monthly)) + " / mo for " + years + " yr @ " + safeRate + "%";
    }
  }

  if (sipToggleBtn && sipPlannerBody) {
    sipToggleBtn.addEventListener("click", () => {
      const willOpen = sipPlannerBody.hidden;
      sipPlannerBody.hidden = !willOpen;
      sipToggleBtn.textContent = willOpen ? "Hide" : "Open";
      sipToggleBtn.setAttribute("aria-expanded", String(willOpen));
      if (willOpen) renderSipPlanner();
    });
  }

  if (sipGoalSelect) {
    sipGoalSelect.addEventListener("change", () => {
      const selected = goals.find((g) => g.id === sipGoalSelect.value);
      if (selected && sipTargetInput) {
        const rem = Math.max(0, selected.target - selected.saved);
        sipTargetInput.value = String(Math.round(rem > 0 ? rem : selected.target));
      }
      renderSipPlanner();
    });
  }

  [sipTargetInput, sipYearsInput, sipRateInput].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", renderSipPlanner);
  });

    if (sipCreateGoalBtn) {
      sipCreateGoalBtn.addEventListener("click", () => {
        const target = Number.parseFloat(sipTargetInput ? sipTargetInput.value : "");
        entryGroupInput.value = "";
        entrySavedInput.value = "";
        openSheet("goal");
        if (Number.isFinite(target) && target > 0) {
          entryAmountInput.value = String(Math.round(target));
        }
      });
    }

  // EMIs Logic
  function formatOrdinalDay(day) {
    const mod100 = day % 100;
    if (mod100 >= 11 && mod100 <= 13) return day + "th";
    const mod10 = day % 10;
    if (mod10 === 1) return day + "st";
    if (mod10 === 2) return day + "nd";
    if (mod10 === 3) return day + "rd";
    return day + "th";
  }

  function renderEmis() {
    if (!emisList || !emiMonthlyTotalValue) return;
    const currentMonth = todayIso().slice(0, 7);
    let monthlyTotal = 0;
    let remainingTotal = 0;
    let activeCount = 0;
    let paidThisMonthCount = 0;

    for (const emi of emis) {
      const remMonths = Math.max(0, emi.totalMonths - emi.paidMonths);
      if (remMonths > 0) {
        monthlyTotal += emi.amount;
        remainingTotal += emi.amount * remMonths;
        activeCount += 1;
        if (emi.lastPaidMonth === currentMonth) paidThisMonthCount += 1;
      }
    }

    emiMonthlyTotalValue.textContent = formatMoney(monthlyTotal);
    emiRemainingTotalValue.textContent = formatMoney(remainingTotal);
    emiMonthStatusValue.textContent = paidThisMonthCount + " / " + activeCount;

    const monthRatio = activeCount > 0 ? Math.min(1, paidThisMonthCount / activeCount) : 0;
    if (emiMonthBarFill) {
      emiMonthBarFill.style.transform = `scaleX(${monthRatio.toFixed(4)})`;
    }

    if (emiNavBadge) {
      const dueCount = activeCount - paidThisMonthCount;
      emiNavBadge.hidden = dueCount <= 0;
      emiNavBadge.textContent = String(dueCount);
    }

    emisList.textContent = "";
    if (emis.length === 0) {
      if (emisEmptyState) emisEmptyState.hidden = false;
      return;
    }

    if (emisEmptyState) emisEmptyState.hidden = true;
    for (const emi of emis) {
      emisList.appendChild(buildEmiCard(emi, currentMonth));
    }
  }

  function buildEmiCard(emi, currentMonth) {
    const card = document.createElement("article");
    card.className = "card goal-card";

    if (editingEmiId === emi.id) {
      const row1 = document.createElement("div");
      row1.className = "goal-inline-row";
      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.className = "edit-input";
      titleInput.value = emi.title;
      titleInput.maxLength = 80;
      titleInput.setAttribute("aria-label", "EMI title");
      row1.appendChild(titleInput);

      const row2 = document.createElement("div");
      row2.className = "goal-inline-row";
      const amountInput = document.createElement("input");
      amountInput.type = "number";
      amountInput.className = "edit-input input-mono";
      amountInput.value = String(emi.amount);
      amountInput.step = "any";
      amountInput.min = "0.01";
      amountInput.placeholder = "Monthly EMI";

      const monthsInput = document.createElement("input");
      monthsInput.type = "number";
      monthsInput.className = "edit-input input-mono";
      monthsInput.value = String(emi.totalMonths);
      monthsInput.min = "1";
      monthsInput.max = "480";
      monthsInput.placeholder = "Months";

      const paidInput = document.createElement("input");
      paidInput.type = "number";
      paidInput.className = "edit-input input-mono";
      paidInput.value = String(emi.paidMonths);
      paidInput.min = "0";
      paidInput.max = "480";
      paidInput.placeholder = "Paid";

      const dueInput = document.createElement("input");
      dueInput.type = "number";
      dueInput.className = "edit-input input-mono";
      dueInput.value = String(emi.dueDay);
      dueInput.min = "1";
      dueInput.max = "31";
      dueInput.placeholder = "Day";

      row2.append(amountInput, monthsInput, paidInput, dueInput);

      const row3 = document.createElement("div");
      row3.className = "goal-inline-actions";
      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-secondary";
      cancelBtn.textContent = "Cancel";
      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn-primary";
      saveBtn.textContent = "Save";

      const commit = () => {
        const nextTitle = titleInput.value.trim();
        const nextAmount = Number.parseFloat(amountInput.value);
        const nextMonths = Number.parseInt(monthsInput.value, 10);
        const nextPaid = Number.parseInt(paidInput.value, 10);
        const nextDue = Number.parseInt(dueInput.value, 10);

        titleInput.classList.toggle("is-invalid", !nextTitle);
        amountInput.classList.toggle("is-invalid", !Number.isFinite(nextAmount) || nextAmount <= 0);
        if (!nextTitle) {
          titleInput.focus();
          return;
        }
        if (!Number.isFinite(nextAmount) || nextAmount <= 0) {
          amountInput.focus();
          return;
        }

        const target = emis.find((x) => x.id === emi.id);
        if (target) {
          target.title = nextTitle;
          target.amount = Math.round(nextAmount * 100) / 100;
          target.totalMonths =
            Number.isFinite(nextMonths) && nextMonths >= 1 ? Math.min(480, nextMonths) : 12;
          target.paidMonths =
            Number.isFinite(nextPaid) && nextPaid >= 0
              ? Math.min(target.totalMonths, nextPaid)
              : 0;
          target.dueDay =
            Number.isFinite(nextDue) && nextDue >= 1 && nextDue <= 31 ? nextDue : 5;
          target.updatedAt = Date.now();
          saveEmis();
        }
        editingEmiId = null;
        renderAll();
      };

      const cancel = () => {
        editingEmiId = null;
        renderEmis();
      };

      saveBtn.addEventListener("click", commit);
      cancelBtn.addEventListener("click", cancel);
      [titleInput, amountInput, monthsInput, paidInput, dueInput].forEach((inp) => {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        });
      });

      row3.append(cancelBtn, saveBtn);
      card.append(row1, row2, row3);
      requestAnimationFrame(() => titleInput.focus());
      return card;
    }

    const remMonths = Math.max(0, emi.totalMonths - emi.paidMonths);
    const isCompleted = remMonths === 0;
    const isPaidThisMonth = !isCompleted && emi.lastPaidMonth === currentMonth;
    const pct = emi.totalMonths > 0 ? Math.min(100, Math.round((emi.paidMonths / emi.totalMonths) * 100)) : 0;

    const top = document.createElement("div");
    top.className = "goal-card-top";

    const info = document.createElement("div");
    info.className = "goal-info";
    const titleEl = document.createElement("div");
    titleEl.className = "goal-title";
    titleEl.textContent = emi.title;

    const subEl = document.createElement("div");
    subEl.className = "goal-amounts";
    subEl.textContent =
      formatMoney(emi.amount) +
      " / mo · Due " +
      formatOrdinalDay(emi.dueDay) +
      " · " +
      formatMoney(emi.amount * remMonths) +
      " left";
    info.append(titleEl, subEl);

    const actions = document.createElement("div");
    actions.className = "goal-actions";

    if (isCompleted) {
      const badge = document.createElement("span");
      badge.className = "emi-badge is-paid";
      badge.textContent = "Completed";
      actions.appendChild(badge);
    } else if (isPaidThisMonth) {
      const badge = document.createElement("span");
      badge.className = "emi-badge is-paid";
      badge.textContent = "Paid";
      actions.appendChild(badge);
    } else {
      const payBtn = document.createElement("button");
      payBtn.type = "button";
      payBtn.className = "btn btn-primary btn-sm";
      payBtn.textContent = "Mark Paid";
      payBtn.addEventListener("click", () => markEmiPaid(emi.id));
      actions.appendChild(payBtn);
    }

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn";
    menuBtn.title = "Actions";
    menuBtn.setAttribute("aria-label", "Actions for " + emi.title);
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.appendChild(ICONS.more());
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(menuBtn, [
        {
          label: "Edit",
          icon: ICONS.edit,
          onSelect: () => {
            editingEmiId = emi.id;
            renderEmis();
          }
        },
        {
          label: "Delete",
          icon: ICONS.trash,
          danger: true,
          onSelect: () => deleteEmi(emi.id)
        }
      ]);
    });
    actions.appendChild(menuBtn);

    top.append(info, actions);

    const track = document.createElement("div");
    track.className = "balance-bar-track";
    const fill = document.createElement("div");
    fill.className = "balance-bar-own";
    fill.style.transform = `scaleX(${(pct / 100).toFixed(4)})`;
    track.appendChild(fill);

    const meta = document.createElement("div");
    meta.className = "goal-meta";
    const countMeta = document.createElement("span");
    countMeta.textContent = emi.paidMonths + " / " + emi.totalMonths + " months paid";
    const pctMeta = document.createElement("span");
    pctMeta.textContent = pct + "%";
    meta.append(countMeta, pctMeta);

    card.append(top, track, meta);
    return card;
  }

  function markEmiPaid(id) {
    const emi = emis.find((x) => x.id === id);
    if (!emi || emi.paidMonths >= emi.totalMonths) return;
    const currentMonth = todayIso().slice(0, 7);
    emi.paidMonths = Math.min(emi.totalMonths, emi.paidMonths + 1);
    emi.lastPaidMonth = currentMonth;
    emi.updatedAt = Date.now();
    saveEmis();

    const now = Date.now();
    expenses.unshift({
      id: createId(),
      title: emi.title + " (EMI)",
      category: "Bills",
      amount: emi.amount,
      date: todayIso(),
      createdAt: now,
      updatedAt: now
    });
    saveExpenses();
    renderAll();
    showInfoToast("EMI paid & logged to Expenses");
  }

  function deleteEmi(id) {
    const index = emis.findIndex((item) => item.id === id);
    if (index === -1) return;
    const [removed] = emis.splice(index, 1);
    if (editingEmiId === id) editingEmiId = null;
    saveEmis();
    renderAll();
    showUndoToast("Removed", { kind: "emi", item: removed, index });
  }

  function buildGoalCard(goal) {
    const card = document.createElement("article");
    card.className = "card goal-card";

    if (editingGoalId === goal.id) {
      const row1 = document.createElement("div");
      row1.className = "goal-inline-row";
      const titleInput = document.createElement("input");
      titleInput.type = "text";
      titleInput.className = "edit-input";
      titleInput.value = goal.title;
      titleInput.maxLength = 80;
      titleInput.setAttribute("aria-label", "Goal title");
      row1.appendChild(titleInput);

      const row2 = document.createElement("div");
      row2.className = "goal-inline-row";
      const savedInput = document.createElement("input");
      savedInput.type = "number";
      savedInput.className = "edit-input edit-input-amount";
      savedInput.value = String(Math.trunc(goal.saved) || goal.saved);
      savedInput.min = "0";
      savedInput.step = "any";
      savedInput.placeholder = "Saved";
      savedInput.setAttribute("aria-label", "Saved amount");

      const targetInput = document.createElement("input");
      targetInput.type = "number";
      targetInput.className = "edit-input edit-input-amount";
      targetInput.value = String(Math.trunc(goal.target) || goal.target);
      targetInput.min = "0.01";
      targetInput.step = "any";
      targetInput.placeholder = "Target";
      targetInput.setAttribute("aria-label", "Target amount");

      const commit = () => {
        const nextTitle = titleInput.value.trim();
        const nextSaved = Number.parseFloat(savedInput.value);
        const nextTarget = Number.parseFloat(targetInput.value);
        if (!nextTitle) {
          titleInput.focus();
          return;
        }
        if (!Number.isFinite(nextTarget) || nextTarget <= 0) {
          targetInput.focus();
          return;
        }
        goal.title = nextTitle;
        goal.saved =
          Number.isFinite(nextSaved) && nextSaved >= 0 ? Math.round(nextSaved * 100) / 100 : 0;
        goal.target = Math.round(nextTarget * 100) / 100;
        goal.updatedAt = Date.now();
        saveGoals();
        editingGoalId = null;
        renderAll();
      };

      const cancel = () => {
        editingGoalId = null;
        renderGoals();
      };

      [titleInput, savedInput, targetInput].forEach((inp) => {
        inp.addEventListener("keydown", (e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        });
      });

      const saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "icon-btn is-save";
      saveBtn.setAttribute("aria-label", "Save");
      saveBtn.appendChild(ICONS.check());
      saveBtn.addEventListener("click", commit);

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "icon-btn";
      cancelBtn.setAttribute("aria-label", "Cancel");
      cancelBtn.appendChild(ICONS.cancel());
      cancelBtn.addEventListener("click", cancel);

      row2.append(savedInput, targetInput, saveBtn, cancelBtn);
      card.append(row1, row2);
      requestAnimationFrame(() => titleInput.focus());
      return card;
    }

    const top = document.createElement("div");
    top.className = "goal-top";

    const info = document.createElement("div");
    info.className = "goal-info";
    const titleEl = document.createElement("div");
    titleEl.className = "goal-title";
    titleEl.textContent = goal.title;

    const pct = goal.target > 0 ? Math.min(100, Math.round((goal.saved / goal.target) * 100)) : 0;
    const nums = document.createElement("div");
    nums.className = "goal-numbers";
    nums.append(document.createTextNode(formatMoney(goal.saved) + " / " + formatMoney(goal.target) + " · "));
    const pctSpan = document.createElement("span");
    pctSpan.className = "goal-pct";
    pctSpan.textContent = pct + "%";
    nums.appendChild(pctSpan);

    info.append(titleEl, nums);

    const menuBtn = document.createElement("button");
    menuBtn.type = "button";
    menuBtn.className = "icon-btn";
    menuBtn.title = "Actions";
    menuBtn.setAttribute("aria-label", "Actions for " + goal.title);
    menuBtn.setAttribute("aria-haspopup", "menu");
    menuBtn.appendChild(ICONS.more());
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(menuBtn, [
        {
          label: "Add savings",
          icon: ICONS.plus,
          onSelect: () => {
            addingGoalSavingsId = goal.id;
            renderGoals();
          }
        },
        {
          label: "Edit",
          icon: ICONS.edit,
          onSelect: () => {
            addingGoalSavingsId = null;
            editingGoalId = goal.id;
            renderGoals();
          }
        },
        {
          label: "Delete",
          icon: ICONS.trash,
          danger: true,
          onSelect: () => deleteGoal(goal.id)
        }
      ]);
    });

    top.append(info, menuBtn);

    const track = document.createElement("div");
    track.className = "balance-bar-track";
    const fill = document.createElement("div");
    fill.className = "balance-bar-own";
    const ratio = goal.target > 0 ? Math.min(1, goal.saved / goal.target) : 0;
    fill.style.transform = `scaleX(${ratio.toFixed(4)})`;
    track.appendChild(fill);

    card.append(top, track);

    if (addingGoalSavingsId === goal.id) {
      const addRow = document.createElement("div");
      addRow.className = "goal-inline-row";
      const addInput = document.createElement("input");
      addInput.type = "number";
      addInput.className = "edit-input edit-input-amount";
      addInput.placeholder = "Add amount";
      addInput.min = "0.01";
      addInput.step = "any";
      addInput.setAttribute("aria-label", "Add savings amount");

      const commitAdd = () => {
        const delta = Number.parseFloat(addInput.value);
        if (!Number.isFinite(delta) || delta <= 0) {
          addInput.focus();
          return;
        }
        goal.saved = Math.round((goal.saved + delta) * 100) / 100;
        goal.updatedAt = Date.now();
        saveGoals();
        addingGoalSavingsId = null;
        renderAll();
      };

      const cancelAdd = () => {
        addingGoalSavingsId = null;
        renderGoals();
      };

      addInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          commitAdd();
        } else if (e.key === "Escape") {
          e.preventDefault();
          cancelAdd();
        }
      });

      const okBtn = document.createElement("button");
      okBtn.type = "button";
      okBtn.className = "icon-btn is-save";
      okBtn.setAttribute("aria-label", "Save");
      okBtn.appendChild(ICONS.check());
      okBtn.addEventListener("click", commitAdd);

      const noBtn = document.createElement("button");
      noBtn.type = "button";
      noBtn.className = "icon-btn";
      noBtn.setAttribute("aria-label", "Cancel");
      noBtn.appendChild(ICONS.cancel());
      noBtn.addEventListener("click", cancelAdd);

      addRow.append(addInput, okBtn, noBtn);
      card.appendChild(addRow);
      requestAnimationFrame(() => addInput.focus());
    }

    return card;
  }

  function deleteGoal(id) {
    const index = goals.findIndex((item) => item.id === id);
    if (index === -1) return;
    const [removed] = goals.splice(index, 1);
    if (editingGoalId === id) editingGoalId = null;
    if (addingGoalSavingsId === id) addingGoalSavingsId = null;
    saveGoals();
    renderAll();
    showUndoToast("Removed", { kind: "goal", item: removed, index });
  }

  // Backup (CSV Import / Export & Sample)
  const CSV_HEADER = ["section", "title", "group", "amount", "saved", "date"];

  function csvEscape(value) {
    const str = value === null || value === undefined ? "" : String(value);
    if (/[",\r\n]/.test(str)) {
      return '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  }

  function toCsvString(rows) {
    return rows.map((row) => row.map(csvEscape).join(",")).join("\n");
  }

  function buildCsvPayload() {
    const rows = [CSV_HEADER];
    for (const item of entries) {
      rows.push([item.type, item.title, item.group || "", item.amount, "", item.dueDate || ""]);
    }
    for (const item of expenses) {
      rows.push(["expense", item.title, item.category || "", item.amount, "", item.date || ""]);
    }
    for (const goal of goals) {
      rows.push(["goal", goal.title, "", goal.target, goal.saved, ""]);
    }
    return toCsvString(rows);
  }

  function buildJsonPayload() {
    return JSON.stringify(
      {
        app: "pocket-ledger",
        version: 1,
        exportedAt: new Date().toISOString(),
        currency: currencySymbol,
        theme: themeChoice,
        entries,
        expenses,
        goals,
        emis
      },
      null,
      2
    );
  }

  function buildSampleCsv() {
    const today = todayIso();
    return toCsvString([
      CSV_HEADER,
      ["own", "Checking account", "Bank", 4500, "", ""],
      ["own", "Office payment 1", "Office", 1200, "", ""],
      ["debt", "Credit card", "Loan", 1000, "", ""],
      ["expense", "Lunch", "Food", 250, "", today],
      ["goal", "Emergency fund", "", 50000, 12000, ""]
    ]);
  }

  function parseCsvRows(text) {
    const clean = text.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    const rows = [];
    let row = [];
    let cell = "";
    let inQuotes = false;

    for (let i = 0; i < clean.length; i += 1) {
      const ch = clean[i];
      if (inQuotes) {
        if (ch === '"') {
          if (clean[i + 1] === '"') {
            cell += '"';
            i += 1;
          } else {
            inQuotes = false;
          }
        } else {
          cell += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ",") {
        row.push(cell);
        cell = "";
      } else if (ch === "\n") {
        row.push(cell);
        if (row.some((c) => c.trim() !== "")) rows.push(row);
        row = [];
        cell = "";
      } else {
        cell += ch;
      }
    }

    row.push(cell);
    if (row.some((c) => c.trim() !== "")) rows.push(row);
    return rows;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function downloadCsvFile(filename, content) {
    downloadFile(filename, content, "text/csv;charset=utf-8");
  }

  function renderBackupMeta() {
    backupSummaryMeta.textContent =
      entries.length +
      " ledger · " +
      expenses.length +
      " expenses · " +
      goals.length +
      " goals · " +
      emis.length +
      " EMIs";
  }

  function setBackupStatus(message, isError = false) {
    backupStatus.textContent = message;
    backupStatus.classList.toggle("is-error", isError);
    backupStatus.classList.toggle("is-ok", !isError);
    backupStatus.hidden = false;
  }

  exportCsvBtn.addEventListener("click", () => {
    downloadCsvFile("pocket-ledger-" + todayIso() + ".csv", buildCsvPayload());
    setBackupStatus("Exported CSV");
  });

  copyCsvBtn.addEventListener("click", async () => {
    const payload = buildCsvPayload();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
      } else {
        importTextarea.value = payload;
        importTextarea.select();
        document.execCommand("copy");
      }
      setBackupStatus("Copied CSV");
    } catch {
      importTextarea.value = payload;
      setBackupStatus("Shown below to copy");
    }
  });

  sampleCsvBtn.addEventListener("click", () => {
    const sample = buildSampleCsv();
    importTextarea.value = sample;
    downloadCsvFile("pocket-ledger-sample.csv", sample);
    setBackupStatus("Sample CSV ready");
  });

  if (exportJsonBtn) {
    exportJsonBtn.addEventListener("click", () => {
      downloadFile(
        "pocket-ledger-backup-" + todayIso() + ".json",
        buildJsonPayload(),
        "application/json;charset=utf-8"
      );
      setBackupStatus("Exported JSON backup");
    });
  }

  if (shareJsonBtn) {
    shareJsonBtn.addEventListener("click", async () => {
      const payload = buildJsonPayload();
      const filename = "pocket-ledger-backup-" + todayIso() + ".json";
      const nativeShare = getNativeSharePlugin();
      if (nativeShare && typeof nativeShare.shareFile === "function") {
        try {
          const base64Data = await blobToBase64(new Blob([payload], { type: "application/json" }));
          await nativeShare.shareFile({
            title: "Pocket Ledger Backup",
            filename,
            mimeType: "application/json",
            base64Data
          });
          setBackupStatus("Backup shared");
          return;
        } catch {
          // Fall through to web share / download
        }
      }
      try {
        if (navigator.share) {
          const file = new File([payload], filename, { type: "application/json" });
          if (navigator.canShare && navigator.canShare({ files: [file] })) {
            await navigator.share({
              title: "Pocket Ledger Backup",
              files: [file]
            });
            setBackupStatus("Backup shared");
            return;
          }
          await navigator.share({
            title: "Pocket Ledger Backup",
            text: payload
          });
          setBackupStatus("Backup shared");
          return;
        }
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
      downloadFile(filename, payload, "application/json;charset=utf-8");
      setBackupStatus("Exported JSON backup");
    });
  }

  currencyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      currencySymbol = btn.dataset.currency || "";
      localStorage.setItem(CURRENCY_KEY, currencySymbol);
      renderCurrencyButtons();
      renderAll();
    });
  });

  themeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      applyTheme(btn.dataset.themeChoice || "system");
    });
  });

  if (window.matchMedia) {
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      if (themeChoice === "system") applyTheme("system");
    });
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      importMode = btn.dataset.importMode === "replace" ? "replace" : "merge";
      modeButtons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-checked", String(active));
      });
    });
  });

  importFileInput.addEventListener("change", () => {
    const file = importFileInput.files && importFileInput.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        importTextarea.value = reader.result;
        applyImportText(reader.result);
      }
    };
    reader.onerror = () => setBackupStatus("Could not read file", true);
    reader.readAsText(file);
    importFileInput.value = "";
  });

  importApplyBtn.addEventListener("click", () => {
    applyImportText(importTextarea.value);
  });

  function mergeByKey(existing, incoming, keyFn) {
    const map = new Map(existing.map((item) => [keyFn(item), item]));
    for (const item of incoming) {
      const k = keyFn(item);
      const prev = map.get(k);
      map.set(k, prev ? { ...item, id: prev.id, createdAt: prev.createdAt } : item);
    }
    return Array.from(map.values());
  }

  function applyImportText(rawText) {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setBackupStatus("Paste CSV or JSON, or choose a file", true);
      return;
    }

    let inEntries = [];
    let inExpenses = [];
    let inGoals = [];
    let inEmis = [];

    if (trimmed.startsWith("{")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (!parsed || typeof parsed !== "object") {
          setBackupStatus("Invalid JSON backup", true);
          return;
        }
        inEntries = sanitizeEntries(parsed.entries);
        inExpenses = sanitizeExpenses(parsed.expenses);
        inGoals = sanitizeGoals(parsed.goals);
        inEmis = sanitizeEmis(parsed.emis);
        if (importMode === "replace") {
          if (typeof parsed.currency === "string") {
            currencySymbol = parsed.currency;
            localStorage.setItem(CURRENCY_KEY, currencySymbol);
            renderCurrencyButtons();
          }
          if (parsed.theme === "light" || parsed.theme === "dark" || parsed.theme === "system") {
            applyTheme(parsed.theme);
          }
        }
      } catch {
        setBackupStatus("Invalid JSON format", true);
        return;
      }

      if (inEntries.length + inExpenses.length + inGoals.length + inEmis.length === 0) {
        setBackupStatus("No valid items in JSON backup", true);
        return;
      }
    } else {
      const rows = parseCsvRows(trimmed);
      if (rows.length < 2) {
        setBackupStatus("Add a header row and at least 1 data row", true);
        return;
      }

      const headers = rows[0].map((h) => h.trim().toLowerCase());
      const colIndex = (aliases, fallback) => {
        for (const name of aliases) {
          const idx = headers.indexOf(name);
          if (idx !== -1) return idx;
        }
        return fallback;
      };

      const idxSection = colIndex(["section", "type", "kind"], 0);
      const idxTitle = colIndex(["title", "name", "item"], 1);
      const idxGroup = colIndex(["group", "category"], 2);
      const idxAmount = colIndex(["amount", "target", "value"], 3);
      const idxSaved = colIndex(["saved", "progress"], 4);
      const idxDate = colIndex(["date"], 5);

      const rawEntries = [];
      const rawExpenses = [];
      const rawGoals = [];

      for (let i = 1; i < rows.length; i += 1) {
        const cols = rows[i];
        const sectionRaw = (cols[idxSection] || "own").trim().toLowerCase();
        const title = (cols[idxTitle] || "").trim();
        const group = cols[idxGroup] || "";
        const amount = Number.parseFloat(String(cols[idxAmount] || "").replace(/,/g, ""));
        const saved = Number.parseFloat(String(cols[idxSaved] || "").replace(/,/g, ""));
        const date = (cols[idxDate] || "").trim();

        if (!title || !Number.isFinite(amount) || amount <= 0) continue;

        if (sectionRaw === "expense" || sectionRaw === "expenses") {
          rawExpenses.push({ title, category: group, amount, date });
        } else if (sectionRaw === "goal" || sectionRaw === "goals") {
          rawGoals.push({
            title,
            target: amount,
            saved: Number.isFinite(saved) && saved >= 0 ? saved : 0
          });
        } else if (sectionRaw === "debt" || sectionRaw === "own" || sectionRaw === "i own") {
          rawEntries.push({
            type: sectionRaw === "debt" ? "debt" : "own",
            title,
            group,
            dueDate: date,
            amount
          });
        }
      }

      inEntries = sanitizeEntries(rawEntries);
      inExpenses = sanitizeExpenses(rawExpenses);
      inGoals = sanitizeGoals(rawGoals);

      if (inEntries.length + inExpenses.length + inGoals.length === 0) {
        setBackupStatus("No valid CSV rows found", true);
        return;
      }
    }

    if (importMode === "replace") {
      entries = inEntries;
      expenses = inExpenses;
      goals = inGoals;
      if (inEmis.length > 0) emis = inEmis;
    } else {
      entries = mergeByKey(
        entries,
        inEntries,
        (x) => x.type + "|" + x.title.toLowerCase() + "|" + (x.group || "").toLowerCase()
      );
      expenses = mergeByKey(
        expenses,
        inExpenses,
        (x) => x.title.toLowerCase() + "|" + (x.category || "").toLowerCase() + "|" + (x.date || "")
      );
      goals = mergeByKey(goals, inGoals, (x) => x.title.toLowerCase());
      emis = mergeByKey(emis, inEmis, (x) => x.title.toLowerCase());
    }

    saveEntries();
    saveExpenses();
    saveGoals();
    saveEmis();
    renderAll();
    importTextarea.value = "";
    setBackupStatus(
      "Imported " +
        inEntries.length +
        " ledger, " +
        inExpenses.length +
        " expenses, " +
        inGoals.length +
        " goals"
    );
  }

  // Undo & Clear
  function showInfoToast(message) {
    lastDeleted = null;
    toastText.textContent = message;
    undoBtn.hidden = true;
    undoToast.hidden = false;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      undoToast.hidden = true;
      undoBtn.hidden = false;
    }, 2600);
  }

  function showUndoToast(message, deletedPayload) {
    lastDeleted = deletedPayload;
    toastText.textContent = message;
    undoBtn.hidden = false;
    undoToast.hidden = false;

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      undoToast.hidden = true;
      lastDeleted = null;
    }, 5000);
  }

  undoBtn.addEventListener("click", () => {
    if (!lastDeleted) return;
    if (lastDeleted.kind === "entry") {
      entries.splice(Math.min(lastDeleted.index, entries.length), 0, lastDeleted.item);
      saveEntries();
    } else if (lastDeleted.kind === "entries") {
      entries = lastDeleted.items;
      saveEntries();
    } else if (lastDeleted.kind === "expense") {
      expenses.splice(Math.min(lastDeleted.index, expenses.length), 0, lastDeleted.item);
      saveExpenses();
    } else if (lastDeleted.kind === "expenses") {
      expenses = lastDeleted.items;
      saveExpenses();
    } else if (lastDeleted.kind === "goal") {
      goals.splice(Math.min(lastDeleted.index, goals.length), 0, lastDeleted.item);
      saveGoals();
    } else if (lastDeleted.kind === "goals") {
      goals = lastDeleted.items;
      saveGoals();
    } else if (lastDeleted.kind === "emi") {
      emis.splice(Math.min(lastDeleted.index, emis.length), 0, lastDeleted.item);
      saveEmis();
    } else if (lastDeleted.kind === "emis") {
      emis = lastDeleted.items;
      saveEmis();
    }

    lastDeleted = null;
    undoToast.hidden = true;
    if (toastTimer) clearTimeout(toastTimer);
    renderAll();
  });

  clearAllBtn.addEventListener("click", () => {
    if (!isClearArmed) {
      isClearArmed = true;
      clearAllBtn.textContent = "Confirm";
      clearConfirmTimer = setTimeout(() => {
        isClearArmed = false;
        clearAllBtn.textContent = "Clear";
      }, 3000);
      return;
    }

    if (clearConfirmTimer) clearTimeout(clearConfirmTimer);
    isClearArmed = false;
    clearAllBtn.textContent = "Clear";

    if (activeView === "home") {
      const snapshot = entries.slice();
      entries = [];
      editingId = null;
      editingGroupKey = null;
      saveEntries();
      renderAll();
      showUndoToast("Cleared", { kind: "entries", items: snapshot });
    } else if (activeView === "expenses") {
      const snapshot = expenses.slice();
      expenses = [];
      editingExpenseId = null;
      saveExpenses();
      renderAll();
      showUndoToast("Cleared", { kind: "expenses", items: snapshot });
    } else if (activeView === "goals") {
      const snapshot = goals.slice();
      goals = [];
      editingGoalId = null;
      addingGoalSavingsId = null;
      saveGoals();
      renderAll();
      showUndoToast("Cleared", { kind: "goals", items: snapshot });
    } else if (activeView === "emis") {
      const snapshot = emis.slice();
      emis = [];
      editingEmiId = null;
      saveEmis();
      renderAll();
      showUndoToast("Cleared", { kind: "emis", items: snapshot });
    }
  });

  function renderAll() {
    renderSummary();
    renderTable();
    renderExpenses();
    renderGoals();
    renderEmis();
    renderBackupMeta();
    renderSuggestions();
    updateClearButton();
  }

  // App Lock (PIN + Android Biometric)
  const appShell = document.querySelector(".app-shell");
  const lockStatusBadge = document.getElementById("lockStatusBadge");
  const pinSetupBtn = document.getElementById("pinSetupBtn");
  const pinDisableBtn = document.getElementById("pinDisableBtn");
  const biometricToggleBtn = document.getElementById("biometricToggleBtn");
  const securityStatus = document.getElementById("securityStatus");

  const lockScreen = document.getElementById("lockScreen");
  const lockTitle = document.getElementById("lockTitle");
  const lockSubtitle = document.getElementById("lockSubtitle");
  const pinDotsWrap = document.getElementById("pinDots");
  const pinDotEls = pinDotsWrap ? pinDotsWrap.querySelectorAll(".pin-dot") : [];
  const lockError = document.getElementById("lockError");
  const lockBioBtn = document.getElementById("lockBioBtn");
  const lockCancelBtn = document.getElementById("lockCancelBtn");
  const lockBackspaceBtn = document.getElementById("lockBackspaceBtn");
  const pinKeyButtons = document.querySelectorAll(".pin-key[data-pin-key]");

  let lockMode = "unlock"; // "unlock" | "setup-new" | "setup-confirm" | "change-verify" | "disable-verify"
  let pinBuffer = "";
  let pendingPin = "";
  let isLocked = false;
  let biometricAvailable = false;
  let isBiometricPromptOpen = false;
  let hiddenAt = 0;

  function hasPin() {
    return Boolean(localStorage.getItem(PIN_HASH_KEY));
  }

  function isBiometricEnabled() {
    return hasPin() && localStorage.getItem(BIOMETRIC_KEY) === "1";
  }

  function getBiometricPlugin() {
    const cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) {
      return null;
    }
    return cap.Plugins && cap.Plugins.BiometricAuth ? cap.Plugins.BiometricAuth : null;
  }

  async function hashPin(pin) {
    const input = "pocket-ledger:" + pin;
    if (window.crypto && window.crypto.subtle && window.TextEncoder) {
      const bytes = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest("SHA-256", bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
    }
    let hash = 2166136261;
    for (let i = 0; i < input.length; i += 1) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return "fb:" + (hash >>> 0).toString(16);
  }

  function setSecurityStatus(message, isError = false) {
    if (!securityStatus) return;
    if (!message) {
      securityStatus.hidden = true;
      securityStatus.textContent = "";
      securityStatus.classList.remove("is-error");
      return;
    }
    securityStatus.textContent = message;
    securityStatus.classList.toggle("is-error", isError);
    securityStatus.hidden = false;
  }

  function renderLockSettings() {
    if (!lockStatusBadge || !pinSetupBtn || !pinDisableBtn || !biometricToggleBtn) return;
    const pinActive = hasPin();
    const bioOn = isBiometricEnabled();

    if (!pinActive) {
      lockStatusBadge.textContent = "Off";
      pinSetupBtn.textContent = "Set PIN";
      pinDisableBtn.hidden = true;
      biometricToggleBtn.hidden = true;
      return;
    }

    lockStatusBadge.textContent = bioOn && biometricAvailable ? "PIN + Biometric" : "PIN active";
    pinSetupBtn.textContent = "Change PIN";
    pinDisableBtn.hidden = false;
    biometricToggleBtn.hidden = !biometricAvailable;
    biometricToggleBtn.textContent = bioOn ? "Disable Biometric" : "Enable Biometric";
  }

  function updatePinDots() {
    pinDotEls.forEach((dot, idx) => {
      dot.classList.toggle("is-filled", idx < pinBuffer.length);
    });
  }

  function clearLockError() {
    if (lockError) {
      lockError.hidden = true;
      lockError.textContent = "";
    }
    if (pinDotsWrap) {
      pinDotsWrap.classList.remove("is-error");
    }
  }

  function showLockError(message) {
    if (lockError) {
      lockError.textContent = message;
      lockError.hidden = false;
    }
    if (pinDotsWrap) {
      pinDotsWrap.classList.remove("is-error");
      void pinDotsWrap.offsetWidth;
      pinDotsWrap.classList.add("is-error");
    }
    pinBuffer = "";
    updatePinDots();
  }

  function configureLockCopy(mode) {
    if (mode === "unlock") {
      lockTitle.textContent = "Enter PIN";
      lockSubtitle.textContent = "Pocket Ledger is locked";
    } else if (mode === "setup-new") {
      lockTitle.textContent = "Create PIN";
      lockSubtitle.textContent = "Choose a 4-digit PIN";
    } else if (mode === "setup-confirm") {
      lockTitle.textContent = "Confirm PIN";
      lockSubtitle.textContent = "Re-enter your 4-digit PIN";
    } else if (mode === "change-verify") {
      lockTitle.textContent = "Current PIN";
      lockSubtitle.textContent = "Enter current PIN to change";
    } else if (mode === "disable-verify") {
      lockTitle.textContent = "Disable Lock";
      lockSubtitle.textContent = "Enter current PIN to disable";
    }
  }

  function openLockScreen(mode) {
    if (!lockScreen) return;
    lockMode = mode;
    pinBuffer = "";
    if (mode !== "setup-confirm") {
      pendingPin = "";
    }
    isLocked = true;
    configureLockCopy(mode);
    clearLockError();
    updatePinDots();

    const isUnlockMode = mode === "unlock";
    if (lockCancelBtn) lockCancelBtn.hidden = isUnlockMode;
    if (lockBioBtn) lockBioBtn.hidden = !(isUnlockMode && isBiometricEnabled() && biometricAvailable);

    lockScreen.hidden = false;
    if (appShell) appShell.setAttribute("aria-hidden", "true");
  }

  function closeLockScreen() {
    if (!lockScreen) return;
    isLocked = false;
    pinBuffer = "";
    pendingPin = "";
    hiddenAt = 0;
    clearLockError();
    updatePinDots();
    lockScreen.hidden = true;
    if (appShell) appShell.removeAttribute("aria-hidden");
  }

  async function triggerBiometricUnlock() {
    const plugin = getBiometricPlugin();
    if (!plugin || !biometricAvailable || !isBiometricEnabled() || !isLocked || lockMode !== "unlock") {
      return;
    }
    if (isBiometricPromptOpen) return;
    isBiometricPromptOpen = true;
    try {
      await plugin.authenticate({
        title: "Unlock Pocket Ledger",
        subtitle: "Use fingerprint or face to unlock",
        negativeText: "Use PIN"
      });
      closeLockScreen();
    } catch {
      // User cancelled or tapped "Use PIN" — stay on PIN keypad
    } finally {
      isBiometricPromptOpen = false;
    }
  }

  async function handleCompletePin(entered) {
    if (lockMode === "unlock") {
      const enteredHash = await hashPin(entered);
      if (enteredHash === localStorage.getItem(PIN_HASH_KEY)) {
        closeLockScreen();
      } else {
        showLockError("Incorrect PIN");
      }
      return;
    }

    if (lockMode === "setup-new") {
      pendingPin = entered;
      openLockScreen("setup-confirm");
      return;
    }

    if (lockMode === "setup-confirm") {
      if (entered !== pendingPin) {
        pendingPin = "";
        openLockScreen("setup-new");
        showLockError("PINs didn't match. Try again");
        return;
      }
      const hadPin = hasPin();
      const pinHash = await hashPin(entered);
      localStorage.setItem(PIN_HASH_KEY, pinHash);
      closeLockScreen();
      renderLockSettings();
      setSecurityStatus(hadPin ? "PIN updated" : "PIN lock enabled");
      return;
    }

    if (lockMode === "change-verify") {
      const enteredHash = await hashPin(entered);
      if (enteredHash === localStorage.getItem(PIN_HASH_KEY)) {
        openLockScreen("setup-new");
      } else {
        showLockError("Incorrect PIN");
      }
      return;
    }

    if (lockMode === "disable-verify") {
      const enteredHash = await hashPin(entered);
      if (enteredHash === localStorage.getItem(PIN_HASH_KEY)) {
        localStorage.removeItem(PIN_HASH_KEY);
        localStorage.removeItem(BIOMETRIC_KEY);
        closeLockScreen();
        renderLockSettings();
        setSecurityStatus("App lock disabled");
      } else {
        showLockError("Incorrect PIN");
      }
    }
  }

  function appendPinDigit(digit) {
    if (!isLocked || pinBuffer.length >= 4) return;
    clearLockError();
    pinBuffer += digit;
    updatePinDots();
    if (pinBuffer.length === 4) {
      const completed = pinBuffer;
      setTimeout(() => {
        handleCompletePin(completed);
      }, 90);
    }
  }

  function popPinDigit() {
    if (!isLocked || pinBuffer.length === 0) return;
    clearLockError();
    pinBuffer = pinBuffer.slice(0, -1);
    updatePinDots();
  }

  pinKeyButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      appendPinDigit(btn.dataset.pinKey || "");
    });
  });

  if (lockBackspaceBtn) {
    lockBackspaceBtn.addEventListener("click", popPinDigit);
  }

  if (lockCancelBtn) {
    lockCancelBtn.addEventListener("click", () => {
      if (lockMode !== "unlock") closeLockScreen();
    });
  }

  if (lockBioBtn) {
    lockBioBtn.addEventListener("click", () => {
      triggerBiometricUnlock();
    });
  }

  document.addEventListener("keydown", (event) => {
    if (!isLocked) return;
    if (/^[0-9]$/.test(event.key)) {
      event.preventDefault();
      appendPinDigit(event.key);
    } else if (event.key === "Backspace") {
      event.preventDefault();
      popPinDigit();
    } else if (event.key === "Escape" && lockMode !== "unlock") {
      event.preventDefault();
      closeLockScreen();
    }
  });

  if (pinSetupBtn) {
    pinSetupBtn.addEventListener("click", () => {
      setSecurityStatus("");
      openLockScreen(hasPin() ? "change-verify" : "setup-new");
    });
  }

  if (pinDisableBtn) {
    pinDisableBtn.addEventListener("click", () => {
      if (!hasPin()) return;
      setSecurityStatus("");
      openLockScreen("disable-verify");
    });
  }

  if (biometricToggleBtn) {
    biometricToggleBtn.addEventListener("click", async () => {
      if (!hasPin() || !biometricAvailable) return;
      if (isBiometricEnabled()) {
        localStorage.removeItem(BIOMETRIC_KEY);
        renderLockSettings();
        setSecurityStatus("Biometric unlock disabled");
        return;
      }
      const plugin = getBiometricPlugin();
      if (!plugin) return;
      try {
        await plugin.authenticate({
          title: "Enable Biometric Unlock",
          subtitle: "Confirm your fingerprint or face",
          negativeText: "Cancel"
        });
        localStorage.setItem(BIOMETRIC_KEY, "1");
        renderLockSettings();
        setSecurityStatus("Biometric unlock enabled");
      } catch {
        setSecurityStatus("Biometric verification cancelled", true);
      }
    });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      if (hasPin() && !isLocked && !isBiometricPromptOpen) {
        hiddenAt = Date.now();
      }
      return;
    }
    if (document.visibilityState === "visible") {
      if (hasPin() && !isLocked && hiddenAt > 0 && Date.now() - hiddenAt > 3000) {
        openLockScreen("unlock");
        if (isBiometricEnabled() && biometricAvailable) {
          triggerBiometricUnlock();
        }
      }
      hiddenAt = 0;
    }
  });

  async function initAppLock() {
    const plugin = getBiometricPlugin();
    if (plugin && typeof plugin.isAvailable === "function") {
      try {
        const res = await plugin.isAvailable();
        biometricAvailable = Boolean(res && res.available);
      } catch {
        biometricAvailable = false;
      }
    }
    renderLockSettings();

    if (hasPin()) {
      openLockScreen("unlock");
      if (isBiometricEnabled() && biometricAvailable) {
        triggerBiometricUnlock();
      }
    }
  }

  function getReceiptSnapshot() {
    let totalOwn = 0;
    let totalDebt = 0;
    for (const item of entries) {
      if (item.type === "own") totalOwn += item.amount;
      else totalDebt += item.amount;
    }
    const visible = getFilteredEntries();
    return {
      dateLabel: formatShortDate(todayIso()) || todayIso(),
      filterLabel:
        activeFilter === "own" ? "I own" : activeFilter === "debt" ? "Debt" : "All entries",
      totalOwn,
      totalDebt,
      net: totalOwn - totalDebt,
      items: visible
    };
  }

  function buildTextReceipt() {
    const snap = getReceiptSnapshot();
    const lines = [
      "POCKET LEDGER RECEIPT",
      "Date: " + snap.dateLabel,
      "------------------------",
      "Net Balance: " + formatMoney(snap.net, true),
      "I own:       " + formatMoney(snap.totalOwn),
      "Debt:        " + formatMoney(snap.totalDebt)
    ];

    if (snap.items.length > 0) {
      lines.push("------------------------");
      lines.push(snap.filterLabel + " (" + snap.items.length + "):");
      for (const item of snap.items.slice(0, 20)) {
        const sign = item.type === "debt" ? "-" : "+";
        const grp = item.group ? " [" + item.group + "]" : "";
        const due = item.dueDate ? " (Due " + formatShortDate(item.dueDate) + ")" : "";
        lines.push("• " + item.title + grp + due + ": " + sign + formatMoney(item.amount));
      }
      if (snap.items.length > 20) {
        lines.push("... +" + (snap.items.length - 20) + " more");
      }
    }
    lines.push("------------------------");
    return lines.join("\n");
  }

  function drawDashedLine(ctx, x1, x2, y) {
    ctx.save();
    ctx.strokeStyle = "#d1d5db";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(x1, y);
    ctx.lineTo(x2, y);
    ctx.stroke();
    ctx.restore();
  }

  function renderReceiptPngBlob() {
    const snap = getReceiptSnapshot();
    const maxRows = 14;
    const shown = snap.items.slice(0, maxRows);
    const hasMore = snap.items.length > maxRows;

    const width = 420;
    const pad = 28;
    const headerH = 196;
    const rowsH = shown.length > 0 ? 34 + shown.length * 28 + (hasMore ? 22 : 0) : 26;
    const footerH = 44;
    const height = headerH + rowsH + footerH;

    const dpr = 2;
    const canvas = document.createElement("canvas");
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);

    // Paper background
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Subtle border
    ctx.strokeStyle = "#e5e7eb";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, width - 2, height - 2);

    // Header
    ctx.fillStyle = "#111827";
    ctx.font = "600 16px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("POCKET LEDGER", pad, 38);

    ctx.fillStyle = "#71717a";
    ctx.font = "500 12px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "right";
    ctx.fillText(snap.dateLabel, width - pad, 38);
    ctx.textAlign = "left";

    drawDashedLine(ctx, pad, width - pad, 56);

    // Net balance
    ctx.fillStyle = "#71717a";
    ctx.font = "500 12px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("NET BALANCE", pad, 82);

    ctx.fillStyle = snap.net < 0 ? "#dc2626" : snap.net > 0 ? "#16a34a" : "#111827";
    ctx.font = "600 28px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText(formatMoney(snap.net, true), pad, 114);

    // I own vs Debt pair
    ctx.fillStyle = "#71717a";
    ctx.font = "500 11px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("I OWN", pad, 144);
    ctx.fillText("DEBT", width / 2 + 8, 144);

    ctx.fillStyle = "#16a34a";
    ctx.font = "600 16px ui-monospace, Menlo, monospace";
    ctx.fillText(formatMoney(snap.totalOwn), pad, 166);

    ctx.fillStyle = "#dc2626";
    ctx.fillText(formatMoney(snap.totalDebt), width / 2 + 8, 166);

    drawDashedLine(ctx, pad, width - pad, 184);

    // Rows
    let y = 210;
    if (shown.length === 0) {
      ctx.fillStyle = "#71717a";
      ctx.font = "400 12px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("No entries in current view", pad, y);
    } else {
      ctx.fillStyle = "#71717a";
      ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText(snap.filterLabel.toUpperCase() + " (" + snap.items.length + ")", pad, y);
      y += 24;

      for (const item of shown) {
        const label = item.group ? item.title + " · " + item.group : item.title;
        const shortLabel = label.length > 28 ? label.slice(0, 27) + "…" : label;

        ctx.fillStyle = "#111827";
        ctx.font = "500 13px 'Plus Jakarta Sans', sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(shortLabel, pad, y);

        ctx.fillStyle = item.type === "debt" ? "#dc2626" : "#16a34a";
        ctx.font = "600 13px ui-monospace, Menlo, monospace";
        ctx.textAlign = "right";
        ctx.fillText((item.type === "debt" ? "-" : "+") + formatMoney(item.amount), width - pad, y);
        ctx.textAlign = "left";
        y += 28;
      }

      if (hasMore) {
        ctx.fillStyle = "#71717a";
        ctx.font = "400 11px 'Plus Jakarta Sans', sans-serif";
        ctx.fillText("+ " + (snap.items.length - maxRows) + " more entries", pad, y);
      }
    }

    drawDashedLine(ctx, pad, width - pad, height - 34);
    ctx.fillStyle = "#9ca3af";
    ctx.font = "500 11px 'Plus Jakarta Sans', sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("Pocket Ledger · Offline Money & Debt Tracker", width / 2, height - 14);
    ctx.textAlign = "left";

    return new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    });
  }

  function getNativeSharePlugin() {
    const cap = window.Capacitor;
    if (!cap || typeof cap.isNativePlatform !== "function" || !cap.isNativePlatform()) {
      return null;
    }
    return cap.Plugins && cap.Plugins.NativeShare ? cap.Plugins.NativeShare : null;
  }

  function blobToBase64(blob) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = typeof reader.result === "string" ? reader.result : "";
        const idx = res.indexOf(",");
        resolve(idx !== -1 ? res.slice(idx + 1) : res);
      };
      reader.onerror = () => reject(new Error("Failed to read blob"));
      reader.readAsDataURL(blob);
    });
  }

  async function shareReceiptImage() {
    const blob = await renderReceiptPngBlob();
    if (!blob) return;
    const filename = "pocket-ledger-receipt-" + todayIso() + ".png";
    const nativeShare = getNativeSharePlugin();
    if (nativeShare && typeof nativeShare.shareFile === "function") {
      try {
        const base64Data = await blobToBase64(blob);
        await nativeShare.shareFile({
          title: "Pocket Ledger Receipt",
          filename,
          mimeType: "image/png",
          base64Data
        });
        return;
      } catch {
        showInfoToast("Could not open share sheet");
        return;
      }
    }
    try {
      if (navigator.share) {
        const file = new File([blob], filename, { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: "Pocket Ledger Receipt",
            files: [file]
          });
          return;
        }
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showInfoToast("Receipt downloaded");
  }

  async function copyTextReceipt() {
    const text = buildTextReceipt();
    const nativeShare = getNativeSharePlugin();
    if (nativeShare && typeof nativeShare.shareText === "function") {
      try {
        await nativeShare.shareText({
          title: "Pocket Ledger Receipt",
          text
        });
        return;
      } catch {
        // Fall through to clipboard
      }
    }
    try {
      if (navigator.share) {
        await navigator.share({ title: "Pocket Ledger Receipt", text });
        return;
      }
    } catch (err) {
      if (err && err.name === "AbortError") return;
    }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        showInfoToast("Receipt copied");
        return;
      }
    } catch {
      // fallback ignored
    }
    showInfoToast("Copy unavailable");
  }

  if (shareReceiptBtn) {
    shareReceiptBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      openRowMenu(shareReceiptBtn, [
        {
          label: "Share Receipt (PNG)",
          icon: ICONS.check,
          onSelect: () => {
            shareReceiptImage();
          }
        },
        {
          label: "Share / Copy Text",
          icon: ICONS.edit,
          onSelect: () => {
            copyTextReceipt();
          }
        }
      ]);
    });
  }

  // Initial render
  applyTheme(themeChoice);
  renderCurrencyButtons();
  setSheetMode("own");
  setActiveView("home");
  renderAll();
  initAppLock();
})();
