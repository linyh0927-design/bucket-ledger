const STORAGE_KEY = "bucket-budget-ledger-v1";
const UI_STATE_KEY = "bucket-budget-ledger-ui-v1";
const AUTO_COVER_TRANSFER_KIND = "auto-cover";
const AUTO_COVER_TRANSFER_NOTE = "自動補足超支";

const defaultBuckets = [
  { id: "fixed", name: "固定開銷桶", monthlyAllocationAmount: 0, isRemainderBucket: false, priority: 1, active: true, initialBalance: 0, kind: "spending" },
  { id: "life", name: "生活桶", monthlyAllocationAmount: 90000, isRemainderBucket: false, priority: 2, active: true, initialBalance: 0, kind: "spending" },
  { id: "etf", name: "ETF", monthlyAllocationAmount: 50000, isRemainderBucket: false, priority: 3, active: true, initialBalance: 0, kind: "investment" },
  { id: "travel", name: "旅遊桶", monthlyAllocationAmount: 25000, isRemainderBucket: false, priority: 4, active: true, initialBalance: 0, kind: "spending" },
  { id: "large", name: "大額支出桶", monthlyAllocationAmount: 10000, isRemainderBucket: false, priority: 5, active: true, initialBalance: 0, kind: "spending" },
  { id: "savings", name: "儲蓄", monthlyAllocationAmount: 0, isRemainderBucket: true, priority: 6, active: true, initialBalance: 0, kind: "saving" },
];

const lifeCategories = ["房租", "孝親", "學貸", "飲食", "日用品", "交通", "水電瓦斯", "電話網路", "社交娛樂", "成長學習", "醫療", "其他"];
const DEFAULT_EXPENSE_GROUP = "life";

const categoryGroups = {
  fixed: {
    label: "固定開銷",
    defaultBucketId: "fixed",
    defaultCategory: "房租",
    categories: lifeCategories,
  },
  life: {
    label: "生活",
    defaultBucketId: "life",
    defaultCategory: "飲食",
    categories: lifeCategories,
  },
  travel: {
    label: "旅遊",
    defaultBucketId: "travel",
    defaultCategory: "交通",
    categories: ["交通", "住宿", "飲食", "購物", "娛樂", "其他"],
  },
  large: {
    label: "大額支出",
    defaultBucketId: "large",
    defaultCategory: "飲食",
    categories: lifeCategories,
  },
};

const state = {
  data: {
    buckets: structuredClone(defaultBuckets),
    incomes: [],
    expenses: [],
    transfers: [],
  },
  selectedMonth: "",
  selectedCalendarDate: "",
  activeTab: "dashboard",
  pieRangeMode: "month",
  bucketDetailSort: "date",
  activeBucketDetailId: null,
  bucketDetailEditingExpenseId: null,
  entryMode: "expense",
  editing: null,
  deferredInstallPrompt: null,
};

const els = {
  installBtn: document.querySelector("#installBtn"),
  selectedMonth: document.querySelector("#selectedMonth"),
  jumpCurrentMonth: document.querySelector("#jumpCurrentMonth"),
  monthIncome: document.querySelector("#monthIncome"),
  monthSpent: document.querySelector("#monthSpent"),
  monthAllocated: document.querySelector("#monthAllocated"),
  bucketAsOfLabel: document.querySelector("#bucketAsOfLabel"),
  bucketCards: document.querySelector("#bucketCards"),
  savingsBalance: document.querySelector("#savingsBalance"),
  etfInvested: document.querySelector("#etfInvested"),
  ledgerAsOfLabel: document.querySelector("#ledgerAsOfLabel"),
  ledgerInitialTotal: document.querySelector("#ledgerInitialTotal"),
  ledgerIncomeTotal: document.querySelector("#ledgerIncomeTotal"),
  ledgerExpenseTotal: document.querySelector("#ledgerExpenseTotal"),
  ledgerBucketTotal: document.querySelector("#ledgerBucketTotal"),
  ledgerDelta: document.querySelector("#ledgerDelta"),
  expenseForm: document.querySelector("#expenseForm"),
  incomeForm: document.querySelector("#incomeForm"),
  transferForm: document.querySelector("#transferForm"),
  expenseAmount: document.querySelector("#expenseAmount"),
  expenseDate: document.querySelector("#expenseDate"),
  categoryGroup: document.querySelector("#categoryGroup"),
  categoryLabel: document.querySelector("#categoryLabel"),
  expenseCategory: document.querySelector("#expenseCategory"),
  expenseBucket: document.querySelector("#expenseBucket"),
  expenseItem: document.querySelector("#expenseItem"),
  incomeAmount: document.querySelector("#incomeAmount"),
  incomeDate: document.querySelector("#incomeDate"),
  allocationPreview: document.querySelector("#allocationPreview"),
  allocationMode: document.querySelector("#allocationMode"),
  allocationStatus: document.querySelector("#allocationStatus"),
  transferAmount: document.querySelector("#transferAmount"),
  transferDate: document.querySelector("#transferDate"),
  fromBucket: document.querySelector("#fromBucket"),
  toBucket: document.querySelector("#toBucket"),
  transferNote: document.querySelector("#transferNote"),
  expenseSubmit: document.querySelector("#expenseSubmit"),
  incomeSubmit: document.querySelector("#incomeSubmit"),
  transferSubmit: document.querySelector("#transferSubmit"),
  expenseCancelEdit: document.querySelector("#expenseCancelEdit"),
  incomeCancelEdit: document.querySelector("#incomeCancelEdit"),
  transferCancelEdit: document.querySelector("#transferCancelEdit"),
  recentRecords: document.querySelector("#recentRecords"),
  historyRecords: document.querySelector("#historyRecords"),
  historyCount: document.querySelector("#historyCount"),
  calendarMonthLabel: document.querySelector("#calendarMonthLabel"),
  historyCalendar: document.querySelector("#historyCalendar"),
  selectedDayTitle: document.querySelector("#selectedDayTitle"),
  selectedDayCount: document.querySelector("#selectedDayCount"),
  selectedDayRecords: document.querySelector("#selectedDayRecords"),
  reportMonthLabel: document.querySelector("#reportMonthLabel"),
  monthlyReport: document.querySelector("#monthlyReport"),
  categoryAnalysis: document.querySelector("#categoryAnalysis"),
  trendList: document.querySelector("#trendList"),
  bucketUsage: document.querySelector("#bucketUsage"),
  pieRangeLabel: document.querySelector("#pieRangeLabel"),
  customPieRange: document.querySelector("#customPieRange"),
  pieStartDate: document.querySelector("#pieStartDate"),
  pieEndDate: document.querySelector("#pieEndDate"),
  expensePie: document.querySelector("#expensePie"),
  settingsForm: document.querySelector("#settingsForm"),
  bucketSettings: document.querySelector("#bucketSettings"),
  exportBtn: document.querySelector("#exportBtn"),
  importInput: document.querySelector("#importInput"),
  bucketDetailOverlay: document.querySelector("#bucketDetailOverlay"),
  bucketDetailClose: document.querySelector("#bucketDetailClose"),
  bucketDetailRange: document.querySelector("#bucketDetailRange"),
  bucketDetailTitle: document.querySelector("#bucketDetailTitle"),
  bucketDetailSummary: document.querySelector("#bucketDetailSummary"),
  bucketDetailContent: document.querySelector("#bucketDetailContent"),
  bucketDetailSort: document.querySelector("#bucketDetailSort"),
  emptyTemplate: document.querySelector("#emptyTemplate"),
};

const money = new Intl.NumberFormat("zh-TW", {
  style: "currency",
  currency: "TWD",
  maximumFractionDigits: 0,
});

function signedMoney(value) {
  const amount = Number(value || 0);
  if (amount > 0) return `+${money.format(amount)}`;
  if (amount < 0) return `-${money.format(Math.abs(amount))}`;
  return money.format(0);
}

function amountClass(value) {
  const amount = Number(value || 0);
  if (amount < 0) return "negative";
  if (amount > 0) return "positive";
  return "";
}
function toLocalISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function todayISO() {
  return toLocalISO(new Date());
}

function currentMonth() {
  return todayISO().slice(0, 7);
}

function monthStart(month) {
  return `${month}-01`;
}

function monthEnd(month) {
  const [year, index] = month.split("-").map(Number);
  return toLocalISO(new Date(year, index, 0));
}

function shiftMonth(month, offset) {
  const [year, index] = month.split("-").map(Number);
  return toLocalISO(new Date(year, index - 1 + offset, 1)).slice(0, 7);
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function makeId() {
  if (globalThis.crypto?.randomUUID) return globalThis.crypto.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
}

function cloneBuckets() {
  return structuredClone(defaultBuckets);
}

function normalizeData(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  const savedBuckets = Array.isArray(data.buckets) ? data.buckets : [];
  const buckets = cloneBuckets().map((bucket) => {
    const saved = savedBuckets.find((item) => item.id === bucket.id) || {};
    return {
      ...bucket,
      monthlyAllocationAmount: saved.monthlyAllocationAmount ?? bucket.monthlyAllocationAmount,
      initialBalance: saved.initialBalance ?? bucket.initialBalance,
      active: saved.active ?? bucket.active,
    };
  });
  return {
    buckets,
    incomes: Array.isArray(data.incomes) ? data.incomes : [],
    expenses: Array.isArray(data.expenses) ? data.expenses : [],
    transfers: Array.isArray(data.transfers) ? data.transfers : [],
  };
}
function loadData() {
  try {
    state.data = normalizeData(JSON.parse(localStorage.getItem(STORAGE_KEY)));
  } catch {
    state.data = normalizeData(null);
  }
  freezeMissingIncomeAllocations();
}

function saveData() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
}

function loadUiState() {
  try {
    const saved = JSON.parse(localStorage.getItem(UI_STATE_KEY));
    if (!saved || typeof saved !== "object") return;
    const tabs = ["dashboard", "entry", "history", "reports", "settings"];
    const modes = ["expense", "income", "transfer"];
    const pieModes = ["month", "year", "custom"];
    if (tabs.includes(saved.activeTab)) state.activeTab = saved.activeTab;
    if (/^\d{4}-\d{2}$/.test(saved.selectedMonth || "")) state.selectedMonth = saved.selectedMonth;
    if (/^\d{4}-\d{2}-\d{2}$/.test(saved.selectedCalendarDate || "")) state.selectedCalendarDate = saved.selectedCalendarDate;
    if (modes.includes(saved.entryMode)) state.entryMode = saved.entryMode;
    if (pieModes.includes(saved.pieRangeMode)) state.pieRangeMode = saved.pieRangeMode;
  } catch {
    // UI state is optional; corrupt values should not block bookkeeping.
  }
}

function persistUiState() {
  try {
    localStorage.setItem(
      UI_STATE_KEY,
      JSON.stringify({
        activeTab: state.activeTab,
        selectedMonth: state.selectedMonth,
        selectedCalendarDate: state.selectedCalendarDate,
        entryMode: state.entryMode,
        pieRangeMode: state.pieRangeMode,
      })
    );
  } catch {
    // The app can still work if storage is unavailable.
  }
}

function bucketById(id) {
  return state.data.buckets.find((bucket) => bucket.id === id);
}

function activeBuckets() {
  return state.data.buckets.filter((bucket) => bucket.active);
}

function bucketOptions(selectedId = "") {
  return activeBuckets()
    .map((bucket) => `<option value="${bucket.id}" ${bucket.id === selectedId ? "selected" : ""}>${escapeHtml(bucket.name)}</option>`)
    .join("");
}

function allocateIncome(amount) {
  let remaining = Math.max(0, Number(amount) || 0);
  const allocations = {};
  const buckets = activeBuckets().slice().sort((a, b) => a.priority - b.priority);

  buckets
    .filter((bucket) => !bucket.isRemainderBucket)
    .forEach((bucket) => {
      const allocation = Math.min(remaining, Number(bucket.monthlyAllocationAmount) || 0);
      allocations[bucket.id] = allocation;
      remaining -= allocation;
    });

  const remainderBucket = buckets.find((bucket) => bucket.isRemainderBucket);
  if (remainderBucket) {
    allocations[remainderBucket.id] = remaining;
  }

  return allocations;
}

function incomeAllocations(income) {
  return income.allocations && typeof income.allocations === "object" ? income.allocations : allocateIncome(income.amount);
}

function reallocateIncomesForMonth(month) {
  const start = monthStart(month);
  const end = monthEnd(month);
  state.data.incomes
    .filter((income) => !income.manualAllocation && income.date >= start && income.date <= end)
    .forEach((income) => {
      income.allocations = allocateIncome(income.amount);
    });
}

function freezeMissingIncomeAllocations() {
  state.data.incomes.forEach((income) => {
    if (!income.allocations || typeof income.allocations !== "object") {
      income.allocations = allocateIncome(income.amount);
    }
  });
}

function isAutoCoverTransfer(transfer) {
  const kind = String(transfer?.kind || "");
  const note = String(transfer?.note || "");
  return Boolean(
    kind === AUTO_COVER_TRANSFER_KIND ||
      kind === "auto_savings_cover" ||
      transfer?.autoCoverMonth ||
      transfer?.autoCoverBucketId ||
      transfer?.autoCover ||
      (transfer?.systemGenerated && (
        note.startsWith(AUTO_COVER_TRANSFER_NOTE) ||
        note.includes("儲蓄動用") ||
        note.includes("補洞")
      ))
  );
}

function reconcileAutoCoverTransfers() {
  state.data.transfers = state.data.transfers.filter((transfer) => !isAutoCoverTransfer(transfer));
}
function persistData() {
  reconcileAutoCoverTransfers();
  saveData();
}

function eventsUntil(date) {
  return {
    incomes: state.data.incomes.filter((item) => item.date <= date),
    expenses: state.data.expenses.filter((item) => item.date <= date),
    transfers: state.data.transfers.filter((item) => item.date <= date),
  };
}

function balanceMapThrough(date) {
  const balances = Object.fromEntries(state.data.buckets.map((bucket) => [bucket.id, Number(bucket.initialBalance) || 0]));
  const events = eventsUntil(date);

  events.incomes.forEach((income) => {
    Object.entries(incomeAllocations(income)).forEach(([bucketId, amount]) => {
      balances[bucketId] = (balances[bucketId] || 0) + Number(amount || 0);
    });
  });

  events.expenses.forEach((expense) => {
    balances[expense.bucketId] = (balances[expense.bucketId] || 0) - Number(expense.amount || 0);
  });

  events.transfers.forEach((transfer) => {
    balances[transfer.fromBucketId] = (balances[transfer.fromBucketId] || 0) - Number(transfer.amount || 0);
    balances[transfer.toBucketId] = (balances[transfer.toBucketId] || 0) + Number(transfer.amount || 0);
  });
  return balances;
}

function sumByBucket(records, bucketKey, amountKey = "amount") {
  const map = {};
  records.forEach((record) => {
    map[record[bucketKey]] = (map[record[bucketKey]] || 0) + Number(record[amountKey] || 0);
  });
  return map;
}

function monthlySnapshot(month) {
  const start = monthStart(month);
  const end = monthEnd(month);
  const dateBeforeStart = toLocalISO(new Date(new Date(`${start}T00:00:00`).getTime() - 86400000));
  const opening = start <= "1900-01-01" ? {} : balanceMapThrough(dateBeforeStart);
  const monthIncomes = state.data.incomes.filter((item) => item.date >= start && item.date <= end);
  const monthExpenses = state.data.expenses.filter((item) => item.date >= start && item.date <= end);
  const monthTransfers = state.data.transfers.filter((item) => item.date >= start && item.date <= end && !isAutoCoverTransfer(item));
  const allocated = {};
  monthIncomes.forEach((income) => {
    Object.entries(incomeAllocations(income)).forEach(([bucketId, amount]) => {
      allocated[bucketId] = (allocated[bucketId] || 0) + Number(amount || 0);
    });
  });
  const spent = sumByBucket(monthExpenses, "bucketId");
  const transferIn = sumByBucket(monthTransfers, "toBucketId");
  const transferOut = sumByBucket(monthTransfers, "fromBucketId");

  return state.data.buckets.map((bucket) => {
    const openingBalance = Number(opening[bucket.id] ?? bucket.initialBalance ?? 0);
    const allocatedIn = Number(allocated[bucket.id] || 0);
    const spentOut = Number(spent[bucket.id] || 0);
    const inAmount = Number(transferIn[bucket.id] || 0);
    const outAmount = Number(transferOut[bucket.id] || 0);
    const closingBalance = openingBalance + allocatedIn - spentOut + inAmount - outAmount;
    return {
      bucket,
      openingBalance,
      allocatedIn,
      spent: spentOut,
      transferIn: inAmount,
      transferOut: outAmount,
      closingBeforeAutoCover: closingBalance,
      closingBalance,
    };
  });
}
function monthRecords(month) {
  const start = monthStart(month);
  const end = monthEnd(month);
  return {
    incomes: state.data.incomes.filter((item) => item.date >= start && item.date <= end),
    expenses: state.data.expenses.filter((item) => item.date >= start && item.date <= end),
    transfers: state.data.transfers.filter((item) => item.date >= start && item.date <= end),
  };
}

function combinedRecords(records) {
  return [
    ...records.expenses.map((item) => ({ ...item, recordType: "expense" })),
    ...records.incomes.map((item) => ({ ...item, recordType: "income" })),
    ...records.transfers.map((item) => ({ ...item, recordType: "transfer" })),
  ].sort((a, b) => `${b.date}${b.createdAt || ""}`.localeCompare(`${a.date}${a.createdAt || ""}`));
}

function allCombinedRecords() {
  return combinedRecords({
    incomes: state.data.incomes,
    expenses: state.data.expenses,
    transfers: state.data.transfers,
  });
}

function ledgerTotalsThrough(date) {
  const balances = balanceMapThrough(date);
  const initialTotal = state.data.buckets.reduce((sum, bucket) => sum + Number(bucket.initialBalance || 0), 0);
  const incomeTotal = state.data.incomes.filter((income) => income.date <= date).reduce((sum, income) => sum + Number(income.amount || 0), 0);
  const expenseTotal = state.data.expenses.filter((expense) => expense.date <= date).reduce((sum, expense) => sum + Number(expense.amount || 0), 0);
  const bucketTotal = Object.values(balances).reduce((sum, value) => sum + Number(value || 0), 0);
  const delta = initialTotal + incomeTotal - expenseTotal - bucketTotal;
  return { balances, initialTotal, incomeTotal, expenseTotal, bucketTotal, delta };
}

function renderLedgerCheck(date, totals) {
  els.ledgerAsOfLabel.textContent = `截至 ${date}`;
  els.ledgerInitialTotal.textContent = money.format(totals.initialTotal);
  els.ledgerIncomeTotal.textContent = money.format(totals.incomeTotal);
  els.ledgerExpenseTotal.textContent = money.format(totals.expenseTotal);
  els.ledgerBucketTotal.textContent = signedMoney(totals.bucketTotal);
  els.ledgerDelta.textContent = signedMoney(totals.delta);
  els.ledgerDelta.className = Math.abs(totals.delta) < 1 ? "positive" : "negative";
}
function renderDashboard() {
  const records = monthRecords(state.selectedMonth);
  const snapshot = monthlySnapshot(state.selectedMonth);
  const incomeTotal = records.incomes.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const spentTotal = records.expenses.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const allocatedTotal = snapshot.reduce((sum, item) => sum + item.allocatedIn, 0);
  const asOfDate = state.selectedMonth === currentMonth() ? todayISO() : monthEnd(state.selectedMonth);
  const ledgerTotals = ledgerTotalsThrough(asOfDate);
  const balances = ledgerTotals.balances;

  els.monthIncome.textContent = money.format(incomeTotal);
  els.monthSpent.textContent = money.format(spentTotal);
  els.monthAllocated.textContent = money.format(allocatedTotal);
  els.bucketAsOfLabel.textContent = state.selectedMonth === currentMonth() ? "截至今天" : "月底餘額";
  els.savingsBalance.textContent = money.format(balances.savings || 0);
  els.etfInvested.textContent = money.format(totalEtfInvestedThrough(asOfDate));
  renderLedgerCheck(asOfDate, ledgerTotals);

  els.bucketCards.innerHTML = snapshot
    .map(({ bucket, allocatedIn, spent, transferIn, transferOut, closingBalance }) => {
      const balance = balances[bucket.id] || 0;
      return `
        <article class="bucket-card interactive-card" data-bucket-detail-id="${escapeHtml(bucket.id)}" tabindex="0" role="button" aria-label="查看 ${escapeHtml(bucket.name)} 支出明細">
          <header>
            <div>
              <strong>${escapeHtml(bucket.name)}</strong>
              <span class="pill ${bucket.kind}">${bucket.isRemainderBucket ? "剩餘收入" : "固定分配"}</span>
            </div>
            <div class="bucket-balance ${balance < 0 ? "negative" : ""}">${signedMoney(balance)}</div>
          </header>
          <div class="bucket-status ${amountClass(closingBalance)}">
            <span>桶累積狀態</span>
            <strong>${signedMoney(closingBalance)}</strong>
          </div>
          <div class="bucket-meta">
            <span>本月新增 <b>${money.format(allocatedIn)}</b></span>
            <span>本月支出 <b>${money.format(spent)}</b></span>
            <span>手動轉入 <b>${money.format(transferIn)}</b></span>
            <span>手動轉出 <b>${money.format(transferOut)}</b></span>
            <span>桶狀態 <b class="${amountClass(balance)}">${signedMoney(balance)}</b></span>
          </div>
        </article>
      `;
    })
    .join("");
}
function totalEtfInvestedThrough(date) {
  const allocated = state.data.incomes
    .filter((income) => income.date <= date)
    .reduce((sum, income) => sum + Number(incomeAllocations(income).etf || 0), 0);
  const transferIn = state.data.transfers
    .filter((transfer) => transfer.date <= date && transfer.toBucketId === "etf" && !isAutoCoverTransfer(transfer))
    .reduce((sum, transfer) => sum + Number(transfer.amount || 0), 0);
  return allocated + transferIn;
}

let manualDraft = null;

function checkAllocation() {
  const values = Object.values(manualDraft);
  const difference = Number(els.incomeAmount.value) - values.reduce((sum, v) => sum + v, 0);
  const valid = values.every(v => Number.isSafeInteger(v) && v >= 0);
  els.allocationStatus.textContent = !valid ? "請輸入非負整數" :
    difference > 0 ? "尚未分配 " + money.format(difference) :
    difference < 0 ? "超出收入 " + money.format(-difference) : "已全數分配";
  els.incomeSubmit.disabled = !valid || difference !== 0;
  return !els.incomeSubmit.disabled;
}

function renderAllocationPreview() {
  const amount = Number(els.incomeAmount.value || 0);
  if (els.allocationMode.value === "manual") {
    if (!manualDraft) manualDraft = allocateIncome(amount);
    els.allocationPreview.innerHTML = activeBuckets().map(bucket => `
      <label style="display:grid;grid-template-columns:7em 1fr;align-items:center">
        ${escapeHtml(bucket.name)}
        <input data-share="${escapeHtml(bucket.id)}" type="number" inputmode="numeric"
          min="0" step="1" placeholder="0" value="${Number(manualDraft[bucket.id] || 0)}">
      </label>`).join("") +
      '<button class="ghost-button" type="button" data-balance>剩餘金額放入儲蓄</button>';
    checkAllocation();
    return;
  }
  els.incomeSubmit.disabled = false;
  els.allocationStatus.textContent = "";
  const allocations = allocateIncome(amount);
  const total = Object.values(allocations).reduce((sum, value) => sum + value, 0);
  els.allocationPreview.innerHTML = activeBuckets()
    .sort((a, b) => a.priority - b.priority)
    .map((bucket) => {
      const value = allocations[bucket.id] || 0;
      const percent = total ? Math.round((value / total) * 100) : 0;
      return `
        <div class="allocation-line">
          <div><strong>${escapeHtml(bucket.name)}</strong><span>${money.format(value)}</span></div>
          <div class="bar"><span style="width:${percent}%"></span></div>
        </div>
      `;
    })
    .join("");
}

function renderRecentRecords() {
  const records = allCombinedRecords().slice(0, 12);

  if (!records.length) {
    els.recentRecords.replaceChildren(els.emptyTemplate.content.cloneNode(true));
    return;
  }

  els.recentRecords.innerHTML = records.map(renderRecord).join("");
}

function ensureCalendarDate() {
  if (state.selectedCalendarDate?.startsWith(state.selectedMonth)) return;
  state.selectedCalendarDate = state.selectedMonth === currentMonth() ? todayISO() : monthStart(state.selectedMonth);
}

function recordsForDate(date) {
  return combinedRecords({
    incomes: state.data.incomes.filter((item) => item.date === date),
    expenses: state.data.expenses.filter((item) => item.date === date),
    transfers: state.data.transfers.filter((item) => item.date === date),
  });
}

function renderHistoryCalendar() {
  ensureCalendarDate();
  const [year, month] = state.selectedMonth.split("-").map(Number);
  const firstDay = new Date(year, month - 1, 1);
  const blankDays = firstDay.getDay();
  const daysInMonth = Number(monthEnd(state.selectedMonth).slice(8));
  const today = todayISO();
  els.calendarMonthLabel.textContent = state.selectedMonth;

  const blanks = Array.from({ length: blankDays }, () => `<div class="calendar-empty" aria-hidden="true"></div>`).join("");
  const days = Array.from({ length: daysInMonth }, (_, index) => {
    const day = String(index + 1).padStart(2, "0");
    const date = `${state.selectedMonth}-${day}`;
    const records = recordsForDate(date);
    const spent = records.filter((record) => record.recordType === "expense").reduce((sum, record) => sum + Number(record.amount || 0), 0);
    const income = records.filter((record) => record.recordType === "income").reduce((sum, record) => sum + Number(record.amount || 0), 0);
    const hasRecords = records.length > 0;
    const summary = hasRecords ? `${records.length} 筆${spent ? ` / ${money.format(spent)}` : income ? ` / +${money.format(income)}` : ""}` : "";
    return `
      <button class="calendar-day ${date === state.selectedCalendarDate ? "selected" : ""} ${date === today ? "today" : ""} ${hasRecords ? "has-records" : ""}" data-calendar-date="${date}" type="button" aria-label="查看 ${date} 的記帳紀錄">
        <strong>${index + 1}</strong>
        <span>${escapeHtml(summary)}</span>
      </button>
    `;
  }).join("");

  els.historyCalendar.innerHTML = blanks + days;
}

function renderSelectedDayRecords() {
  ensureCalendarDate();
  const records = recordsForDate(state.selectedCalendarDate);
  els.selectedDayTitle.textContent = `${state.selectedCalendarDate} 紀錄`;
  els.selectedDayCount.textContent = `${records.length} 筆`;

  if (!records.length) {
    els.selectedDayRecords.replaceChildren(els.emptyTemplate.content.cloneNode(true));
    return;
  }
  els.selectedDayRecords.innerHTML = records.map(renderRecord).join("");
}

function renderHistoryRecords() {
  renderHistoryCalendar();
  renderSelectedDayRecords();
  const records = combinedRecords(monthRecords(state.selectedMonth));
  els.historyCount.textContent = `${records.length} 筆`;

  if (!records.length) {
    els.historyRecords.replaceChildren(els.emptyTemplate.content.cloneNode(true));
    return;
  }

  els.historyRecords.innerHTML = records.map(renderRecord).join("");
}

function renderRecord(record) {
  if (record.recordType === "income") {
    return `
      <article class="record income">
        <header><strong>收入</strong><span class="amount">${money.format(record.amount)}</span></header>
        <div class="record-meta">${escapeHtml(record.date)}｜自動分桶</div>
        <div class="record-actions">
          <button class="edit-button" data-edit-type="income" data-edit-id="${record.id}" type="button">編輯</button>
          <button class="delete-button" data-delete-type="income" data-delete-id="${record.id}" type="button">刪除</button>
        </div>
      </article>
    `;
  }

  if (record.recordType === "transfer") {
    return `
      <article class="record transfer">
        <header><strong>桶轉移</strong><span class="amount">${money.format(record.amount)}</span></header>
        <div class="record-meta">${escapeHtml(record.date)}｜${escapeHtml(bucketById(record.fromBucketId)?.name)} → ${escapeHtml(bucketById(record.toBucketId)?.name)}${record.note ? `｜${escapeHtml(record.note)}` : ""}</div>
        <div class="record-actions">
          <button class="edit-button" data-edit-type="transfer" data-edit-id="${record.id}" type="button">編輯</button><button class="delete-button" data-delete-type="transfer" data-delete-id="${record.id}" type="button">刪除</button>
        </div>
      </article>
    `;
  }

  return `
    <article class="record expense">
      <header><strong>${escapeHtml(record.itemName || record.category)}</strong><span class="amount">-${money.format(record.amount)}</span></header>
      <div class="record-meta">${escapeHtml(record.date)}｜${escapeHtml(categoryGroups[record.categoryGroup]?.label)} / ${escapeHtml(record.category)}｜扣 ${escapeHtml(bucketById(record.bucketId)?.name)}</div>
      <div class="record-actions">
        <button class="edit-button" data-edit-type="expense" data-edit-id="${record.id}" type="button">編輯</button>
        <button class="delete-button" data-delete-type="expense" data-delete-id="${record.id}" type="button">刪除</button>
      </div>
    </article>
  `;
}

function renderMonthlyReport() {
  const snapshot = monthlySnapshot(state.selectedMonth);
  els.reportMonthLabel.textContent = state.selectedMonth;
  els.monthlyReport.innerHTML = snapshot
    .map(({ bucket, openingBalance, allocatedIn, spent, transferIn, transferOut, closingBalance }) => `
      <article class="report-row interactive-card" data-bucket-detail-id="${escapeHtml(bucket.id)}" tabindex="0" role="button" aria-label="查看 ${escapeHtml(bucket.name)} 支出明細">
        <header><strong>${escapeHtml(bucket.name)}</strong><span class="${amountClass(closingBalance)}">${signedMoney(closingBalance)}</span></header>
        <div class="report-grid">
          <span>期初 <b class="${amountClass(openingBalance)}">${signedMoney(openingBalance)}</b></span>
          <span>新增 <b>${money.format(allocatedIn)}</b></span>
          <span>支出 <b>${money.format(spent)}</b></span>
          <span>手動轉入 <b>${money.format(transferIn)}</b></span>
          <span>手動轉出 <b>${money.format(transferOut)}</b></span>
          <span>桶期末 <b class="${amountClass(closingBalance)}">${signedMoney(closingBalance)}</b></span>
        </div>
      </article>
    `)
    .join("");
}
function sortBucketDetailRecords(records) {
  return records.slice().sort((a, b) => {
    if (state.bucketDetailSort === "amount") {
      return Number(b.amount || 0) - Number(a.amount || 0) || b.date.localeCompare(a.date);
    }
    return b.date.localeCompare(a.date) || Number(b.amount || 0) - Number(a.amount || 0);
  });
}

function recordsForBucketDetail(bucketId, month) {
  const records = monthRecords(month);
  const expenses = sortBucketDetailRecords(records.expenses.filter((record) => record.bucketId === bucketId));
  const transfersOut = sortBucketDetailRecords(records.transfers.filter((record) => record.fromBucketId === bucketId && !isAutoCoverTransfer(record)));
  return { expenses, transfersOut };
}
function renderBucketExpenseItem(record) {
  const editing = state.bucketDetailEditingExpenseId === record.id;
  return `
    <article class="detail-item expense ${editing ? "editing" : ""}">
      <div>
        <strong>${escapeHtml(record.itemName || record.category)}</strong>
        <span>${escapeHtml(record.date)}｜${escapeHtml(categoryGroups[record.categoryGroup]?.label || record.categoryGroup)} / ${escapeHtml(record.category)}｜扣 ${escapeHtml(bucketById(record.bucketId)?.name || record.bucketId)}</span>
        ${editing ? `
          <form class="detail-edit-form" data-detail-edit-expense-id="${record.id}">
            <label>金額
              <input data-detail-expense-amount type="number" min="1" step="1" value="${Number(record.amount || 0)}" inputmode="numeric" required />
            </label>
            <label>扣款桶
              <select data-detail-expense-bucket required>${bucketOptions(record.bucketId)}</select>
            </label>
            <div class="detail-edit-actions">
              <button class="primary-button" type="submit">儲存</button>
              <button class="ghost-button" data-detail-edit-cancel type="button">取消</button>
            </div>
          </form>
        ` : ""}
      </div>
      <div class="detail-item-side">
        <b>-${money.format(record.amount)}</b>
        ${editing ? "" : `<button class="edit-button" data-detail-edit-expense="${record.id}" type="button">快速編輯</button>`}
      </div>
    </article>
  `;
}

function renderBucketDetailList(title, records, renderItem) {
  if (!records.length) {
    return `<section class="detail-section"><h3>${escapeHtml(title)}</h3><div class="empty-state compact"><strong>沒有紀錄</strong><p>這個月份沒有${escapeHtml(title)}。</p></div></section>`;
  }
  return `
    <section class="detail-section">
      <h3>${escapeHtml(title)}</h3>
      <div class="detail-list">${records.map(renderItem).join("")}</div>
    </section>
  `;
}

function renderBucketDetail(bucketId) {
  const bucket = bucketById(bucketId);
  if (!bucket) return;
  const month = state.selectedMonth;
  const snapshot = monthlySnapshot(month).find((item) => item.bucket.id === bucketId);
  const { expenses, transfersOut } = recordsForBucketDetail(bucketId, month);
  const spentTotal = expenses.reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const transferOutTotal = transfersOut.reduce((sum, record) => sum + Number(record.amount || 0), 0);
  const closingBalance = snapshot ? snapshot.closingBalance : 0;

  document.querySelectorAll("[data-bucket-detail-sort]").forEach((button) => {
    button.classList.toggle("active", button.dataset.bucketDetailSort === state.bucketDetailSort);
  });
  els.bucketDetailRange.textContent = `${month} 桶明細`;
  els.bucketDetailTitle.textContent = bucket.name;
  els.bucketDetailSummary.innerHTML = `
    <article><span>桶累積狀態</span><strong class="${amountClass(closingBalance)}">${signedMoney(closingBalance)}</strong></article>
    <article><span>支出合計</span><strong>${money.format(spentTotal)}</strong></article>
    <article><span>手動轉出</span><strong>${money.format(transferOutTotal)}</strong></article>
  `;
  els.bucketDetailContent.innerHTML = `
    ${renderBucketDetailList("支出明細", expenses, renderBucketExpenseItem)}
    ${renderBucketDetailList("手動轉出紀錄", transfersOut, (record) => `
      <article class="detail-item transfer">
        <div><strong>轉到 ${escapeHtml(bucketById(record.toBucketId)?.name || record.toBucketId)}</strong><span>${escapeHtml(record.date)}${record.note ? `｜${escapeHtml(record.note)}` : ""}</span></div>
        <b>-${money.format(record.amount)}</b>
      </article>
    `)}
  `;
}
function openBucketDetail(bucketId) {
  state.activeBucketDetailId = bucketId;
  renderBucketDetail(bucketId);
  els.bucketDetailOverlay.classList.remove("hidden");
  els.bucketDetailOverlay.setAttribute("aria-hidden", "false");
  els.bucketDetailClose.focus();
}
function closeBucketDetail() {
  state.activeBucketDetailId = null;
  state.bucketDetailEditingExpenseId = null;
  els.bucketDetailOverlay.classList.add("hidden");
  els.bucketDetailOverlay.setAttribute("aria-hidden", "true");
}

function groupedAmounts(records, keyFn) {
  const map = new Map();
  records.forEach((record) => {
    const key = keyFn(record);
    map.set(key, (map.get(key) || 0) + Number(record.amount || 0));
  });
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function renderRatioList(container, rows, total) {
  if (!rows.length) {
    container.replaceChildren(els.emptyTemplate.content.cloneNode(true));
    return;
  }
  container.innerHTML = rows
    .map(([label, amount]) => {
      const percent = total ? Math.round((amount / total) * 100) : 0;
      return `
        <div class="ratio-row">
          <div class="ratio-meta"><strong>${escapeHtml(label)}</strong><span>${money.format(amount)} / ${percent}%</span></div>
          <div class="bar"><span style="width:${percent}%"></span></div>
        </div>
      `;
    })
    .join("");
}

const pieColors = ["#1f7a4d", "#267f87", "#c94f68", "#8f6f19", "#6d5bd0", "#d17a22", "#3d7a99", "#7b8f24", "#9b4d83"];

function expensesBetween(start, end) {
  return state.data.expenses.filter((record) => record.date >= start && record.date <= end);
}

function activePieRange() {
  if (state.pieRangeMode === "year") {
    const year = state.selectedMonth.slice(0, 4);
    return { start: `${year}-01-01`, end: `${year}-12-31`, label: `${year} 年` };
  }

  if (state.pieRangeMode === "custom") {
    const start = els.pieStartDate.value || monthStart(state.selectedMonth);
    const end = els.pieEndDate.value || monthEnd(state.selectedMonth);
    return start <= end
      ? { start, end, label: `${start} 到 ${end}` }
      : { start: end, end: start, label: `${end} 到 ${start}` };
  }

  return { start: monthStart(state.selectedMonth), end: monthEnd(state.selectedMonth), label: `${state.selectedMonth}` };
}

function compactPieRows(rows) {
  if (rows.length <= 8) return rows;
  const head = rows.slice(0, 7);
  const rest = rows.slice(7).reduce((sum, [, amount]) => sum + amount, 0);
  return [...head, ["其他分類", rest]];
}

function drawExpensePieCanvas(rows, total) {
  requestAnimationFrame(() => {
    const canvas = document.querySelector("#expensePieCanvas");
    const fallback = document.querySelector(".pie-disc-fallback");
    if (!canvas) return;

    const size = 260;
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = size * pixelRatio;
    canvas.height = size * pixelRatio;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      canvas.hidden = true;
      if (fallback) fallback.style.display = "block";
      return;
    }
    if (fallback) fallback.style.display = "none";
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    ctx.clearRect(0, 0, size, size);

    const center = size / 2;
    const radius = 124;
    let startAngle = -Math.PI / 2;
    rows.forEach(([, amount], index) => {
      const endAngle = startAngle + (amount / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(center, center);
      ctx.arc(center, center, radius, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = pieColors[index % pieColors.length];
      ctx.fill();
      startAngle = endAngle;
    });

    ctx.beginPath();
    ctx.arc(center, center, 62, 0, Math.PI * 2);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--surface").trim() || "#ffffff";
    ctx.fill();

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--muted").trim() || "#6b7280";
    ctx.font = "800 12px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("總支出", center, center - 13);
    ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue("--text").trim() || "#17201b";
    ctx.font = "900 16px system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText(money.format(total), center, center + 11);
  });
}
function renderExpensePie() {
  document.querySelectorAll("[data-pie-range]").forEach((button) => {
    button.classList.toggle("active", button.dataset.pieRange === state.pieRangeMode);
  });
  els.customPieRange.classList.toggle("hidden", state.pieRangeMode !== "custom");

  const range = activePieRange();
  const expenses = expensesBetween(range.start, range.end);
  const rows = compactPieRows(groupedAmounts(expenses, (record) => `${categoryGroups[record.categoryGroup]?.label || record.categoryGroup}：${record.category}`));
  const total = rows.reduce((sum, [, amount]) => sum + amount, 0);
  els.pieRangeLabel.textContent = range.label;

  if (!rows.length || !total) {
    els.expensePie.replaceChildren(els.emptyTemplate.content.cloneNode(true));
    return;
  }

  let currentAngle = 0;
  const gradientStops = rows
    .map(([, amount], index) => {
      const start = currentAngle;
      const end = start + (amount / total) * 360;
      currentAngle = end;
      const color = pieColors[index % pieColors.length];
      return `${color} ${start.toFixed(2)}deg ${end.toFixed(2)}deg`;
    })
    .join(", ");

  const legend = rows
    .map(([label, amount], index) => {
      const percent = Math.round((amount / total) * 100);
      return `<div class="pie-legend-row"><span class="pie-swatch" style="background:${pieColors[index % pieColors.length]}"></span><strong>${escapeHtml(label)}</strong><span>${money.format(amount)} / ${percent}%</span></div>`;
    })
    .join("");

  els.expensePie.innerHTML = `
    <div class="pie-chart-wrap">
      <canvas id="expensePieCanvas" class="pie-canvas" role="img" aria-label="${escapeHtml(range.label)}支出圓餅圖"></canvas>
      <div class="pie-disc pie-disc-fallback" aria-hidden="true" style="background: conic-gradient(${gradientStops});"></div>
    </div>
    <div class="pie-legend">${legend}</div>
  `;
  drawExpensePieCanvas(rows, total);
}

function renderReports() {
  renderMonthlyReport();
  renderExpensePie();
  const records = monthRecords(state.selectedMonth);
  const totalSpent = records.expenses.reduce((sum, record) => sum + Number(record.amount || 0), 0);
  renderRatioList(
    els.categoryAnalysis,
    groupedAmounts(records.expenses, (record) => `${categoryGroups[record.categoryGroup]?.label || record.categoryGroup}：${record.category}`),
    totalSpent
  );

  const bucketSpentRows = groupedAmounts(records.expenses, (record) => bucketById(record.bucketId)?.name || record.bucketId);
  const transferRows = groupedAmounts(records.transfers.filter((record) => !isAutoCoverTransfer(record)), (record) => `${bucketById(record.fromBucketId)?.name || record.fromBucketId} → ${bucketById(record.toBucketId)?.name || record.toBucketId}`);
  renderRatioList(els.bucketUsage, [...bucketSpentRows, ...transferRows.map(([label, amount]) => [`轉移：${label}`, amount])], totalSpent + records.transfers.filter((record) => !isAutoCoverTransfer(record)).reduce((sum, record) => sum + Number(record.amount || 0), 0));
  renderTrends();
}

function renderTrends() {
  const months = Array.from({ length: 12 }, (_, index) => shiftMonth(state.selectedMonth, index - 11));
  els.trendList.innerHTML = months
    .map((month) => {
      const balances = balanceMapThrough(monthEnd(month));
      const spent = monthRecords(month).expenses.reduce((sum, record) => sum + Number(record.amount || 0), 0);
      return `
        <article class="trend-row">
          <header><strong>${month}</strong><span>支出 ${money.format(spent)}</span></header>
          <div class="trend-grid">
            <span>儲蓄 <b>${money.format(balances.savings || 0)}</b></span>
            <span>ETF 投入 <b>${money.format(totalEtfInvestedThrough(monthEnd(month)))}</b></span>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderSettings() {
  els.bucketSettings.innerHTML = state.data.buckets
    .sort((a, b) => a.priority - b.priority)
    .map((bucket) => `
      <article class="settings-row">
        <h3>${escapeHtml(bucket.name)}<small>${bucket.isRemainderBucket ? "收入扣除固定分配後的剩餘金額" : `優先順序 ${bucket.priority}`}</small></h3>
        <label>
          <span>每月分配</span>
          <input data-setting="allocation" data-bucket-id="${bucket.id}" type="number" min="0" step="1" value="${bucket.monthlyAllocationAmount}" ${bucket.isRemainderBucket ? "disabled" : ""} />
        </label>
        <label>
          <span>期初餘額</span>
          <input data-setting="initial" data-bucket-id="${bucket.id}" type="number" step="1" value="${bucket.initialBalance}" />
        </label>
      </article>
    `)
    .join("");
}

function renderEditMode() {
  const labels = {
    income: ["新增收入", "更新收入"],
    expense: ["新增支出", "更新支出"],
    transfer: ["新增轉移", "更新轉移"],
  };

  [
    ["income", els.incomeSubmit, els.incomeCancelEdit],
    ["expense", els.expenseSubmit, els.expenseCancelEdit],
    ["transfer", els.transferSubmit, els.transferCancelEdit],
  ].forEach(([type, submit, cancel]) => {
    const isEditing = state.editing?.type === type;
    submit.textContent = isEditing ? labels[type][1] : labels[type][0];
    cancel.classList.toggle("hidden", !isEditing);
  });
}

function renderSelectors() {
  els.categoryGroup.innerHTML = Object.entries(categoryGroups)
    .map(([id, group]) => `<option value="${id}">${escapeHtml(group.label)}</option>`)
    .join("");
  els.categoryGroup.value = categoryGroups[DEFAULT_EXPENSE_GROUP] ? DEFAULT_EXPENSE_GROUP : Object.keys(categoryGroups)[0];
  [els.expenseBucket, els.fromBucket, els.toBucket].forEach((select) => {
    select.innerHTML = bucketOptions();
  });
  els.fromBucket.innerHTML = bucketOptions("savings");
  els.toBucket.innerHTML = bucketOptions("life");
  updateCategorySelectors();
}

function updateCategorySelectors() {
  const group = categoryGroups[els.categoryGroup.value];
  els.expenseCategory.innerHTML = group.categories.map((category) => `<option value="${category}">${escapeHtml(category)}</option>`).join("");
  els.expenseCategory.value = group.defaultCategory;
  els.expenseBucket.innerHTML = bucketOptions(group.defaultBucketId);
  els.categoryLabel.classList.remove("hidden");
}

function render() {
  renderSelectors();
  renderEditMode();
  renderDashboard();
  renderAllocationPreview();
  renderRecentRecords();
  renderHistoryRecords();
  renderReports();
  renderSettings();
}

function addIncome(event) {
  event.preventDefault();
  const amount = Number(els.incomeAmount.value || 0);
  if (!amount) return;
  const record = {
    date: els.incomeDate.value,
    amount,
    manualAllocation: !!manualDraft,
    allocations: manualDraft ? { ...manualDraft } : allocateIncome(amount),
  };
  if (manualDraft && !checkAllocation()) return;
  if (state.editing?.type === "income") {
    const existing = state.data.incomes.find((item) => item.id === state.editing.id);
    if (existing) Object.assign(existing, record);
    clearEditMode();
  } else {
    state.data.incomes.push({
      id: makeId(),
      ...record,
      createdAt: new Date().toISOString(),
    });
  }
  persistData();
  els.incomeAmount.value = "";
  manualDraft = null;
  els.allocationMode.value = "auto";
  render();
}

function addExpense(event) {
  event.preventDefault();
  const amount = Number(els.expenseAmount.value || 0);
  if (!amount) return;
  const group = categoryGroups[els.categoryGroup.value];
  const record = {
    date: els.expenseDate.value,
    amount,
    categoryGroup: els.categoryGroup.value,
    category: els.expenseCategory.value,
    itemName: els.expenseItem.value.trim(),
    bucketId: els.expenseBucket.value || group.defaultBucketId,
    note: "",
  };
  if (state.editing?.type === "expense") {
    const existing = state.data.expenses.find((item) => item.id === state.editing.id);
    if (existing) Object.assign(existing, record);
    clearEditMode();
  } else {
    state.data.expenses.push({
      id: makeId(),
      ...record,
      createdAt: new Date().toISOString(),
    });
  }
  persistData();
  els.expenseAmount.value = "";
  els.expenseItem.value = "";
  render();
}

function addTransfer(event) {
  event.preventDefault();
  const amount = Number(els.transferAmount.value || 0);
  if (!amount || els.fromBucket.value === els.toBucket.value) {
    alert("請確認金額，且來源桶與目標桶不能相同。");
    return;
  }
  const record = {
    date: els.transferDate.value,
    fromBucketId: els.fromBucket.value,
    toBucketId: els.toBucket.value,
    amount,
    note: els.transferNote.value.trim(),
  };
  if (state.editing?.type === "transfer") {
    const existing = state.data.transfers.find((item) => item.id === state.editing.id);
    if (existing) Object.assign(existing, record);
    clearEditMode();
  } else {
    state.data.transfers.push({
      id: makeId(),
      ...record,
      createdAt: new Date().toISOString(),
    });
  }
  persistData();
  els.transferAmount.value = "";
  els.transferNote.value = "";
  render();
}

function deleteRecord(type, id) {
  if (type === "income") state.data.incomes = state.data.incomes.filter((item) => item.id !== id);
  if (type === "expense") state.data.expenses = state.data.expenses.filter((item) => item.id !== id);
  if (type === "transfer") state.data.transfers = state.data.transfers.filter((item) => item.id !== id);
  if (state.editing?.type === type && state.editing?.id === id) clearEditMode();
  persistData();
  render();
}

function recordByType(type, id) {
  if (type === "income") return state.data.incomes.find((item) => item.id === id);
  if (type === "expense") return state.data.expenses.find((item) => item.id === id);
  if (type === "transfer") return state.data.transfers.find((item) => item.id === id);
  return null;
}

function editRecord(type, id) {
  const record = recordByType(type, id);
  if (!record) return;

  state.editing = { type, id };
  setActiveTab("entry");
  setEntryMode(type);

  if (type === "income") {
    els.incomeDate.value = record.date;
    els.incomeAmount.value = record.amount;
    manualDraft = record.manualAllocation ? { ...record.allocations } : null;
    els.allocationMode.value = manualDraft ? "manual" : "auto";
    renderAllocationPreview();
  }

  if (type === "expense") {
    els.expenseDate.value = record.date;
    els.expenseAmount.value = record.amount;
    els.categoryGroup.value = record.categoryGroup;
    updateCategorySelectors();
    els.expenseCategory.value = record.category;
    els.expenseBucket.value = record.bucketId;
    els.expenseItem.value = record.itemName || record.note || "";
  }

  if (type === "transfer") {
    els.transferDate.value = record.date;
    els.transferAmount.value = record.amount;
    els.fromBucket.value = record.fromBucketId;
    els.toBucket.value = record.toBucketId;
    els.transferNote.value = record.note || "";
  }

  renderEditMode();
}

function clearEditMode() {
  if (state.editing?.type === "income") {
    manualDraft = null;
    els.allocationMode.value = "auto";
    els.incomeAmount.value = "";
    renderAllocationPreview();
  }
  state.editing = null;
  renderEditMode();
}

function saveSettings(event) {
  event.preventDefault();
  let allocationChanged = false;
  els.bucketSettings.querySelectorAll("input[data-bucket-id]").forEach((input) => {
    const bucket = bucketById(input.dataset.bucketId);
    if (!bucket) return;
    if (input.dataset.setting === "allocation" && !bucket.isRemainderBucket) {
      const nextAmount = Number(input.value || 0);
      if (Number(bucket.monthlyAllocationAmount || 0) !== nextAmount) allocationChanged = true;
      bucket.monthlyAllocationAmount = nextAmount;
    }
    if (input.dataset.setting === "initial") bucket.initialBalance = Number(input.value || 0);
  });
  if (allocationChanged) reallocateIncomesForMonth(state.selectedMonth);
  persistData();
  render();
}

function exportData() {
  const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), version: 1, data: state.data }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `bucket-ledger-${todayISO()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

async function importData(file) {
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    state.data = normalizeData(parsed.data || parsed);
    persistData();
    render();
  } catch {
    alert("匯入檔案格式不正確。");
  } finally {
    els.importInput.value = "";
  }
}

function setActiveTab(tabName) {
  const tabs = Array.from(document.querySelectorAll("[data-tab]")).map((button) => button.dataset.tab);
  const nextTab = tabs.includes(tabName) ? tabName : "dashboard";
  state.activeTab = nextTab;
  document.querySelectorAll("[data-tab]").forEach((button) => button.classList.toggle("active", button.dataset.tab === nextTab));
  document.querySelectorAll("[data-view]").forEach((view) => view.classList.toggle("active", view.dataset.view === nextTab));
  persistUiState();
}

function setEntryMode(mode) {
  const modes = ["expense", "income", "transfer"];
  state.entryMode = modes.includes(mode) ? mode : "expense";
  document.querySelectorAll("[data-entry-mode]").forEach((button) => button.classList.toggle("active", button.dataset.entryMode === state.entryMode));
  document.querySelectorAll("[data-entry-panel]").forEach((panel) => panel.classList.toggle("active", panel.dataset.entryPanel === state.entryMode));
  persistUiState();
}

function handleCalendarAction(event) {
  const button = event.target.closest("[data-calendar-date]");
  if (!button) return;
  state.selectedCalendarDate = button.dataset.calendarDate;
  persistUiState();
  renderHistoryCalendar();
  renderSelectedDayRecords();
}
function handleRecordAction(event) {
  const editButton = event.target.closest("[data-edit-id]");
  if (editButton) {
    editRecord(editButton.dataset.editType, editButton.dataset.editId);
    return;
  }

  const deleteButton = event.target.closest("[data-delete-id]");
  if (deleteButton) deleteRecord(deleteButton.dataset.deleteType, deleteButton.dataset.deleteId);
}

function handleBucketDetailContentClick(event) {
  const editButton = event.target.closest("[data-detail-edit-expense]");
  if (editButton && state.activeBucketDetailId) {
    state.bucketDetailEditingExpenseId = editButton.dataset.detailEditExpense;
    renderBucketDetail(state.activeBucketDetailId);
    return;
  }

  if (event.target.closest("[data-detail-edit-cancel]") && state.activeBucketDetailId) {
    state.bucketDetailEditingExpenseId = null;
    renderBucketDetail(state.activeBucketDetailId);
  }
}

function handleBucketDetailContentSubmit(event) {
  const form = event.target.closest("[data-detail-edit-expense-id]");
  if (!form) return;
  event.preventDefault();
  const record = state.data.expenses.find((item) => item.id === form.dataset.detailEditExpenseId);
  if (!record) return;
  const amount = Number(form.querySelector("[data-detail-expense-amount]")?.value || 0);
  const bucketId = form.querySelector("[data-detail-expense-bucket]")?.value;
  if (!amount || !bucketId) return;
  record.amount = amount;
  record.bucketId = bucketId;
  state.bucketDetailEditingExpenseId = null;
  persistData();
  render();
  if (state.activeBucketDetailId && !els.bucketDetailOverlay.classList.contains("hidden")) {
    renderBucketDetail(state.activeBucketDetailId);
  }
}

function handleBucketDetailSort(event) {
  const button = event.target.closest("[data-bucket-detail-sort]");
  if (!button || !state.activeBucketDetailId) return;
  state.bucketDetailSort = button.dataset.bucketDetailSort;
  renderBucketDetail(state.activeBucketDetailId);
}
function handleBucketDetailAction(event) {
  const card = event.target.closest("[data-bucket-detail-id]");
  if (!card) return;
  openBucketDetail(card.dataset.bucketDetailId);
}

function handleBucketDetailKeydown(event) {
  if (event.key !== "Enter" && event.key !== " ") return;
  const card = event.target.closest("[data-bucket-detail-id]");
  if (!card) return;
  event.preventDefault();
  openBucketDetail(card.dataset.bucketDetailId);
}

function initEvents() {
  document.querySelectorAll("[data-tab]").forEach((button) => button.addEventListener("click", () => setActiveTab(button.dataset.tab)));
  document.querySelectorAll("[data-entry-mode]").forEach((button) => button.addEventListener("click", () => setEntryMode(button.dataset.entryMode)));
  document.querySelectorAll("[data-pie-range]").forEach((button) => {
    button.addEventListener("click", () => {
      state.pieRangeMode = button.dataset.pieRange;
      persistUiState();
      renderReports();
    });
  });
  [els.pieStartDate, els.pieEndDate].filter(Boolean).forEach((input) => input.addEventListener("change", renderReports));
  els.selectedMonth.addEventListener("change", () => {
    state.selectedMonth = els.selectedMonth.value || currentMonth();
    ensureCalendarDate();
    persistUiState();
    render();
  });
  els.jumpCurrentMonth.addEventListener("click", () => {
    state.selectedMonth = currentMonth();
    els.selectedMonth.value = state.selectedMonth;
    state.selectedCalendarDate = todayISO();
    if (els.pieStartDate && els.pieEndDate) {
      els.pieStartDate.value = monthStart(state.selectedMonth);
      els.pieEndDate.value = todayISO();
    }
    persistUiState();
    render();
  });
  els.categoryGroup.addEventListener("change", updateCategorySelectors);
  els.incomeAmount.addEventListener("input", () => {
    if (manualDraft) checkAllocation();
    else renderAllocationPreview();
  });
  els.allocationMode.addEventListener("change", () => {
    manualDraft = null;
    renderAllocationPreview();
  });
  els.allocationPreview.addEventListener("input", ({ target }) => {
    if (!target.dataset.share || !manualDraft) return;
    manualDraft[target.dataset.share] = Number(target.value);
    checkAllocation();
  });
  els.allocationPreview.addEventListener("click", ({ target }) => {
    if (!target.hasAttribute("data-balance") || !manualDraft) return;
    const other = Object.entries(manualDraft).reduce((sum, [id, value]) =>
      id === "savings" ? sum : sum + value, 0);
    manualDraft.savings = Math.max(0, Number(els.incomeAmount.value) - other);
    renderAllocationPreview();
  });
  els.incomeForm.addEventListener("submit", addIncome);
  els.expenseForm.addEventListener("submit", addExpense);
  els.transferForm.addEventListener("submit", addTransfer);
  els.settingsForm.addEventListener("submit", saveSettings);
  els.exportBtn.addEventListener("click", exportData);
  els.importInput.addEventListener("change", () => importData(els.importInput.files[0]));
  els.recentRecords.addEventListener("click", handleRecordAction);
  els.historyRecords.addEventListener("click", handleRecordAction);
  els.selectedDayRecords.addEventListener("click", handleRecordAction);
  els.historyCalendar.addEventListener("click", handleCalendarAction);
  els.bucketCards.addEventListener("click", handleBucketDetailAction);
  els.bucketCards.addEventListener("keydown", handleBucketDetailKeydown);
  els.monthlyReport.addEventListener("click", handleBucketDetailAction);
  els.monthlyReport.addEventListener("keydown", handleBucketDetailKeydown);
  els.bucketDetailContent.addEventListener("click", handleBucketDetailContentClick);
  els.bucketDetailContent.addEventListener("submit", handleBucketDetailContentSubmit);
  els.bucketDetailSort.addEventListener("click", handleBucketDetailSort);
  els.bucketDetailClose.addEventListener("click", closeBucketDetail);
  els.bucketDetailOverlay.addEventListener("click", (event) => {
    if (event.target === els.bucketDetailOverlay) closeBucketDetail();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !els.bucketDetailOverlay.classList.contains("hidden")) closeBucketDetail();
  });
  [els.expenseCancelEdit, els.incomeCancelEdit, els.transferCancelEdit].forEach((button) => {
    button.addEventListener("click", clearEditMode);
  });

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    state.deferredInstallPrompt = event;
    els.installBtn.classList.remove("hidden");
  });

  els.installBtn.addEventListener("click", async () => {
    if (!state.deferredInstallPrompt) return;
    state.deferredInstallPrompt.prompt();
    await state.deferredInstallPrompt.userChoice;
    state.deferredInstallPrompt = null;
    els.installBtn.classList.add("hidden");
  });
}

async function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    try {
      const registration = await navigator.serviceWorker.register("sw.js", { updateViaCache: "none" });
      await registration.update();
    } catch {
      // The app can still run without offline caching in local previews.
    }
  }
}

function init() {
  loadData();
  reallocateIncomesForMonth(currentMonth());
  persistData();
  loadUiState();
  state.selectedMonth = state.selectedMonth || currentMonth();
  state.selectedCalendarDate = state.selectedCalendarDate || (state.selectedMonth === currentMonth() ? todayISO() : monthStart(state.selectedMonth));
  ensureCalendarDate();
  els.selectedMonth.value = state.selectedMonth;
  if (els.pieStartDate && els.pieEndDate) {
    els.pieStartDate.value = monthStart(state.selectedMonth);
    els.pieEndDate.value = state.selectedMonth === currentMonth() ? todayISO() : monthEnd(state.selectedMonth);
  }
  [els.expenseDate, els.incomeDate, els.transferDate].forEach((input) => {
    input.value = todayISO();
  });
  initEvents();
  render();
  setActiveTab(state.activeTab);
  setEntryMode(state.entryMode);
  persistUiState();
  registerServiceWorker();
}

init();
