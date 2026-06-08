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
    togglePaid,
    payCreditCardInvoice
} from "./transactions.js";

import {
    renderChart,
    renderCategoryChart,
    renderMonthlyEvolutionChart
} from "./charts.js";

import {
    getGoals,
    removeGoal,
    getFinancialGoals,
    removeFinancialGoal
} from "./goals.js";

import {
    getCards,
    removeCard
} from "./cards.js";

let editTransactionCallback = null;
let editFinancialGoalCallback = null;
let contributionFinancialGoalCallback = null;

let currentFilter = "all";
let currentMonth = "";
let currentSearch = "";
let currentSort = "newest";
let currentInvoiceCard = "all"; 
let currentInvoiceMonth = "";



export function setInvoiceMonthFilter(month) {
    currentInvoiceMonth = month;
    renderApp();
}

export function setInvoiceCardFilter(cardId) {
    currentInvoiceCard = cardId;
    renderApp();
}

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
    renderCards();
    renderInvoiceCardFilter();
    renderCreditInvoice();
    renderSmartDashboard();
    renderFinancialInsights();
    renderMonthlyEvolutionChart();
    renderPaymentSummary();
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

            <span class="payment-tag payment-${transaction.paymentMethod || "none"}">
            ${formatPaymentMethod(transaction.paymentMethod)}
            </span>
            <br>

            ${installmentTag}

            <small>${formatDate(transaction.date)}</small>
        </div>

        <div>
            <span>
                ${signal} ${formatCurrency(transaction.amount)}
            </span>

            <button class="edit-btn" type="button">✏️</button>

            <button class="delete-btn" type="button">🗑️</button>
        </div>
    `;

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

    const creditOpen = transactions
        .filter(transaction =>
            transaction.type === "despesa" &&
            transaction.paymentMethod === "credito" &&
            transaction.paid !== true
        )
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const balance = income - paidExpense;

    setText("income", formatCurrency(income));
    setText("expense", formatCurrency(paidExpense));
    setText("balance", formatCurrency(balance));
    setText("pending-expense", formatCurrency(creditOpen));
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

    const expenses = transactions.filter(
        transaction => transaction.type === "despesa"
    );

    const pix = expenses
        .filter(transaction => transaction.paymentMethod === "pix")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const debit = expenses
        .filter(transaction => transaction.paymentMethod === "debito")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const credit = expenses
        .filter(transaction => transaction.paymentMethod === "credito")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const cash = expenses
        .filter(transaction => transaction.paymentMethod === "dinheiro")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const expense =
        pix + debit + credit + cash;

    const balance =
        income - expense;

    const savingRate =
        income > 0
            ? (balance / income) * 100
            : 0;

    setText("monthly-income", formatCurrency(income));
    setText("monthly-expense", formatCurrency(expense));
    setText("monthly-pix", formatCurrency(pix));
    setText("monthly-debit", formatCurrency(debit));
    setText("monthly-credit", formatCurrency(credit));
    setText("monthly-cash", formatCurrency(cash));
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

function formatPaymentMethod(method) {
    const methods = {
        pix: "Pix",
        debito: "Débito",
        credito: "Crédito",
        dinheiro: "Dinheiro"
    };

    return methods[method] || "Não informado";
}

function renderCards() {
    const list =
        document.getElementById("card-list");

    if (!list) {
        return;
    }

    list.innerHTML = "";

    const cards = getCards();
    const transactions = getTransactions();

    if (cards.length === 0) {
        list.innerHTML = `
            <li class="empty-state">
                Nenhum cartão cadastrado.
            </li>
        `;
        return;
    }

    cards.forEach(card => {
        const usedLimit = transactions
    .filter(transaction =>
        transaction.type === "despesa" &&
        transaction.paymentMethod === "credito" &&
        Number(transaction.creditCardId) === Number(card.id) &&
        transaction.paid !== true &&
        (
            !currentInvoiceMonth ||
            transaction.date.startsWith(currentInvoiceMonth)
        )
    )
    .reduce(
        (acc, transaction) =>
            acc + transaction.amount,
        0
    );

        const availableLimit =
            card.limit - usedLimit;

        const usagePercentage =
            card.limit > 0
                ? Math.min(
                    (usedLimit / card.limit) * 100,
                    100
                )
                : 0;

        const li =
            document.createElement("li");

        li.classList.add("credit-card-item");

        li.innerHTML = `
            <div class="credit-card-preview">
                <span>Cartão de crédito</span>

                <strong>${card.name}</strong>

                <small>
                    Limite: ${formatCurrency(card.limit)}
                </small>

                <small>
                    Usado: ${formatCurrency(usedLimit)}
                </small>

                <small>
                    Disponível: ${formatCurrency(availableLimit)}
                </small>

                <div class="credit-limit-bar">
                    <div
                        class="credit-limit-fill"
                        style="width: ${usagePercentage}%"
                    ></div>
                </div>

                <small>
                    Fecha dia ${card.closingDay} •
                    Vence dia ${card.dueDay}
                </small>
            </div>

            <div>
                <button class="pay-invoice-btn" type="button">
                    Pagar Fatura
                </button>

                <button class="delete-btn" type="button">
                    🗑️
                </button>
            </div>
        `;

        li.querySelector(".pay-invoice-btn")
            .addEventListener("click", async () => {
                const confirmPayment =
                    await showConfirmModal({
                        title: "Pagar fatura?",
                        message: `Deseja marcar a fatura do cartão "${card.name}" como paga?`,
                        confirmText: "Pagar",
                        cancelText: "Cancelar",
                        type: "primary"
                    });

                if (confirmPayment) {
                    payCreditCardInvoice(card.id,currentInvoiceMonth);

                    renderApp();

                    showToast(
                        "Fatura marcada como paga.",
                        "success"
                    );
                }
            });

        li.querySelector(".delete-btn")
            .addEventListener("click", async () => {
                const confirmDelete =
                    await showConfirmModal({
                        title: "Excluir cartão?",
                        message: `Deseja excluir o cartão "${card.name}"?`,
                        confirmText: "Excluir",
                        cancelText: "Cancelar",
                        type: "danger"
                    });

                if (confirmDelete) {
                    removeCard(card.id);

                    renderApp();

                    showToast(
                        "Cartão removido com sucesso.",
                        "success"
                    );
                }
            });

        list.appendChild(li);
    });
}

function renderCreditInvoice() {
    const openList =
        document.getElementById("credit-invoice-open-list");

    const paidList =
        document.getElementById("credit-invoice-paid-list");

    if (!openList || !paidList) {
        return;
    }

    openList.innerHTML = "";
    paidList.innerHTML = "";

    const transactions = getTransactions();
    const cards = getCards();

    let creditTransactions = transactions.filter(
        transaction =>
            transaction.type === "despesa" &&
            transaction.paymentMethod === "credito"
    );

    if (currentInvoiceCard !== "all") {
        creditTransactions = creditTransactions.filter(
            transaction =>
                Number(transaction.creditCardId) ===
                Number(currentInvoiceCard)
        );
    }

    if (currentInvoiceMonth) {
        creditTransactions = creditTransactions.filter(
            transaction =>
                transaction.date &&
                transaction.date.startsWith(currentInvoiceMonth)
        );
    }

    const openTransactions = creditTransactions.filter(
        transaction => transaction.paid !== true
    );

    const paidTransactions = creditTransactions.filter(
        transaction => transaction.paid === true
    );

    const invoiceTotal = openTransactions.reduce(
        (acc, transaction) => acc + transaction.amount,
        0
    );

    setText(
        "invoice-total",
        formatCurrency(invoiceTotal)
        
    );

    const paidTotal = paidTransactions.reduce(
    (acc, transaction) => acc + transaction.amount,
    0
);

setText(
    "invoice-open-count",
    String(openTransactions.length)
);

setText(
    "invoice-paid-total",
    formatCurrency(paidTotal)
);

setText(
    "invoice-paid-count",
    String(paidTransactions.length)
);

    renderInvoiceList(openList, openTransactions, cards, "Nenhuma fatura aberta.");
    renderInvoiceList(paidList, paidTransactions, cards, "Nenhuma fatura paga.");
}

function renderInvoiceCardFilter() {
    const select =
        document.getElementById("invoice-card-filter");

    if (!select) {
        return;
    }

    const cards = getCards();

    const selectedValue = select.value || currentInvoiceCard;

    select.innerHTML = `
        <option value="all">Todos os cartões</option>
    `;

    cards.forEach(card => {
        const option =
            document.createElement("option");

        option.value = card.id;
        option.textContent = card.name;

        select.appendChild(option);
    });

    select.value = selectedValue;
}

function renderSmartDashboard() {
    const transactions = getTransactions();

    const currentMonthValue =
        currentMonth || getCurrentMonth();

    const monthTransactions =
        transactions.filter(transaction =>
            transaction.date &&
            transaction.date.startsWith(currentMonthValue)
        );

    const income = monthTransactions
        .filter(transaction => transaction.type === "receita")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const expenses = monthTransactions
        .filter(transaction => transaction.type === "despesa");

    const totalExpense = expenses
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const saving = income - totalExpense;

    const today = new Date();
    const currentDay = today.getDate();

    const dailyAverage =
        currentDay > 0
            ? totalExpense / currentDay
            : 0;

    const categoryTotals = {};

    expenses.forEach(transaction => {
        const category =
            transaction.category || "Sem categoria";

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            transaction.amount;
    });

    let topCategory = "-";
    let topCategoryAmount = 0;

    Object.keys(categoryTotals).forEach(category => {
        if (categoryTotals[category] > topCategoryAmount) {
            topCategory = category;
            topCategoryAmount = categoryTotals[category];
        }
    });

    const creditExpense = expenses
        .filter(transaction =>
            transaction.paymentMethod === "credito"
        )
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    setText(
        "monthly-saving-card",
        formatCurrency(saving)
    );

    setText(
        "daily-average-card",
        formatCurrency(dailyAverage)
    );

    setText(
        "top-category-card",
        topCategory === "-"
            ? "-"
            : `${topCategory}`
    );

    setText(
        "credit-usage-card",
        formatCurrency(creditExpense)
    );
}

function getCurrentMonth() {
    const date = new Date();

    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    return `${year}-${month}`;
}

function renderFinancialInsights() {
    const list =
        document.getElementById("financial-insights");

    if (!list) {
        return;
    }

    list.innerHTML = "";

    const transactions = getTransactions();
    const cards = getCards();

    const currentMonthValue =
        currentMonth || getCurrentMonth();

    const monthTransactions =
        transactions.filter(transaction =>
            transaction.date &&
            transaction.date.startsWith(currentMonthValue)
        );

    const income = monthTransactions
        .filter(transaction => transaction.type === "receita")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const expenses = monthTransactions
        .filter(transaction => transaction.type === "despesa");

    const totalExpense = expenses
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const saving = income - totalExpense;

    const insights = [];

    if (income === 0 && totalExpense === 0) {
        insights.push({
            type: "info",
            message: "Adicione receitas e despesas para gerar insights financeiros."
        });
    }

    if (income > 0) {
        const expenseRate =
            (totalExpense / income) * 100;

        if (expenseRate >= 90) {
            insights.push({
                type: "danger",
                message: `Você já comprometeu ${expenseRate.toFixed(0)}% da sua receita neste mês.`
            });
        } else if (expenseRate >= 70) {
            insights.push({
                type: "warning",
                message: `Atenção: seus gastos já chegaram a ${expenseRate.toFixed(0)}% da sua receita mensal.`
            });
        } else {
            insights.push({
                type: "success",
                message: `Você está mantendo seus gastos em ${expenseRate.toFixed(0)}% da receita mensal.`
            });
        }
    }

    if (saving > 0) {
        insights.push({
            type: "success",
            message: `Você está economizando ${formatCurrency(saving)} neste mês.`
        });
    }

    if (saving < 0) {
        insights.push({
            type: "danger",
            message: `Você está gastando ${formatCurrency(Math.abs(saving))} acima da sua receita.`
        });
    }

    const categoryTotals = {};

    expenses.forEach(transaction => {
        const category =
            transaction.category || "Sem categoria";

        categoryTotals[category] =
            (categoryTotals[category] || 0) +
            transaction.amount;
    });

    let topCategory = "";
    let topAmount = 0;

    Object.keys(categoryTotals).forEach(category => {
        if (categoryTotals[category] > topAmount) {
            topCategory = category;
            topAmount = categoryTotals[category];
        }
    });

    if (topCategory) {
        insights.push({
            type: "info",
            message: `Sua maior categoria de gasto no mês é ${topCategory}, com ${formatCurrency(topAmount)}.`
        });
    }

    cards.forEach(card => {
        const usedLimit = monthTransactions
            .filter(transaction =>
                transaction.type === "despesa" &&
                transaction.paymentMethod === "credito" &&
                Number(transaction.creditCardId) === Number(card.id) &&
                transaction.paid !== true
            )
            .reduce(
                (acc, transaction) =>
                    acc + transaction.amount,
                0
            );

        const usage =
            card.limit > 0
                ? (usedLimit / card.limit) * 100
                : 0;

        if (usage >= 80) {
            insights.push({
                type: "danger",
                message: `O cartão ${card.name} já usou ${usage.toFixed(0)}% do limite.`
            });
        } else if (usage >= 60) {
            insights.push({
                type: "warning",
                message: `O cartão ${card.name} já passou de ${usage.toFixed(0)}% do limite.`
            });
        }
    });

    if (insights.length === 0) {
        insights.push({
            type: "info",
            message: "Ainda não há dados suficientes para gerar insights."
        });
    }

    insights.forEach(insight => {
        const li =
            document.createElement("li");

        li.classList.add(
            "insight-item",
            `insight-${insight.type}`
        );

        li.textContent =
            insight.message;

        list.appendChild(li);
    });
}

function renderInvoiceList(
    list,
    transactions,
    cards,
    emptyMessage
) {
    if (transactions.length === 0) {
        list.innerHTML = `
            <li class="empty-state">
                ${emptyMessage}
            </li>
        `;
        return;
    }

    transactions.forEach(transaction => {
        const card = cards.find(
            item =>
                Number(item.id) ===
                Number(transaction.creditCardId)
        );

        const li =
            document.createElement("li");

        li.classList.add(
            transaction.paid === true
                ? "income-item"
                : "expense-item"
        );

        li.innerHTML = `
            <div>
                <strong>${transaction.description}</strong>
                <br>

                <small>
                    ${card ? card.name : "Cartão não encontrado"}
                </small>
                <br>

                <small>
                    ${transaction.category} • ${formatDate(transaction.date)}
                </small>
            </div>

            <div>
    <strong>
        ${formatCurrency(transaction.amount)}
    </strong>

    <br>

    <button class="paid-btn" type="button">
        ${transaction.paid ? "Pago" : "Pendente"}
    </button>
</div>
        `;
        li.querySelector(".paid-btn")
    .addEventListener("click", () => {
        togglePaid(transaction.id);

        renderApp();

        showToast(
            transaction.paid
                ? "Compra marcada como pendente."
                : "Compra marcada como paga.",
            "success"
        );
    });

        list.appendChild(li);
    });
}
function renderPaymentSummary() {
    const transactions = getTransactions();

    const currentMonthValue =
        currentMonth || getCurrentMonth();

    const expenses = transactions.filter(transaction =>
        transaction.type === "despesa" &&
        transaction.date &&
        transaction.date.startsWith(currentMonthValue)
    );

    const pix = expenses
        .filter(transaction => transaction.paymentMethod === "pix")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const debit = expenses
        .filter(transaction => transaction.paymentMethod === "debito")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const credit = expenses
        .filter(transaction => transaction.paymentMethod === "credito")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const cash = expenses
        .filter(transaction => transaction.paymentMethod === "dinheiro")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    setText("dashboard-pix-total", formatCurrency(pix));
    setText("dashboard-debit-total", formatCurrency(debit));
    setText("dashboard-credit-total", formatCurrency(credit));
    setText("dashboard-cash-total", formatCurrency(cash));
}