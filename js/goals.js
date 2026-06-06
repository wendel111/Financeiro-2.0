const GOALS_KEY = "fincontrol_goals";

let goals = loadGoals();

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

    localStorage.setItem(
        GOALS_KEY,
        JSON.stringify(goals)
    );
}

export function removeGoal(category) {
    goals = goals.filter(
        goal => goal.category !== category
    );

    localStorage.setItem(
        GOALS_KEY,
        JSON.stringify(goals)
    );
}

function loadGoals() {
    const data = localStorage.getItem(GOALS_KEY);

    return data ? JSON.parse(data) : [];
}