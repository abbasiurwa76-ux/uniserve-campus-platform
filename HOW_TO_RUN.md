# 🚀 How to Run UniServe - Simple Guide

## ✅ Current Status
Both servers are **RUNNING** right now!
- **Backend:** http://localhost:3000 ✅
- **Frontend:** http://localhost:5173 ✅

---

## 🌐 Access the Application

Just open your browser and go to:

### **http://localhost:5173**

---

## 🔑 Login Credentials

| Role | Email | Password |
|------|-------|----------|
| **Admin** | admin@uniserve.edu | password123 |
| **Officer** | ali.khan@uniserve.edu | password123 |
| **Student** | muhammad.farooq@uniserve.edu | password123 |

---

## 🔄 To Run Again Later

### **Option 1: Automatic Startup (Easiest)**

Just double-click this file:
```
START_PROJECT.ps1
```

It will:
1. Check if PostgreSQL is running
2. Start the backend server
3. Start the frontend server
4. Open your browser automatically

### **Option 2: Manual Startup**

**Terminal 1 - Backend:**
```powershell
cd backend
npm run start:dev
```

**Terminal 2 - Frontend:**
```powershell
cd frontend
npm run dev
```

---

## 🛑 To Stop the Servers

Just press `Ctrl + C` in each terminal window.

---

## ⚠️ Troubleshooting

### "Port already in use"
Someone is already using that port. Close any other terminal windows or:
```powershell
# Find what's using port 3000
netstat -ano | findstr :3000

# Kill the process (replace XXXX with the PID)
taskkill /PID XXXX /F
```

### "Cannot connect to database"
Make sure PostgreSQL is running:
1. Open Services (Win + R, type `services.msc`)
2. Find "postgresql" service
3. Right-click → Start

### "Module not found" errors
```powershell
# Backend
cd backend
npm install
npm run build

# Frontend
cd frontend
npm install
```

---

## 📚 More Information

See `docs/SETUP_COMPLETE.md` for complete documentation.

---

**That's it! Enjoy using UniServe! 🎉**
