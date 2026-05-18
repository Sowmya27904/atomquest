# AtomQuest — Goal Setting & Tracking Portal
### Hackathon 1.0 Submission

---

## 🚀 Quick Start (Local)

```bash
npm install
npm run dev
```
Open http://localhost:5173

---

## 🌐 Deploy to Vercel (Free — 2 minutes)

1. Push this folder to a GitHub repo
2. Go to https://vercel.com → New Project → Import your repo
3. Click Deploy — done! You'll get a live URL like `https://atomquest.vercel.app`

OR use Vercel CLI:
```bash
npm install -g vercel
vercel --prod
```

---

## 🔐 Demo Login Credentials

| Role | Name | Email |
|------|------|-------|
| Employee | Priya Sharma | priya@atomquest.in |
| Employee | Rahul Verma | rahul@atomquest.in |
| Manager | Vikram Mehta | vikram@atomquest.in |
| Manager | Sneha Patel | sneha@atomquest.in |
| Admin/HR | HR Admin | admin@atomquest.in |

> No password required for demo — just enter the email or click the quick-login button.

---

## ✅ Features Implemented

### Phase 1 — Goal Creation & Approval
- [x] Employee goal sheet creation with all fields (Thrust Area, Title, UoM, Target, Weightage)
- [x] All 4 UoM types: Numeric (Min/Max), %, Timeline, Zero-based
- [x] Validation: total weightage = 100%, min 10% per goal, max 8 goals
- [x] Save as draft + submit for approval
- [x] Manager L1 approval workflow with inline editing
- [x] Return for rework with reason
- [x] Goal locking on approval
- [x] Shared Goals: Admin pushes KPI to multiple employees (title/target read-only, only weightage editable)

### Phase 2 — Achievement Tracking & Check-ins
- [x] Quarterly achievement entry per goal
- [x] Status selection: Not Started / On Track / Completed
- [x] Score computation formulas for all 4 UoM types
- [x] Manager check-in module with Planned vs Actual table
- [x] Structured check-in comment logging

### Reporting & Governance
- [x] Achievement Report exportable as CSV and Excel (SheetJS)
- [x] Real-time completion dashboard (admin overview)
- [x] Audit trail: every change logged with who/what/when

### Admin Panel
- [x] Cycle configuration (year, active quarter, goal-setting window toggle)
- [x] Exception handling: unlock any goal sheet
- [x] Full org-wide goal sheet table
- [x] Shared goal push interface

---

## 🏗️ Architecture

```
React 18 SPA (Vite)
├── React Router v6 — role-based routing
├── Context API — auth state
├── Tailwind CSS — styling
├── Lucide React — icons
├── SheetJS (xlsx) — Excel export
└── localStorage — persistence (swap for REST API in prod)
```

**3 User Roles:** Employee · Manager (L1) · Admin/HR  
**Tech Stack:** React 18, Vite 5, Tailwind CSS 3, React Router v6, SheetJS  
**Deployment:** Vercel / Netlify / any static host

---

## 📁 Project Structure

```
src/
├── context/AuthContext.jsx     — session management
├── services/goalService.js     — all business logic & data
├── components/Layout.jsx       — sidebar navigation
├── pages/
│   ├── Login.jsx
│   ├── employee/
│   │   ├── Dashboard.jsx       — goal overview + scores
│   │   └── GoalSheet.jsx       — create/edit/submit + quarterly achievement
│   ├── manager/
│   │   ├── Dashboard.jsx       — team status table
│   │   ├── ApprovalDetail.jsx  — review + inline edit + approve/reject
│   │   └── CheckinView.jsx     — quarterly check-in + comment
│   └── admin/
│       ├── Dashboard.jsx       — org-wide overview + unlock
│       ├── CycleConfig.jsx     — manage cycles & quarters
│       ├── SharedGoals.jsx     — push KPIs to employees
│       ├── Reports.jsx         — CSV/Excel export
│       └── AuditLog.jsx        — full audit trail
```
