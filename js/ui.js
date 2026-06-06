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
    removeGoal
} from "./goals.js";

let editTransactionCallback = null;
let currentFilter = "all";
let currentMonth = "";
let currentSearch = "";
let currentSort = "newest";

export function setSort(sort) {
    currentSort = sort;
    renderTransactions();
}

export function setSearchFilter(search) {
    currentSearch = search.toLowerCase();
    renderTransactions();
}

export function setMonthFilter(month) {
    currentMonth = month;
    renderTransactions();
}

export function setFilter(filter) {
    currentFilter = filter;
    renderTransactions();
}

export function setEditTransaction(callback) {
    editTransactionCallback = callback;
}

export function renderTransactions() {
    const list = document.getElementById("transaction-list");

    list.innerHTML = "";

    let transactions = getTransactions();

    if (currentFilter !== "all") {
        transactions = transactions.filter(
            transaction => transaction.type === currentFilter
        );
    }

    if (currentSearch) {
        transactions = transactions.filter(transaction =>
            transaction.description.toLowerCase().includes(currentSearch) ||
            transaction.category.toLowerCase().includes(currentSearch)
        );
    }

    if (currentMonth) {
        transactions = transactions.filter(
            transaction => transaction.date.startsWith(currentMonth)
        );
    }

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

    transactions.forEach(transaction => {
        const li = document.createElement("li");

        const signal =
            transaction.type === "receita" ? "+" : "-";

        const transactionClass =
            transaction.type === "receita"
                ? "income-item"
                : "expense-item";

        const installmentTag = transaction.installment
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

                <button class="paid-btn">
                    ${transaction.paid ? "Pago" : "Pendente"}
                </button>

                <button class="edit-btn">✏️</button>
                <button class="delete-btn">🗑️</button>
            </div>
        `;

        li.querySelector(".paid-btn").addEventListener("click", () => {
    togglePaid(transaction.id);
    renderTransactions();
});

li.querySelector(".delete-btn").addEventListener("click", () => {
    if (transaction.installment && transaction.installmentGroupId) {
        const deleteAll = confirm(
            "Esta é uma compra parcelada. Deseja excluir todas as parcelas?"
        );

        if (deleteAll) {
            removeInstallmentGroup(transaction.installmentGroupId);
            renderTransactions();
            return;
        }
    }

    const confirmDelete =
        confirm("Deseja excluir esta transação?");

    if (confirmDelete) {
        removeTransaction(transaction.id);
        renderTransactions();
    }
});

        li.querySelector(".edit-btn").addEventListener("click", () => {
            if (editTransactionCallback) {
                editTransactionCallback(transaction);
            }
        });

        list.appendChild(li);
    });

    updateDashboard();
    renderChart();
    renderCategoryChart();
    renderGoals();
    updateMonthlyReport();
}

function renderGoals() {
    const list = document.getElementById("goal-list");

    if (!list) {
        return;
    }

    list.innerHTML = "";

    const goals = getGoals();
    const transactions = getTransactions();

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

        li.innerHTML = `
            <div class="goal-content">
                <strong>${goal.category}</strong>

                <small>
                    Gasto: ${formatCurrency(spent)} /
                    Meta: ${formatCurrency(goal.amount)}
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

            <button class="delete-btn">🗑️</button>
        `;

        li.classList.add(
            difference >= 0 ? "income-item" : "expense-item"
        );

        li.querySelector(".delete-btn").addEventListener("click", () => {
            removeGoal(goal.category);
            renderTransactions();
        });

        list.appendChild(li);
    });
}

export function updateDashboard() {
    const transactions = getTransactions();

    const paidIncome = transactions
        .filter(t => t.type === "receita" && t.paid)
        .reduce((acc, t) => acc + t.amount, 0);

    const paidExpense = transactions
        .filter(t => t.type === "despesa" && t.paid)
        .reduce((acc, t) => acc + t.amount, 0);

    const pendingExpense = transactions
        .filter(t => t.type === "despesa" && !t.paid)
        .reduce((acc, t) => acc + t.amount, 0);

    const balance = paidIncome - paidExpense;

    document.getElementById("income").textContent =
        formatCurrency(paidIncome);

    document.getElementById("expense").textContent =
        formatCurrency(paidExpense);

    document.getElementById("balance").textContent =
        formatCurrency(balance);

    document.getElementById("pending-expense").textContent =
        formatCurrency(pendingExpense);
}

function updateMonthlyReport() {
    const report = document.querySelector(".monthly-report");

    if (!report) {
        return;
    }

    let transactions = getTransactions();

    if (currentMonth) {
        transactions = transactions.filter(
            transaction => transaction.date.startsWith(currentMonth)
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

    document.getElementById("monthly-income").textContent =
        formatCurrency(income);

    document.getElementById("monthly-expense").textContent =
        formatCurrency(expense);

    document.getElementById("monthly-balance").textContent =
        formatCurrency(balance);

    document.getElementById("saving-rate").textContent =
        `${savingRate.toFixed(0)}%`;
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