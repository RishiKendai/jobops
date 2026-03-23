const state = {
  entries: [],
  filters: {
    search: "",
    messaged: "all",
    response: "all",
    applied: "all",
  },
  sort: {
    field: "added_at",
    direction: "desc",
  },
  pagination: {
    page: 1,
    pageSize: 10,
  },
  ui: {
    tableLoading: false,
    shimmerTimer: null,
  },
};

const el = {
  openModalBtn: document.getElementById("openModalBtn"),
  refreshBtn: document.getElementById("refreshBtn"),
  tableBody: document.getElementById("tableBody"),
  entryModal: document.getElementById("entryModal"),
  closeModalBtn: document.getElementById("closeModalBtn"),
  cancelBtn: document.getElementById("cancelBtn"),
  entryForm: document.getElementById("entryForm"),
  modalTitle: document.getElementById("modalTitle"),
  entryId: document.getElementById("entryId"),
  company: document.getElementById("company"),
  fitStatus: document.getElementById("fitStatus"),
  packageRange: document.getElementById("packageRange"),
  referralContact: document.getElementById("referralContact"),
  messaged: document.getElementById("messaged"),
  messagedDate: document.getElementById("messagedDate"),
  responseReferralStatus: document.getElementById("responseReferralStatus"),
  applied: document.getElementById("applied"),
  appliedDate: document.getElementById("appliedDate"),
  searchInput: document.getElementById("searchInput"),
  messagedFilter: document.getElementById("messagedFilter"),
  responseFilter: document.getElementById("responseFilter"),
  appliedFilter: document.getElementById("appliedFilter"),
  metricTotal: document.getElementById("metricTotal"),
  metricMessaged: document.getElementById("metricMessaged"),
  metricResponse: document.getElementById("metricResponse"),
  metricApplied: document.getElementById("metricApplied"),
  statusText: document.getElementById("statusText"),
  addedAtSortBtn: document.getElementById("addedAtSortBtn"),
  fitStatusSortBtn: document.getElementById("fitStatusSortBtn"),
  addedAtSortArrow: document.getElementById("addedAtSortArrow"),
  fitStatusSortArrow: document.getElementById("fitStatusSortArrow"),
  prevPageBtn: document.getElementById("prevPageBtn"),
  nextPageBtn: document.getElementById("nextPageBtn"),
  pageInfo: document.getElementById("pageInfo"),
};

function setStatus(message, isError = false) {
  if (!el.statusText) return;
  el.statusText.textContent = message;
  el.statusText.className = `mt-3 text-xs ${isError ? "text-rose-300" : "text-cyan-200/80"}`;
}

function parseBool(v) {
  return v === true || v === "true";
}

function formatDate(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString();
}

function formatAddedAt(value) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function statusLabel(status) {
  if (status === "replied_with_referral") return "Replied + Referral";
  if (status === "replied_no_referral") return "Replied, No Referral";
  return "No Response";
}

function statusClass(status) {
  if (status === "replied_with_referral") return "badge badge-response-high";
  if (status === "replied_no_referral") return "badge badge-response-mid";
  return "badge badge-response-none";
}

function fitStatusClass(status) {
  if (status === "easy") return "badge badge-fit-easy";
  if (status === "strong") return "badge badge-fit-strong";
  return "badge badge-fit-medium";
}

function fitStatusLabel(status) {
  if (status === "easy") return "Easy";
  if (status === "strong") return "Strong";
  return "Medium";
}

function toTitleCase(value) {
  return String(value || "")
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function getFitOrderValue(status) {
  const order = { easy: 0, medium: 1, strong: 2 };
  return order[status] ?? 99;
}

function getSortedEntries(entries) {
  const list = [...entries];
  const dir = state.sort.direction === "asc" ? 1 : -1;
  if (state.sort.field === "fit_status") {
    return list.sort((a, b) => (getFitOrderValue(a.fit_status) - getFitOrderValue(b.fit_status)) * dir);
  }
  return list.sort((a, b) => {
    const aTime = new Date(a.added_at || a.created_at || 0).getTime();
    const bTime = new Date(b.added_at || b.created_at || 0).getTime();
    return (aTime - bTime) * dir;
  });
}

function startTableShimmer(durationMs = 200) {
  if (state.ui.shimmerTimer) {
    clearTimeout(state.ui.shimmerTimer);
  }
  state.ui.tableLoading = true;
  renderRows();
  state.ui.shimmerTimer = window.setTimeout(() => {
    state.ui.tableLoading = false;
    renderRows();
  }, durationMs);
}

function getPaginatedEntries(entries) {
  const totalPages = Math.max(1, Math.ceil(entries.length / state.pagination.pageSize));
  if (state.pagination.page > totalPages) state.pagination.page = totalPages;
  if (state.pagination.page < 1) state.pagination.page = 1;

  const start = (state.pagination.page - 1) * state.pagination.pageSize;
  const end = start + state.pagination.pageSize;
  return {
    pagedEntries: entries.slice(start, end),
    totalPages,
  };
}

function renderPagination(totalItems, totalPages) {
  if (!el.pageInfo || !el.prevPageBtn || !el.nextPageBtn) return;
  const currentPage = state.pagination.page;
  if (totalItems === 0) {
    el.pageInfo.textContent = "Page 0 of 0";
    el.prevPageBtn.disabled = true;
    el.nextPageBtn.disabled = true;
    return;
  }
  el.pageInfo.textContent = `Page ${currentPage} of ${totalPages}`;
  el.prevPageBtn.disabled = currentPage <= 1;
  el.nextPageBtn.disabled = currentPage >= totalPages;
}

function renderSortIndicators() {
  if (!el.addedAtSortArrow || !el.fitStatusSortArrow) return;
  const arrowForAdded = state.sort.field === "added_at" ? (state.sort.direction === "asc" ? "↑" : "↓") : "↕";
  const arrowForFit = state.sort.field === "fit_status" ? (state.sort.direction === "asc" ? "↑" : "↓") : "↕";
  el.addedAtSortArrow.textContent = arrowForAdded;
  el.fitStatusSortArrow.textContent = arrowForFit;
}

function getFilteredEntries() {
  return state.entries.filter((entry) => {
    const searchTerm = state.filters.search.trim().toLowerCase();
    const haystack = `${entry.company || ""} ${entry.referral_contact || ""}`.toLowerCase();
    const searchOk = !searchTerm || haystack.includes(searchTerm);

    const messagedOk =
      state.filters.messaged === "all" ||
      (state.filters.messaged === "yes" && entry.messaged) ||
      (state.filters.messaged === "no" && !entry.messaged);

    const responseOk =
      state.filters.response === "all" || entry.response_referral_status === state.filters.response;

    const appliedOk =
      state.filters.applied === "all" ||
      (state.filters.applied === "yes" && entry.applied) ||
      (state.filters.applied === "no" && !entry.applied);

    return searchOk && messagedOk && responseOk && appliedOk;
  });
}

function renderMetrics() {
  const total = state.entries.length;
  const messaged = state.entries.filter((r) => r.messaged).length;
  const responseOrReferral = state.entries.filter((r) => r.response_referral_status !== "no_response").length;
  const applied = state.entries.filter((r) => r.applied).length;

  el.metricTotal.textContent = String(total);
  el.metricMessaged.textContent = String(messaged);
  el.metricResponse.textContent = String(responseOrReferral);
  el.metricApplied.textContent = String(applied);
}

function renderRows() {
  const list = getSortedEntries(getFilteredEntries());
  const { pagedEntries, totalPages } = getPaginatedEntries(list);
  if (state.ui.tableLoading) {
    el.tableBody.innerHTML = Array.from({ length: state.pagination.pageSize })
      .map(
        () => `
      <tr class="skeleton-row">
        <td colspan="11">
          <div class="skeleton-line"></div>
        </td>
      </tr>
    `,
      )
      .join("");
    renderPagination(list.length, totalPages);
    return;
  }
  if (!list.length) {
    const isFiltering =
      Boolean(state.filters.search.trim()) ||
      state.filters.messaged !== "all" ||
      state.filters.response !== "all" ||
      state.filters.applied !== "all";
    el.tableBody.innerHTML = `
      <tr>
        <td colspan="11" class="py-7">
          <div class="empty-state">
            <p class="empty-state-title">${isFiltering ? "No matching results" : "No entries yet"}</p>
            <p class="empty-state-subtitle">${isFiltering ? "Try changing search or filter values." : "Add your first target company to get started."}</p>
          </div>
        </td>
      </tr>
    `;
    renderPagination(0, 0);
    return;
  }

  el.tableBody.innerHTML = pagedEntries
    .map(
      (entry) => `
      <tr>
        <td>${escapeHtml(toTitleCase(entry.company) || "-")}</td>
        <td>${formatAddedAt(entry.added_at || entry.created_at)}</td>
        <td><span class="${fitStatusClass(entry.fit_status)}">${fitStatusLabel(entry.fit_status)}</span></td>
        <td>${escapeHtml(entry.package_range || "-")}</td>
        <td>${escapeHtml(entry.referral_contact || "-")}</td>
        <td><span class="${entry.messaged ? "badge badge-yes" : "badge badge-no"}">${entry.messaged ? "Yes" : "No"}</span></td>
        <td>${formatDate(entry.messaged_date)}</td>
        <td><span class="${statusClass(entry.response_referral_status)}">${statusLabel(entry.response_referral_status)}</span></td>
        <td><span class="${entry.applied ? "badge badge-yes" : "badge badge-no"}">${entry.applied ? "Yes" : "No"}</span></td>
        <td>${formatDate(entry.applied_date)}</td>
        <td class="sticky-action-col">
          <div class="table-actions">
            <button class="action-btn action-edit" data-action="edit" data-id="${entry.id}">Edit</button>
            <button class="action-btn action-delete" data-action="delete" data-id="${entry.id}">Delete</button>
          </div>
        </td>
      </tr>
    `,
    )
    .join("");
  renderPagination(list.length, totalPages);
}

function render() {
  renderSortIndicators();
  renderMetrics();
  renderRows();
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function setLoadingState(isLoading) {
  el.refreshBtn.disabled = isLoading;
  el.refreshBtn.textContent = isLoading ? "Loading..." : "Refresh";
}

async function loadEntries() {
  setLoadingState(true);
  state.ui.tableLoading = true;
  renderRows();
  try {
    if (!window.JobDB) {
      throw new Error("DB client not loaded. Make sure db.js is included before app.js.");
    }
    state.entries = (await window.JobDB.getAll()).sort(
      (a, b) => new Date(b.added_at || b.created_at || 0).getTime() - new Date(a.added_at || a.created_at || 0).getTime(),
    );
    state.pagination.page = 1;
    setStatus(`Loaded ${state.entries.length} entr${state.entries.length === 1 ? "y" : "ies"} from Neon DB.`);
    render();
  } catch (error) {
    const msg = `Could not load data: ${error.message || "Unknown error"}`;
    setStatus(msg, true);
    alert(msg);
  } finally {
    state.ui.tableLoading = false;
    setLoadingState(false);
    renderRows();
  }
}

function resetForm() {
  el.entryId.value = "";
  el.company.value = "";
  el.fitStatus.value = "medium";
  el.packageRange.value = "";
  el.referralContact.value = "";
  el.messaged.value = "false";
  el.messagedDate.value = "";
  el.responseReferralStatus.value = "no_response";
  el.applied.value = "false";
  el.appliedDate.value = "";
}

function toggleDateFields() {
  const isMessaged = parseBool(el.messaged.value);
  const isApplied = parseBool(el.applied.value);
  el.messagedDate.disabled = !isMessaged;
  if (!isMessaged) el.messagedDate.value = "";
  el.appliedDate.disabled = !isApplied;
  if (!isApplied) el.appliedDate.value = "";
}

function openModal(existing) {
  if (existing) {
    el.modalTitle.textContent = "Edit Entry";
    el.entryId.value = existing.id;
    el.company.value = existing.company || "";
    el.fitStatus.value = existing.fit_status || "medium";
    el.packageRange.value = existing.package_range || "";
    el.referralContact.value = existing.referral_contact || "";
    el.messaged.value = String(Boolean(existing.messaged));
    el.messagedDate.value = existing.messaged_date || "";
    el.responseReferralStatus.value = existing.response_referral_status || "no_response";
    el.applied.value = String(Boolean(existing.applied));
    el.appliedDate.value = existing.applied_date || "";
  } else {
    el.modalTitle.textContent = "Add Entry";
    resetForm();
  }
  toggleDateFields();
  el.entryModal.classList.remove("hidden");
}

function closeModal() {
  el.entryModal.classList.add("hidden");
}

function getPayload() {
  const messaged = parseBool(el.messaged.value);
  const applied = parseBool(el.applied.value);
  return {
    company: el.company.value.trim(),
    fit_status: el.fitStatus.value,
    package_range: el.packageRange.value.trim(),
    referral_contact: el.referralContact.value.trim(),
    messaged,
    messaged_date: messaged ? el.messagedDate.value || null : null,
    response_referral_status: el.responseReferralStatus.value,
    applied,
    applied_date: applied ? el.appliedDate.value || null : null,
    updated_at: new Date().toISOString(),
  };
}

async function onSubmit(event) {
  event.preventDefault();
  if (!window.JobDB) return;
  const payload = getPayload();
  if (!payload.company) {
    alert("Company is required.");
    return;
  }

  const id = el.entryId.value || undefined;
  try {
    const data = await window.JobDB.upsert({ ...payload, id });
    if (id) {
      state.entries = state.entries.map((row) => (row.id === id ? data : row));
    } else {
      const existingIndex = state.entries.findIndex(
        (row) => String(row.company || "").trim().toLowerCase() === String(data.company || "").trim().toLowerCase(),
      );
      if (existingIndex >= 0) {
        state.entries[existingIndex] = data;
      } else {
        state.entries = [data, ...state.entries];
      }
    }
    state.pagination.page = 1;
    closeModal();
    setStatus(`Saved ${payload.company} successfully.`);
    render();
  } catch (error) {
    console.error(error);
    const msg = `Save failed: ${error.message || "Unknown error"}`;
    setStatus(msg, true);
    alert(msg);
  }
}

async function onDelete(id) {
  if (!window.JobDB) return;
  const ok = window.confirm("Delete this entry?");
  if (!ok) return;
  const deleted = await window.JobDB.removeById(id);
  if (!deleted) {
    setStatus("Delete failed: entry not found.", true);
    alert("Delete failed: entry not found.");
    return;
  }
  state.entries = state.entries.filter((entry) => entry.id !== id);
  const totalPagesAfterDelete = Math.max(1, Math.ceil(state.entries.length / state.pagination.pageSize));
  if (state.pagination.page > totalPagesAfterDelete) {
    state.pagination.page = totalPagesAfterDelete;
  }
  setStatus("Entry deleted successfully.");
  render();
}

function bindEvents() {
  el.openModalBtn.addEventListener("click", () => openModal());
  el.refreshBtn.addEventListener("click", loadEntries);
  el.closeModalBtn.addEventListener("click", closeModal);
  el.cancelBtn.addEventListener("click", closeModal);
  el.entryForm.addEventListener("submit", onSubmit);
  el.messaged.addEventListener("change", toggleDateFields);
  el.applied.addEventListener("change", toggleDateFields);

  el.searchInput.addEventListener("input", (e) => {
    state.filters.search = e.target.value;
    state.pagination.page = 1;
    startTableShimmer(170);
  });
  el.messagedFilter.addEventListener("change", (e) => {
    state.filters.messaged = e.target.value;
    state.pagination.page = 1;
    startTableShimmer(170);
  });
  el.responseFilter.addEventListener("change", (e) => {
    state.filters.response = e.target.value;
    state.pagination.page = 1;
    startTableShimmer(170);
  });
  el.appliedFilter.addEventListener("change", (e) => {
    state.filters.applied = e.target.value;
    state.pagination.page = 1;
    startTableShimmer(170);
  });
  if (el.addedAtSortBtn) {
    el.addedAtSortBtn.addEventListener("click", () => {
      if (state.sort.field === "added_at") {
        state.sort.direction = state.sort.direction === "asc" ? "desc" : "asc";
      } else {
        state.sort.field = "added_at";
        state.sort.direction = "desc";
      }
      state.pagination.page = 1;
      startTableShimmer(170);
    });
  }
  if (el.fitStatusSortBtn) {
    el.fitStatusSortBtn.addEventListener("click", () => {
      if (state.sort.field === "fit_status") {
        state.sort.direction = state.sort.direction === "asc" ? "desc" : "asc";
      } else {
        state.sort.field = "fit_status";
        state.sort.direction = "asc";
      }
      state.pagination.page = 1;
      startTableShimmer(170);
    });
  }
  if (el.prevPageBtn) {
    el.prevPageBtn.addEventListener("click", () => {
      if (state.pagination.page <= 1) return;
      state.pagination.page -= 1;
      startTableShimmer(170);
    });
  }
  if (el.nextPageBtn) {
    el.nextPageBtn.addEventListener("click", () => {
      state.pagination.page += 1;
      startTableShimmer(170);
    });
  }

  el.tableBody.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "edit") {
      const entry = state.entries.find((row) => row.id === id);
      if (entry) openModal(entry);
    } else if (action === "delete") {
      onDelete(id);
    }
  });

  el.entryModal.addEventListener("click", (e) => {
    if (e.target === el.entryModal) closeModal();
  });
}

bindEvents();
toggleDateFields();
loadEntries();
