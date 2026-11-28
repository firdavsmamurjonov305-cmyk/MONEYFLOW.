
// MONEY FLOW - Finance Manager

let transactions = JSON.parse(
    localStorage.getItem("transactions")
) || [];

let debts = JSON.parse(
    localStorage.getItem("debts")
) || [];

const savedOpeningBalance = Number(localStorage.getItem("openingBalance"));
let openingBalance = Number.isSafeInteger(savedOpeningBalance) &&
    savedOpeningBalance >= 0
    ? savedOpeningBalance
    : 0;

// Форматирование сумм
function formatMoney(amount) {
    return new Intl.NumberFormat("ru-RU").format(amount) + " сум";
}

// Сохранение данных
function saveData() {
    localStorage.setItem("transactions", JSON.stringify(transactions));
    localStorage.setItem("debts", JSON.stringify(debts));
    localStorage.setItem("openingBalance", String(openingBalance));
}

// Расчёт финансов
function updateDashboard() {
    const totalIncome = transactions
        .filter(t => t.type === "income")
        .reduce((sum, t) => sum + t.amount, 0);

    const totalExpense = transactions
        .filter(t => t.type === "expense")
        .reduce((sum, t) => sum + t.amount, 0);

    const totalOwed = debts
        .reduce((sum, d) => sum + d.amount, 0);

    const balance = openingBalance + totalIncome - totalExpense;

    document.getElementById("balance").textContent =
        formatMoney(balance);

    document.getElementById("income").textContent =
        formatMoney(totalIncome);

    document.getElementById("expense").textContent =
        formatMoney(totalExpense);

    document.getElementById("owed").textContent =
        formatMoney(totalOwed);

    renderHistory();
    renderDebts();
    updateChart(totalIncome, totalExpense);
}

// Начальный баланс, который уже был у пользователя до добавления операций
document.getElementById("openingBalance").value = String(openingBalance);
document.getElementById("openingBalanceForm")
.addEventListener("submit", function(e) {
    e.preventDefault();

    const amount = Number(document.getElementById("openingBalance").value);
    if (!Number.isSafeInteger(amount) || amount < 0) {
        alert("Укажи корректный начальный баланс.");
        return;
    }

    openingBalance = amount;
    saveData();
    updateDashboard();
});

// Добавление доходов и расходов
document.getElementById("transactionForm")
.addEventListener("submit", function(e) {
    e.preventDefault();

    const type = document.getElementById("type").value;
    const name = document.getElementById("name").value.trim();
    const amount = Number(document.getElementById("amount").value);
    const category = document.getElementById("category").value;

    if (!name || !Number.isSafeInteger(amount) || amount <= 0) {
        alert("Проверь название и сумму операции!");
        return;
    }

    const transaction = {
        id: Date.now() + Math.random(),
        type,
        name,
        amount,
        category,
        date: new Date().toLocaleDateString("ru-RU")
    };

    transactions.unshift(transaction);

    saveData();
    updateDashboard();

    this.reset();

    alert("Операция успешно добавлена!");
});

// История операций
function renderHistory() {
    const history = document.getElementById("history");

    if (transactions.length === 0) {
        history.innerHTML =
            '<p class="empty">Пока нет операций. Добавь первую!</p>';
        return;
    }

    history.innerHTML = transactions.map(t => `
        <div class="history-item">
            <div>
                <strong>${escapeHTML(t.name)}</strong>
                <small>${escapeHTML(t.category)} · ${t.date}</small>
            </div>

            <div class="debt-actions">
                <span class="${t.type === "income" ? "positive" : "negative"}">
                    ${t.type === "income" ? "+" : "−"}${formatMoney(t.amount)}
                </span>

                <button class="delete-btn"
                    onclick="deleteTransaction('${t.id}')">
                    Удалить
                </button>
            </div>
        </div>
    `).join("");
}

// Защита текста от HTML-вставок
function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

// Удаление операции
function deleteTransaction(id) {
    if (!confirm("Удалить эту операцию?")) return;

    transactions = transactions.filter(
        t => String(t.id) !== String(id)
    );

    saveData();
    updateDashboard();
}

// Добавление долга
document.getElementById("debtForm")
.addEventListener("submit", function(e) {
    e.preventDefault();

    const person = document.getElementById("debtPerson")
        .value.trim();

    const amount = Number(
        document.getElementById("debtAmount").value
    );

    if (!person || !Number.isSafeInteger(amount) || amount <= 0) {
        alert("Проверь имя и сумму долга!");
        return;
    }

    debts.push({
        id: Date.now() + Math.random(),
        person,
        amount
    });

    saveData();
    updateDashboard();

    this.reset();

    alert("Долг добавлен!");
});

// Список долгов
function renderDebts() {
    const list = document.getElementById("debtList");

    if (debts.length === 0) {
        list.innerHTML =
            '<p class="empty">Пока никто тебе не должен.</p>';
        return;
    }

    list.innerHTML = debts.map(d => `
        <div class="debt-item">
            <div>
                <strong>${escapeHTML(d.person)}</strong>
                <small>Должен тебе</small>
                <span class="positive">${formatMoney(d.amount)}</span>
            </div>

            <div class="debt-actions">
                <button onclick="repayDebt('${d.id}')">
                    Вернул
                </button>

                <button class="delete-btn"
                    onclick="deleteDebt('${d.id}')">
                    Удалить
                </button>
            </div>
        </div>
    `).join("");
}

// Друг вернул долг
function repayDebt(id) {
    const debt = debts.find(
        d => String(d.id) === String(id)
    );

    if (!debt) return;

    if (!confirm(
        debt.person + " вернул " +
        formatMoney(debt.amount) + "?"
    )) return;

    // Возвращённые деньги становятся доходом
    transactions.unshift({
        id: Date.now() + Math.random(),
        type: "income",
        name: "Возврат долга: " + debt.person,
        amount: debt.amount,
        category: "Возврат долга",
        date: new Date().toLocaleDateString("ru-RU")
    });

    debts = debts.filter(
        d => String(d.id) !== String(id)
    );

    saveData();
    updateDashboard();
}

// Удаление долга без зачисления денег
function deleteDebt(id) {
    if (!confirm("Удалить запись о долге?")) return;

    debts = debts.filter(
        d => String(d.id) !== String(id)
    );

    saveData();
    updateDashboard();
}

// Диаграмма финансов
let financeChart = null;

function updateChart(income, expense) {
    const ctx = document
        .getElementById("financeChart")
        .getContext("2d");
    const hasTransactions = income > 0 || expense > 0;
    const chartData = hasTransactions ? [income, expense] : [1];
    const chartLabels = hasTransactions
        ? ["Доходы", "Расходы"]
        : ["Операций пока нет"];
    const centerTextPlugin = {
        id: "financeChartCenterText",
        afterDraw(chart) {
            const { ctx, chartArea } = chart;
            if (!chartArea) return;

            const centerX = (chartArea.left + chartArea.right) / 2;
            const centerY = (chartArea.top + chartArea.bottom) / 2;
            ctx.save();
            ctx.textAlign = "center";
            ctx.textBaseline = "middle";

            if (hasTransactions) {
                ctx.fillStyle = "#84958a";
                ctx.font = "600 10px Inter, sans-serif";
                ctx.fillText("ОБОРОТ", centerX, centerY - 12);
                ctx.fillStyle = "#f1f5f2";
                ctx.font = "700 15px Inter, sans-serif";
                ctx.fillText(formatMoney(income + expense), centerX, centerY + 10);
            } else {
                ctx.fillStyle = "#aab7ae";
                ctx.font = "600 12px Inter, sans-serif";
                ctx.fillText("Нет операций", centerX, centerY - 6);
                ctx.fillStyle = "#718077";
                ctx.font = "10px Inter, sans-serif";
                ctx.fillText("Добавь доход или расход", centerX, centerY + 14);
            }

            ctx.restore();
        }
    };

    if (financeChart) {
        financeChart.destroy();
    }

    financeChart = new Chart(ctx, {
        type: "doughnut",

        data: {
            labels: chartLabels,

            datasets: [{
                data: chartData,

                backgroundColor: hasTransactions ? [
                    "#32d583",
                    "#ff7169"
                ] : ["#26352c"],

                borderColor: "#111914",
                borderWidth: 5,
                hoverOffset: 8
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    position: "bottom",

                    labels: {
                        color: "#aab7ae",
                        padding: 20,
                        usePointStyle: true
                    }
                }
            },

            cutout: "72%"
        },

        plugins: [centerTextPlugin]
    });
}

// Запуск приложения
updateDashboard();
