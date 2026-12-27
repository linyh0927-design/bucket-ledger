const STORAGE_KEY = "bucket-budget-ledger-v1";
const UI_STATE_KEY = "bucket-budget-ledger-ui-v1";
const AUTO_COVER_TRANSFER_KIND = "auto-cover";
const AUTO_COVER_TRANSFER_NOTE = "自動補足超支";

const defaultBuckets = [
  { id: "fixed", name: "固定開銷桶", monthlyAllocationAmount: 0, isRemainderBucket: false, priority: 1, active: true, initialBalance: 0, kind: "spending" },
  { id: "life", name: "生活桶", monthlyAllocationAmount: 90000, isRemainderBucket: false, priority: 2, active: true, initialBalance: 0, kind: "spending" },
  { id: "etf", name: "ETF", monthlyAllocationAmount: 50000, isRemainderBucket: false, priority: 3, active: true, initialBalance: 0, kind: "investment" },
  { id: "travel", name: "旅遊桶", monthlyAllocationAmount: 25000, isRemainderBucket: false, priority: 4, active: true, initialBalance: 0, kind: "spending" },
  { id: "large", name: "特別支出桶", monthlyAllocationAmount: 10000, isRemainderBucket: false, priority: 5, active: true, initialBalance: 0, kind: "spending" },
  { id: "savings", name: "儲蓄", monthlyAllocationAmount: 0, isRemainderBucket: true, priority: 6, active: true, initialBalance: 0, kind: "saving" },
];

const lifeCategories = ["飲食", "咖啡飲料", "零食甜點", "日用品", "交通", "社交聚餐", "約會送禮", "娛樂興趣", "居家設備", "個人打理", "成長學習", "醫療", "保險", "稅金", "水電瓦斯", "電話網路", "訂閱費用", "其他"];
const DEFAULT_EXPENSE_GROUP = "life";

const categoryGroups = {
  fixed: {
    label: "固定開銷",
    defaultBucketId: "fixed",
    defaultCategory: "房租",
    categories: ["房租", "孝親", "學貸"],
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
    label: "特別支出",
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
  monthNet: document.querySelector("#monthNet"),
  monthRate: document.querySelector("#monthRate"),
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
  incomeSource: document.querySelector("#incomeSource"),
  monthlyIncomes: document.querySelector("#monthlyIncomes"),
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
    plans: data.plans || {},
    incomes: Array.isArray(data.incomes) ? data.incomes : [],
    expenses: Array.isArray(data.expenses) ? data.expenses : [],
    transfers: Array.isArray(data.transfers) ? data.transfers : [],
  };
}
const BACKUP_KEY = STORAGE_KEY + "-before-import";
const LAST_KEY = STORAGE_KEY + "-last";
let savedRaw;

function checkedLedger(data) {
  const ids = defaultBuckets.map(b => b.id);
  const valid = ok => { if (!ok) throw new Error("帳本格式或金額不正確"); };
  const amount = n => Number.isSafeInteger(n) && n >= 0;
  const split = obj => obj && typeof obj === "object" && !Array.isArray(obj) &&
    Object.entries(obj).every(([id,n]) => ids.includes(id) && amount(n));
  valid(Array.isArray(data.buckets) && data.buckets.length && new Set(data.buckets.map(b => b.id)).size === data.buckets.length);
  for (const b of data.buckets) valid(ids.includes(b.id) && amount(b.monthlyAllocationAmount) && Number.isSafeInteger(b.initialBalance ?? 0) && b.active !== false);
  if (data.plans !== undefined) {
    valid(data.plans && typeof data.plans === "object" && !Array.isArray(data.plans));
    for (const [key, plan] of Object.entries(data.plans)) {
      valid(/^\d{4}-(0[1-9]|1[0-2])$/.test(key) && split(plan) && ids.every(id => id in plan));
    }
  }
  for (const key of ["incomes","expenses","transfers"]) {
    const rows = data[key];
    valid(Array.isArray(rows) && new Set(rows.map(r => r.id)).size === rows.length);
    for (const r of rows) {
      valid(typeof r.id === "string" && /^[\w:-]+$/.test(r.id) && amount(r.amount) && r.amount > 0);
      valid(typeof r.date === "string" && /^\d{4}-\d\d-\d\d$/.test(r.date) && new Date(r.date).toISOString().slice(0,10) === r.date);
      if (key === "incomes") {
        valid(r.manualAllocation === undefined || typeof r.manualAllocation === "boolean");
        if (r.manualAllocation || r.allocations !== undefined) valid(split(r.allocations) && Object.values(r.allocations).reduce((a,b) => a+b,0) === r.amount);
      }
      if (key === "expenses") valid(ids.includes(r.bucketId) && Object.hasOwn(categoryGroups,r.categoryGroup) && typeof r.category === "string");
      if (key === "transfers") valid(ids.includes(r.fromBucketId) && ids.includes(r.toBucketId) && r.fromBucketId !== r.toBucketId);
    }
  }
  return normalizeData(data);
}

function loadData() {
  savedRaw = localStorage.getItem(STORAGE_KEY);
  state.data = savedRaw === null ? normalizeData(null) : checkedLedger(JSON.parse(savedRaw));
  freezeMissingIncomeAllocations();
}

function saveData() {
  const raw = JSON.stringify(state.data);
  if (raw === savedRaw) return;
  if (localStorage.getItem(STORAGE_KEY) !== savedRaw) throw new Error("另一個視窗已修改帳本，請重新開啟");
  checkedLedger(state.data);
  if (savedRaw !== null) localStorage.setItem(LAST_KEY, savedRaw);
  localStorage.setItem(STORAGE_KEY, raw);
  savedRaw = raw;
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

function rememberPlan() {
  state.data.plans[currentMonth()] = Object.fromEntries(activeBuckets().map(b => [b.id, b.monthlyAllocationAmount]));
}

function planFor(month) {
  const plans = state.data.plans;
  const key = Object.keys(plans).filter(key => key <= month).sort().pop();
  return plans[key];
}

function allocateIncome(amount, plan = {}, used = {}) {
  let remaining = Math.max(0, Number(amount) || 0);
  const allocations = {};
  const buckets = activeBuckets().slice().sort((a, b) => a.priority - b.priority);

  buckets
    .filter((bucket) => !bucket.isRemainderBucket)
    .forEach((bucket) => {
      const limit = plan[bucket.id] ?? bucket.monthlyAllocationAmount;
      const allocation = Math.min(remaining, Math.max(0, limit - (used[bucket.id] || 0)));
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

// Same-day entries retain insertion order. A preview replaces the edited row without mutating saved rows.
function reallocateIncomesForMonth(month, preview = null) {
  const plan = planFor(month);
  if (!plan) return;
  const rows = state.data.incomes.map(row => preview && row.id === preview.id ? preview : row);
  if (preview && !rows.includes(preview)) rows.push(preview);
  const used = {};
  for (const row of rows.filter(r => r.date.startsWith(month + "-")).sort((a,b) => a.date.localeCompare(b.date))) {
    const split = row.manualAllocation ? row.allocations : allocateIncome(row.amount, plan, used);
    if (row === preview) return split;
    if (!preview) row.allocations = split;
    for (const [id, value] of Object.entries(split)) used[id] = (used[id] || 0) + value;
  }
}

function refreshPlans() {
  rememberPlan();
  for (const month of new Set(state.data.incomes.map(row => row.date.slice(0,7)))) {
    if (month >= currentMonth()) reallocateIncomesForMonth(month);
  }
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
  try { saveData(); }
  catch (error) {
    recoveryScreen(error);
    throw error;
  }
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
function renderMonthlyIncomes(rows) {
  document.querySelector("#incomeHeading").textContent = Number(state.selectedMonth.slice(5)) + " 月收入明細";
  document.querySelector("#incomeCount").textContent = rows.length + " 筆";
  els.monthlyIncomes.innerHTML = rows.slice().sort((a,b) => b.date.localeCompare(a.date)).map(row => {
    const split = incomeAllocations(row);
    const parts = activeBuckets().filter(b => split[b.id] > 0).map(b =>
      `<div><span>${escapeHtml(b.name)}</span><b>${money.format(split[b.id])}</b></div>`);
    return `<details class="income-row">
      <summary>
        <time datetime="${row.date}">${row.date.slice(5).replace("-", "/")}</time>
        <span>${escapeHtml(row.source || "收入")}<small>${row.manualAllocation ? "手動" : "自動"}分桶${row.date > todayISO() ? " · 未到期" : ""}</small></span>
        <strong>+${money.format(row.amount)}</strong>
      </summary>
      <div class="income-split">${parts.join("")}
        <button type="button" class="edit-button" data-edit-type="income" data-edit-id="${row.id}">編輯收入</button>
      </div>
    </details>`;
  }).join("") || '<span class="hint">這個月還沒有收入紀錄</span>';
}

// Completed months determine the signal. Current spending is informational.
function progressStats(months, plan) {
  const totals = months.reduce((s, m) => {
    s.income += m.income;
    s.life += m.life;
    s.travel += m.travel;
    return s;
  }, {income:0, life:0, travel:0});
  const n = months.length;
  const actual = totals.income - totals.life - totals.travel;
  const reserve = plan.travel * n / 12;
  const adjusted = totals.income - totals.life - Math.max(totals.travel, reserve);
  const target = plan.goal * n / 12;
  const gap = Math.round(adjusted - target);
  const ready = n >= 3 && months.every(m => m.income > 0 && m.count > 0);
  const level = !ready ? "pending" : gap >= 0 ? "green" : adjusted >= target * 0.8 ? "yellow" : "red";
  return {...totals, actual, adjusted, reserve, gap, level};
}

function progressMonth(key) {
  const records = monthRecords(key);
  const travel = records.expenses.reduce((sum, row) =>
    sum + ((row.categoryGroup === "travel" || (!row.categoryGroup && row.bucketId === "travel")) ? row.amount : 0), 0);
  const flow = cashFlow(records);
  return {key, income:flow.income, life:flow.spent-travel, travel, count:records.expenses.length};
}

function renderSavingsProgress() {
  const storageKey = "ledger-progress-plan-v1";
  let panel = document.getElementById("savingsProgress");
  if (!panel) {
    panel = document.createElement("section");
    panel.id = "savingsProgress";
    panel.style.cssText = "padding:14px;margin:0 0 12px;background:#fff;color:#183b31;border-radius:16px;font-size:14px;line-height:1.65;overflow-wrap:anywhere";
    panel.innerHTML = `
      <strong style="font-size:16px" data-title role="status"></strong>
      <div data-summary></div>
      <div data-live style="color:#526b61;font-size:13px"></div>
      <details style="margin-top:6px">
        <summary style="cursor:pointer">查看計算與設定目標</summary>
        <div data-stats style="white-space:pre-line;margin:8px 0"></div>
        <form style="display:grid;gap:8px">
          <label>年度儲蓄目標（元）<input name="goal" type="number" inputmode="numeric" min="1" required></label>
          <label>年度個人旅費（元）<input name="travel" type="number" inputmode="numeric" min="0" required></label>
          <label>每月非旅行預算（元）<input name="life" type="number" inputmode="numeric" min="1" required></label>
          <button type="submit" style="background:#1f704e;color:white;padding:10px;border-radius:10px">儲存目標</button>
          <small data-result role="status"></small>
        </form>
        <small>設定只存本機，不含在帳本備份。依查看月份取最近最多 12 個完整月，從首筆收支開始。至少 3 個月且每月都有收入與支出才亮燈。缺紀錄請先對帳。<br>
        依帳面收入扣除非旅行支出，再扣除實際旅費與同期旅費預算較高者。以旅遊分類認列，分桶和轉帳不計，投資請勿記為消費。目標按月比例計算，達標為綠燈，達八成為黃燈，未達八成為紅燈。單次大額旅費可能讓短期進度偏低。此處只衡量儲蓄進度。</small>
      </details>`;
    document.getElementById("dashboardView").prepend(panel);
    const form = panel.querySelector("form");
    form.onsubmit = event => {
      event.preventDefault();
      const plan = {};
      for (const key of ["goal","travel","life"]) plan[key] = form.elements[key].valueAsNumber;
      try {
        localStorage.setItem(storageKey, JSON.stringify(plan));
      } catch {
        panel.querySelector("[data-result]").textContent = "無法儲存，請檢查瀏覽器儲存權限。";
        return;
      }
      renderSavingsProgress();
      panel.querySelector("[data-result]").textContent = "已儲存在本機";
    };
  }
  const show = (name, value) => { panel.querySelector("[data-"+name+"]").textContent = value; };
  const format = value => money.format(Math.round(value));
  const now = currentMonth();
  const end = state.selectedMonth < now ? state.selectedMonth : shiftMonth(now,-1);
  const months = Array.from({length:12}, (_,i) => progressMonth(shiftMonth(end,i-11)));
  while (months.length && !months[0].income && !months[0].count) months.shift();
  const n = months.length;
  const range = n ? months[0].key + " 至 " + end : "尚無完整月份";
  const live = progressMonth(state.selectedMonth);
  show("live", state.selectedMonth + " 累計非旅行 " + format(live.life) + " · 旅費 " + format(live.travel));
  let plan;
  try { plan = JSON.parse(localStorage.getItem(storageKey)); } catch { plan = null; }
  if (!plan || !(plan.goal>0 && plan.life>0 && plan.travel>=0)) {
    show("title","⚪ 儲蓄進度 · 待設定");
    show("summary","先設定年度儲蓄與旅費目標");
    show("stats","");
    return;
  }
  const form = panel.querySelector("form");
  for (const key of ["goal","travel","life"]) if (document.activeElement !== form.elements[key]) form.elements[key].value = plan[key];
  const s = progressStats(months, plan);
  const labels = {pending:"⚪ 待確認",green:"🟢 達標",yellow:"🟡 略低於目標",red:"🔴 低於目標八成"};
  show("title", labels[s.level] + " · 儲蓄進度");
  const missing = months.filter(m => !m.income || !m.count).map(m=>m.key);
  show("summary", range + "｜" + (s.level === "pending" ?
    (missing.length ? "缺少收支紀錄 " + missing.join("、") : "需滿 3 個月") :
    (s.gap >= 0 ? "超前 " : "落後 ") + format(Math.abs(s.gap))));
  show("stats", !n ? "" : [
    "帳面結餘 " + format(s.actual) + " · 儲蓄率 " + (s.income ? (s.actual/s.income*100).toFixed(1)+"%" : "—"),
    "扣足旅費後 " + format(s.adjusted) + " ／ 目標 " + format(plan.goal*n/12),
    "非旅行月均 " + format(s.life/n) + " ／ 預算 " + format(plan.life),
    "旅費合計 " + format(s.travel) + " ／ 同期預算 " + format(s.reserve),
    "月均收入 " + format(s.income/n) + " ／ 達標所需 " + format((plan.goal/12)+s.life/n+Math.max(s.travel,s.reserve)/n)
  ].join("\n"));
}

function renderDashboard() {
  renderSavingsProgress();
  const records = monthRecords(state.selectedMonth);
  const snapshot = monthlySnapshot(state.selectedMonth);
  const {income: incomeTotal, spent: spentTotal, net, rate} = cashFlow(records);
  const asOfDate = state.selectedMonth === currentMonth() ? todayISO() : monthEnd(state.selectedMonth);
  const ledgerTotals = ledgerTotalsThrough(asOfDate);
  const balances = ledgerTotals.balances;

  els.monthIncome.textContent = money.format(incomeTotal);
  renderMonthlyIncomes(records.incomes);
  els.monthSpent.textContent = money.format(spentTotal);
  els.monthNet.textContent = money.format(net);
  els.monthRate.textContent = rate;
  els.monthNet.className = els.monthRate.className = amountClass(net);
  els.bucketAsOfLabel.textContent = state.selectedMonth === currentMonth() ? "截至今天" : "月底餘額";
  els.savingsBalance.textContent = money.format(balances.savings || 0);
  els.etfInvested.textContent = money.format(totalEtfInvestedThrough(asOfDate));
  const out = state.data.transfers.filter(t => t.date <= asOfDate && t.fromBucketId === "etf")
    .reduce((sum,t) => sum + t.amount, 0);
  document.querySelector("#etfNet").textContent = money.format(totalEtfInvestedThrough(asOfDate) - out);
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
  const date = els.incomeDate.value || todayISO();
  const month = date.slice(0,7);
  const existing = state.editing?.type === "income" ? recordByType("income", state.editing.id) : null;
  const historical = !planFor(month);
  if (els.allocationMode.disabled && !historical && !existing?.manualAllocation) {
    els.allocationMode.value = "auto";
    manualDraft = null;
  }
  els.allocationMode.disabled = historical;
  if (historical) els.allocationMode.value = "manual";
  const suggested = historical ? (existing?.allocations || { savings: amount }) :
    reallocateIncomesForMonth(month, { id: existing?.id, date, amount });
  if (els.allocationMode.value === "manual") {
    if (!manualDraft) manualDraft = { ...suggested };
    els.allocationPreview.innerHTML = (historical ? "<small>此月份沒有預算版本，請手動確認分配。</small>" : "") + activeBuckets().map(bucket => `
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
  const allocations = suggested;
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
        <header><strong>${escapeHtml(record.source || "收入")}</strong><span class="amount">${money.format(record.amount)}</span></header>
        <div class="record-meta">${escapeHtml(record.date)}｜${record.manualAllocation ? "手動" : "自動"}分桶</div>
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

function cashFlow({incomes, expenses}) {
  const sum = rows => rows.reduce((total, row) => total + row.amount, 0);
  const income = sum(incomes);
  const spent = sum(expenses);
  const net = income - spent;
  return {income, spent, net, rate: income ? (100 * net / income).toFixed(1) + "%" : "—"};
}

function renderAnnualReport() {
  const year = state.selectedMonth.slice(0,4);
  const months = Array.from({length:12}, (_,i) => {
    const key = year + "-" + String(i+1).padStart(2,"0");
    return {key, ...cashFlow(monthRecords(key))};
  });
  const inYear = row => row.date.startsWith(year + "-");
  const total = cashFlow({incomes: state.data.incomes.filter(inYear), expenses: state.data.expenses.filter(inYear)});
  const scale = Math.max(1, ...months.flatMap(m => [m.income,m.spent,Math.abs(m.net)]));
  const fmt = value => value.toLocaleString("zh-TW");
  const row = ({key,income,spent,net,rate}, index) => {
    const cell = (value,color) => {
      const width = Math.abs(value) / scale * 100;
      return `<td>${key && !income && !spent ? "—" : fmt(value)}
        ${key ? `<i style="width:${width}%;background:var(--${color})"></i>` : ""}</td>`;
    };
    return `<tr class="${key === state.selectedMonth ? "selected" : ""}">
      <th scope="row">${key ? index+1 : "全年"}</th>
      ${cell(income,"green")}${cell(spent,"cyan")}${cell(net,net < 0 ? "rose" : "green-strong")}
      <td class="${amountClass(net)}">${rate}</td></tr>`;
  };
  document.querySelector("#yearHeading").textContent = year + " 年收支總覽";
  document.querySelector("#annualReport").innerHTML = `
    <table aria-labelledby="yearHeading">
      <thead><tr><th>月</th><th>收入</th><th>支出</th><th>結餘</th><th>結餘率</th></tr></thead>
      <tbody>${row(total)}${months.map(row).join("")}</tbody>
    </table>`;
}

function renderReports() {
  renderAnnualReport();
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
    source: els.incomeSource.value.trim(),
    amount,
    manualAllocation: !!manualDraft,
    allocations: manualDraft ? { ...manualDraft } : {},
  };
  if (manualDraft && !checkAllocation()) return;
  const previous = state.editing?.type === "income" ? recordByType("income", state.editing.id)?.date.slice(0,7) : null;
  const month = record.date.slice(0,7);
  if (!manualDraft && !planFor(month)) return renderAllocationPreview();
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
  if (previous && previous !== month) reallocateIncomesForMonth(previous);
  reallocateIncomesForMonth(month);
  persistData();
  els.incomeAmount.value = "";
  els.incomeDate.value = todayISO();
  els.incomeSource.value = "";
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
  els.categoryGroup.value = DEFAULT_EXPENSE_GROUP;
  updateCategorySelectors();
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
  const row = recordByType(type, id);
  if (!row || !confirm("確定刪除 " + row.date + " 的" + ({income:"收入",expense:"支出",transfer:"轉移"})[type] + " " + money.format(row.amount) + "？")) return;
  if (type === "income") state.data.incomes = state.data.incomes.filter((item) => item.id !== id);
  if (type === "income") reallocateIncomesForMonth(row.date.slice(0,7));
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
    els.incomeSource.value = record.source || "";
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
    // Keep retired categories available only when editing their original record.
    if (!categoryGroups[record.categoryGroup].categories.includes(record.category)) {
      els.expenseCategory.add(new Option(record.category, record.category));
    }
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
  if (state.editing?.type === "expense") {
    els.expenseAmount.value = "";
    els.expenseItem.value = "";
    els.expenseDate.value = todayISO();
    els.categoryGroup.value = DEFAULT_EXPENSE_GROUP;
    updateCategorySelectors();
  }
  if (state.editing?.type === "income") {
    manualDraft = null;
    els.allocationMode.value = "auto";
    els.incomeAmount.value = "";
    els.incomeSource.value = "";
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
  if (allocationChanged) refreshPlans();
  persistData();
  render();
}

function exportData() {
  downloadRaw(JSON.stringify({ exportedAt: new Date().toISOString(), version: 2, data: state.data }, null, 2));
}

function downloadRaw(raw) {
  const blob = new Blob([raw], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `bucket-ledger-${todayISO()}.json`;
  anchor.click();
  URL.revokeObjectURL(url);
}

function restoreLedger(raw, recovery = false) {
  if (!raw) return alert("沒有可用的備份。");
  const parsed = JSON.parse(raw);
  const next = checkedLedger(parsed.data ?? parsed);
  if (!confirm(`收入 ${next.incomes.length} 筆、支出 ${next.expenses.length} 筆、轉移 ${next.transfers.length} 筆。\n確定以這份備份取代目前帳本？`)) return;
  const current = localStorage.getItem(STORAGE_KEY);
  if (current !== savedRaw) throw new Error("帳本已變更，請重新開啟");
  if (current !== null) localStorage.setItem(recovery ? STORAGE_KEY + "-damaged" : BACKUP_KEY, current);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  location.reload();
}

async function importData(file, recovery = false) {
  if (!file) return;
  try {
    restoreLedger(await file.text(), recovery);
  } catch (error) {
    alert("未匯入：" + error.message);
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
  els.incomeDate.addEventListener("change", renderAllocationPreview);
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
  document.querySelector("#restoreBtn").onclick = () => restoreBackup(BACKUP_KEY);
  els.importInput.addEventListener("change", () => importData(els.importInput.files[0]));
  els.recentRecords.addEventListener("click", handleRecordAction);
  els.monthlyIncomes.addEventListener("click", event => {
    if (!event.target.closest("[data-edit-id]")) return;
    handleRecordAction(event);
    els.incomeForm.scrollIntoView({block:"start"});
  });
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

function restoreBackup(key, recovery = false) {
  try { restoreLedger(localStorage.getItem(key), recovery); }
  catch (error) { alert("無法還原：" + error.message); }
}

function recoveryScreen(error) {
  document.body.innerHTML = `<main><section class="panel">
    <h2>已暫停寫入帳本</h2><p></p>
    <button class="ghost-button" id="retry">重新開啟</button>
    <button class="ghost-button" id="raw">下載原始資料</button>
    <button class="ghost-button" id="last">復原上次儲存前的帳本</button>
    <button class="ghost-button" id="backup">復原匯入前的帳本</button>
    <label>從 JSON 備份復原<input type="file" accept=".json"></label>
  </section></main>`;
  document.querySelector("p").textContent = error.message;
  document.querySelector("#retry").onclick = () => location.reload();
  document.querySelector("#raw").onclick = () => savedRaw && downloadRaw(savedRaw);
  document.querySelector("#last").onclick = () => restoreBackup(LAST_KEY, true);
  document.querySelector("#backup").onclick = () => restoreBackup(BACKUP_KEY, true);
  document.querySelector("input").onchange = e => importData(e.target.files[0], true);
}

// Match the original rows locally, including their random IDs. Never replace a ledger from a snapshot.
async function offerExpenseCorrection() {
  const targets = [
    "dc8cb239b1dda1fd447ae32b7d900c52dd30ee830fb2f072a58213dd4e9ccb6b",
    "39e8a6f123f66f42596544e8406a609a51a0a385d181402521031c74d486a869",
    "b711e90ac413db2e15d42477e10d379f4d1af817b8de2217092e8a1c0b5c15d7",
    "69472994b5b028076897e91cbe265dd5a9b8478c612a92c1acc79470ae973c3b",
    "0770366b85ddf79d30a1feea6b165c023a2af391481af47bf4e864260db3db78",
    "18ff987605b749fdf1c055885b80b7124bd4a0a0f8271b7df45a29a5ece7f309",
    "113d92d8434f17664b8d0588bfc41c9d258664d61005d3a83b46ba32283c961a"
  ];
  const before = savedRaw;
  if (!globalThis.crypto?.subtle || state.data.expenses.length < targets.length) return;
  const encoder = new TextEncoder();
  const matches = new Map();
  await Promise.all(state.data.expenses.map(async e => {
    const bytes = encoder.encode(JSON.stringify([e.id,e.date,e.amount,e.itemName,e.categoryGroup,e.category,e.bucketId,e.note]));
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const key = Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,"0")).join("");
    if (targets.includes(key)) matches.set(key, e);
  }));
  if (matches.size !== targets.length || savedRaw !== before || localStorage.getItem(STORAGE_KEY) !== before) return;
  const rows = targets.map(key => matches.get(key));
  const details = rows.map(e => e.date.slice(5) + " " + e.itemName + " " + money.format(e.amount));
  if (!confirm("套用 7 筆支出修正？\n前 6 筆改為特別支出並從該桶扣款，最後一筆次分類改為保險。\n\n" + details.join("\n"))) return;
  const previous = state.data;
  const edits = new Map(rows.map((e,i) => [e.id, i === 6 ? {category:"保險"} : {categoryGroup:"large", bucketId:"large"}]));
  state.data = {...previous, expenses: previous.expenses.map(e => edits.has(e.id) ? {...e,...edits.get(e.id)} : e)};
  try {
    saveData();
  } catch (error) {
    state.data = previous;
    alert("未套用修正：" + error.message);
    return;
  }
  render();
  alert("已修正 7 筆支出，其他紀錄已保留。");
}

function init() {
  try {
    loadData();
    refreshPlans();
    reconcileAutoCoverTransfers();
    saveData();
  } catch (error) {
    recoveryScreen(error);
    return;
  }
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
  renderSelectors();
  initEvents();
  render();
  setActiveTab(state.activeTab);
  setEntryMode(state.entryMode);
  persistUiState();
  registerServiceWorker();
  offerExpenseCorrection();
}

init();
