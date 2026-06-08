import {
    saveTransactions,
    loadTransactions
} from "./storage.js";

let transactions = loadTransactions();

export function getTransactions() {
    return transactions;
}

export function addTransaction(transaction) {
    transactions.push(transaction);
    saveTransactions(transactions);
}

export function removeTransaction(id) {
    transactions = transactions.filter(
        transaction => transaction.id !== id
    );

    saveTransactions(transactions);
}

export function updateTransaction(updatedTransaction) {
    transactions = transactions.map(transaction =>
        transaction.id === updatedTransaction.id
            ? updatedTransaction
            : transaction
    );

    saveTransactions(transactions);
}

export function removeInstallmentGroup(groupId) {
    transactions = transactions.filter(
        transaction =>
            transaction.installmentGroupId !== groupId
    );

    saveTransactions(transactions);
}

export function togglePaid(id) {
    transactions = transactions.map(transaction => {
        if (transaction.id === id) {
            return {
                ...transaction,
                paid: !transaction.paid
            };
        }

        return transaction;
    });

    saveTransactions(transactions);
}

export function payCreditCardInvoice(cardId, month = "") {
    transactions = transactions.map(transaction => {
        const isSameCard =
            Number(transaction.creditCardId) === Number(cardId);

        const isCreditExpense =
            transaction.type === "despesa" &&
            transaction.paymentMethod === "credito";

        const isSameMonth =
            !month ||
            (
                transaction.date &&
                transaction.date.startsWith(month)
            );

        if (
            isCreditExpense &&
            isSameCard &&
            isSameMonth
        ) {
            return {
                ...transaction,
                paid: true
            };
        }

        return transaction;
    });

    saveTransactions(transactions);
}