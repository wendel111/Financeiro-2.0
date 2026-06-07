export function exportData() {
    const data = {
        transactions:
            JSON.parse(
                localStorage.getItem("fincontrol_transactions")
            ) || [],

        categoryGoals:
            JSON.parse(
                localStorage.getItem("fincontrol_goals")
            ) || [],

        financialGoals:
            JSON.parse(
                localStorage.getItem("fincontrol_financial_goals")
            ) || []
    };

    const file = new Blob(
        [JSON.stringify(data, null, 2)],
        {
            type: "application/json"
        }
    );

    const link =
        document.createElement("a");

    link.href =
        URL.createObjectURL(file);

    link.download =
        "fincontrol-backup.json";

    link.click();

    URL.revokeObjectURL(link.href);
}

export function importData(file, callback) {
    const reader =
        new FileReader();

    reader.onload = event => {
        const data =
            JSON.parse(event.target.result);

        localStorage.setItem(
            "fincontrol_transactions",
            JSON.stringify(data.transactions || [])
        );

        localStorage.setItem(
            "fincontrol_goals",
            JSON.stringify(data.categoryGoals || data.goals || [])
        );

        localStorage.setItem(
            "fincontrol_financial_goals",
            JSON.stringify(data.financialGoals || [])
        );

        callback();
    };

    reader.readAsText(file);
}
