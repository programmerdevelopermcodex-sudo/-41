function toggleAuthForm() {
    const loginForm = document.getElementById("loginForm");
    const registerForm = document.getElementById("registerForm");
    
    loginForm.classList.toggle("active");
    registerForm.classList.toggle("active");
}

async function registerUser() {
    const name = document.getElementById("registerName").value.trim();
    const email = document.getElementById("registerEmail").value.trim();
    const password = document.getElementById("registerPassword").value;
    const confirmPassword = document.getElementById("registerConfirm").value;
    const errorDiv = document.getElementById("authError");
    
    errorDiv.classList.remove("show");
    errorDiv.textContent = "";
    
    if (!name) {
        showError("الرجاء إدخال اسمك", errorDiv);
        return;
    }
    
    if (!email || !email.includes("@")) {
        showError("الرجاء إدخال بريد إلكتروني صحيح", errorDiv);
        return;
    }
    
    if (password.length < 8) {
        showError("يجب أن تكون كلمة المرور 8 أحرف على الأقل", errorDiv);
        return;
    }
    
    if (password !== confirmPassword) {
        showError("كلمة المرور وتأكيدها غير متطابقة", errorDiv);
        return;
    }
    
    try {
        const userCredential = await auth.createUserWithEmailAndPassword(email, password);
        const user = userCredential.user;
        
        await user.updateProfile({
            displayName: name
        });
        
        await db.collection("users").doc(user.uid).set({
            name: name,
            email: email,
            createdAt: new Date(),
            preferences: {
                currency: "SAR",
                timezone: "Asia/Riyadh",
                darkMode: false,
                notificationsEnabled: true
            }
        });
        
        window.location.href = "dashboard.html";
    } catch (error) {
        console.error("Registration error:", error);
        let message = "حدث خطأ أثناء التسجيل";
        
        if (error.code === "auth/email-already-in-use") {
            message = "البريد الإلكتروني مسجل بالفعل";
        } else if (error.code === "auth/invalid-email") {
            message = "البريد الإلكتروني غير صحيح";
        } else if (error.code === "auth/weak-password") {
            message = "كلمة المرور ضعيفة جداً";
        }
        
        showError(message, errorDiv);
    }
}

async function loginUser() {
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;
    const errorDiv = document.getElementById("authError");
    
    errorDiv.classList.remove("show");
    errorDiv.textContent = "";
    
    if (!email || !password) {
        showError("الرجاء إدخال البريد الإلكتروني وكلمة المرور", errorDiv);
        return;
    }
    
    try {
        await auth.signInWithEmailAndPassword(email, password);
        window.location.href = "dashboard.html";
    } catch (error) {
        console.error("Login error:", error);
        let message = "فشل تسجيل الدخول";
        
        if (error.code === "auth/user-not-found") {
            message = "المستخدم غير موجود";
        } else if (error.code === "auth/wrong-password") {
            message = "كلمة المرور غير صحيحة";
        } else if (error.code === "auth/invalid-email") {
            message = "البريد الإلكتروني غير صحيح";
        }
        
        showError(message, errorDiv);
    }
}

async function logoutUser() {
    try {
        await auth.signOut();
        window.location.href = "index.html";
    } catch (error) {
        console.error("Logout error:", error);
    }
}

function showError(message, errorDiv) {
    errorDiv.textContent = message;
    errorDiv.classList.add("show");
}

function showSuccess(message, elementId) {
    const element = document.getElementById(elementId) || document.createElement("div");
    element.className = "success-message show";
    element.textContent = message;
    
    if (!document.getElementById(elementId)) {
        document.body.appendChild(element);
    }
    
    setTimeout(() => {
        element.classList.remove("show");
    }, 3000);
}

window.addEventListener("load", () => {
    const currentPage = window.location.pathname;
    
    if (currentPage.includes("index.html") || currentPage.endsWith("/")) {
        if (currentUser) {
            window.location.href = "dashboard.html";
        }
        
        const today = new Date().toISOString().split("T")[0];
        if (document.getElementById("transactionDate")) {
            document.getElementById("transactionDate").value = today;
        }
    }
});
