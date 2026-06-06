import {
    addTransaction,
    updateTransaction
} from "./transactions.js";

import {
    renderTransactions,
    setEditTransaction,
    setFilter,
    setMonthFilter,
    setSearchFilter,
    setSort
} from "./ui.js";

import {
    saveGoal
} from "./goals.js";

import {
    initializeTheme,
    toggleTheme
} from "./theme.js";

import {
    exportData,
    importData
} from "./backup.js";

let editingId = null;

const categories = {
    receita: [
        "Salário",
        "Freelance",
        "Investimentos",
        "Outros"
    ],
    despesa: [
        "Alimentação",
        "Transporte",
        "Saúde",
        "Lazer",
        "Compras",
        "Educação",
        "Contas",
        "Outros"
    ]
};

const form = document.getElementById("transaction-form");
const typeSelect = document.getElementById("type");
const categorySelect = document.getElementById("category");
const submitButton = document.getElementById("submit-button");
const cancelButton = document.getElementById("cancel-button");
const monthFilter = document.getElementById("month-filter");
const goalForm = document.getElementById("goal-form");
const filterButtons = document.querySelectorAll(".filter-btn");
const exportButton =
    document.getElementById("export-button");
const importButton =
    document.getElementById("import-button");
const importFile =
    document.getElementById("import-file");
const searchInput =
    document.getElementById("search-input");
searchInput.addEventListener("input", event => {
    setSearchFilter(event.target.value);
});
const sortSelect =
    document.getElementById("sort-select");

sortSelect.addEventListener("change", event => {
    setSort(event.target.value);
});
const clearDataButton =
    document.getElementById("clear-data-button");
const isInstallmentInput =
    document.getElementById("is-installment");
const installmentCountInput =
    document.getElementById("installment-count");
const installmentGroupId = Date.now();




isInstallmentInput.addEventListener("change", () => {
    installmentCountInput.style.display =
        isInstallmentInput.checked
            ? "block"
            : "none";

    if (!isInstallmentInput.checked) {
        installmentCountInput.value = "";
    }
});






clearDataButton.addEventListener("click", () => {
    const confirmClear = confirm(
        "Tem certeza que deseja apagar todas as transações e metas?"
    );

    if (!confirmClear) {
        return;
    }

    localStorage.removeItem("fincontrol_transactions");
    localStorage.removeItem("fincontrol_goals");

    location.reload();
});

typeSelect.addEventListener("change", updateCategories);
form.addEventListener("submit", handleSubmit);
cancelButton.addEventListener("click", cancelEditing);
goalForm.addEventListener("submit", handleGoalSubmit);

monthFilter.addEventListener("change", event => {
    setMonthFilter(event.target.value);
});

filterButtons.forEach(button => {
    button.addEventListener("click", () => {
        filterButtons.forEach(btn =>
            btn.classList.remove("active")
        );

        button.classList.add("active");

        setFilter(button.dataset.filter);
    });
});

setEditTransaction(startEditing);
updateCategories();
renderTransactions();
initializeTheme();

const themeButton =
    document.getElementById(
        "theme-toggle"
    );

themeButton.addEventListener(
    "click",
    toggleTheme
);

function handleSubmit(event) {
    event.preventDefault();

    const type = typeSelect.value;
    const category = categorySelect.value;
    const description =
        document.getElementById("description").value;

    const amount =
        Number(document.getElementById("amount").value);

    const date =
        document.getElementById("date").value;

    const isInstallment =
        isInstallmentInput.checked;

    const installmentCount =
        Number(installmentCountInput.value);

    if (editingId) {
        const transaction = {
            id: editingId,
            type,
            category,
            description,
            amount,
            date,
            installment: false,
            installmentNumber: null,
            installmentTotal: null,
            paid: type === "receita"
        };

        updateTransaction(transaction);

        editingId = null;
        submitButton.textContent = "Adicionar";
        cancelButton.style.display = "none";
    } else {
        if (isInstallment) {
            createInstallments({
                type,
                category,
                description,
                amount,
                date,
                installmentCount
            });
        } else {
            addTransaction({
                id: Date.now(),
                type,
                category,
                description,
                amount,
                date,
                installment: false,
                installmentNumber: null,
                installmentTotal: null
            });
        }
    }

    renderTransactions();
    form.reset();
    updateCategories();

    installmentCountInput.style.display = "none";
}


function createInstallments({
    type,
    category,
    description,
    amount,
    date,
    installmentCount
}) {
    if (!installmentCount || installmentCount < 2) {
        alert("Informe uma quantidade válida de parcelas.");
        return;
    }

    const installmentAmount =
        amount / installmentCount;

    const baseDate = new Date(date);

    for (let i = 1; i <= installmentCount; i++) {
        const installmentDate =
            new Date(baseDate);

        installmentDate.setMonth(
            baseDate.getMonth() + (i - 1)
        );

        addTransaction({
            id: Date.now() + i,
            type,
            category,
            description: `${description} (${i}/${installmentCount})`,
            amount: Number(installmentAmount.toFixed(2)),
            date: formatDateForInput(installmentDate),
            installment: true,
            installmentNumber: i,
            installmentTotal: installmentCount,
            installmentGroupId,
            paid: false,
            paid: type === "receita"
            
        });
        
    }
}


function formatDateForInput(date) {
    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function startEditing(transaction) {
    editingId = transaction.id;

    typeSelect.value = transaction.type;

    updateCategories();

    categorySelect.value = transaction.category;

    document.getElementById("description").value =
        transaction.description;

    document.getElementById("amount").value =
        transaction.amount;

    document.getElementById("date").value =
        transaction.date;

    submitButton.textContent = "Salvar";
    cancelButton.style.display = "inline-block";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

function cancelEditing() {
    editingId = null;

    form.reset();
    updateCategories();

    submitButton.textContent = "Adicionar";
    cancelButton.style.display = "none";
}

function updateCategories() {
    const type = typeSelect.value;

    categorySelect.innerHTML = `
        <option value="">
            Selecione uma categoria
        </option>
    `;

    if (!type || !categories[type]) {
        return;
    }

    categories[type].forEach(category => {
        const option = document.createElement("option");

        option.value = category;
        option.textContent = category;

        categorySelect.appendChild(option);
    });
}

function handleGoalSubmit(event) {
    event.preventDefault();

    const category =
        document.getElementById("goal-category").value;

    const amount =
        Number(document.getElementById("goal-amount").value);

    saveGoal({
        category,
        amount
    });

    renderTransactions();
    goalForm.reset();
}

exportButton.addEventListener(
    "click",
    exportData
);

importButton.addEventListener(
    "click",
    () => {
        importFile.click();
    }
);

importFile.addEventListener(
    "change",
    event => {
        const file = event.target.files[0];

        if (!file) {
            return;
        }

        importData(file, () => {
            location.reload();
        });
    }
);