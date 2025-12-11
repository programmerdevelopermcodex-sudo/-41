let allTransactions = [];
let filteredTransactions = [];

window.addEventListener("load", async () => {
    if (currentUser) {
        initializeTransactionsPage();
    }
});

async function initializeTransactionsPage() {
    try {
        setDefaultDate();
        updateCategories();
        populateMonthFilter();
        await loadTransactions();
    } catch (error) {
        console.error("Error initializing transactions page:", error);
    }
}

function setDefaultDate() {
    const today = new Date().toISOString().split("T")[0];
    document.getElementById("transactionDate").value = today;
}

function updateCategories() {
    const type = document.getElementById("transactionType").value;
    const categorySelect = document.getElementById("transactionCategory");
    
    categorySelect.innerHTML = '<option value="">-- اختر الفئة --</option>';
    
    if (type && TRANSACTION_CATEGORIES[type]) {
        TRANSACTION_CATEGORIES[type].forEach(category => {
            const option = document.createElement("option");
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        });
    }
}

function updateEditCategories() {
    const type = document.getElementById("editTransactionType").value;
    const categorySelect = document.getElementById("editTransactionCategory");
    
    categorySelect.innerHTML = '<option value="">-- اختر الفئة --</option>';
    
    if (type && TRANSACTION_CATEGORIES[type]) {
        TRANSACTION_CATEGORIES[type].forEach(category => {
            const option = document.createElement("option");
            option.value = category;
            option.textContent = category;
            categorySelect.appendChild(option);
        });
    }
}

async function populateMonthFilter() {
    const monthSelect = document.getElementById("filterMonth");
    const today = new Date();
    
    monthSelect.innerHTML = '<option value="">جميع الأشهر</option>';
    
    for (let i = 0; i < 12; i++) {
        const date = new Date(today.getFullYear(), today.getMonth() - i, 1);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
        const monthName = date.toLocaleDateString("ar-SA", { year: "numeric", month: "long" });
        
        const option = document.createElement("option");
        option.value = monthKey;
        option.textContent = monthName;
        monthSelect.appendChild(option);
    }
}

async function addTransaction(event) {
    event.preventDefault();
    
    const type = document.getElementById("transactionType").value;
    const category = document.getElementById("transactionCategory").value;
    const amount = document.getElementById("transactionAmount").value;
    const date = document.getElementById("transactionDate").value;
    const notes = document.getElementById("transactionNotes").value;
    
    if (!type || !category || !amount || !date) {
        alert("الرجاء ملء جميع الحقول المطلوبة");
        return;
    }
    
    try {
        await db.collection("transactions").add({
            userId: currentUser.uid,
            type: type,
            category: category,
            amount: parseFloat(amount),
            date: new Date(date),
            notes: notes,
            createdAt: new Date()
        });
        
        document.querySelector(".transaction-form").reset();
        setDefaultDate();
        await loadTransactions();
        showSuccess("تمت إضافة المعاملة بنجاح", "successMessage");
    } catch (error) {
        console.error("Error adding transaction:", error);
        alert("حدث خطأ أثناء إضافة المعاملة");
    }
}

async function loadTransactions() {
    try {
        const snapshot = await db.collection("transactions")
            .where("userId", "==", currentUser.uid)
            .orderBy("date", "desc")
            .get();
        
        allTransactions = [];
        snapshot.forEach(doc => {
            allTransactions.push({ id: doc.id, ...doc.data() });
        });
        
        filteredTransactions = allTransactions;
        displayTransactions();
    } catch (error) {
        console.error("Error loading transactions:", error);
    }
}

function filterTransactions() {
    const searchTerm = document.getElementById("searchInput").value.toLowerCase();
    const typeFilter = document.getElementById("filterType").value;
    const monthFilter = document.getElementById("filterMonth").value;
    
    filteredTransactions = allTransactions.filter(transaction => {
        const matchesSearch = 
            transaction.category.toLowerCase().includes(searchTerm) ||
            transaction.notes.toLowerCase().includes(searchTerm);
        
        const matchesType = !typeFilter || transaction.type === typeFilter;
        
        let matchesMonth = true;
        if (monthFilter) {
            const transactionDate = new Date(transaction.date);
            const transactionMonth = `${transactionDate.getFullYear()}-${String(transactionDate.getMonth() + 1).padStart(2, "0")}`;
            matchesMonth = transactionMonth === monthFilter;
        }
        
        return matchesSearch && matchesType && matchesMonth;
    });
    
    displayTransactions();
}

function displayTransactions() {
    const tbody = document.getElementById("transactionsTableBody");
    
    if (filteredTransactions.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" class="empty-state">لا توجد معاملات</td></tr>';
        return;
    }
    
    tbody.innerHTML = filteredTransactions.map(transaction => {
        const date = new Date(transaction.date);
        const formattedDate = date.toLocaleDateString("ar-SA");
        
        return `
            <tr>
                <td>${formattedDate}</td>
                <td>${TRANSACTION_TYPES[transaction.type] || transaction.type}</td>
                <td>${transaction.category}</td>
                <td>${formatCurrency(transaction.amount)}</td>
                <td>${transaction.notes || "-"}</td>
                <td class="transaction-actions">
                    <button class="btn-edit" onclick="openEditModal('${transaction.id}')">تعديل</button>
                    <button class="btn-delete" onclick="deleteTransaction('${transaction.id}')">حذف</button>
                </td>
            </tr>
        `;
    }).join("");
}

function openEditModal(transactionId) {
    const transaction = allTransactions.find(t => t.id === transactionId);
    
    if (!transaction) return;
    
    document.getElementById("editTransactionId").value = transactionId;
    document.getElementById("editTransactionType").value = transaction.type;
    document.getElementById("editTransactionAmount").value = transaction.amount;
    document.getElementById("editTransactionDate").value = transaction.date.toISOString().split("T")[0];
    document.getElementById("editTransactionNotes").value = transaction.notes || "";
    
    updateEditCategories();
    setTimeout(() => {
        document.getElementById("editTransactionCategory").value = transaction.category;
    }, 0);
    
    document.getElementById("editModal").classList.add("show");
}

function closeEditModal() {
    document.getElementById("editModal").classList.remove("show");
}

async function updateTransaction(event) {
    event.preventDefault();
    
    const transactionId = document.getElementById("editTransactionId").value;
    const type = document.getElementById("editTransactionType").value;
    const category = document.getElementById("editTransactionCategory").value;
    const amount = document.getElementById("editTransactionAmount").value;
    const date = document.getElementById("editTransactionDate").value;
    const notes = document.getElementById("editTransactionNotes").value;
    
    if (!type || !category || !amount || !date) {
        alert("الرجاء ملء جميع الحقول المطلوبة");
        return;
    }
    
    try {
        await db.collection("transactions").doc(transactionId).update({
            type: type,
            category: category,
            amount: parseFloat(amount),
            date: new Date(date),
            notes: notes
        });
        
        closeEditModal();
        await loadTransactions();
        showSuccess("تم تحديث المعاملة بنجاح", "successMessage");
    } catch (error) {
        console.error("Error updating transaction:", error);
        alert("حدث خطأ أثناء تحديث المعاملة");
    }
}

async function deleteTransaction(transactionId) {
    if (!confirm("هل أنت متأكد من حذف هذه المعاملة؟")) {
        return;
    }
    
    try {
        await db.collection("transactions").doc(transactionId).delete();
        await loadTransactions();
        showSuccess("تم حذف المعاملة بنجاح", "successMessage");
    } catch (error) {
        console.error("Error deleting transaction:", error);
        alert("حدث خطأ أثناء حذف المعاملة");
    }
}

document.addEventListener("click", (event) => {
    const modal = document.getElementById("editModal");
    if (event.target === modal) {
        closeEditModal();
    }
});
