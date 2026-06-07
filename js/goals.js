const GOALS_KEY = "fincontrol_goals";
const FINANCIAL_GOALS_KEY = "fincontrol_financial_goals";

let goals = loadGoals();
let financialGoals = loadFinancialGoals();

export function getGoals() {
    return goals;
}

export function saveGoal(goal) {
    const existingGoal = goals.find(
        item => item.category === goal.category
    );

    if (existingGoal) {
        existingGoal.amount = goal.amount;
    } else {
        goals.push(goal);
    }

    saveGoals();
}

export function removeGoal(category) {
    goals = goals.filter(
        goal => goal.category !== category
    );

    saveGoals();
}

export function getFinancialGoals() {
    return financialGoals;
}

export function saveFinancialGoal(goal) {
    financialGoals.push(goal);

    saveFinancialGoals();
}

export function removeFinancialGoal(id) {
    financialGoals = financialGoals.filter(
        goal => goal.id !== id
    );

    saveFinancialGoals();
}

function loadGoals() {
    const data = localStorage.getItem(GOALS_KEY);

    return data ? JSON.parse(data) : [];
}

function loadFinancialGoals() {
    const data = localStorage.getItem(FINANCIAL_GOALS_KEY);

    return data ? JSON.parse(data) : [];
}

function saveGoals() {
    localStorage.setItem(
        GOALS_KEY,
        JSON.stringify(goals)
    );
}

function saveFinancialGoals() {
    localStorage.setItem(
        FINANCIAL_GOALS_KEY,
        JSON.stringify(financialGoals)
    );
}

export function updateFinancialGoal(updatedGoal) {
    financialGoals = financialGoals.map(goal =>
        goal.id === updatedGoal.id
            ? updatedGoal
            : goal
    );

    saveFinancialGoals();
}

export function addFinancialGoalContribution(id, amount) {
    financialGoals = financialGoals.map(goal => {
        if (goal.id === id) {
            return {
                ...goal,
                currentAmount: goal.currentAmount + amount
            };
        }

        return goal;
    });

    saveFinancialGoals();
}