const firebaseConfig = {
    apiKey: "AIzaSyDvCx-example-key-replace-with-your-key",
    authDomain: "accounting-app-example.firebaseapp.com",
    projectId: "accounting-app-example",
    storageBucket: "accounting-app-example.appspot.com",
    messagingSenderId: "123456789",
    appId: "1:123456789:web:abcdef123456"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

const TRANSACTION_TYPES = {
    income: "دخل",
    expense: "مصروف",
    investment: "استثمار"
};

const TRANSACTION_CATEGORIES = {
    income: [
        "الراتب",
        "الأرباح التجارية",
        "الاستثمارات",
        "الهدايا",
        "الدخل الإضافي",
        "أخرى"
    ],
    expense: [
        "الطعام والشراب",
        "المواصلات",
        "السكن",
        "المرافق",
        "التعليم",
        "الترفيه",
        "الصحة",
        "الملابس",
        "الديون",
        "المدخرات",
        "أخرى"
    ],
    investment: [
        "الأسهم",
        "العملات الرقمية",
        "العقارات",
        "الذهب",
        "المشاريع",
        "أخرى"
    ]
};

const CURRENCIES = {
    SAR: { name: "ريال سعودي", symbol: "ر.س" },
    AED: { name: "درهم إماراتي", symbol: "د.إ" },
    EGP: { name: "جنيه مصري", symbol: "£" },
    USD: { name: "دولار أمريكي", symbol: "$" },
    EUR: { name: "يورو", symbol: "€" }
};

let currentUser = null;
let userPreferences = {
    currency: "SAR",
    timezone: "Asia/Riyadh",
    darkMode: false,
    notificationsEnabled: true
};

auth.onAuthStateChanged(user => {
    currentUser = user;
    if (user && !window.location.pathname.includes("index.html")) {
        loadUserPreferences();
    } else if (!user && !window.location.pathname.includes("index.html")) {
        window.location.href = "index.html";
    }
});

async function loadUserPreferences() {
    try {
        const docRef = db.collection("users").doc(currentUser.uid);
        const doc = await docRef.get();
        
        if (doc.exists) {
            userPreferences = { ...userPreferences, ...doc.data().preferences };
            applyTheme();
        } else {
            await saveUserPreferences();
        }
    } catch (error) {
        console.error("Error loading preferences:", error);
    }
}

async function saveUserPreferences() {
    try {
        await db.collection("users").doc(currentUser.uid).set({
            preferences: userPreferences
        }, { merge: true });
    } catch (error) {
        console.error("Error saving preferences:", error);
    }
}

function toggleTheme() {
    const isDarkMode = document.body.classList.contains("dark-mode");
    
    if (isDarkMode) {
        document.body.classList.remove("dark-mode");
        document.body.classList.add("light-mode");
        userPreferences.darkMode = false;
    } else {
        document.body.classList.remove("light-mode");
        document.body.classList.add("dark-mode");
        userPreferences.darkMode = true;
    }
    
    saveUserPreferences();
}

function applyTheme() {
    if (userPreferences.darkMode) {
        document.body.classList.remove("light-mode");
        document.body.classList.add("dark-mode");
        document.querySelector(".theme-toggle").textContent = "☀️";
    } else {
        document.body.classList.remove("dark-mode");
        document.body.classList.add("light-mode");
        document.querySelector(".theme-toggle").textContent = "🌙";
    }
}

function formatCurrency(amount, currencyCode = null) {
    const currency = currencyCode || userPreferences.currency;
    const currencyInfo = CURRENCIES[currency];
    return `${amount.toFixed(2)} ${currencyInfo.symbol}`;
}

function getLocalDateTime(date) {
    const formatter = new Intl.DateTimeFormat('ar-SA', {
        timeZone: userPreferences.timezone,
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
    });
    return formatter.format(date);
}
