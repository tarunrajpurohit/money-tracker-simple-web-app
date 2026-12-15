(() => {
  "use strict";

  const STORAGE_KEY = "pocket_ledger_entries_v1";
  const COLLAPSED_KEY = "pocket_ledger_collapsed_v1";

  // State
  let entries = loadEntries();
  let collapsedGroups = loadCollapsedGroups();
  let selectedEntryType = "own";
  let activeFilter = "all";
  let searchQuery = "";
  let editingId = null;
  let editingGroupKey = null;
  let lastDeleted = null;
  let toastTimer = null;
  let clearConfirmTimer = null;
  let isClearArmed = false;

  // DOM references
  const clearAllBtn = document.getElementById("clearAllBtn");

  const netBalanceValue = document.getElementById("netBalanceValue");
  const barOwn = document.getElementById("barOwn");
  const barDebt = document.getElementById("barDebt");
  const ownPctText = document.getElementById("ownPctText");
  const debtPctText = document.getElementById("debtPctText");
  const totalOwnValue = document.getElementById("totalOwnValue");
  const totalDebtValue = document.getElementById("totalDebtValue");

  const entrySection = document.getElementById("entrySection");
  const sheetBackdrop = document.getElementById("sheetBackdrop");
  const sheetCloseBtn = document.getElementById("sheetCloseBtn");
  const fabAddBtn = document.getElementById("fabAddBtn");

  const entryForm = document.getElementById("entryForm");
  const typeButtons = document.querySelectorAll(".type-option");
  const entryTitleInput = document.getElementById("entryTitle");
  const entryGroupInput = document.getElementById("entryGroup");
  const groupSuggestions = document.getElementById("groupSuggestions");
  const entryAmountInput = document.getElementById("entryAmount");
  const formError = document.getElementById("formError");

  const filterTabs = document.querySelectorAll(".filter-tab");
  const countAll = document.getElementById("countAll");
  const countOwn = document.getElementById("countOwn");
  const countDebt = document.getElementById("countDebt");
  const searchInput = document.getElementById("searchInput");

  const ledgerBody = document.getElementById("ledgerBody");
  const ledgerFoot = document.getElementById("ledgerFoot");
  const filteredTotalLabel = document.getElementById("filteredTotalLabel");
  const filteredTotalValue = document.getElementById("filteredTotalValue");

  const emptyState = document.getElementById("emptyState");
  const emptyTitle = document.getElementById("emptyTitle");

  const undoToast = document.getElementById("undoToast");
  const toastText = document.getElementById("toastText");
  const undoBtn = document.getElementById("undoBtn");
  const rowMenu = document.getElementById("rowMenu");
  let activeMenuTrigger = null;

  function normalizeGroup(value) {
    if (typeof value !== "string") return "";
    return value.trim().replace(/\s+/g, " ");
  }

  function makeGroupKey(type, groupName) {
    return type + ":" + groupName.toLowerCase();
  }

  function loadEntries() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter(
          (item) =>
            item &&
            typeof item.id === "string" &&
            (item.type === "own" || item.type === "debt") &&
            typeof item.title === "string" &&
            typeof item.amount === "number" &&
            Number.isFinite(item.amount) &&
            item.amount > 0
        )
        .map((item) => ({
          ...item,
          group: normalizeGroup(item.group)
        }));
    } catch {
      return [];
    }
  }

  function saveEntries() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore quota errors
    }
  }

  function loadCollapsedGroups() {
    try {
      const raw = localStorage.getItem(COLLAPSED_KEY);
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? new Set(parsed.filter((k) => typeof k === "string")) : new Set();
    } catch {
      return new Set();
    }
  }

  function saveCollapsedGroups() {
    try {
      localStorage.setItem(COLLAPSED_KEY, JSON.stringify(Array.from(collapsedGroups)));
    } catch {
      // Ignore quota errors
    }
  }

  function createId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function formatMoney(amount, includeNegative = false) {
    const whole = Math.trunc(Math.abs(amount));
    const formatted = new Intl.NumberFormat(undefined, {
      style: "decimal",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(whole);
    if (includeNegative && amount < 0) return "-" + formatted;
    return formatted;
  }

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

  function getGroupNamesForType(type) {
    const seen = new Map();
    for (const item of entries) {
      if (item.type !== type || !item.group) continue;
      const lower = item.group.toLowerCase();
      if (!seen.has(lower)) seen.set(lower, item.group);
    }
    return Array.from(seen.values());
  }

  function renderGroupSuggestions() {
    groupSuggestions.textContent = "";
    const names = getGroupNamesForType(selectedEntryType);
    for (const name of names) {
      const option = document.createElement("option");
      option.value = name;
      groupSuggestions.appendChild(option);
    }
  }

  function setEntryType(type) {
    selectedEntryType = type === "debt" ? "debt" : "own";
    typeButtons.forEach((b) => {
      const active = b.dataset.type === selectedEntryType;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-checked", String(active));
    });
    renderGroupSuggestions();
  }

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

    clearAllBtn.hidden = entries.length === 0;

    if (gross === 0) {
      barOwn.style.transform = "scaleX(0)";
      barDebt.style.transform = "scaleX(0)";
      ownPctText.textContent = "0%";
      debtPctText.textContent = "0%";
    } else {
      const ownRatio = totalOwn / gross;
      const debtRatio = totalDebt / gross;
      barOwn.style.transform = `scaleX(${ownRatio.toFixed(4)})`;
      barDebt.style.transform = `scaleX(${debtRatio.toFixed(4)})`;
      const ownPct = Math.round(ownRatio * 100);
      ownPctText.textContent = ownPct + "%";
      debtPctText.textContent = 100 - ownPct + "%";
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

    // Preserve first-seen order across grouped buckets and ungrouped rows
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

    // Chevron + dot + group name + count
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

    // Subtotal
    const tdAmount = document.createElement("td");
    tdAmount.className = "col-amount";
    const amountSpan = document.createElement("span");
    amountSpan.className =
      "amount-value " + (bucket.type === "own" ? "amount-own" : "amount-debt");
    amountSpan.textContent = formatMoney(bucket.subtotal);
    tdAmount.appendChild(amountSpan);

    // Actions dropdown trigger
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
            setEntryType(bucket.type);
            entryGroupInput.value = bucket.name;
            openSheet();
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
      if (collapsedGroups.has(bucket.key)) {
        collapsedGroups.delete(bucket.key);
      } else {
        collapsedGroups.add(bucket.key);
      }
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
      const nextName = normalizeGroup(nameInput.value);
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
          onSelect: () => startEditing(entry.id)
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
      startEditing(entry.id);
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

    titleStack.append(select, titleInput, groupInput, rowDatalist);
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
        target.group = normalizeGroup(groupInput.value);
        target.amount = Math.round(nextAmount * 100) / 100;
        target.updatedAt = Date.now();
        saveEntries();
      }
      editingId = null;
      renderAll();
    };

    const cancelEdit = () => {
      editingId = null;
      renderAll();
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

  function renderAll() {
    closeRowMenu();
    renderSummary();
    renderGroupSuggestions();
    renderTable();
  }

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
    const fitsBelow = rect.bottom + gap + menuRect.height <= window.innerHeight - 8;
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

  function startEditing(id) {
    editingGroupKey = null;
    editingId = id;
    renderTable();
  }

  function deleteEntry(id) {
    const index = entries.findIndex((item) => item.id === id);
    if (index === -1) return;

    const [removed] = entries.splice(index, 1);
    if (editingId === id) editingId = null;
    saveEntries();
    renderAll();

    showUndoToast("Removed", { item: removed, index });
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

    showUndoToast("Removed", { items: snapshot });
  }

  function showUndoToast(message, deletedPayload) {
    lastDeleted = deletedPayload;
    toastText.textContent = message;
    undoToast.hidden = false;

    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      undoToast.hidden = true;
      lastDeleted = null;
    }, 5000);
  }

  function isMobileSheet() {
    return window.matchMedia("(max-width: 680px)").matches;
  }

  function openSheet() {
    if (isMobileSheet()) {
      entrySection.classList.add("is-open");
      sheetBackdrop.hidden = false;
      requestAnimationFrame(() => entryTitleInput.focus());
    } else {
      entryTitleInput.focus();
    }
  }

  function closeSheet() {
    entrySection.classList.remove("is-open");
    sheetBackdrop.hidden = true;
    formError.hidden = true;
    if (document.activeElement && entrySection.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  }

  fabAddBtn.addEventListener("click", () => {
    entryGroupInput.value = "";
    openSheet();
  });

  sheetBackdrop.addEventListener("click", closeSheet);
  sheetCloseBtn.addEventListener("click", closeSheet);

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (!rowMenu.hidden) {
        closeRowMenu();
        return;
      }
      if (entrySection.classList.contains("is-open")) {
        closeSheet();
      }
    }
  });

  typeButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      setEntryType(btn.dataset.type);
      entryTitleInput.focus();
    });
  });

  entryForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = entryTitleInput.value.trim();
    const group = normalizeGroup(entryGroupInput.value);
    const amount = Number.parseFloat(entryAmountInput.value);

    if (!title) {
      formError.textContent = "Enter a title";
      formError.hidden = false;
      entryTitleInput.focus();
      return;
    }

    if (!Number.isFinite(amount) || amount <= 0) {
      formError.textContent = "Enter an amount above 0";
      formError.hidden = false;
      entryAmountInput.focus();
      return;
    }

    formError.hidden = true;

    const now = Date.now();
    entries.unshift({
      id: createId(),
      type: selectedEntryType,
      title,
      group,
      amount: Math.round(amount * 100) / 100,
      createdAt: now,
      updatedAt: now
    });

    if (group) {
      collapsedGroups.delete(makeGroupKey(selectedEntryType, group));
      saveCollapsedGroups();
    }

    saveEntries();
    entryTitleInput.value = "";
    entryAmountInput.value = "";
    renderAll();
    if (isMobileSheet()) {
      closeSheet();
    } else {
      entryTitleInput.focus();
    }
  });

  [entryTitleInput, entryAmountInput].forEach((input) => {
    input.addEventListener("input", () => {
      if (!formError.hidden) formError.hidden = true;
    });
  });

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

  searchInput.addEventListener("input", () => {
    searchQuery = searchInput.value;
    renderTable();
  });

  undoBtn.addEventListener("click", () => {
    if (!lastDeleted) return;
    if (Array.isArray(lastDeleted.items)) {
      entries = lastDeleted.items;
    } else if (lastDeleted.item) {
      const insertAt = Math.min(lastDeleted.index, entries.length);
      entries.splice(insertAt, 0, lastDeleted.item);
    }
    lastDeleted = null;
    undoToast.hidden = true;
    if (toastTimer) clearTimeout(toastTimer);
    saveEntries();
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

    const snapshot = entries.slice();
    entries = [];
    editingId = null;
    editingGroupKey = null;
    saveEntries();
    renderAll();
    showUndoToast("Cleared", { items: snapshot });
  });

  renderAll();
})();
