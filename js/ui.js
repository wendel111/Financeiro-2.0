import {
    showConfirmModal
} from "./utils/modal.js";

import {
    showToast
} from "./utils/toast.js";

import {
    getTransactions,
    removeTransaction,
    removeInstallmentGroup,
    togglePaid
} from "./transactions.js";

import {
    renderChart,
    renderCategoryChart
} from "./charts.js";

import {
    getGoals,
    removeGoal,
    getFinancialGoals,
    removeFinancialGoal
} from "./goals.js";

let editTransactionCallback = null;
let editFinancialGoalCallback = null;
let contributionFinancialGoalCallback = null;

let currentFilter = "all";
let currentMonth = "";
let currentSearch = "";
let currentSort = "newest";

export function setSort(sort) {
    currentSort = sort;
    renderApp();
}

export function setSearchFilter(search) {
    currentSearch = search.toLowerCase();
    renderApp();
}

export function setMonthFilter(month) {
    currentMonth = month;
    renderApp();
}

export function setFilter(filter) {
    currentFilter = filter;
    renderApp();
}

export function setEditTransaction(callback) {
    editTransactionCallback = callback;
}

export function setEditFinancialGoal(callback) {
    editFinancialGoalCallback = callback;
}

export function setContributionFinancialGoal(callback) {
    contributionFinancialGoalCallback = callback;
}

export function renderApp() {
    renderTransactions();
    updateDashboard();
    updateMonthlyReport();
    renderChart();
    renderCategoryChart();
    renderCategoryGoals();
    renderFinancialGoals();
}

function renderTransactions() {
    const list = document.getElementById("transaction-list");

    if (!list) {
        return;
    }

    list.innerHTML = "";

    const transactions = getFilteredTransactions();

    const counter = document.getElementById("transaction-count");

    if (counter) {
        counter.textContent =
            `${transactions.length} lançamento${transactions.length === 1 ? "" : "s"}`;
    }

    if (transactions.length === 0) {
        list.innerHTML = `
            <li class="empty-state">
                Nenhuma transação encontrada.
            </li>
        `;
        return;
    }

    transactions.forEach(transaction => {
        const li = createTransactionElement(transaction);

        list.appendChild(li);
    });
}

function createTransactionElement(transaction) {
    const li = document.createElement("li");

    const signal =
        transaction.type === "receita" ? "+" : "-";

    const transactionClass =
        transaction.type === "receita"
            ? "income-item"
            : "expense-item";

    const installmentTag =
        transaction.installment
            ? `
                <span class="installment-tag">
                    Parcelado ${transaction.installmentNumber}/${transaction.installmentTotal}
                </span>
                <br>
            `
            : "";

    li.classList.add(transactionClass);

    if (transaction.paid) {
        li.classList.add("paid-item");
    }

    li.innerHTML = `
        <div>
            <strong>${transaction.description}</strong>
            <br>

            <small>${transaction.category}</small>
            <br>

            ${installmentTag}

            <small>${formatDate(transaction.date)}</small>
        </div>

        <div>
            <span>
                ${signal} ${formatCurrency(transaction.amount)}
            </span>

            <button class="paid-btn" type="button">
                ${transaction.paid ? "Pago" : "Pendente"}
            </button>

            <button class="edit-btn" type="button">✏️</button>

            <button class="delete-btn" type="button">🗑️</button>
        </div>
    `;

    li.querySelector(".paid-btn")
        .addEventListener("click", () => {
            togglePaid(transaction.id);
            renderApp();

            showToast(
                transaction.paid
                    ? "Transação marcada como pendente."
                    : "Transação marcada como paga.",
                "success"
            );
        });

    li.querySelector(".delete-btn")
        .addEventListener("click", () => {
            handleTransactionDelete(transaction);
        });

    li.querySelector(".edit-btn")
        .addEventListener("click", () => {
            if (editTransactionCallback) {
                editTransactionCallback(transaction);
            }
        });

    return li;
}

async function handleTransactionDelete(transaction) {
    if (transaction.installment && transaction.installmentGroupId) {
        const deleteAll = await showConfirmModal({
            title: "Excluir compra parcelada?",
            message: "Essa transação faz parte de uma compra parcelada. Deseja excluir todas as parcelas?",
            confirmText: "Excluir todas",
            cancelText: "Cancelar",
            type: "danger"
        });

        if (deleteAll) {
            removeInstallmentGroup(transaction.installmentGroupId);
            renderApp();
            showToast("Parcelas excluídas com sucesso.", "success");
            return;
        }
    }

    const confirmDelete = await showConfirmModal({
        title: "Excluir transação?",
        message: `Deseja excluir "${transaction.description}"?`,
        confirmText: "Excluir",
        cancelText: "Cancelar",
        type: "danger"
    });

    if (confirmDelete) {
        removeTransaction(transaction.id);
        renderApp();
        showToast("Transação excluída com sucesso.", "success");
    }
}

function getFilteredTransactions() {
    let transactions = [...getTransactions()];

    if (currentFilter !== "all") {
        transactions = transactions.filter(
            transaction => transaction.type === currentFilter
        );
    }

    if (currentSearch) {
        transactions = transactions.filter(transaction => {
            const description =
                transaction.description?.toLowerCase() || "";

            const category =
                transaction.category?.toLowerCase() || "";

            return (
                description.includes(currentSearch) ||
                category.includes(currentSearch)
            );
        });
    }

    if (currentMonth) {
        transactions = transactions.filter(
            transaction =>
                transaction.date &&
                transaction.date.startsWith(currentMonth)
        );
    }

    sortTransactions(transactions);

    return transactions;
}

function sortTransactions(transactions) {
    transactions.sort((a, b) => {
        if (currentSort === "newest") {
            return new Date(b.date) - new Date(a.date);
        }

        if (currentSort === "oldest") {
            return new Date(a.date) - new Date(b.date);
        }

        if (currentSort === "highest") {
            return b.amount - a.amount;
        }

        if (currentSort === "lowest") {
            return a.amount - b.amount;
        }

        return 0;
    });
}

function renderCategoryGoals() {
    const list = document.getElementById("goal-list");

    if (!list) {
        return;
    }

    list.innerHTML = "";

    const goals = getGoals();
    const transactions = getTransactions();

    if (goals.length === 0) {
        list.innerHTML = `
            <li class="empty-state">
                Nenhum limite por categoria cadastrado.
            </li>
        `;
        return;
    }

    goals.forEach(goal => {
        const spent = transactions
            .filter(transaction =>
                transaction.type === "despesa" &&
                transaction.category === goal.category
            )
            .reduce(
                (acc, transaction) => acc + transaction.amount,
                0
            );

        const difference = goal.amount - spent;

        const percentage =
            goal.amount > 0
                ? Math.min((spent / goal.amount) * 100, 100)
                : 0;

        const li = document.createElement("li");

        li.classList.add(
            difference >= 0
                ? "income-item"
                : "expense-item"
        );

        li.innerHTML = `
            <div class="goal-content">
                <strong>${goal.category}</strong>

                <small>
                    Gasto: ${formatCurrency(spent)} /
                    Limite: ${formatCurrency(goal.amount)}
                </small>

                <div class="progress-bar">
                    <div
                        class="progress-fill ${
                            difference >= 0
                                ? "progress-ok"
                                : "progress-danger"
                        }"
                        style="width: ${percentage}%"
                    ></div>
                </div>

                <small>
                    ${percentage.toFixed(0)}%
                    ${
                        difference >= 0
                            ? `- Restam ${formatCurrency(difference)}`
                            : `- Ultrapassou ${formatCurrency(Math.abs(difference))}`
                    }
                </small>
            </div>

            <button class="delete-btn" type="button">🗑️</button>
        `;

        li.querySelector(".delete-btn")
            .addEventListener("click", async () => {
                const confirmDelete = await showConfirmModal({
                    title: "Excluir limite?",
                    message: `Deseja excluir o limite da categoria "${goal.category}"?`,
                    confirmText: "Excluir",
                    cancelText: "Cancelar",
                    type: "danger"
                });

                if (confirmDelete) {
                    removeGoal(goal.category);
                    renderApp();
                    showToast("Limite removido com sucesso.", "success");
                }
            });

        list.appendChild(li);
    });
}

function renderFinancialGoals() {
    const list = document.getElementById("financial-goal-list");

    if (!list) {
        return;
    }

    list.innerHTML = "";

    const goals = getFinancialGoals();

    if (goals.length === 0) {
        list.innerHTML = `
            <li class="empty-state">
                Nenhum objetivo financeiro cadastrado.
            </li>
        `;
        return;
    }

    goals.forEach(goal => {
        const percentage =
            goal.targetAmount > 0
                ? Math.min((goal.currentAmount / goal.targetAmount) * 100, 100)
                : 0;

        const remaining =
            goal.targetAmount - goal.currentAmount;

        const li = document.createElement("li");

        li.classList.add(
            remaining > 0
                ? "warning-item"
                : "income-item"
        );

        li.innerHTML = `
            <div class="goal-content">
                <strong>${goal.name}</strong>

                <small>
                    Guardado: ${formatCurrency(goal.currentAmount)} /
                    Objetivo: ${formatCurrency(goal.targetAmount)}
                </small>

                <div class="progress-bar">
                    <div
                        class="progress-fill ${
                            remaining > 0
                                ? "progress-warning"
                                : "progress-ok"
                        }"
                        style="width: ${percentage}%"
                    ></div>
                </div>

                <small>
                    ${percentage.toFixed(0)}%
                    ${
                        remaining > 0
                            ? `- Faltam ${formatCurrency(remaining)}`
                            : "- Meta concluída"
                    }
                </small>

                ${
                    goal.deadline
                        ? `<small>Prazo: ${formatDate(goal.deadline)}</small>`
                        : ""
                }
            </div>

            <div>
                <button class="contribution-btn" type="button">
                    + Aporte
                </button>

                <button class="edit-btn" type="button">
                    ✏️
                </button>

                <button class="delete-btn" type="button">
                    🗑️
                </button>
            </div>
        `;

        li.querySelector(".contribution-btn")
            .addEventListener("click", () => {
                if (contributionFinancialGoalCallback) {
                    contributionFinancialGoalCallback(goal);
                }
            });

        li.querySelector(".edit-btn")
            .addEventListener("click", () => {
                if (editFinancialGoalCallback) {
                    editFinancialGoalCallback(goal);
                }
            });

        li.querySelector(".delete-btn")
            .addEventListener("click", async () => {
                const confirmDelete = await showConfirmModal({
                    title: "Excluir objetivo?",
                    message: `Deseja excluir o objetivo "${goal.name}"?`,
                    confirmText: "Excluir",
                    cancelText: "Cancelar",
                    type: "danger"
                });

                if (confirmDelete) {
                    removeFinancialGoal(goal.id);
                    renderApp();
                    showToast("Objetivo excluído com sucesso.", "success");
                }
            });

        list.appendChild(li);
    });
}

export function updateDashboard() {
    const transactions = getTransactions();

    const income = transactions
        .filter(transaction => transaction.type === "receita")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const paidExpense = transactions
        .filter(transaction =>
            transaction.type === "despesa" &&
            transaction.paid === true
        )
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const pendingExpense = transactions
        .filter(transaction =>
            transaction.type === "despesa" &&
            transaction.paid !== true
        )
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const balance = income - paidExpense;

    setText("income", formatCurrency(income));
    setText("expense", formatCurrency(paidExpense));
    setText("balance", formatCurrency(balance));
    setText("pending-expense", formatCurrency(pendingExpense));
}

function updateMonthlyReport() {
    const report = document.querySelector(".monthly-report");

    if (!report) {
        return;
    }

    let transactions = getTransactions();

    if (currentMonth) {
        transactions = transactions.filter(
            transaction =>
                transaction.date &&
                transaction.date.startsWith(currentMonth)
        );
    }

    const income = transactions
        .filter(transaction => transaction.type === "receita")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const expense = transactions
        .filter(transaction => transaction.type === "despesa")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const balance = income - expense;

    const savingRate =
        income > 0
            ? (balance / income) * 100
            : 0;

    setText("monthly-income", formatCurrency(income));
    setText("monthly-expense", formatCurrency(expense));
    setText("monthly-balance", formatCurrency(balance));
    setText("saving-rate", `${savingRate.toFixed(0)}%`);
}

function setText(id, value) {
    const element = document.getElementById(id);

    if (element) {
        element.textContent = value;
    }
}

function formatDate(dateString) {
    if (!dateString) {
        return "";
    }

    const [year, month, day] = dateString.split("-");

    return `${day}/${month}/${year}`;
}

function formatCurrency(value) {
    return value.toLocaleString(
        "pt-BR",
        {
            style: "currency",
            currency: "BRL"
        }
    );
}