window.addEventListener("load", async () => {
    if (currentUser) {
        await loadSettings();
    }
});

async function loadSettings() {
    try {
        const userDoc = await db.collection("users").doc(currentUser.uid).get();
        const userData = userDoc.data() || {};
        
        document.getElementById("profileName").value = currentUser.displayName || userData.name || "";
        document.getElementById("profileEmail").value = currentUser.email || "";
        
        document.getElementById("currency").value = userPreferences.currency || "SAR";
        document.getElementById("timezone").value = userPreferences.timezone || "Asia/Riyadh";
        document.getElementById("darkModePreference").checked = userPreferences.darkMode || false;
        document.getElementById("notificationsEnabled").checked = userPreferences.notificationsEnabled !== false;
    } catch (error) {
        console.error("Error loading settings:", error);
    }
}

async function updateProfile(event) {
    event.preventDefault();
    
    const newName = document.getElementById("profileName").value.trim();
    
    if (!newName) {
        alert("الرجاء إدخال اسمك");
        return;
    }
    
    try {
        await currentUser.updateProfile({
            displayName: newName
        });
        
        await db.collection("users").doc(currentUser.uid).update({
            name: newName
        });
        
        showSuccess("تم تحديث الملف الشخصي بنجاح", "profileSuccess");
    } catch (error) {
        console.error("Error updating profile:", error);
        alert("حدث خطأ أثناء تحديث الملف الشخصي");
    }
}

async function updatePassword(event) {
    event.preventDefault();
    
    const currentPassword = document.getElementById("currentPassword").value;
    const newPassword = document.getElementById("newPassword").value;
    const confirmPassword = document.getElementById("confirmPassword").value;
    
    if (!currentPassword || !newPassword || !confirmPassword) {
        alert("الرجاء ملء جميع الحقول");
        return;
    }
    
    if (newPassword.length < 8) {
        alert("يجب أن تكون كلمة المرور الجديدة 8 أحرف على الأقل");
        return;
    }
    
    if (newPassword !== confirmPassword) {
        alert("كلمة المرور وتأكيدها غير متطابقة");
        return;
    }
    
    try {
        const credential = firebase.auth.EmailAuthProvider.credential(
            currentUser.email,
            currentPassword
        );
        
        await currentUser.reauthenticateWithCredential(credential);
        await currentUser.updatePassword(newPassword);
        
        document.getElementById("currentPassword").value = "";
        document.getElementById("newPassword").value = "";
        document.getElementById("confirmPassword").value = "";
        
        showSuccess("تم تحديث كلمة المرور بنجاح", "passwordSuccess");
    } catch (error) {
        console.error("Error updating password:", error);
        let message = "حدث خطأ أثناء تحديث كلمة المرور";
        
        if (error.code === "auth/wrong-password") {
            message = "كلمة المرور الحالية غير صحيحة";
        } else if (error.code === "auth/weak-password") {
            message = "كلمة المرور الجديدة ضعيفة جداً";
        }
        
        alert(message);
    }
}

async function updatePreferences(event) {
    event.preventDefault();
    
    userPreferences.currency = document.getElementById("currency").value;
    userPreferences.timezone = document.getElementById("timezone").value;
    userPreferences.darkMode = document.getElementById("darkModePreference").checked;
    userPreferences.notificationsEnabled = document.getElementById("notificationsEnabled").checked;
    
    try {
        await saveUserPreferences();
        applyTheme();
        showSuccess("تم حفظ التفضيلات بنجاح", "preferencesSuccess");
    } catch (error) {
        console.error("Error saving preferences:", error);
        alert("حدث خطأ أثناء حفظ التفضيلات");
    }
}

async function downloadData() {
    try {
        const snapshot = await db.collection("transactions")
            .where("userId", "==", currentUser.uid)
            .get();
        
        const transactions = [];
        snapshot.forEach(doc => {
            transactions.push(doc.data());
        });
        
        const userData = {
            profile: {
                name: currentUser.displayName,
                email: currentUser.email,
                uid: currentUser.uid,
                createdAt: currentUser.metadata.creationTime
            },
            transactions: transactions,
            exportDate: new Date().toISOString()
        };
        
        const dataStr = JSON.stringify(userData, null, 2);
        const dataBlob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(dataBlob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `بيانات_حسابي_${new Date().toLocaleDateString("ar-SA")}.json`;
        link.click();
        URL.revokeObjectURL(url);
        
        showSuccess("تم تنزيل البيانات بنجاح", "downloadSuccess");
    } catch (error) {
        console.error("Error downloading data:", error);
        alert("حدث خطأ أثناء تنزيل البيانات");
    }
}

function confirmDeleteAccount() {
    const modal = document.getElementById("deleteConfirmModal");
    modal.classList.add("show");
}

function closeDeleteModal() {
    document.getElementById("deleteConfirmModal").classList.remove("show");
}

async function deleteAccount() {
    try {
        const userId = currentUser.uid;
        
        const snapshot = await db.collection("transactions")
            .where("userId", "==", userId)
            .get();
        
        const batch = db.batch();
        snapshot.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        await batch.commit();
        
        await db.collection("users").doc(userId).delete();
        
        await currentUser.delete();
        
        window.location.href = "index.html";
    } catch (error) {
        console.error("Error deleting account:", error);
        
        if (error.code === "auth/requires-recent-login") {
            alert("يجب تسجيل الدخول مرة أخرى قبل حذف الحساب");
            closeDeleteModal();
            logoutUser();
        } else {
            alert("حدث خطأ أثناء حذف الحساب");
        }
    }
}

function showSuccess(message, elementId) {
    const element = document.createElement("div");
    element.className = "success-message show";
    element.textContent = message;
    element.style.position = "fixed";
    element.style.top = "20px";
    element.style.right = "20px";
    element.style.zIndex = "9999";
    element.style.padding = "15px 20px";
    element.style.borderRadius = "6px";
    element.style.backgroundColor = "rgba(16, 185, 129, 0.1)";
    element.style.border = "1px solid #10b981";
    element.style.color = "#10b981";
    
    document.body.appendChild(element);
    
    setTimeout(() => {
        element.remove();
    }, 3000);
}

document.addEventListener("click", (event) => {
    const modal = document.getElementById("deleteConfirmModal");
    if (event.target === modal) {
        closeDeleteModal();
    }
});
