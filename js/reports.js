let reportCharts = {};
let currentReportData = {};

window.addEventListener("load", async () => {
    if (currentUser) {
        initializeReportsPage();
    }
});

async function initializeReportsPage() {
    try {
        setDefaultMonth();
        document.getElementById("reportType").value = "monthly";
        document.getElementById("dateRangeGroup").style.display = "none";
        await generateReport();
    } catch (error) {
        console.error("Error initializing reports:", error);
    }
}

function setDefaultMonth() {
    const today = new Date();
    const monthYear = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    document.getElementById("reportMonth").value = monthYear;
    
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 11, 1);
    document.getElementById("startDate").value = lastMonth.toISOString().split("T")[0];
    document.getElementById("endDate").value = today.toISOString().split("T")[0];
}

function handleReportTypeChange() {
    const reportType = document.getElementById("reportType").value;
    const monthYearGroup = document.getElementById("monthYearGroup");
    const dateRangeGroup = document.getElementById("dateRangeGroup");
    
    if (reportType === "custom") {
        monthYearGroup.style.display = "none";
        dateRangeGroup.style.display = "flex";
    } else {
        monthYearGroup.style.display = "block";
        dateRangeGroup.style.display = "none";
    }
}

document.getElementById("reportType").addEventListener("change", handleReportTypeChange);

async function generateReport() {
    try {
        const snapshot = await db.collection("transactions")
            .where("userId", "==", currentUser.uid)
            .get();
        
        const transactions = [];
        snapshot.forEach(doc => {
            transactions.push({ id: doc.id, ...doc.data() });
        });
        
        const reportType = document.getElementById("reportType").value;
        let filteredTransactions = [];
        let periodLabel = "";
        
        if (reportType === "monthly") {
            const monthValue = document.getElementById("reportMonth").value;
            const [year, month] = monthValue.split("-");
            periodLabel = `الشهر: ${new Date(year, month - 1).toLocaleDateString("ar-SA", { year: "numeric", month: "long" })}`;
            
            filteredTransactions = transactions.filter(t => {
                const date = new Date(t.date);
                return date.getFullYear() === parseInt(year) && date.getMonth() === parseInt(month) - 1;
            });
        } else if (reportType === "yearly") {
            const monthValue = document.getElementById("reportMonth").value;
            const year = monthValue.split("-")[0];
            periodLabel = `السنة: ${year}`;
            
            filteredTransactions = transactions.filter(t => {
                return new Date(t.date).getFullYear() === parseInt(year);
            });
        } else if (reportType === "custom") {
            const startDate = new Date(document.getElementById("startDate").value);
            const endDate = new Date(document.getElementById("endDate").value);
            periodLabel = `من ${startDate.toLocaleDateString("ar-SA")} إلى ${endDate.toLocaleDateString("ar-SA")}`;
            
            filteredTransactions = transactions.filter(t => {
                const date = new Date(t.date);
                return date >= startDate && date <= endDate;
            });
        }
        
        calculateReportData(filteredTransactions);
        displayReportSummary(filteredTransactions, periodLabel);
        updateReportCharts(filteredTransactions);
        displayDetailedBreakdown(filteredTransactions);
    } catch (error) {
        console.error("Error generating report:", error);
    }
}

function calculateReportData(transactions) {
    let totalIncome = 0;
    let totalExpenses = 0;
    const incomeByCategory = {};
    const expenseByCategory = {};
    
    transactions.forEach(transaction => {
        const amount = parseFloat(transaction.amount) || 0;
        
        if (transaction.type === "income") {
            totalIncome += amount;
            incomeByCategory[transaction.category] = (incomeByCategory[transaction.category] || 0) + amount;
        } else if (transaction.type === "expense") {
            totalExpenses += amount;
            expenseByCategory[transaction.category] = (expenseByCategory[transaction.category] || 0) + amount;
        }
    });
    
    const netProfit = totalIncome - totalExpenses;
    const savingsRate = totalIncome > 0 ? ((netProfit / totalIncome) * 100).toFixed(2) : 0;
    
    currentReportData = {
        totalIncome,
        totalExpenses,
        netProfit,
        savingsRate,
        incomeByCategory,
        expenseByCategory,
        transactions
    };
}

function displayReportSummary(transactions, periodLabel) {
    document.getElementById("reportPeriod").textContent = periodLabel;
    document.getElementById("reportTotalIncome").textContent = formatCurrency(currentReportData.totalIncome);
    document.getElementById("reportTotalExpenses").textContent = formatCurrency(currentReportData.totalExpenses);
    document.getElementById("reportNetProfit").textContent = formatCurrency(currentReportData.netProfit);
    document.getElementById("reportSavingsRate").textContent = `${currentReportData.savingsRate}%`;
}

function updateReportCharts(transactions) {
    updateReportExpenseChart();
    updateReportIncomeChart();
}

function updateReportExpenseChart() {
    const ctx = document.getElementById("reportExpenseChart").getContext("2d");
    
    if (reportCharts.expense) {
        reportCharts.expense.destroy();
    }
    
    reportCharts.expense = new Chart(ctx, {
        type: "pie",
        data: {
            labels: Object.keys(currentReportData.expenseByCategory),
            datasets: [{
                data: Object.values(currentReportData.expenseByCategory),
                backgroundColor: [
                    "#6366f1", "#8b5cf6", "#ec4899", "#f43f5e",
                    "#f97316", "#eab308", "#84cc16", "#22c55e",
                    "#10b981", "#14b8a6", "#06b6d4", "#0ea5e9"
                ],
                borderColor: document.body.classList.contains("dark-mode") ? "#1e293b" : "#ffffff",
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            plugins: {
                legend: {
                    position: "bottom",
                    labels: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b",
                        font: { family: "'Tajawal', sans-serif" }
                    }
                }
            }
        }
    });
}

function updateReportIncomeChart() {
    const ctx = document.getElementById("reportIncomeChart").getContext("2d");
    
    if (reportCharts.income) {
        reportCharts.income.destroy();
    }
    
    reportCharts.income = new Chart(ctx, {
        type: "bar",
        data: {
            labels: Object.keys(currentReportData.incomeByCategory),
            datasets: [{
                label: "الدخل",
                data: Object.values(currentReportData.incomeByCategory),
                backgroundColor: "#10b981",
                borderRadius: 6
            }]
        },
        options: {
            responsive: true,
            indexAxis: "y",
            scales: {
                x: {
                    beginAtZero: true,
                    ticks: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b"
                    },
                    grid: {
                        color: document.body.classList.contains("dark-mode") ? "#334155" : "#e2e8f0"
                    }
                },
                y: {
                    ticks: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b"
                    }
                }
            },
            plugins: {
                legend: {
                    labels: {
                        color: document.body.classList.contains("dark-mode") ? "#f1f5f9" : "#1e293b",
                        font: { family: "'Tajawal', sans-serif" }
                    }
                }
            }
        }
    });
}

function displayDetailedBreakdown(transactions) {
    displayCategoryBreakdown("incomeBreakdown", currentReportData.incomeByCategory);
    displayCategoryBreakdown("expenseBreakdown", currentReportData.expenseByCategory);
}

function displayCategoryBreakdown(elementId, categoryData) {
    const tbody = document.getElementById(elementId);
    
    if (Object.keys(categoryData).length === 0) {
        tbody.innerHTML = '<tr><td colspan="3" class="empty-state">لا توجد بيانات</td></tr>';
        return;
    }
    
    const total = Object.values(categoryData).reduce((sum, val) => sum + val, 0);
    
    tbody.innerHTML = Object.entries(categoryData)
        .sort((a, b) => b[1] - a[1])
        .map(([category, amount]) => {
            const percentage = ((amount / total) * 100).toFixed(2);
            return `
                <tr>
                    <td>${category}</td>
                    <td>${formatCurrency(amount)}</td>
                    <td class="percentage">${percentage}%</td>
                </tr>
            `;
        }).join("");
}

async function exportToPDF() {
    const element = document.getElementById("reportContent");
    const canvas = await html2canvas(element);
    const imgData = canvas.toDataURL("image/png");
    
    const pdf = new jsPDF("p", "mm", "a4");
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;
    
    pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
    pdf.save(`تقرير_مالي_${new Date().toLocaleDateString("ar-SA")}.pdf`);
}

async function exportToExcel() {
    const workbook = XLSX.utils.book_new();
    
    const incomeData = currentReportData.transactions.filter(t => t.type === "income");
    const expenseData = currentReportData.transactions.filter(t => t.type === "expense");
    
    const incomeSheet = XLSX.utils.json_to_sheet(
        incomeData.map(t => ({
            "التاريخ": new Date(t.date).toLocaleDateString("ar-SA"),
            "الفئة": t.category,
            "المبلغ": t.amount,
            "الملاحظات": t.notes || ""
        }))
    );
    
    const expenseSheet = XLSX.utils.json_to_sheet(
        expenseData.map(t => ({
            "التاريخ": new Date(t.date).toLocaleDateString("ar-SA"),
            "الفئة": t.category,
            "المبلغ": t.amount,
            "الملاحظات": t.notes || ""
        }))
    );
    
    const summarySheet = XLSX.utils.json_to_sheet([
        { "البند": "إجمالي الدخل", "المبلغ": currentReportData.totalIncome },
        { "البند": "إجمالي المصروفات", "المبلغ": currentReportData.totalExpenses },
        { "البند": "الربح الصافي", "المبلغ": currentReportData.netProfit },
        { "البند": "نسبة الادخار", "المبلغ": `${currentReportData.savingsRate}%` }
    ]);
    
    XLSX.utils.book_append_sheet(workbook, summarySheet, "الملخص");
    XLSX.utils.book_append_sheet(workbook, incomeSheet, "الدخل");
    XLSX.utils.book_append_sheet(workbook, expenseSheet, "المصروفات");
    
    XLSX.writeFile(workbook, `تقرير_مالي_${new Date().toLocaleDateString("ar-SA")}.xlsx`);
}
