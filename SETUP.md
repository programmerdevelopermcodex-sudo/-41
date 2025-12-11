# دليل إعداد تطبيق المحاسبة 🚀

هذا الدليل يوضح كيفية إعداد تطبيق المحاسبة خطوة بخطوة.

## المتطلبات الأولية

- حساب Google
- متصفح ويب حديث
- اتصال بالإنترنت

## خطوات الإعداد

### 1. إنشاء مشروع Firebase

1. اذهب إلى [Firebase Console](https://console.firebase.google.com/)
2. انقر على "Create a new project"
3. أدخل اسم المشروع (مثل: "Accounting App")
4. اقبل شروط الخدمة
5. انقر على "Create project"
6. انتظر إنشاء المشروع (قد يستغرق دقيقة)

### 2. تفعيل Firebase Authentication

1. في لوحة التحكم، انقر على "Authentication"
2. اذهب إلى "Sign-in method"
3. فعّل "Email/Password"
4. احفظ التغييرات

### 3. إنشاء Firestore Database

1. انقر على "Firestore Database"
2. انقر على "Create database"
3. اختر "Start in test mode"
4. اختر منطقة قريبة منك
5. انقر على "Create"

### 4. الحصول على بيانات Firebase

1. انقر على الرمز ⚙️ في أعلى الجانب الأيسر
2. اختر "Project settings"
3. اذهب إلى علامة التبويب "General"
4. في قسم "Your apps"، انقر على "Firebase SDK snippet"
5. اختر "Config"
6. انسخ الكود

### 5. تحديث ملف Firebase Config

1. افتح ملف `js/firebase-config.js`
2. ابحث عن متغير `firebaseConfig`
3. استبدل البيانات بما نسخته من Firebase:

```javascript
const firebaseConfig = {
    apiKey: "YOUR_API_KEY",
    authDomain: "YOUR_PROJECT.firebaseapp.com",
    projectId: "YOUR_PROJECT_ID",
    storageBucket: "YOUR_PROJECT.appspot.com",
    messagingSenderId: "YOUR_MESSAGING_ID",
    appId: "YOUR_APP_ID"
};
```

### 6. إعداد قواعد Firestore Security

1. في Firestore Database، اذهب إلى "Rules"
2. استبدل النص الحالي بهذا الكود:

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // قواعد المستخدمين
    match /users/{userId} {
      allow read, write: if request.auth.uid == userId;
    }
    
    // قواعل المعاملات
    match /transactions/{document=**} {
      allow read, write: if request.auth.uid == resource.data.userId;
      allow create: if request.auth.uid == request.resource.data.userId;
    }
  }
}
```

3. انقر على "Publish"

### 7. تشغيل التطبيق

1. افتح ملف `index.html` في المتصفح
   - على Windows: انقر بزر الماوس الأيمن على الملف وختر "Open with" ثم المتصفح
   - أو اسحب الملف إلى المتصفح

2. سيتم فتح صفحة تسجيل الدخول

3. انقر على "إنشاء حساب جديد"

4. أدخل بياناتك:
   - الاسم الكامل
   - البريد الإلكتروني
   - كلمة المرور (8 أحرف على الأقل)

5. انقر على "إنشاء حساب"

6. ستنتقل لـ لوحة التحكم

## التحقق من الإعداد ✅

### تحقق من:

1. **التسجيل يعمل**: حاول إنشاء حساب جديد
2. **تسجيل الدخول يعمل**: اخرج وسجل الدخول مرة أخرى
3. **إضافة معاملة**: أضف معاملة جديدة تظهر في لوحة التحكم
4. **الرسوم البيانية**: تحقق من ظهور الرسوم البيانية
5. **التقارير**: جرب إنشاء تقرير وتصديره

### إذا لم يعمل:

1. **فتح وحدة التحكم**:
   - في المتصفح، اضغط F12
   - اذهب إلى "Console"
   - ابحث عن الأخطاء الحمراء

2. **تحقق من أخطاء Firebase**:
   - في Firebase Console، اذهب إلى "Functions" ثم "Logs"
   - ابحث عن أخطاء

3. **أعد تحميل الصفحة**: Ctrl + F5 (أو Command + Shift + R على Mac)

## نصائح الأمان 🔒

1. **لا تشارك بيانات Firebase**:
   - لا تضع `firebase-config.js` على GitHub العام
   - غيّر `firebaseConfig` قبل النشر الحقيقي

2. **استخدم .gitignore**:
   ```
   firebase-config.js
   node_modules/
   .env
   ```

3. **فعّل التحقق بخطوتين** في حسابك على Google

## الخطوات التالية

1. **تخصيص التطبيق**:
   - غيّر الألوان والخطوط
   - أضف شعارك الخاص

2. **إضافة ميزات**:
   - تنبيهات المصروفات
   - الميزانيات الشهصية
   - تحليل أعمق

3. **النشر**:
   - استخدم Firebase Hosting
   - أو Vercel أو Netlify

## موارد مفيدة

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Guide](https://firebase.google.com/docs/firestore)
- [JavaScript Reference](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
- [Firebase Console](https://console.firebase.google.com/)

## دعم إضافي

إذا واجهت مشكلة:

1. تحقق من وحدة تحكم المتصفح (F12)
2. تحقق من قائمة الخطأ في الأعلى
3. جرب مسح ذاكرة التخزين المؤقت (Ctrl + Shift + Delete)
4. جرب متصفح مختلف

---

تم! الآن يمكنك استخدام تطبيق المحاسبة 🎉
