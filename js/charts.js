import {
    getTransactions
} from "./transactions.js";

let financialChart = null;
let categoryChart = null;

export function renderChart() {
    const transactions =
        getTransactions();

    const income = transactions
        .filter(transaction => transaction.type === "receita")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const expense = transactions
        .filter(transaction => transaction.type === "despesa")
        .reduce((acc, transaction) => acc + transaction.amount, 0);

    const canvas =
        document.getElementById("financial-chart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    if (financialChart) {
        financialChart.destroy();
    }

    financialChart = new Chart(
        canvas,
        {
            type: "doughnut",

            data: {
                labels: [
                    "Receitas",
                    "Despesas"
                ],

                datasets: [
                    {
                        data: [
                            income,
                            expense
                        ],

                        backgroundColor: [
                            "#22c55e",
                            "#ef4444"
                        ],

                        borderColor: getSurfaceColor()
                    }
                ]
            },

            options: {
                responsive: true,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: getTextColor()
                        }
                    }
                }
            }
        }
    );
}

export function renderCategoryChart() {
    const transactions =
        getTransactions();

    const expenses = transactions.filter(
        transaction => transaction.type === "despesa"
    );

    const categoryTotals = {};

    expenses.forEach(transaction => {
        const category =
            transaction.category || "Sem categoria";

        categoryTotals[category] =
            (categoryTotals[category] || 0) + transaction.amount;
    });

    const canvas =
        document.getElementById("category-chart");

    if (!canvas || typeof Chart === "undefined") {
        return;
    }

    if (categoryChart) {
        categoryChart.destroy();
    }

    categoryChart = new Chart(
        canvas,
        {
            type: "pie",

            data: {
                labels: Object.keys(categoryTotals),

                datasets: [
                    {
                        data: Object.values(categoryTotals),

                        backgroundColor: [
                            "#ef4444",
                            "#f97316",
                            "#eab308",
                            "#22c55e",
                            "#3b82f6",
                            "#8b5cf6",
                            "#ec4899",
                            "#14b8a6"
                        ],

                        borderColor: getSurfaceColor()
                    }
                ]
            },

            options: {
                responsive: true,

                plugins: {
                    legend: {
                        position: "bottom",

                        labels: {
                            color: getTextColor()
                        }
                    }
                }
            }
        }
    );
}

function getTextColor() {
    const theme =
        document.documentElement.getAttribute("data-theme");

    return theme === "dark"
        ? "#f8fafc"
        : "#0f172a";
}

function getSurfaceColor() {
    const theme =
        document.documentElement.getAttribute("data-theme");

    return theme === "dark"
        ? "#1e293b"
        : "#ffffff";
}
