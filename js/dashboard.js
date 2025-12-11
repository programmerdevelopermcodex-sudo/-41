let dashboardCharts = {};

window.addEventListener("load", async () => {
    if (currentUser) {
        initializeDashboard();
    }
});

async function initializeDashboard() {
    try {
        const userDoc = await db.collection("users").doc(currentUser.uid).get();
        const userData = userDoc.data() || {};
        
        document.getElementById("userGreeting").textContent = `مرحباً بك، ${currentUser.displayName || userData.name || "المستخدم"}`;
        
        await loadDashboardData();
    } catch (error) {
        console.error("Error initializing dashboard:", error);
    }
}

async function loadDashboardData() {
    try {
        const snapshot = await db.collection("transactions")
            .where("userId", "==", currentUser.uid)
            .get();
        
        const transactions = [];
        snapshot.forEach(doc => {
            transactions.push({ id: doc.id, ...doc.data() });
        });
        
        calculateAndDisplaySummary(transactions);
        displayRecentTransactions(transactions);
        updateCharts(transactions);
    } catch (error) {
        console.error("Error loading dashboard data:", error);
    }
}

function calculateAndDisplaySummary(transactions) {
    let totalIncome = 0;
    let totalExpenses = 0;
    
    transactions.forEach(transaction => {
        const amount = parseFloat(transaction.amount) || 0;
        
        if (transaction.type === "income") {
            totalIncome += amount;
        } else if (transaction.type === "expense") {
            totalExpenses += amount;
        }
    });
    
    const netProfit = totalIncome - totalExpenses;
    
    document.getElementById("totalIncome").textContent = formatCurrency(totalIncome);
    document.getElementById("totalExpenses").textContent = formatCurrency(totalExpenses);
    document.getElementById("totalBalance").textContent = formatCurrency(totalIncome);
    document.getElementById("netProfit").textContent = formatCurrency(netProfit);
}

function displayRecentTransactions(transactions) {
    const recentList = document.getElementById("recentTransactionsList");
    recentList.innerHTML = "";
    
    const recentTransactions = transactions
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 5);
    
    if (recentTransactions.length === 0) {
        recentList.innerHTML = '<p class="empty-state">لا توجد معاملات بعد</p>';
        return;
    }
    
    recentTransactions.forEach(transaction => {
        const date = new Date(transaction.date);
        const formattedDate = date.toLocaleDateString("ar-SA");
        
        const item = document.createElement("div");
        item.className = `transaction-item ${transaction.type}`;
        item.innerHTML = `
            <div class="transaction-info">
                <h4>${transaction.category}</h4>
                <p>${formattedDate}</p>
            </div>
            <div class="transaction-amount ${transaction.type}">
                ${transaction.type === "expense" ? "-" : "+"}${formatCurrency(transaction.amount)}
            </div>
        `;
        
        recentList.appendChild(item);
    });
}

function updateCharts(transactions) {
    updateExpenseCategoryChart(transactions);
    updateMonthlyChart(transactions);
}

function updateExpenseCategoryChart(transactions) {
    const expenses = transactions.filter(t => t.type === "expense");
    
    const categoryTotals = {};
    expenses.forEach(transaction => {
        const category = transaction.category;
        categoryTotals[category] = (categoryTotals[category] || 0) + parseFloat(transaction.amount);
    });
    
    const ctx = document.getElementById("expenseCategoryChart").getContext("2d");
    
    if (dashboardCharts.expenseCategory) {
        dashboardCharts.expenseCategory.destroy();
    }
    
    dashboardCharts.expenseCategory = new Chart(ctx, {
        type: "doughnut",
        data: {
            labels: Object.keys(categoryTotals),
            datasets: [{
                data: Object.values(categoryTotals),
                backgroundColor: [
                    "#6366f1",
                    "#8b5cf6",
                    "#ec4899",
                    "#f43f5e",
                    "#f97316",
                    "#eab308",
                    "#84cc16",
                    "#22c55e",
                    "#10b981",
                    "#14b8a6",
                    "#06b6d4",
                    "#0ea5e9"
                ],
                borderColor: document.body.classList.contains("dark-mode") ? "#1e293b" : "#ffffff",
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b",
                        font: {
                            family: "'Tajawal', sans-serif",
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

function updateMonthlyChart(transactions) {
    const monthlyData = {};
    const currentYear = new Date().getFullYear();
    
    for (let month = 0; month < 12; month++) {
        const monthKey = `${currentYear}-${String(month + 1).padStart(2, "0")}`;
        monthlyData[monthKey] = { income: 0, expense: 0 };
    }
    
    transactions.forEach(transaction => {
        const date = new Date(transaction.date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        
        if (monthlyData[monthKey]) {
            const amount = parseFloat(transaction.amount);
            if (transaction.type === "income") {
                monthlyData[monthKey].income += amount;
            } else if (transaction.type === "expense") {
                monthlyData[monthKey].expense += amount;
            }
        }
    });
    
    const monthLabels = Object.keys(monthlyData).map(key => {
        const [year, month] = key.split("-");
        const monthNames = ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو",
                          "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"];
        return monthNames[parseInt(month) - 1];
    });
    
    const incomeData = Object.values(monthlyData).map(d => d.income);
    const expenseData = Object.values(monthlyData).map(d => d.expense);
    
    const ctx = document.getElementById("monthlyChart").getContext("2d");
    
    if (dashboardCharts.monthly) {
        dashboardCharts.monthly.destroy();
    }
    
    dashboardCharts.monthly = new Chart(ctx, {
        type: "bar",
        data: {
            labels: monthLabels,
            datasets: [
                {
                    label: "الدخل",
                    data: incomeData,
                    backgroundColor: "#10b981",
                    borderRadius: 6
                },
                {
                    label: "المصروفات",
                    data: expenseData,
                    backgroundColor: "#ef4444",
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            indexAxis: "x",
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b"
                    },
                    grid: {
                        color: document.body.classList.contains("dark-mode") ? "#334155" : "#e2e8f0"
                    }
                },
                x: {
                    ticks: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b"
                    },
                    grid: {
                        color: document.body.classList.contains("dark-mode") ? "#334155" : "#e2e8f0"
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b",
                        font: {
                            family: "'Tajawal', sans-serif",
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

setInterval(loadDashboardData, 30000);
