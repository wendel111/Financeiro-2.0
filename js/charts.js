

import {
    getTransactions
} from "./transactions.js";

let financialChart = null;
let categoryChart = null;
let monthlyEvolutionChart = null;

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
export function renderMonthlyEvolutionChart() {
    const canvas =
        document.getElementById(
            "monthly-evolution-chart"
        );

    if (!canvas) {
        return;
    }

    const transactions =
        getTransactions();

    const monthlyData = {};

    transactions.forEach(transaction => {
        if (!transaction.date) {
            return;
        }

        const month =
            transaction.date.slice(0, 7);

        if (!monthlyData[month]) {
            monthlyData[month] = {
                income: 0,
                expense: 0
            };
        }

        if (transaction.type === "receita") {
            monthlyData[month].income +=
                transaction.amount;
        }

        if (transaction.type === "despesa") {
            monthlyData[month].expense +=
                transaction.amount;
        }
    });

    const labels =
        Object.keys(monthlyData)
            .sort();

    const incomeData =
        labels.map(month =>
            monthlyData[month].income
        );

    const expenseData =
        labels.map(month =>
            monthlyData[month].expense
        );

    if (monthlyEvolutionChart) {
        monthlyEvolutionChart.destroy();
    }

    monthlyEvolutionChart =
        new Chart(
            canvas,
            {
                type: "line",

                data: {
                    labels,

                    datasets: [
                        {
                            label: "Receitas",
                            data: incomeData,
                            tension: 0.35
                        },
                        {
                            label: "Despesas",
                            data: expenseData,
                            tension: 0.35
                        }
                    ]
                },

                options: {
                    responsive: true,

                    plugins: {
                        legend: {
                            position: "bottom"
                        }
                    },

                    scales: {
                        y: {
                            beginAtZero: true
                        }
                    }
                }
            }
        );
}
