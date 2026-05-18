// ─── goalService.js ───────────────────────────────────────────────────────────
// Single source of truth for all data operations.
// Uses localStorage as the persistence layer (swap for REST calls in prod).

const KEYS = {
  users: 'aq_users',
  goals: 'aq_goals',
  checkins: 'aq_checkins',
  auditLog: 'aq_audit',
  sharedGoals: 'aq_shared',
  cycles: 'aq_cycles',
};

// ─── Seeding ─────────────────────────────────────────────────────────────────
export const THRUST_AREAS = [
  'Revenue Growth',
  'Customer Satisfaction',
  'Operational Excellence',
  'Innovation',
  'People Development',
  'Compliance & Risk',
  'Digital Transformation',
  'Cost Optimisation',
];

export const UOM_TYPES = [
  { value: 'min_numeric', label: 'Min — Numeric (higher is better)', direction: 'min' },
  { value: 'max_numeric', label: 'Max — Numeric (lower is better)', direction: 'max' },
  { value: 'min_percent', label: 'Min — % (higher is better)', direction: 'min' },
  { value: 'max_percent', label: 'Max — % (lower is better)', direction: 'max' },
  { value: 'timeline', label: 'Timeline (date-based)', direction: 'timeline' },
  { value: 'zero', label: 'Zero-based (0 = success)', direction: 'zero' },
];

export const GOAL_STATUSES = ['Not Started', 'On Track', 'Completed'];

export const QUARTERS = [
  { id: 'q1', label: 'Q1 Check-in', month: 7 },
  { id: 'q2', label: 'Q2 Check-in', month: 10 },
  { id: 'q3', label: 'Q3 Check-in', month: 1 },
  { id: 'q4', label: 'Q4 / Annual', month: 3 },
];

const SEED_USERS = [
  { id: 'emp1', name: 'Priya Sharma', email: 'priya@atomquest.in', role: 'employee', managerId: 'mgr1', department: 'Sales' },
  { id: 'emp2', name: 'Rahul Verma', email: 'rahul@atomquest.in', role: 'employee', managerId: 'mgr1', department: 'Sales' },
  { id: 'emp3', name: 'Anita Nair', email: 'anita@atomquest.in', role: 'employee', managerId: 'mgr2', department: 'Operations' },
  { id: 'mgr1', name: 'Vikram Mehta', email: 'vikram@atomquest.in', role: 'manager', managerId: 'admin1', department: 'Sales' },
  { id: 'mgr2', name: 'Sneha Patel', email: 'sneha@atomquest.in', role: 'manager', managerId: 'admin1', department: 'Operations' },
  { id: 'admin1', name: 'HR Admin', email: 'admin@atomquest.in', role: 'admin', managerId: null, department: 'HR' },
];

function seed() {
  if (!localStorage.getItem(KEYS.users)) {
    localStorage.setItem(KEYS.users, JSON.stringify(SEED_USERS));
  }
  if (!localStorage.getItem(KEYS.goals)) localStorage.setItem(KEYS.goals, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.checkins)) localStorage.setItem(KEYS.checkins, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.auditLog)) localStorage.setItem(KEYS.auditLog, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.sharedGoals)) localStorage.setItem(KEYS.sharedGoals, JSON.stringify([]));
  if (!localStorage.getItem(KEYS.cycles)) {
    localStorage.setItem(KEYS.cycles, JSON.stringify({
      goalSettingOpen: true,
      currentYear: new Date().getFullYear(),
      activeQuarter: 'q1',
    }));
  }
}
seed();

// ─── Helpers ─────────────────────────────────────────────────────────────────
function read(key) { return JSON.parse(localStorage.getItem(key) || '[]'); }
function write(key, data) { localStorage.setItem(key, JSON.stringify(data)); }
function readOne(key) { return JSON.parse(localStorage.getItem(key) || 'null'); }
function uid() { return Math.random().toString(36).slice(2) + Date.now().toString(36); }

function addAudit(userId, action, entityId, details) {
  const log = read(KEYS.auditLog);
  log.unshift({ id: uid(), userId, action, entityId, details, ts: new Date().toISOString() });
  write(KEYS.auditLog, log.slice(0, 500));
}

// ─── Users ───────────────────────────────────────────────────────────────────
export const userService = {
  getAll: () => read(KEYS.users),
  getById: (id) => read(KEYS.users).find(u => u.id === id),
  getTeam: (managerId) => read(KEYS.users).filter(u => u.managerId === managerId && u.role === 'employee'),
  login: (email) => {
    const u = read(KEYS.users).find(u => u.email.toLowerCase() === email.toLowerCase());
    return u || null;
  },
  update: (id, data, actorId) => {
    const users = read(KEYS.users);
    const idx = users.findIndex(u => u.id === id);
    if (idx === -1) return false;
    users[idx] = { ...users[idx], ...data };
    write(KEYS.users, users);
    addAudit(actorId, 'USER_UPDATE', id, data);
    return true;
  },
};

// ─── Goal Validation ──────────────────────────────────────────────────────────
export function validateGoals(goals) {
  const errors = [];
  if (goals.length === 0) errors.push('Add at least one goal.');
  if (goals.length > 8) errors.push('Maximum 8 goals allowed.');
  const totalWeight = goals.reduce((s, g) => s + Number(g.weightage || 0), 0);
  if (Math.abs(totalWeight - 100) > 0.01) errors.push(`Total weightage must equal 100% (currently ${totalWeight}%).`);
  goals.forEach((g, i) => {
    if (!g.thrustArea) errors.push(`Goal ${i + 1}: Thrust area is required.`);
    if (!g.title?.trim()) errors.push(`Goal ${i + 1}: Title is required.`);
    if (!g.uom) errors.push(`Goal ${i + 1}: Unit of measurement is required.`);
    if (Number(g.weightage) < 10) errors.push(`Goal ${i + 1}: Minimum weightage is 10%.`);
    if (g.uom === 'timeline' && !g.targetDate) errors.push(`Goal ${i + 1}: Target date required for timeline goals.`);
    if (g.uom !== 'timeline' && g.uom !== 'zero' && !g.targetValue) errors.push(`Goal ${i + 1}: Target value is required.`);
  });
  return errors;
}

// ─── Score Computation ────────────────────────────────────────────────────────
export function computeScore(goal, achievement) {
  const uom = goal.uom;
  if (!achievement?.value && achievement?.value !== 0) return null;

  if (uom === 'zero') {
    return achievement.value === 0 ? 100 : 0;
  }
  if (uom === 'timeline') {
    if (!achievement.completionDate || !goal.targetDate) return null;
    const target = new Date(goal.targetDate);
    const actual = new Date(achievement.completionDate);
    if (actual <= target) return 100;
    const diff = (actual - target) / (1000 * 60 * 60 * 24);
    return Math.max(0, Math.round(100 - diff));
  }
  const t = Number(goal.targetValue);
  const a = Number(achievement.value);
  if (!t || !a) return null;
  if (uom.startsWith('min')) return Math.min(150, Math.round((a / t) * 100));
  if (uom.startsWith('max')) return Math.min(150, Math.round((t / a) * 100));
  return null;
}

// ─── Goal Service ─────────────────────────────────────────────────────────────
export const goalService = {
  getAll: () => read(KEYS.goals),

  getByEmployee: (empId) => read(KEYS.goals).filter(g => g.employeeId === empId),

  getByManager: (managerId) => {
    const team = userService.getTeam(managerId).map(u => u.id);
    return read(KEYS.goals).filter(g => team.includes(g.employeeId));
  },

  getById: (id) => read(KEYS.goals).find(g => g.id === id),

  create: (empId, goalsData) => {
    const errors = validateGoals(goalsData);
    if (errors.length) return { ok: false, errors };
    const goals = read(KEYS.goals);
    const existing = goals.filter(g => g.employeeId === empId && g.status !== 'rejected');
    if (existing.length > 0) return { ok: false, errors: ['A goal sheet already exists for this cycle.'] };

    const sheet = {
      id: uid(),
      employeeId: empId,
      status: 'draft',
      goals: goalsData.map(g => ({ ...g, id: uid(), achievements: {} })),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      submittedAt: null,
      approvedAt: null,
      locked: false,
      comments: [],
    };
    goals.push(sheet);
    write(KEYS.goals, goals);
    addAudit(empId, 'GOAL_CREATED', sheet.id, { goalCount: goalsData.length });
    return { ok: true, sheet };
  },

  update: (sheetId, goalsData, actorId) => {
    const goals = read(KEYS.goals);
    const idx = goals.findIndex(g => g.id === sheetId);
    if (idx === -1) return { ok: false, errors: ['Sheet not found.'] };
    if (goals[idx].locked) return { ok: false, errors: ['Goal sheet is locked. Contact Admin to unlock.'] };

    const errors = validateGoals(goalsData);
    if (errors.length) return { ok: false, errors };

    const old = { ...goals[idx] };
    goals[idx] = {
      ...goals[idx],
      goals: goalsData.map(g => ({ ...g, id: g.id || uid(), achievements: g.achievements || {} })),
      status: 'draft',
      updatedAt: new Date().toISOString(),
    };
    write(KEYS.goals, goals);
    addAudit(actorId, 'GOAL_UPDATED', sheetId, { before: old.goals, after: goalsData });
    return { ok: true };
  },

  submit: (sheetId, empId) => {
    const goals = read(KEYS.goals);
    const idx = goals.findIndex(g => g.id === sheetId);
    if (idx === -1) return { ok: false, errors: ['Sheet not found.'] };
    const errors = validateGoals(goals[idx].goals);
    if (errors.length) return { ok: false, errors };
    goals[idx].status = 'submitted';
    goals[idx].submittedAt = new Date().toISOString();
    write(KEYS.goals, goals);
    addAudit(empId, 'GOAL_SUBMITTED', sheetId, {});
    return { ok: true };
  },

  approve: (sheetId, managerId, edits) => {
    const goals = read(KEYS.goals);
    const idx = goals.findIndex(g => g.id === sheetId);
    if (idx === -1) return { ok: false, errors: ['Sheet not found.'] };

    if (edits) {
      const errors = validateGoals(edits);
      if (errors.length) return { ok: false, errors };
      goals[idx].goals = edits.map(g => ({ ...g, achievements: g.achievements || {} }));
    }
    goals[idx].status = 'approved';
    goals[idx].locked = true;
    goals[idx].approvedAt = new Date().toISOString();
    goals[idx].approvedBy = managerId;
    write(KEYS.goals, goals);
    addAudit(managerId, 'GOAL_APPROVED', sheetId, { edits: !!edits });
    return { ok: true };
  },

  reject: (sheetId, managerId, reason) => {
    const goals = read(KEYS.goals);
    const idx = goals.findIndex(g => g.id === sheetId);
    if (idx === -1) return false;
    goals[idx].status = 'rejected';
    goals[idx].rejectionReason = reason;
    write(KEYS.goals, goals);
    addAudit(managerId, 'GOAL_REJECTED', sheetId, { reason });
    return true;
  },

  unlock: (sheetId, adminId, reason) => {
    const goals = read(KEYS.goals);
    const idx = goals.findIndex(g => g.id === sheetId);
    if (idx === -1) return false;
    goals[idx].locked = false;
    write(KEYS.goals, goals);
    addAudit(adminId, 'GOAL_UNLOCKED', sheetId, { reason });
    return true;
  },

  saveAchievement: (sheetId, goalId, quarter, data, actorId) => {
    const goals = read(KEYS.goals);
    const sheet = goals.find(g => g.id === sheetId);
    if (!sheet) return false;
    const goal = sheet.goals.find(g => g.id === goalId);
    if (!goal) return false;
    if (!goal.achievements) goal.achievements = {};
    goal.achievements[quarter] = { ...data, savedAt: new Date().toISOString() };
    sheet.updatedAt = new Date().toISOString();
    write(KEYS.goals, goals);
    addAudit(actorId, 'ACHIEVEMENT_SAVED', sheetId, { goalId, quarter, data });
    return true;
  },

  addCheckinComment: (sheetId, quarter, comment, managerId) => {
    const goals = read(KEYS.goals);
    const idx = goals.findIndex(g => g.id === sheetId);
    if (idx === -1) return false;
    if (!goals[idx].checkinComments) goals[idx].checkinComments = {};
    goals[idx].checkinComments[quarter] = {
      comment,
      managerId,
      ts: new Date().toISOString(),
    };
    write(KEYS.goals, goals);
    addAudit(managerId, 'CHECKIN_COMMENT', sheetId, { quarter, comment });
    return true;
  },

  // Shared goals
  pushSharedGoal: (adminId, sharedGoal, employeeIds) => {
    const goals = read(KEYS.goals);
    employeeIds.forEach(empId => {
      const sheet = goals.find(g => g.employeeId === empId && g.status !== 'rejected');
      if (!sheet) return;
      const newGoal = {
        id: uid(),
        ...sharedGoal,
        isShared: true,
        sharedBy: adminId,
        achievements: {},
      };
      if (sheet.goals.length >= 8) return;
      sheet.goals.push(newGoal);
      sheet.updatedAt = new Date().toISOString();
    });
    write(KEYS.goals, goals);
    addAudit(adminId, 'SHARED_GOAL_PUSHED', 'bulk', { employeeIds, sharedGoal });
    return true;
  },
};

// ─── Audit Log ───────────────────────────────────────────────────────────────
export const auditService = {
  getAll: () => read(KEYS.auditLog),
  getByEntity: (entityId) => read(KEYS.auditLog).filter(a => a.entityId === entityId),
};

// ─── Cycle / Config ───────────────────────────────────────────────────────────
export const cycleService = {
  get: () => readOne(KEYS.cycles) || {},
  update: (data, adminId) => {
    const current = readOne(KEYS.cycles) || {};
    const updated = { ...current, ...data };
    localStorage.setItem(KEYS.cycles, JSON.stringify(updated));
    addAudit(adminId, 'CYCLE_UPDATED', 'cycle', data);
  },
};

// ─── Export ───────────────────────────────────────────────────────────────────
export function exportToCSV(quarter) {
  const allGoals = read(KEYS.goals);
  const users = read(KEYS.users);
  const rows = [];
  rows.push(['Employee', 'Department', 'Thrust Area', 'Goal Title', 'UoM', 'Target', 'Weightage', 'Achievement', 'Score', 'Status', 'Quarter']);

  allGoals.forEach(sheet => {
    const emp = users.find(u => u.id === sheet.employeeId);
    sheet.goals.forEach(goal => {
      const ach = goal.achievements?.[quarter] || {};
      const score = computeScore(goal, ach);
      rows.push([
        emp?.name || 'Unknown',
        emp?.department || '',
        goal.thrustArea,
        goal.title,
        goal.uom,
        goal.uom === 'timeline' ? goal.targetDate : goal.targetValue,
        goal.weightage + '%',
        ach.value ?? '',
        score !== null ? score + '%' : '',
        ach.status || 'Not Started',
        quarter.toUpperCase(),
      ]);
    });
  });

  return rows;
}
