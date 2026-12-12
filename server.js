import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import PDFDocument from 'pdfkit';
import * as XLSX from 'xlsx';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET_KEY || 'mystaypg-dev-jwt-secret-key';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET_KEY || 'mystaypg-dev-refresh-secret-key';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || 'rzp_test_placeholder_key';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || 'rzp_test_placeholder_secret';

const DEFAULT_MANAGER_PERMISSIONS = {
  can_manage_students: true,
  can_manage_rooms: true,
  can_manage_rent: true,
  can_record_payments: true,
  can_manage_complaints: true,
  can_manage_food: true,
  can_manage_notices: true,
  can_manage_visitors: true,
  can_manage_leaves: true,
  can_manage_maintenance: true,
  can_view_reports: true,
};

const BED_COUNT_BY_TYPE = { single: 1, double: 2, triple: 3, quad: 4 };
const ALLOWED_DOC_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.webp']);

function newId() {
  return crypto.randomBytes(12).toString('hex');
}

function isoDate(d) {
  return d.toISOString().slice(0, 10);
}

function addDays(base, days) {
  const d = new Date(base.getTime());
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

function success(data = null, message = 'OK') {
  return { success: true, message, data };
}

function fail(message = 'Error') {
  return { success: false, message, data: null };
}

// ============================================================================
// In-Memory Seeded Store (mirrors portal/backend/app/scripts/seed_demo.py)
// ============================================================================
function createSeedStore() {
  const now = new Date();
  const todayStr = isoDate(now);

  const ownerEmail = (process.env.OWNER_EMAIL || 'owner@stayease.com').toLowerCase();
  const ownerPassword = process.env.OWNER_PASSWORD || 'ChangeMe@123';
  const ownerName = process.env.OWNER_NAME || 'Rajesh Kumar';
  const ownerPhone = process.env.OWNER_PHONE || '+91 98416 47318';

  const ownerId = newId();
  const mgr1Id = newId();
  const mgr2Id = newId();
  const p1Id = newId();
  const p2Id = newId();

  const ownerHash = bcrypt.hashSync(ownerPassword, 8);
  const mgrHash = bcrypt.hashSync('Manager@123', 8);
  const stuHash = bcrypt.hashSync('Student@123', 8);

  const users = [
    {
      id: ownerId,
      name: ownerName,
      email: ownerEmail,
      phone: ownerPhone,
      password_hash: ownerHash,
      role: 'owner',
      assigned_property_ids: [],
      permissions: {},
      is_active: true,
      created_at: now.toISOString(),
    },
    {
      id: mgr1Id,
      name: 'Karthikeyan S',
      email: 'manager1@stayease.com',
      phone: '+91 98416 47318',
      password_hash: mgrHash,
      role: 'manager',
      assigned_property_ids: [p1Id],
      permissions: { ...DEFAULT_MANAGER_PERMISSIONS },
      is_active: true,
      created_at: now.toISOString(),
    },
    {
      id: mgr2Id,
      name: 'Vignesh Kumar',
      email: 'manager2@stayease.com',
      phone: '+91 73972 23436',
      password_hash: mgrHash,
      role: 'manager',
      assigned_property_ids: [p2Id],
      permissions: { ...DEFAULT_MANAGER_PERMISSIONS },
      is_active: true,
      created_at: now.toISOString(),
    },
  ];

  const properties = [
    {
      id: p1Id,
      owner_id: ownerId,
      name: 'MyStayPG — Sea Breeze at OMR',
      address: 'Manavalan Garden, Plot No. 3, Majestic Layout, Semmancheri',
      city: 'Chennai, Tamil Nadu',
      total_floors: 4,
      contact_number: '+91 98416 47318',
      is_active: true,
      created_at: now.toISOString(),
    },
    {
      id: p2Id,
      owner_id: ownerId,
      name: 'MyStayPG — Ezy Connect',
      address: '1/198A, Aalamaram Bus Stop, OMR, Rajiv Gandhi Salai (Opp. TATA Showroom), Semmancheri',
      city: 'Chennai, Tamil Nadu',
      total_floors: 4,
      contact_number: '+91 73972 23436',
      is_active: true,
      created_at: now.toISOString(),
    },
  ];

  const roomSpecs = [
    [p1Id, '101', 1, 'quad', 7500],
    [p1Id, '102', 1, 'triple', 8500],
    [p1Id, '201', 2, 'double', 10000],
    [p1Id, '301', 3, 'single', 14000],
    [p2Id, '101', 1, 'quad', 7800],
    [p2Id, '102', 1, 'triple', 8800],
    [p2Id, '201', 2, 'double', 10500],
    [p2Id, '301', 3, 'single', 14500],
  ];

  const rooms = roomSpecs.map(([pid, room_number, floor, type, rent_amount]) => {
    const count = BED_COUNT_BY_TYPE[type];
    const beds = Array.from({ length: count }, (_, i) => ({
      bed_number: `B${i + 1}`,
      status: 'vacant',
      student_id: null,
    }));
    return {
      id: newId(),
      property_id: pid,
      room_number,
      floor,
      type,
      beds,
      rent_amount,
      is_active: true,
    };
  });

  const studentNames = [
    'Arjun Subramanian',
    'Praveen Raj',
    'Harish Natarajan',
    'Deepak Krishnan',
    'Sanjay Balasubramanian',
    'Naveen Kumar',
    'Rahul Venkatesh',
    'Surya Prakash',
    'Ashwin Sundaram',
    'Manoj Raghavan',
  ];

  const p1Slots = [];
  const p2Slots = [];
  for (const r of rooms) {
    for (const b of r.beds) {
      if (r.property_id === p1Id && p1Slots.length < 5) p1Slots.push([r, b.bed_number]);
      if (r.property_id === p2Id && p2Slots.length < 5) p2Slots.push([r, b.bed_number]);
    }
  }
  const slots = [...p1Slots, ...p2Slots];

  const curMonth = now.getUTCMonth() + 1;
  const curYear = now.getUTCFullYear();
  const prevMonth = curMonth === 1 ? 12 : curMonth - 1;
  const prevYear = curMonth === 1 ? curYear - 1 : curYear;

  const receiptSeq = { [p1Id]: 1, [p2Id]: 1 };
  const tenancies = [];
  const rent_invoices = [];
  const payments = [];
  const studentIds = [];

  studentNames.forEach((fullName, idx) => {
    const [roomObj, bedNum] = slots[idx];
    const propId = roomObj.property_id;
    const stuId = newId();
    studentIds.push([stuId, propId, fullName]);

    users.push({
      id: stuId,
      name: fullName,
      email: `student${idx + 1}@stayease.com`,
      phone: `+91 98400 10${String(idx).padStart(3, '0')}`,
      password_hash: stuHash,
      role: 'student',
      assigned_property_ids: [propId],
      emergency_contact: {
        name: `Parent of ${fullName.split(' ')[0]}`,
        relation: 'Parent',
        phone: `+91 99400 20${String(idx).padStart(3, '0')}`,
      },
      photo_url: '',
      is_active: true,
      created_at: now.toISOString(),
    });

    const targetBed = roomObj.beds.find((b) => b.bed_number === bedNum);
    if (targetBed) {
      targetBed.status = 'occupied';
      targetBed.student_id = stuId;
    }

    const rent = roomObj.rent_amount;
    const tenId = newId();
    tenancies.push({
      id: tenId,
      student_id: stuId,
      property_id: propId,
      room_id: roomObj.id,
      bed_id: bedNum,
      check_in_date: isoDate(addDays(now, -90)),
      check_out_date: null,
      status: 'active',
      monthly_rent: rent,
      security_deposit: 3000,
      created_at: now.toISOString(),
    });

    const prevDue = `${prevYear}-${String(prevMonth).padStart(2, '0')}-05`;
    const prevInvId = newId();
    rent_invoices.push({
      id: prevInvId,
      tenancy_id: tenId,
      student_id: stuId,
      property_id: propId,
      month: prevMonth,
      year: prevYear,
      amount: rent,
      due_date: prevDue,
      status: 'paid',
      paid_amount: rent,
      created_at: addDays(now, -30).toISOString(),
    });

    const seqPrev = receiptSeq[propId]++;
    const code = propId === p1Id ? 'SEAB' : 'EZYC';
    payments.push({
      id: newId(),
      invoice_id: prevInvId,
      student_id: stuId,
      property_id: propId,
      amount: rent,
      method: idx % 2 === 0 ? 'upi_online' : 'cash',
      status: 'success',
      transaction_ref: `TXN-${prevYear}${String(prevMonth).padStart(2, '0')}-${idx + 100}`,
      receipt_number: `RCPT-${code}-${prevYear}${String(prevMonth).padStart(2, '0')}-${String(seqPrev).padStart(4, '0')}`,
      recorded_by: idx % 2 === 0 ? stuId : propId === p1Id ? mgr1Id : mgr2Id,
      created_at: addDays(now, -25).toISOString(),
    });

    let curDue = `${curYear}-${String(curMonth).padStart(2, '0')}-05`;
    let invStatus = 'pending';
    let paidAmt = 0;
    if (idx < 4) {
      invStatus = 'paid';
      paidAmt = rent;
    } else if (idx < 7) {
      invStatus = curDue < todayStr ? 'overdue' : 'pending';
    } else {
      curDue = isoDate(addDays(now, 4));
    }

    const curInvId = newId();
    rent_invoices.push({
      id: curInvId,
      tenancy_id: tenId,
      student_id: stuId,
      property_id: propId,
      month: curMonth,
      year: curYear,
      amount: rent,
      due_date: curDue,
      status: invStatus,
      paid_amount: paidAmt,
      created_at: now.toISOString(),
    });

    if (invStatus === 'paid') {
      const seqCur = receiptSeq[propId]++;
      payments.push({
        id: newId(),
        invoice_id: curInvId,
        student_id: stuId,
        property_id: propId,
        amount: rent,
        method: idx % 2 === 0 ? 'upi_online' : 'bank_transfer',
        status: 'success',
        transaction_ref: `TXN-${curYear}${String(curMonth).padStart(2, '0')}-${idx + 200}`,
        receipt_number: `RCPT-${code}-${curYear}${String(curMonth).padStart(2, '0')}-${String(seqCur).padStart(4, '0')}`,
        recorded_by: ownerId,
        created_at: addDays(now, -2).toISOString(),
      });
    }
  });

  const expenses = [
    [p1Id, 'food', 24000, -10, 'Veg & Non-Veg kitchen groceries'],
    [p1Id, 'electricity', 9200, -6, 'TNEB AC & common area electricity bill'],
    [p1Id, 'salary', 18500, -3, 'Warden, cook & housekeeping staff salary'],
    [p2Id, 'food', 25500, -9, 'Monthly mess supplies (OMR Ezy Connect)'],
    [p2Id, 'water', 4500, -5, 'Metro water & RO plant servicing'],
    [p2Id, 'maintenance', 5200, -2, 'Lift & DG power backup servicing'],
  ].map(([pid, category, amount, offsetDays, description]) => ({
    id: newId(),
    property_id: pid,
    category,
    amount,
    date: isoDate(addDays(now, offsetDays)),
    description,
    recorded_by: ownerId,
  }));

  const complaints = [
    {
      id: newId(),
      student_id: studentIds[0][0],
      property_id: p1Id,
      category: 'Wi-Fi',
      title: 'High-speed Wi-Fi router reboot needed on 2nd floor',
      description: 'Evening speeds drop near Room 201 balcony side.',
      status: 'in_progress',
      assigned_to: 'Karthikeyan S',
      resolution_notes: 'Mesh extender firmware scheduled for update.',
      created_at: addDays(now, -3).toISOString(),
      resolved_at: null,
    },
    {
      id: newId(),
      student_id: studentIds[1][0],
      property_id: p1Id,
      category: 'Plumbing',
      title: 'Hot water geyser switch check in Room 101',
      description: 'Geyser indicator blinks intermittently.',
      status: 'pending',
      assigned_to: null,
      resolution_notes: '',
      created_at: addDays(now, -1).toISOString(),
      resolved_at: null,
    },
    {
      id: newId(),
      student_id: studentIds[5][0],
      property_id: p2Id,
      category: 'Electrical',
      title: 'AC remote battery replacement in Room 101',
      description: 'Split AC remote not responding.',
      status: 'resolved',
      assigned_to: 'Vignesh Kumar',
      resolution_notes: 'Replaced remote and tested cooling.',
      created_at: addDays(now, -5).toISOString(),
      resolved_at: addDays(now, -4).toISOString(),
    },
  ];

  const weeklyMeals = [
    ['Idli, Medu Vada, Sambar & Coconut Chutney', 'Steamed Rice, Sambar, Rasam, Aloo Fry, Curd', 'Chapati, Chicken Curry / Paneer Masala, Rice'],
    ['Pongal, Vada & Filter Coffee', 'Lemon Rice, Curd Rice, Egg / Veg Kurma, Fryums', 'Phulka, Dal Tadka, Jeera Rice'],
    ['Masala Dosa & Tomato Chutney', 'Veg Meals (Sambar, Karakozhambu, Poriyal, Buttermilk)', 'Chapati, Pepper Chicken / Mushroom Masala'],
    ['Poori & Aloo Masala', 'Rajma Chawal, Mix Veg, Papad', 'Dosa / Idiyappam, Veg Stew, Kurma'],
    ['Rava Upma & Kesari', 'Biryani (Chicken / Veg) with Raita & Boiled Egg', 'Phulka, Palak Paneer, Dal'],
    ['Aloo Paratha & Curd', 'Sambar Rice, Curd Rice, Potato Roast', 'Chapati, Chole Masala, Pulao'],
    ['Bread Omelette / Veg Sandwich & Tea', 'Sunday Special Non-Veg & Veg Feast', 'Light Rice, Rasam, Vegetable Fry'],
  ];

  const food_menus = [];
  weeklyMeals.forEach(([breakfast, lunch, dinner], dayOffset) => {
    const dStr = isoDate(addDays(now, dayOffset));
    for (const pid of [p1Id, p2Id]) {
      food_menus.push({
        id: newId(),
        property_id: pid,
        date: dStr,
        breakfast,
        lunch,
        dinner,
        is_special: dayOffset === 6,
        notes: dayOffset === 6 ? 'Sunday Special Veg & Non-Veg Menu' : 'Veg & Non-Veg options available',
      });
    }
  });

  const notices = [
    {
      id: newId(),
      property_id: p1Id,
      title: '₹1,000 Joining & Referral Bonus Offer',
      body: 'Refer your colleagues from Siruseri IT Park or OMR colleges to earn a ₹1,000 referral bonus upon check-in!',
      priority: 'normal',
      posted_by: mgr1Id,
      created_at: addDays(now, -2).toISOString(),
    },
    {
      id: newId(),
      property_id: p1Id,
      title: 'Monthly Rent Due Reminder (5th of Month)',
      body: 'Residents are requested to clear rent before the 5th via the Payments tab (UPI) or with the warden.',
      priority: 'urgent',
      posted_by: mgr1Id,
      created_at: addDays(now, -1).toISOString(),
    },
    {
      id: newId(),
      property_id: p2Id,
      title: 'Lift & Power Backup Routine Check',
      body: 'Preventive maintenance for the lift and DG power backup is scheduled this Saturday 11 AM–12 PM.',
      priority: 'normal',
      posted_by: mgr2Id,
      created_at: addDays(now, -1).toISOString(),
    },
  ];

  const leave_requests = [
    {
      id: newId(),
      student_id: studentIds[0][0],
      property_id: p1Id,
      from_date: isoDate(addDays(now, 5)),
      to_date: isoDate(addDays(now, 8)),
      reason: 'Weekend visit to hometown (Coimbatore)',
      status: 'pending',
      reviewed_by: null,
      created_at: now.toISOString(),
    },
  ];

  const visitors = [
    {
      id: newId(),
      property_id: p1Id,
      student_id: studentIds[0][0],
      visitor_name: 'Subramanian V',
      relation: 'Father',
      phone: '+91 98410 55667',
      in_time: new Date(now.getTime() - 3 * 3600 * 1000).toISOString(),
      out_time: new Date(now.getTime() - 1 * 3600 * 1000).toISOString(),
      purpose: 'Family visit',
      recorded_by: mgr1Id,
    },
  ];

  const maintenance_tasks = [
    {
      id: newId(),
      property_id: p1Id,
      title: 'Washing Machine Drum Cleaning (2nd Floor)',
      description: 'Routine descaling and spin balance check.',
      status: 'open',
      priority: 'high',
      assigned_to: 'Appliance Technician',
      due_date: isoDate(addDays(now, 3)),
      created_at: now.toISOString(),
    },
    {
      id: newId(),
      property_id: p2Id,
      title: 'CCTV Camera Lens Cleaning (Bike Parking)',
      description: 'Clean ground-floor parking CCTV domes.',
      status: 'in_progress',
      priority: 'medium',
      assigned_to: 'Security Vendor',
      due_date: isoDate(addDays(now, 4)),
      created_at: now.toISOString(),
    },
  ];

  const documents = [];
  const fileBuffers = new Map();
  const audit_logs = [
    {
      id: newId(),
      user_id: ownerId,
      action: 'seed',
      entity: 'system',
      entity_id: 'initial',
      details: { message: 'MyStayPG demo workspace initialized' },
      timestamp: now.toISOString(),
    },
  ];

  return {
    users,
    properties,
    rooms,
    tenancies,
    rent_invoices,
    payments,
    expenses,
    complaints,
    food_menus,
    notices,
    leave_requests,
    visitors,
    maintenance_tasks,
    documents,
    fileBuffers,
    audit_logs,
    receiptCounters: receiptSeq,
  };
}

const db = createSeedStore();

// ============================================================================
// Helpers: Auth, Scoping, Serialization, P&L, PDF/Excel Export
// ============================================================================
function getEffectivePermissions(user) {
  if (user.role === 'owner') {
    return Object.fromEntries(Object.keys(DEFAULT_MANAGER_PERMISSIONS).map((k) => [k, true]));
  }
  const perms = { ...DEFAULT_MANAGER_PERMISSIONS };
  for (const [k, v] of Object.entries(user.permissions || {})) {
    if (k in perms) perms[k] = Boolean(v);
  }
  return perms;
}

function publicUser(user) {
  if (!user) return null;
  const { password_hash, ...rest } = user;
  if (rest.role === 'manager') {
    rest.permissions = getEffectivePermissions(user);
  }
  return rest;
}

function signAccessToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, type: 'access' }, JWT_SECRET, { expiresIn: '2h' });
}

function signRefreshToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, type: 'refresh' }, JWT_REFRESH_SECRET, { expiresIn: '7d' });
}

function logAudit(userId, action, entity, entityId, details = {}) {
  db.audit_logs.unshift({
    id: newId(),
    user_id: userId,
    action,
    entity,
    entity_id: String(entityId || ''),
    details,
    timestamp: new Date().toISOString(),
  });
}

function refreshOverdueInvoices() {
  const today = isoDate(new Date());
  for (const inv of db.rent_invoices) {
    if ((inv.status === 'pending' || inv.status === 'partial') && inv.due_date < today) {
      inv.status = 'overdue';
    }
  }
}

function getScopedPropertyIds(user, requestedPropertyId = null) {
  if (user.role === 'owner') {
    const owned = db.properties.filter((p) => p.owner_id === user.id);
    if (requestedPropertyId) {
      const match = owned.find((p) => p.id === requestedPropertyId);
      if (!match) {
        const err = new Error('Property not found');
        err.status = 404;
        throw err;
      }
      return [match.id];
    }
    return owned.map((p) => p.id);
  }
  if (user.role === 'manager') {
    const assigned = user.assigned_property_ids || [];
    if (requestedPropertyId) {
      if (!assigned.includes(requestedPropertyId)) {
        const err = new Error('Building is not assigned to this manager');
        err.status = 403;
        throw err;
      }
      return [requestedPropertyId];
    }
    return assigned;
  }
  const err = new Error('Role cannot scope properties');
  err.status = 403;
  throw err;
}

function assertPropertyInScope(user, propertyId) {
  const prop = db.properties.find((p) => p.id === propertyId);
  if (!prop) {
    const err = new Error('Property not found');
    err.status = 404;
    throw err;
  }
  if (user.role === 'owner') {
    if (prop.owner_id !== user.id) {
      const err = new Error('Property not owned by user');
      err.status = 403;
      throw err;
    }
    return prop.id;
  }
  if (user.role === 'manager') {
    if (!(user.assigned_property_ids || []).includes(prop.id)) {
      const err = new Error('You are not assigned to this building');
      err.status = 403;
      throw err;
    }
    return prop.id;
  }
  const err = new Error('Access denied');
  err.status = 403;
  throw err;
}

function generateReceiptNumber(propertyId, propertyName) {
  const now = new Date();
  const ym = `${now.getUTCFullYear()}${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const code = propertyName.toLowerCase().includes('ezy') ? 'EZYC' : 'SEAB';
  db.receiptCounters[propertyId] = (db.receiptCounters[propertyId] || 0) + 1;
  return `RCPT-${code}-${ym}-${String(db.receiptCounters[propertyId]).padStart(4, '0')}`;
}

function applyPaymentToInvoice(invoice, amount, method, transactionRef, recordedBy) {
  const prop = db.properties.find((p) => p.id === invoice.property_id);
  const receiptNumber = generateReceiptNumber(invoice.property_id, prop ? prop.name : 'PG');
  const payDoc = {
    id: newId(),
    invoice_id: invoice.id,
    student_id: invoice.student_id,
    property_id: invoice.property_id,
    amount: Number(amount),
    method,
    status: 'success',
    transaction_ref: transactionRef,
    receipt_number: receiptNumber,
    recorded_by: recordedBy,
    created_at: new Date().toISOString(),
  };
  db.payments.unshift(payDoc);

  const newPaid = Math.round((Number(invoice.paid_amount || 0) + Number(amount)) * 100) / 100;
  invoice.paid_amount = newPaid;
  invoice.status = newPaid >= Number(invoice.amount) ? 'paid' : 'partial';
  return payDoc;
}

function computePnlData(propertyIds) {
  if (!propertyIds.length) {
    return {
      summary: { total_revenue: 0, total_expenses: 0, net_profit: 0 },
      monthly: [],
      by_property: [],
      expense_by_category: [],
    };
  }
  const propSet = new Set(propertyIds);
  const props = db.properties.filter((p) => propSet.has(p.id));
  const propMap = Object.fromEntries(props.map((p) => [p.id, p.name]));

  const monthlyRev = {};
  const monthlyExp = {};
  const propRev = {};
  const propExp = {};
  const catExp = {};

  for (const p of db.payments) {
    if (!propSet.has(p.property_id) || p.status !== 'success') continue;
    const amt = Number(p.amount || 0);
    const ym = String(p.created_at || '').slice(0, 7) || 'Unknown';
    monthlyRev[ym] = (monthlyRev[ym] || 0) + amt;
    propRev[p.property_id] = (propRev[p.property_id] || 0) + amt;
  }

  for (const e of db.expenses) {
    if (!propSet.has(e.property_id)) continue;
    const amt = Number(e.amount || 0);
    const ym = String(e.date || '').slice(0, 7) || 'Unknown';
    monthlyExp[ym] = (monthlyExp[ym] || 0) + amt;
    propExp[e.property_id] = (propExp[e.property_id] || 0) + amt;
    const cat = e.category || 'other';
    catExp[cat] = (catExp[cat] || 0) + amt;
  }

  const allMonths = Array.from(new Set([...Object.keys(monthlyRev), ...Object.keys(monthlyExp)])).sort();
  const monthly = allMonths.map((m) => {
    const rev = Math.round((monthlyRev[m] || 0) * 100) / 100;
    const exp = Math.round((monthlyExp[m] || 0) * 100) / 100;
    return { month: m, revenue: rev, expenses: exp, profit: Math.round((rev - exp) * 100) / 100 };
  });

  const by_property = Object.entries(propMap).map(([pid, pname]) => {
    const rev = Math.round((propRev[pid] || 0) * 100) / 100;
    const exp = Math.round((propExp[pid] || 0) * 100) / 100;
    return {
      property_id: pid,
      property_name: pname,
      revenue: rev,
      expenses: exp,
      profit: Math.round((rev - exp) * 100) / 100,
    };
  });

  const total_revenue = Math.round(Object.values(propRev).reduce((a, b) => a + b, 0) * 100) / 100;
  const total_expenses = Math.round(Object.values(propExp).reduce((a, b) => a + b, 0) * 100) / 100;
  const expense_by_category = Object.entries(catExp)
    .map(([category, amount]) => ({ category, amount: Math.round(amount * 100) / 100 }))
    .sort((a, b) => b.amount - a.amount);

  return {
    summary: {
      total_revenue,
      total_expenses,
      net_profit: Math.round((total_revenue - total_expenses) * 100) / 100,
    },
    monthly,
    by_property,
    expense_by_category,
  };
}

function buildPdfBuffer(renderFn) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 45 });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    renderFn(doc);
    doc.end();
  });
}

// ============================================================================
// Express App & Middleware
// ============================================================================
const app = express();
app.use(express.json({ limit: '5mb' }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
});

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json(fail('Authentication credentials were not provided'));
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    if (payload.type !== 'access' || !payload.sub) {
      return res.status(401).json(fail('Invalid token payload'));
    }
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json(fail('User not found'));
    if (!user.is_active) return res.status(403).json(fail('User account is inactive'));
    req.user = user;
    next();
  } catch {
    return res.status(401).json(fail('Invalid or expired access token'));
  }
}

function requireRoles(...roles) {
  return (req, res, next) => {
    requireAuth(req, res, () => {
      if (!roles.includes(req.user.role)) {
        return res.status(403).json(fail('You do not have permission to access this resource'));
      }
      next();
    });
  };
}

function requireManagerPermission(permKey) {
  return (req, res, next) => {
    requireRoles('owner', 'manager')(req, res, () => {
      if (req.user.role === 'owner') return next();
      const perms = getEffectivePermissions(req.user);
      if (!perms[permKey]) {
        return res.status(403).json(fail(`Manager permission '${permKey}' is disabled by owner`));
      }
      next();
    });
  };
}

function wrap(handler) {
  return async (req, res, next) => {
    try {
      await handler(req, res, next);
    } catch (err) {
      const status = err.status || 500;
      res.status(status).json(fail(err.message || 'Internal server error'));
    }
  };
}

// ============================================================================
// API v1 Routes
// ============================================================================
const api = express.Router();

api.get('/health', (_req, res) => {
  res.json(success({ status: 'ok', database: 'in-memory', db_connection: 'connected' }, 'StayEase API is running'));
});

// --- Auth ---
api.post('/auth/login', (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const password = String(req.body?.password || '');
  const user = db.users.find((u) => u.email === email);
  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json(fail('Invalid email or password'));
  }
  if (!user.is_active) {
    return res.status(403).json(fail('Account is deactivated. Please contact your PG administrator.'));
  }
  logAudit(user.id, 'login', 'user', user.id, { role: user.role });
  return res.json(
    success(
      {
        access_token: signAccessToken(user),
        refresh_token: signRefreshToken(user),
        token_type: 'bearer',
        user: publicUser(user),
      },
      'Login successful',
    ),
  );
});

api.post('/auth/refresh', (req, res) => {
  const refreshToken = String(req.body?.refresh_token || '');
  try {
    const decoded = jwt.verify(refreshToken, JWT_REFRESH_SECRET);
    if (decoded.type !== 'refresh' || !decoded.sub) {
      return res.status(401).json(fail('Invalid refresh token'));
    }
    const user = db.users.find((u) => u.id === decoded.sub);
    if (!user || !user.is_active) {
      return res.status(401).json(fail('User unavailable'));
    }
    return res.json(
      success(
        {
          access_token: signAccessToken(user),
          refresh_token: signRefreshToken(user),
          token_type: 'bearer',
          user: publicUser(user),
        },
        'Token refreshed',
      ),
    );
  } catch {
    return res.status(401).json(fail('Invalid or expired refresh token'));
  }
});

api.get('/auth/me', requireAuth, (req, res) => {
  res.json(success(publicUser(req.user), 'Current user profile'));
});

api.patch('/auth/me', requireAuth, (req, res) => {
  const { phone, photo_url, emergency_contact } = req.body || {};
  const updates = {};
  if (phone !== undefined && phone !== null) {
    req.user.phone = String(phone).trim();
    updates.phone = req.user.phone;
  }
  if (photo_url !== undefined && photo_url !== null) {
    req.user.photo_url = String(photo_url).trim();
    updates.photo_url = req.user.photo_url;
  }
  if (emergency_contact !== undefined && emergency_contact !== null) {
    req.user.emergency_contact = emergency_contact;
    updates.emergency_contact = emergency_contact;
  }
  if (Object.keys(updates).length) {
    logAudit(req.user.id, 'update_profile', 'user', req.user.id, updates);
  }
  res.json(success(publicUser(req.user), Object.keys(updates).length ? 'Profile updated' : 'No changes supplied'));
});

api.post('/auth/change-password', requireAuth, (req, res) => {
  const { current_password, new_password } = req.body || {};
  if (!bcrypt.compareSync(String(current_password || ''), req.user.password_hash)) {
    return res.status(400).json(fail('Current password is incorrect'));
  }
  req.user.password_hash = bcrypt.hashSync(String(new_password || ''), 8);
  logAudit(req.user.id, 'change_password', 'user', req.user.id, {});
  res.json(success(null, 'Password changed successfully'));
});

// --- Dashboards ---
api.get('/dashboard/student', requireRoles('student'), (req, res) => {
  refreshOverdueInvoices();
  const stuId = req.user.id;
  const tenancy = db.tenancies.find((t) => t.student_id === stuId && t.status === 'active') || null;
  let propDoc = null;
  let roomDoc = null;
  if (tenancy) {
    propDoc = db.properties.find((p) => p.id === tenancy.property_id) || null;
    roomDoc = db.rooms.find((r) => r.id === tenancy.room_id) || null;
  } else if (req.user.assigned_property_ids?.length) {
    propDoc = db.properties.find((p) => p.id === req.user.assigned_property_ids[0]) || null;
  }

  const invoices = db.rent_invoices
    .filter((i) => i.student_id === stuId)
    .sort((a, b) => (b.year - a.year) || (b.month - a.month));
  const upcomingInvoice =
    invoices.find((i) => ['pending', 'partial', 'overdue'].includes(i.status)) || invoices[0] || null;

  const openComplaints = db.complaints.filter(
    (c) => c.student_id === stuId && ['pending', 'in_progress'].includes(c.status),
  ).length;

  let recentNotices = [];
  const emergencyContacts = { owner: null, wardens: [] };
  if (propDoc) {
    recentNotices = db.notices
      .filter((n) => n.property_id === propDoc.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 5);
    const owner = db.users.find((u) => u.id === propDoc.owner_id);
    if (owner) {
      emergencyContacts.owner = { name: owner.name, phone: owner.phone, email: owner.email };
    }
    emergencyContacts.wardens = db.users
      .filter((u) => u.role === 'manager' && u.is_active && (u.assigned_property_ids || []).includes(propDoc.id))
      .map((w) => ({ name: w.name, phone: w.phone, email: w.email }));
  }

  res.json(
    success(
      {
        tenancy,
        property: propDoc,
        room: roomDoc,
        upcoming_invoice: upcomingInvoice,
        open_complaints: openComplaints,
        recent_notices: recentNotices,
        emergency_contacts: emergencyContacts,
      },
      'Student dashboard loaded',
    ),
  );
});

api.get(
  '/dashboard/manager',
  requireRoles('manager', 'owner'),
  wrap((req, res) => {
    refreshOverdueInvoices();
    const propIds = getScopedPropertyIds(req.user, req.query.property_id || null);
    if (!propIds.length) {
      return res.json(
        success(
          {
            total_students: 0,
            total_rooms: 0,
            occupied_beds: 0,
            vacant_beds: 0,
            occupancy_rate: 0,
            pending_rent_total: 0,
            overdue_invoices: 0,
            open_complaints: 0,
            pending_leaves: 0,
            open_maintenance: 0,
          },
          'Manager dashboard loaded',
        ),
      );
    }
    const propSet = new Set(propIds);
    const rooms = db.rooms.filter((r) => propSet.has(r.property_id) && r.is_active);
    const totalBeds = rooms.reduce((acc, r) => acc + r.beds.length, 0);
    const occupiedBeds = rooms.reduce(
      (acc, r) => acc + r.beds.filter((b) => b.status === 'occupied').length,
      0,
    );
    const vacantBeds = Math.max(0, totalBeds - occupiedBeds);
    const activeStudents = db.tenancies.filter((t) => propSet.has(t.property_id) && t.status === 'active').length;
    const unpaid = db.rent_invoices.filter(
      (i) => propSet.has(i.property_id) && ['pending', 'partial', 'overdue'].includes(i.status),
    );
    const pendingRent = Math.round(
      unpaid.reduce((acc, i) => acc + Math.max(0, Number(i.amount) - Number(i.paid_amount || 0)), 0) * 100,
    ) / 100;
    const overdueCount = unpaid.filter((i) => i.status === 'overdue').length;
    const openComplaints = db.complaints.filter(
      (c) => propSet.has(c.property_id) && ['pending', 'in_progress'].includes(c.status),
    ).length;
    const pendingLeaves = db.leave_requests.filter(
      (l) => propSet.has(l.property_id) && l.status === 'pending',
    ).length;
    const openMaintenance = db.maintenance_tasks.filter(
      (m) => propSet.has(m.property_id) && ['open', 'in_progress'].includes(m.status),
    ).length;

    res.json(
      success(
        {
          total_students: activeStudents,
          total_rooms: rooms.length,
          occupied_beds: occupiedBeds,
          vacant_beds: vacantBeds,
          occupancy_rate: totalBeds ? Math.round((occupiedBeds / totalBeds) * 1000) / 10 : 0,
          pending_rent_total: pendingRent,
          overdue_invoices: overdueCount,
          open_complaints: openComplaints,
          pending_leaves: pendingLeaves,
          open_maintenance: openMaintenance,
        },
        'Manager dashboard loaded',
      ),
    );
  }),
);

api.get(
  '/dashboard/owner',
  requireRoles('owner'),
  wrap((req, res) => {
    refreshOverdueInvoices();
    const propIds = getScopedPropertyIds(req.user, req.query.property_id || null);
    const propSet = new Set(propIds);
    const props = db.properties.filter((p) => propSet.has(p.id) && p.is_active);
    const rooms = db.rooms.filter((r) => propSet.has(r.property_id) && r.is_active);

    const totalBeds = rooms.reduce((acc, r) => acc + r.beds.length, 0);
    const occupiedBeds = rooms.reduce(
      (acc, r) => acc + r.beds.filter((b) => b.status === 'occupied').length,
      0,
    );
    const vacantBeds = Math.max(0, totalBeds - occupiedBeds);
    const activeStudents = db.tenancies.filter((t) => propSet.has(t.property_id) && t.status === 'active').length;
    const openComplaints = db.complaints.filter(
      (c) => propSet.has(c.property_id) && ['pending', 'in_progress'].includes(c.status),
    ).length;

    const now = new Date();
    const monthPrefix = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
    const monthlyRevenue = Math.round(
      db.payments
        .filter((p) => propSet.has(p.property_id) && p.status === 'success' && String(p.created_at).startsWith(monthPrefix))
        .reduce((acc, p) => acc + Number(p.amount || 0), 0) * 100,
    ) / 100;

    const occupancyByBuilding = props.map((p) => {
      const pRooms = rooms.filter((r) => r.property_id === p.id);
      const pTotal = pRooms.reduce((acc, r) => acc + r.beds.length, 0);
      const pOcc = pRooms.reduce((acc, r) => acc + r.beds.filter((b) => b.status === 'occupied').length, 0);
      return {
        property_id: p.id,
        name: p.name,
        occupied: pOcc,
        vacant: Math.max(0, pTotal - pOcc),
        total: pTotal,
        rate: pTotal ? Math.round((pOcc / pTotal) * 1000) / 10 : 0,
      };
    });

    const pnl = computePnlData(propIds);

    res.json(
      success(
        {
          total_buildings: props.length,
          total_students: activeStudents,
          total_beds: totalBeds,
          occupied_beds: occupiedBeds,
          vacant_beds: vacantBeds,
          occupancy_rate: totalBeds ? Math.round((occupiedBeds / totalBeds) * 1000) / 10 : 0,
          monthly_revenue: monthlyRevenue,
          open_complaints: openComplaints,
          occupancy_by_building: occupancyByBuilding,
          pnl,
        },
        'Owner dashboard loaded',
      ),
    );
  }),
);

// --- Properties ---
api.get(
  '/properties',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const includeInactive = req.query.include_inactive === 'true';
    const propIds = new Set(getScopedPropertyIds(req.user));
    const props = db.properties
      .filter((p) => propIds.has(p.id) && (includeInactive || p.is_active))
      .map((p) => {
        const rooms = db.rooms.filter((r) => r.property_id === p.id && r.is_active);
        const totalBeds = rooms.reduce((acc, r) => acc + r.beds.length, 0);
        const occupiedBeds = rooms.reduce(
          (acc, r) => acc + r.beds.filter((b) => b.status === 'occupied').length,
          0,
        );
        return {
          ...p,
          total_rooms: rooms.length,
          total_beds: totalBeds,
          occupied_beds: occupiedBeds,
          vacant_beds: Math.max(0, totalBeds - occupiedBeds),
          occupancy_rate: totalBeds ? Math.round((occupiedBeds / totalBeds) * 1000) / 10 : 0,
        };
      });
    res.json(success(props, 'Properties fetched'));
  }),
);

api.post('/properties', requireRoles('owner'), (req, res) => {
  const { name, address, city, total_floors, contact_number } = req.body || {};
  const doc = {
    id: newId(),
    owner_id: req.user.id,
    name: String(name || '').trim(),
    address: String(address || '').trim(),
    city: String(city || '').trim(),
    total_floors: Number(total_floors || 1),
    contact_number: String(contact_number || '').trim(),
    is_active: true,
    created_at: new Date().toISOString(),
  };
  db.properties.unshift(doc);
  logAudit(req.user.id, 'create', 'property', doc.id, { name: doc.name });
  res.status(201).json(success(doc, 'Property created'));
});

api.get(
  '/properties/:id',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const propId = assertPropertyInScope(req.user, req.params.id);
    const prop = db.properties.find((p) => p.id === propId);
    res.json(success(prop, 'Property fetched'));
  }),
);

api.patch(
  '/properties/:id',
  requireRoles('owner'),
  wrap((req, res) => {
    const propId = assertPropertyInScope(req.user, req.params.id);
    const prop = db.properties.find((p) => p.id === propId);
    const allowed = ['name', 'address', 'city', 'total_floors', 'contact_number', 'is_active'];
    const updates = {};
    for (const k of allowed) {
      if (req.body?.[k] !== undefined && req.body?.[k] !== null) {
        prop[k] = req.body[k];
        updates[k] = req.body[k];
      }
    }
    if (Object.keys(updates).length) logAudit(req.user.id, 'update', 'property', propId, updates);
    res.json(success(prop, 'Property updated'));
  }),
);

api.delete(
  '/properties/:id',
  requireRoles('owner'),
  wrap((req, res) => {
    const propId = assertPropertyInScope(req.user, req.params.id);
    const prop = db.properties.find((p) => p.id === propId);
    prop.is_active = false;
    logAudit(req.user.id, 'deactivate', 'property', propId, {});
    res.json(success({ id: propId, is_active: false }, 'Property deactivated'));
  }),
);

// --- Managers ---
api.get('/managers', requireRoles('owner'), (req, res) => {
  const propMap = Object.fromEntries(db.properties.filter((p) => p.owner_id === req.user.id).map((p) => [p.id, p.name]));
  const managers = db.users
    .filter((u) => u.role === 'manager')
    .map((m) => {
      const data = publicUser(m);
      data.assigned_property_names = (data.assigned_property_ids || []).map((pid) => propMap[pid] || 'Unknown');
      return data;
    });
  res.json(success(managers, 'Managers fetched'));
});

api.post('/managers', requireRoles('owner'), (req, res) => {
  const { name, email, phone, password, assigned_property_ids = [], permissions } = req.body || {};
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (db.users.some((u) => u.email === cleanEmail)) {
    return res.status(409).json(fail('Email is already registered'));
  }
  const perms = { ...DEFAULT_MANAGER_PERMISSIONS };
  if (permissions) {
    for (const [k, v] of Object.entries(permissions)) {
      if (k in perms) perms[k] = Boolean(v);
    }
  }
  const doc = {
    id: newId(),
    name: String(name || '').trim(),
    email: cleanEmail,
    phone: String(phone || '').trim(),
    password_hash: bcrypt.hashSync(String(password || 'Manager@123'), 8),
    role: 'manager',
    assigned_property_ids: Array.isArray(assigned_property_ids) ? assigned_property_ids : [],
    permissions: perms,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  db.users.unshift(doc);
  logAudit(req.user.id, 'create', 'manager', doc.id, { email: cleanEmail });
  res.status(201).json(success(publicUser(doc), 'Manager created'));
});

api.patch('/managers/:id', requireRoles('owner'), (req, res) => {
  const mgr = db.users.find((u) => u.id === req.params.id && u.role === 'manager');
  if (!mgr) return res.status(404).json(fail('Manager not found'));
  const { name, phone, is_active, assigned_property_ids, permissions } = req.body || {};
  if (name !== undefined && name !== null) mgr.name = String(name).trim();
  if (phone !== undefined && phone !== null) mgr.phone = String(phone).trim();
  if (is_active !== undefined && is_active !== null) mgr.is_active = Boolean(is_active);
  if (Array.isArray(assigned_property_ids)) mgr.assigned_property_ids = assigned_property_ids;
  if (permissions) {
    const perms = { ...DEFAULT_MANAGER_PERMISSIONS, ...(mgr.permissions || {}) };
    for (const [k, v] of Object.entries(permissions)) {
      if (k in perms) perms[k] = Boolean(v);
    }
    mgr.permissions = perms;
  }
  logAudit(req.user.id, 'update', 'manager', mgr.id, {});
  res.json(success(publicUser(mgr), 'Manager updated'));
});

api.patch('/managers/:id/permissions', requireRoles('owner'), (req, res) => {
  const mgr = db.users.find((u) => u.id === req.params.id && u.role === 'manager');
  if (!mgr) return res.status(404).json(fail('Manager not found'));
  const perms = { ...DEFAULT_MANAGER_PERMISSIONS, ...(mgr.permissions || {}) };
  for (const [k, v] of Object.entries(req.body?.permissions || {})) {
    if (k in perms) perms[k] = Boolean(v);
  }
  mgr.permissions = perms;
  logAudit(req.user.id, 'update_permissions', 'manager', mgr.id, perms);
  res.json(success(publicUser(mgr), 'Permissions updated'));
});

// --- Rooms ---
api.get(
  '/rooms',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
    const includeInactive = req.query.include_inactive === 'true';
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));

    const list = db.rooms
      .filter((r) => propIds.has(r.property_id) && (includeInactive || r.is_active))
      .sort((a, b) => (a.floor - b.floor) || a.room_number.localeCompare(b.room_number))
      .map((r) => {
        const beds = r.beds.map((b) => ({
          ...b,
          student_name: b.student_id ? stuMap[b.student_id] || null : null,
        }));
        return {
          ...r,
          property_name: propMap[r.property_id] || '',
          beds,
          occupied_beds: beds.filter((b) => b.status === 'occupied').length,
          vacant_beds: beds.filter((b) => b.status === 'vacant').length,
        };
      });
    res.json(success(list, 'Rooms fetched'));
  }),
);

api.post(
  '/rooms',
  requireManagerPermission('can_manage_rooms'),
  wrap((req, res) => {
    const { property_id, room_number, floor, type, rent_amount } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    const roomNum = String(room_number || '').trim();
    if (db.rooms.some((r) => r.property_id === propId && r.room_number === roomNum)) {
      return res.status(409).json(fail('Room number already exists in this building'));
    }
    const count = BED_COUNT_BY_TYPE[type] || 2;
    const doc = {
      id: newId(),
      property_id: propId,
      room_number: roomNum,
      floor: Number(floor || 1),
      type,
      beds: Array.from({ length: count }, (_, i) => ({
        bed_number: `B${i + 1}`,
        status: 'vacant',
        student_id: null,
      })),
      rent_amount: Number(rent_amount || 0),
      is_active: true,
    };
    db.rooms.push(doc);
    logAudit(req.user.id, 'create', 'room', doc.id, { room_number: roomNum });
    res.status(201).json(success(doc, 'Room created'));
  }),
);

api.patch(
  '/rooms/:id',
  requireManagerPermission('can_manage_rooms'),
  wrap((req, res) => {
    const room = db.rooms.find((r) => r.id === req.params.id);
    if (!room) return res.status(404).json(fail('Room not found'));
    assertPropertyInScope(req.user, room.property_id);
    const { room_number, floor, type, rent_amount, is_active } = req.body || {};
    if (type && type !== room.type) {
      if (room.beds.some((b) => b.status === 'occupied')) {
        return res.status(400).json(fail('Cannot change room type while beds are occupied'));
      }
      room.type = type;
      const count = BED_COUNT_BY_TYPE[type] || 2;
      room.beds = Array.from({ length: count }, (_, i) => ({
        bed_number: `B${i + 1}`,
        status: 'vacant',
        student_id: null,
      }));
    }
    if (room_number !== undefined) room.room_number = String(room_number).trim();
    if (floor !== undefined) room.floor = Number(floor);
    if (rent_amount !== undefined) room.rent_amount = Number(rent_amount);
    if (is_active !== undefined) room.is_active = Boolean(is_active);
    logAudit(req.user.id, 'update', 'room', room.id, {});
    res.json(success(room, 'Room updated'));
  }),
);

api.patch(
  '/rooms/:id/beds',
  requireManagerPermission('can_manage_rooms'),
  wrap((req, res) => {
    const room = db.rooms.find((r) => r.id === req.params.id);
    if (!room) return res.status(404).json(fail('Room not found'));
    assertPropertyInScope(req.user, room.property_id);
    const { bed_number, status, student_id } = req.body || {};
    const target = room.beds.find((b) => b.bed_number === bed_number);
    if (!target) return res.status(404).json(fail('Bed not found in room'));
    if (status === 'vacant') {
      const activeTen = db.tenancies.find(
        (t) => t.room_id === room.id && t.bed_id === bed_number && t.status === 'active',
      );
      if (activeTen) {
        return res.status(400).json(fail('Bed has an active tenancy. Please use Check-out to vacate.'));
      }
      target.status = 'vacant';
      target.student_id = null;
    } else {
      if (!student_id) return res.status(400).json(fail('student_id required to occupy bed'));
      const stu = db.users.find((u) => u.id === student_id && u.role === 'student');
      if (!stu) return res.status(404).json(fail('Student not found'));
      target.status = 'occupied';
      target.student_id = stu.id;
    }
    logAudit(req.user.id, 'update_bed', 'room', room.id, { bed: bed_number, status });
    res.json(success(room, 'Bed status updated'));
  }),
);

// --- Students ---
api.get(
  '/students',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const propIds = getScopedPropertyIds(req.user, req.query.property_id || null);
    const propSet = new Set(propIds);
    const search = String(req.query.search || '').trim().toLowerCase();
    const isActiveParam = req.query.is_active;

    let students = db.users.filter((u) => u.role === 'student');
    if (req.user.role === 'manager' || req.query.property_id) {
      students = students.filter((s) => (s.assigned_property_ids || []).some((pid) => propSet.has(pid)));
    }
    if (isActiveParam !== undefined && isActiveParam !== '') {
      const wantActive = isActiveParam === 'true';
      students = students.filter((s) => s.is_active === wantActive);
    }
    if (search) {
      students = students.filter(
        (s) =>
          s.name.toLowerCase().includes(search) ||
          s.email.toLowerCase().includes(search) ||
          s.phone.toLowerCase().includes(search),
      );
    }

    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const roomMap = Object.fromEntries(db.rooms.map((r) => [r.id, r.room_number]));
    const result = students.map((s) => {
      const item = publicUser(s);
      const ten = db.tenancies.find((t) => t.student_id === s.id && t.status === 'active');
      if (ten) {
        item.active_tenancy = {
          tenancy_id: ten.id,
          property_id: ten.property_id,
          property_name: propMap[ten.property_id] || '',
          room_id: ten.room_id,
          room_number: roomMap[ten.room_id] || '',
          bed_id: ten.bed_id,
          monthly_rent: ten.monthly_rent,
        };
      } else {
        item.active_tenancy = null;
        const assigned = item.assigned_property_ids || [];
        item.property_name = assigned.length ? propMap[assigned[0]] || '' : '';
      }
      return item;
    });
    res.json(success(result, 'Students fetched'));
  }),
);

api.post(
  '/students',
  requireManagerPermission('can_manage_students'),
  wrap((req, res) => {
    const { name, email, phone, password, property_id, emergency_contact } = req.body || {};
    const cleanEmail = String(email || '').toLowerCase().trim();
    if (db.users.some((u) => u.email === cleanEmail)) {
      return res.status(409).json(fail('Email is already registered'));
    }
    let assigned = [];
    if (property_id) {
      assigned = [assertPropertyInScope(req.user, property_id)];
    } else if (req.user.role === 'manager') {
      const mgrProps = getScopedPropertyIds(req.user);
      if (!mgrProps.length) return res.status(400).json(fail('Manager has no assigned building'));
      assigned = [mgrProps[0]];
    }
    const doc = {
      id: newId(),
      name: String(name || '').trim(),
      email: cleanEmail,
      phone: String(phone || '').trim(),
      password_hash: bcrypt.hashSync(String(password || 'Student@123'), 8),
      role: 'student',
      assigned_property_ids: assigned,
      emergency_contact: emergency_contact || {},
      photo_url: '',
      is_active: true,
      created_at: new Date().toISOString(),
    };
    db.users.unshift(doc);
    logAudit(req.user.id, 'create', 'student', doc.id, { email: cleanEmail });
    res.status(201).json(success(publicUser(doc), 'Student registered'));
  }),
);

api.patch(
  '/students/:id',
  requireManagerPermission('can_manage_students'),
  wrap((req, res) => {
    const stu = db.users.find((u) => u.id === req.params.id && u.role === 'student');
    if (!stu) return res.status(404).json(fail('Student not found'));
    if (req.user.role === 'manager') {
      const allowed = new Set(getScopedPropertyIds(req.user));
      if (!(stu.assigned_property_ids || []).some((pid) => allowed.has(pid))) {
        return res.status(403).json(fail('Student is outside your assigned buildings'));
      }
    }
    const { name, phone, is_active, emergency_contact, property_id } = req.body || {};
    if (name !== undefined && name !== null) stu.name = String(name).trim();
    if (phone !== undefined && phone !== null) stu.phone = String(phone).trim();
    if (is_active !== undefined && is_active !== null) stu.is_active = Boolean(is_active);
    if (emergency_contact !== undefined && emergency_contact !== null) stu.emergency_contact = emergency_contact;
    if (property_id) stu.assigned_property_ids = [assertPropertyInScope(req.user, property_id)];
    logAudit(req.user.id, 'update', 'student', stu.id, {});
    res.json(success(publicUser(stu), 'Student updated'));
  }),
);

// --- Tenancies ---
api.get(
  '/tenancies',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
    const statusFilter = req.query.status || null;
    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u]));
    const roomMap = Object.fromEntries(db.rooms.map((r) => [r.id, r]));
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p]));

    const list = db.tenancies
      .filter((t) => propIds.has(t.property_id) && (!statusFilter || t.status === statusFilter))
      .sort((a, b) => String(b.check_in_date).localeCompare(String(a.check_in_date)))
      .map((t) => {
        const stu = stuMap[t.student_id] || {};
        const rm = roomMap[t.room_id] || {};
        const pr = propMap[t.property_id] || {};
        return {
          ...t,
          student_name: stu.name || '',
          student_email: stu.email || '',
          student_phone: stu.phone || '',
          room_number: rm.room_number || '',
          property_name: pr.name || '',
        };
      });
    res.json(success(list, 'Tenancies fetched'));
  }),
);

api.post(
  '/tenancies/check-in',
  requireManagerPermission('can_manage_students'),
  wrap((req, res) => {
    const { student_id, property_id, room_id, bed_id, check_in_date, monthly_rent, security_deposit } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    const stu = db.users.find((u) => u.id === student_id && u.role === 'student');
    if (!stu || !stu.is_active) return res.status(404).json(fail('Active student not found'));
    if (db.tenancies.some((t) => t.student_id === stu.id && t.status === 'active')) {
      return res.status(409).json(fail('Student already has an active tenancy'));
    }
    const room = db.rooms.find((r) => r.id === room_id && r.property_id === propId && r.is_active);
    if (!room) return res.status(404).json(fail('Room not found in selected property'));
    const bed = room.beds.find((b) => b.bed_number === bed_id);
    if (!bed) return res.status(404).json(fail('Bed not found in room'));
    if (bed.status !== 'vacant') return res.status(409).json(fail('Selected bed is already occupied'));

    bed.status = 'occupied';
    bed.student_id = stu.id;
    stu.assigned_property_ids = [propId];

    const doc = {
      id: newId(),
      student_id: stu.id,
      property_id: propId,
      room_id: room.id,
      bed_id,
      check_in_date: check_in_date || isoDate(new Date()),
      check_out_date: null,
      status: 'active',
      monthly_rent: Number(monthly_rent || room.rent_amount),
      security_deposit: Number(security_deposit || 0),
      created_at: new Date().toISOString(),
    };
    db.tenancies.unshift(doc);
    logAudit(req.user.id, 'check_in', 'tenancy', doc.id, {
      student_id: stu.id,
      room: room.room_number,
      bed: bed_id,
    });
    res.status(201).json(success(doc, 'Student checked in successfully'));
  }),
);

api.post(
  '/tenancies/:id/check-out',
  requireManagerPermission('can_manage_students'),
  wrap((req, res) => {
    const tenancy = db.tenancies.find((t) => t.id === req.params.id);
    if (!tenancy) return res.status(404).json(fail('Tenancy not found'));
    assertPropertyInScope(req.user, tenancy.property_id);
    if (tenancy.status !== 'active') return res.status(400).json(fail('Tenancy is already checked out'));

    const checkOutDate = req.body?.check_out_date || isoDate(new Date());
    tenancy.status = 'checked_out';
    tenancy.check_out_date = checkOutDate;

    const room = db.rooms.find((r) => r.id === tenancy.room_id);
    if (room) {
      for (const b of room.beds) {
        if (b.bed_number === tenancy.bed_id) {
          b.status = 'vacant';
          b.student_id = null;
        }
      }
    }

    const pendingInvoices = db.rent_invoices.filter(
      (i) => i.tenancy_id === tenancy.id && ['pending', 'partial', 'overdue'].includes(i.status),
    );
    const finalDues = Math.round(
      pendingInvoices.reduce((acc, inv) => acc + Math.max(0, Number(inv.amount) - Number(inv.paid_amount || 0)), 0) * 100,
    ) / 100;

    logAudit(req.user.id, 'check_out', 'tenancy', tenancy.id, { check_out_date: checkOutDate, final_dues: finalDues });
    res.json(
      success(
        {
          ...tenancy,
          final_dues: finalDues,
          pending_invoices_count: pendingInvoices.length,
        },
        'Student checked out and bed vacated',
      ),
    );
  }),
);

// --- Invoices ---
api.get(
  '/invoices',
  requireAuth,
  wrap((req, res) => {
    refreshOverdueInvoices();
    const statusFilter = req.query.status || null;
    const monthFilter = req.query.month ? Number(req.query.month) : null;
    const yearFilter = req.query.year ? Number(req.query.year) : null;

    let filtered = db.rent_invoices;
    if (req.user.role === 'student') {
      filtered = filtered.filter((i) => i.student_id === req.user.id);
    } else {
      const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
      filtered = filtered.filter((i) => propIds.has(i.property_id));
    }

    if (statusFilter) filtered = filtered.filter((i) => i.status === statusFilter);
    if (monthFilter) filtered = filtered.filter((i) => i.month === monthFilter);
    if (yearFilter) filtered = filtered.filter((i) => i.year === yearFilter);

    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u]));
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p]));

    const result = filtered
      .slice()
      .sort((a, b) => (b.year - a.year) || (b.month - a.month))
      .map((inv) => {
        const stu = stuMap[inv.student_id] || {};
        const pr = propMap[inv.property_id] || {};
        return {
          ...inv,
          student_name: stu.name || '',
          student_email: stu.email || '',
          property_name: pr.name || '',
          balance_due: Math.round(Math.max(0, Number(inv.amount) - Number(inv.paid_amount || 0)) * 100) / 100,
        };
      });
    res.json(success(result, 'Invoices fetched'));
  }),
);

api.post(
  '/invoices/generate',
  requireManagerPermission('can_manage_rent'),
  wrap((req, res) => {
    const { property_id, month, year, due_day = 5 } = req.body || {};
    const propIds = new Set(getScopedPropertyIds(req.user, property_id || null));
    const m = Number(month);
    const y = Number(year);
    const dd = Math.min(28, Math.max(1, Number(due_day || 5)));
    const dueDate = `${y}-${String(m).padStart(2, '0')}-${String(dd).padStart(2, '0')}`;
    const today = isoDate(new Date());

    let created = 0;
    let skipped = 0;
    for (const ten of db.tenancies) {
      if (!propIds.has(ten.property_id) || ten.status !== 'active') continue;
      const exists = db.rent_invoices.some(
        (inv) => inv.tenancy_id === ten.id && inv.month === m && inv.year === y,
      );
      if (exists) {
        skipped++;
        continue;
      }
      db.rent_invoices.push({
        id: newId(),
        tenancy_id: ten.id,
        student_id: ten.student_id,
        property_id: ten.property_id,
        month: m,
        year: y,
        amount: ten.monthly_rent,
        due_date: dueDate,
        status: dueDate < today ? 'overdue' : 'pending',
        paid_amount: 0,
        created_at: new Date().toISOString(),
      });
      created++;
    }
    logAudit(req.user.id, 'generate_invoices', 'rent_invoice', property_id || 'all', { month: m, year: y, created, skipped });
    res.json(success({ created, skipped }, `Generated ${created} invoices (${skipped} skipped)`));
  }),
);

// --- Payments ---
api.get(
  '/payments',
  requireAuth,
  wrap((req, res) => {
    const methodFilter = req.query.method || null;
    let list = db.payments;
    if (req.user.role === 'student') {
      list = list.filter((p) => p.student_id === req.user.id);
    } else {
      const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
      list = list.filter((p) => propIds.has(p.property_id));
    }
    if (methodFilter) list = list.filter((p) => p.method === methodFilter);

    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u]));
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p]));
    const invMap = Object.fromEntries(db.rent_invoices.map((i) => [i.id, i]));

    const result = list
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((p) => {
        const stu = stuMap[p.student_id] || {};
        const pr = propMap[p.property_id] || {};
        const inv = invMap[p.invoice_id];
        return {
          ...p,
          student_name: stu.name || '',
          property_name: pr.name || '',
          billing_period: inv ? `${String(inv.month).padStart(2, '0')}/${inv.year}` : '',
        };
      });
    res.json(success(result, 'Payments fetched'));
  }),
);

api.post(
  '/payments/offline',
  requireManagerPermission('can_record_payments'),
  wrap((req, res) => {
    const { invoice_id, amount, method, transaction_ref } = req.body || {};
    const invoice = db.rent_invoices.find((i) => i.id === invoice_id);
    if (!invoice) return res.status(404).json(fail('Invoice not found'));
    assertPropertyInScope(req.user, invoice.property_id);

    const remaining = Math.round((Number(invoice.amount) - Number(invoice.paid_amount || 0)) * 100) / 100;
    if (remaining <= 0) return res.status(400).json(fail('Invoice is already fully paid'));
    if (Number(amount) > remaining + 0.01) {
      return res.status(400).json(fail(`Payment exceeds remaining balance (${remaining})`));
    }
    const txRef = transaction_ref || `OFF-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    const created = applyPaymentToInvoice(invoice, Number(amount), method || 'cash', txRef, req.user.id);
    logAudit(req.user.id, 'offline_payment', 'payment', created.id, { invoice_id, amount, method });
    res.status(201).json(success(created, 'Offline payment recorded'));
  }),
);

api.post('/payments/online/create-order', requireRoles('student'), (req, res) => {
  const { invoice_id, amount } = req.body || {};
  const invoice = db.rent_invoices.find((i) => i.id === invoice_id);
  if (!invoice) return res.status(404).json(fail('Invoice not found'));
  if (invoice.student_id !== req.user.id) {
    return res.status(403).json(fail("Cannot pay another student's invoice"));
  }
  const remaining = Math.round((Number(invoice.amount) - Number(invoice.paid_amount || 0)) * 100) / 100;
  if (remaining <= 0) return res.status(400).json(fail('Invoice is already paid'));
  const payAmount = Math.round(Number(amount || remaining) * 100) / 100;
  if (payAmount > remaining + 0.01) return res.status(400).json(fail('Amount exceeds balance due'));

  const orderId = `order_test_${crypto.randomBytes(6).toString('hex')}`;
  const paymentId = `pay_test_${crypto.randomBytes(6).toString('hex')}`;
  const sig = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  res.json(
    success(
      {
        mode: 'sandbox_test',
        key_id: RAZORPAY_KEY_ID,
        order_id: orderId,
        amount: payAmount,
        amount_paise: Math.round(payAmount * 100),
        currency: 'INR',
        invoice_id: invoice.id,
        test_payment_id: paymentId,
        test_signature: sig,
      },
      'Test-mode UPI payment order created',
    ),
  );
});

api.post('/payments/online/verify', requireRoles('student'), (req, res) => {
  const { invoice_id, order_id, payment_id, signature, amount } = req.body || {};
  const invoice = db.rent_invoices.find((i) => i.id === invoice_id);
  if (!invoice) return res.status(404).json(fail('Invoice not found'));
  if (invoice.student_id !== req.user.id) {
    return res.status(403).json(fail("Cannot pay another student's invoice"));
  }
  const expected = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${order_id}|${payment_id}`)
    .digest('hex');
  if (expected !== signature) {
    return res.status(400).json(fail('Payment signature verification failed'));
  }

  const existing = db.payments.find((p) => p.transaction_ref === payment_id);
  if (existing) return res.json(success(existing, 'Payment already verified'));

  const remaining = Math.round((Number(invoice.amount) - Number(invoice.paid_amount || 0)) * 100) / 100;
  if (remaining <= 0) return res.status(400).json(fail('Invoice already paid'));

  const created = applyPaymentToInvoice(
    invoice,
    Math.min(Number(amount || remaining), remaining),
    'upi_online',
    payment_id,
    req.user.id,
  );
  logAudit(req.user.id, 'online_payment', 'payment', created.id, { invoice_id, amount: created.amount, order_id });
  res.status(201).json(success(created, 'UPI payment verified and receipt issued'));
});

api.get(
  '/payments/:id/receipt',
  requireAuth,
  wrap(async (req, res) => {
    const payment = db.payments.find((p) => p.id === req.params.id);
    if (!payment) return res.status(404).json(fail('Payment not found'));
    if (req.user.role === 'student') {
      if (payment.student_id !== req.user.id) {
        return res.status(403).json(fail("Cannot download another student's receipt"));
      }
    } else {
      assertPropertyInScope(req.user, payment.property_id);
    }

    const invoice = db.rent_invoices.find((i) => i.id === payment.invoice_id) || {};
    const student = db.users.find((u) => u.id === payment.student_id) || {};
    const prop = db.properties.find((p) => p.id === payment.property_id) || {};

    const pdfBuf = await buildPdfBuffer((doc) => {
      doc.rect(0, 0, doc.page.width, 90).fill('#49225B');
      doc.fillColor('#FFFFFF').fontSize(20).text('MyStayPG · StayEase Rent Receipt', 45, 30);
      doc.fontSize(10).text(`Receipt #: ${payment.receipt_number}`, 45, 58);

      doc.fillColor('#49225B').fontSize(12).text('Resident & Building Details', 45, 115);
      doc.fontSize(10).fillColor('#222222');
      doc.text(`Resident: ${student.name || 'Resident'} (${student.email || ''})`, 45, 138);
      doc.text(`Building: ${prop.name || 'MyStayPG'}`, 45, 155);
      doc.text(`Address: ${prop.address || ''}`, 45, 172);
      doc.text(`Billing Period: ${String(invoice.month || '').padStart(2, '0')}/${invoice.year || ''}`, 45, 189);

      doc.rect(45, 220, doc.page.width - 90, 95).fillAndStroke('#F5EBFA', '#E7DBEF');
      doc.fillColor('#49225B').fontSize(13).text(`Amount Paid: INR ${Number(payment.amount || 0).toLocaleString('en-IN')}`, 60, 238);
      doc.fontSize(10).fillColor('#49225B');
      doc.text(`Payment Method: ${String(payment.method).replace(/_/g, ' ').toUpperCase()}`, 60, 262);
      doc.text(`Transaction Ref: ${payment.transaction_ref}`, 60, 279);
      doc.text(`Date: ${String(payment.created_at).slice(0, 19).replace('T', ' ')} UTC`, 60, 296);
    });

    const filename = `${payment.receipt_number || 'receipt'}.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(pdfBuf);
  }),
);

// --- Complaints ---
api.get(
  '/complaints',
  requireAuth,
  wrap((req, res) => {
    let list = db.complaints;
    if (req.user.role === 'student') {
      list = list.filter((c) => c.student_id === req.user.id);
    } else {
      const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
      list = list.filter((c) => propIds.has(c.property_id));
    }
    if (req.query.status) list = list.filter((c) => c.status === req.query.status);

    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const result = list
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((c) => ({
        ...c,
        student_name: stuMap[c.student_id] || '',
        property_name: propMap[c.property_id] || '',
      }));
    res.json(success(result, 'Complaints fetched'));
  }),
);

api.post('/complaints', requireRoles('student'), (req, res) => {
  const tenancy = db.tenancies.find((t) => t.student_id === req.user.id && t.status === 'active');
  const propId = tenancy?.property_id || req.user.assigned_property_ids?.[0];
  if (!propId) return res.status(400).json(fail('You must be assigned to a building before raising a complaint'));
  const { category, title, description } = req.body || {};
  const doc = {
    id: newId(),
    student_id: req.user.id,
    property_id: propId,
    category: String(category || 'General').trim(),
    title: String(title || '').trim(),
    description: String(description || '').trim(),
    status: 'pending',
    assigned_to: null,
    resolution_notes: '',
    created_at: new Date().toISOString(),
    resolved_at: null,
  };
  db.complaints.unshift(doc);
  logAudit(req.user.id, 'create', 'complaint', doc.id, { title: doc.title });
  res.status(201).json(success(doc, 'Complaint submitted'));
});

api.patch(
  '/complaints/:id',
  requireManagerPermission('can_manage_complaints'),
  wrap((req, res) => {
    const comp = db.complaints.find((c) => c.id === req.params.id);
    if (!comp) return res.status(404).json(fail('Complaint not found'));
    assertPropertyInScope(req.user, comp.property_id);
    const { status, assigned_to, resolution_notes } = req.body || {};
    if (status !== undefined && status !== null) {
      comp.status = status;
      if (status === 'resolved') comp.resolved_at = new Date().toISOString();
    }
    if (assigned_to !== undefined) comp.assigned_to = assigned_to;
    if (resolution_notes !== undefined && resolution_notes !== null) comp.resolution_notes = String(resolution_notes).trim();
    logAudit(req.user.id, 'update', 'complaint', comp.id, { status: comp.status });
    res.json(success(comp, 'Complaint updated'));
  }),
);

// --- Food Menu ---
api.get(
  '/food-menu',
  requireAuth,
  wrap((req, res) => {
    let list = db.food_menus;
    if (req.user.role === 'student') {
      const tenancy = db.tenancies.find((t) => t.student_id === req.user.id && t.status === 'active');
      const propId = tenancy?.property_id || req.user.assigned_property_ids?.[0];
      if (!propId) return res.json(success([], 'Food menus fetched'));
      list = list.filter((m) => m.property_id === propId);
    } else {
      const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
      list = list.filter((m) => propIds.has(m.property_id));
    }
    if (req.query.from_date) list = list.filter((m) => m.date >= req.query.from_date);
    if (req.query.to_date) list = list.filter((m) => m.date <= req.query.to_date);
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const result = list
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((m) => ({ ...m, property_name: propMap[m.property_id] || '' }));
    res.json(success(result, 'Food menus fetched'));
  }),
);

api.post(
  '/food-menu',
  requireManagerPermission('can_manage_food'),
  wrap((req, res) => {
    const { property_id, date, breakfast, lunch, dinner, is_special, notes } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    let existing = db.food_menus.find((m) => m.property_id === propId && m.date === date);
    if (existing) {
      existing.breakfast = String(breakfast || '').trim();
      existing.lunch = String(lunch || '').trim();
      existing.dinner = String(dinner || '').trim();
      existing.is_special = Boolean(is_special);
      existing.notes = String(notes || '').trim();
    } else {
      existing = {
        id: newId(),
        property_id: propId,
        date,
        breakfast: String(breakfast || '').trim(),
        lunch: String(lunch || '').trim(),
        dinner: String(dinner || '').trim(),
        is_special: Boolean(is_special),
        notes: String(notes || '').trim(),
      };
      db.food_menus.push(existing);
    }
    logAudit(req.user.id, 'upsert', 'food_menu', existing.id, { date });
    res.status(201).json(success(existing, 'Food menu saved'));
  }),
);

api.delete(
  '/food-menu/:id',
  requireManagerPermission('can_manage_food'),
  wrap((req, res) => {
    const idx = db.food_menus.findIndex((m) => m.id === req.params.id);
    if (idx === -1) return res.status(404).json(fail('Food menu not found'));
    assertPropertyInScope(req.user, db.food_menus[idx].property_id);
    db.food_menus.splice(idx, 1);
    logAudit(req.user.id, 'delete', 'food_menu', req.params.id, {});
    res.json(success(null, 'Food menu deleted'));
  }),
);

// --- Notices ---
api.get(
  '/notices',
  requireAuth,
  wrap((req, res) => {
    let list = db.notices;
    if (req.user.role === 'student') {
      const tenancy = db.tenancies.find((t) => t.student_id === req.user.id && t.status === 'active');
      const propId = tenancy?.property_id || req.user.assigned_property_ids?.[0];
      if (!propId) return res.json(success([], 'Notices fetched'));
      list = list.filter((n) => n.property_id === propId);
    } else {
      const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
      list = list.filter((n) => propIds.has(n.property_id));
    }
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const userMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
    const result = list
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((n) => ({
        ...n,
        property_name: propMap[n.property_id] || '',
        posted_by_name: userMap[n.posted_by] || 'Management',
      }));
    res.json(success(result, 'Notices fetched'));
  }),
);

api.post(
  '/notices',
  requireManagerPermission('can_manage_notices'),
  wrap((req, res) => {
    const { property_id, title, body, priority } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    const doc = {
      id: newId(),
      property_id: propId,
      title: String(title || '').trim(),
      body: String(body || '').trim(),
      priority: priority || 'normal',
      posted_by: req.user.id,
      created_at: new Date().toISOString(),
    };
    db.notices.unshift(doc);
    logAudit(req.user.id, 'create', 'notice', doc.id, { title: doc.title });
    res.status(201).json(success(doc, 'Notice published'));
  }),
);

api.delete(
  '/notices/:id',
  requireManagerPermission('can_manage_notices'),
  wrap((req, res) => {
    const idx = db.notices.findIndex((n) => n.id === req.params.id);
    if (idx === -1) return res.status(404).json(fail('Notice not found'));
    assertPropertyInScope(req.user, db.notices[idx].property_id);
    db.notices.splice(idx, 1);
    logAudit(req.user.id, 'delete', 'notice', req.params.id, {});
    res.json(success(null, 'Notice deleted'));
  }),
);

// --- Documents (in-memory file buffer storage) ---
api.get(
  '/documents',
  requireAuth,
  wrap((req, res) => {
    let list = db.documents;
    if (req.user.role === 'student') {
      list = list.filter((d) => d.student_id === req.user.id);
    } else if (req.user.role === 'manager') {
      const propIds = new Set(getScopedPropertyIds(req.user));
      const allowedStus = new Set(
        db.users
          .filter((u) => u.role === 'student' && (u.assigned_property_ids || []).some((pid) => propIds.has(pid)))
          .map((u) => u.id),
      );
      list = list.filter((d) => allowedStus.has(d.student_id));
      if (req.query.student_id) {
        if (!allowedStus.has(req.query.student_id)) return res.status(403).json(fail('Student outside scope'));
        list = list.filter((d) => d.student_id === req.query.student_id);
      }
    } else if (req.query.student_id) {
      list = list.filter((d) => d.student_id === req.query.student_id);
    }
    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
    const result = list
      .slice()
      .sort((a, b) => b.uploaded_at.localeCompare(a.uploaded_at))
      .map((d) => ({ ...d, student_name: stuMap[d.student_id] || '' }));
    res.json(success(result, 'Documents fetched'));
  }),
);

api.post('/documents/upload', requireRoles('student'), upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json(fail('File is required'));
  const origName = req.file.originalname || 'document';
  const ext = path.extname(origName).toLowerCase();
  if (!ALLOWED_DOC_EXTENSIONS.has(ext)) {
    return res.status(400).json(fail('Allowed file formats: PDF, PNG, JPG, JPEG, WEBP'));
  }
  const storedName = `${req.user.id}_${crypto.randomBytes(5).toString('hex')}${ext}`;
  db.fileBuffers.set(storedName, { buffer: req.file.buffer, mimetype: req.file.mimetype });

  const doc = {
    id: newId(),
    student_id: req.user.id,
    doc_type: req.body?.doc_type || 'other',
    original_filename: origName,
    stored_filename: storedName,
    file_url: `/api/v1/documents/file/${storedName}`,
    uploaded_at: new Date().toISOString(),
    verified: false,
  };
  db.documents.unshift(doc);
  logAudit(req.user.id, 'upload', 'document', doc.id, { doc_type: doc.doc_type });
  res.status(201).json(success(doc, 'Document uploaded'));
});

api.patch(
  '/documents/:id/verify',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const doc = db.documents.find((d) => d.id === req.params.id);
    if (!doc) return res.status(404).json(fail('Document not found'));
    if (req.user.role === 'manager') {
      const stu = db.users.find((u) => u.id === doc.student_id);
      const propIds = new Set(getScopedPropertyIds(req.user));
      if (!(stu?.assigned_property_ids || []).some((pid) => propIds.has(pid))) {
        return res.status(403).json(fail('Student outside manager scope'));
      }
    }
    doc.verified = req.query.verified !== 'false';
    logAudit(req.user.id, 'verify', 'document', doc.id, { verified: doc.verified });
    res.json(success(doc, 'Document verification updated'));
  }),
);

api.get(
  '/documents/file/:stored_filename',
  requireAuth,
  wrap((req, res) => {
    const safeName = path.basename(req.params.stored_filename);
    const doc = db.documents.find((d) => d.stored_filename === safeName);
    if (!doc) return res.status(404).json(fail('Document not found'));
    if (req.user.role === 'student' && doc.student_id !== req.user.id) {
      return res.status(403).json(fail("Cannot access another student's document"));
    }
    const stored = db.fileBuffers.get(safeName);
    if (!stored) return res.status(404).json(fail('File missing in storage'));
    res.setHeader('Content-Type', stored.mimetype || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${doc.original_filename || safeName}"`);
    res.send(stored.buffer);
  }),
);

// --- Expenses ---
api.get(
  '/expenses',
  requireRoles('owner'),
  wrap((req, res) => {
    const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
    let list = db.expenses.filter((e) => propIds.has(e.property_id));
    if (req.query.category) list = list.filter((e) => e.category === req.query.category);
    if (req.query.from_date) list = list.filter((e) => e.date >= req.query.from_date);
    if (req.query.to_date) list = list.filter((e) => e.date <= req.query.to_date);
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const result = list
      .slice()
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => ({ ...e, property_name: propMap[e.property_id] || '' }));
    res.json(success(result, 'Expenses fetched'));
  }),
);

api.post(
  '/expenses',
  requireRoles('owner'),
  wrap((req, res) => {
    const { property_id, category, amount, date, description } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    const doc = {
      id: newId(),
      property_id: propId,
      category,
      amount: Number(amount || 0),
      date: date || isoDate(new Date()),
      description: String(description || '').trim(),
      recorded_by: req.user.id,
    };
    db.expenses.unshift(doc);
    logAudit(req.user.id, 'create', 'expense', doc.id, { category, amount: doc.amount });
    res.status(201).json(success(doc, 'Expense recorded'));
  }),
);

api.patch(
  '/expenses/:id',
  requireRoles('owner'),
  wrap((req, res) => {
    const exp = db.expenses.find((e) => e.id === req.params.id);
    if (!exp) return res.status(404).json(fail('Expense not found'));
    assertPropertyInScope(req.user, exp.property_id);
    const { category, amount, date, description } = req.body || {};
    if (category !== undefined) exp.category = category;
    if (amount !== undefined) exp.amount = Number(amount);
    if (date !== undefined) exp.date = date;
    if (description !== undefined) exp.description = String(description).trim();
    logAudit(req.user.id, 'update', 'expense', exp.id, {});
    res.json(success(exp, 'Expense updated'));
  }),
);

api.delete(
  '/expenses/:id',
  requireRoles('owner'),
  wrap((req, res) => {
    const idx = db.expenses.findIndex((e) => e.id === req.params.id);
    if (idx === -1) return res.status(404).json(fail('Expense not found'));
    assertPropertyInScope(req.user, db.expenses[idx].property_id);
    db.expenses.splice(idx, 1);
    logAudit(req.user.id, 'delete', 'expense', req.params.id, {});
    res.json(success(null, 'Expense deleted'));
  }),
);

// --- Leaves ---
api.get(
  '/leaves',
  requireAuth,
  wrap((req, res) => {
    let list = db.leave_requests;
    if (req.user.role === 'student') {
      list = list.filter((l) => l.student_id === req.user.id);
    } else {
      const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
      list = list.filter((l) => propIds.has(l.property_id));
    }
    if (req.query.status) list = list.filter((l) => l.status === req.query.status);
    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const result = list
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((l) => ({
        ...l,
        student_name: stuMap[l.student_id] || '',
        property_name: propMap[l.property_id] || '',
      }));
    res.json(success(result, 'Leave requests fetched'));
  }),
);

api.post('/leaves', requireRoles('student'), (req, res) => {
  const tenancy = db.tenancies.find((t) => t.student_id === req.user.id && t.status === 'active');
  const propId = tenancy?.property_id || req.user.assigned_property_ids?.[0];
  if (!propId) return res.status(400).json(fail('No property assigned'));
  const { from_date, to_date, reason } = req.body || {};
  const doc = {
    id: newId(),
    student_id: req.user.id,
    property_id: propId,
    from_date,
    to_date,
    reason: String(reason || '').trim(),
    status: 'pending',
    reviewed_by: null,
    created_at: new Date().toISOString(),
  };
  db.leave_requests.unshift(doc);
  logAudit(req.user.id, 'create', 'leave_request', doc.id, { from: from_date, to: to_date });
  res.status(201).json(success(doc, 'Leave request submitted'));
});

api.patch(
  '/leaves/:id',
  requireManagerPermission('can_manage_leaves'),
  wrap((req, res) => {
    const leave = db.leave_requests.find((l) => l.id === req.params.id);
    if (!leave) return res.status(404).json(fail('Leave request not found'));
    assertPropertyInScope(req.user, leave.property_id);
    leave.status = req.body?.status || leave.status;
    leave.reviewed_by = req.user.id;
    logAudit(req.user.id, 'review', 'leave_request', leave.id, { status: leave.status });
    res.json(success(leave, `Leave request ${leave.status}`));
  }),
);

// --- Visitors ---
api.get(
  '/visitors',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const result = db.visitors
      .filter((v) => propIds.has(v.property_id))
      .sort((a, b) => b.in_time.localeCompare(a.in_time))
      .map((v) => ({
        ...v,
        student_name: stuMap[v.student_id] || '',
        property_name: propMap[v.property_id] || '',
      }));
    res.json(success(result, 'Visitors fetched'));
  }),
);

api.post(
  '/visitors',
  requireManagerPermission('can_manage_visitors'),
  wrap((req, res) => {
    const { property_id, student_id, visitor_name, relation, phone, in_time, purpose } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    const stu = db.users.find((u) => u.id === student_id && u.role === 'student');
    if (!stu) return res.status(404).json(fail('Student not found'));
    const doc = {
      id: newId(),
      property_id: propId,
      student_id: stu.id,
      visitor_name: String(visitor_name || '').trim(),
      relation: String(relation || '').trim(),
      phone: String(phone || '').trim(),
      in_time: in_time || new Date().toISOString(),
      out_time: null,
      purpose: String(purpose || '').trim(),
      recorded_by: req.user.id,
    };
    db.visitors.unshift(doc);
    logAudit(req.user.id, 'create', 'visitor', doc.id, { visitor: doc.visitor_name });
    res.status(201).json(success(doc, 'Visitor logged'));
  }),
);

api.patch(
  '/visitors/:id/checkout',
  requireManagerPermission('can_manage_visitors'),
  wrap((req, res) => {
    const visitor = db.visitors.find((v) => v.id === req.params.id);
    if (!visitor) return res.status(404).json(fail('Visitor record not found'));
    assertPropertyInScope(req.user, visitor.property_id);
    visitor.out_time = new Date().toISOString();
    logAudit(req.user.id, 'checkout', 'visitor', visitor.id, {});
    res.json(success(visitor, 'Visitor out-time recorded'));
  }),
);

// --- Maintenance ---
api.get(
  '/maintenance',
  requireRoles('owner', 'manager'),
  wrap((req, res) => {
    const propIds = new Set(getScopedPropertyIds(req.user, req.query.property_id || null));
    let list = db.maintenance_tasks.filter((m) => propIds.has(m.property_id));
    if (req.query.status) list = list.filter((m) => m.status === req.query.status);
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const result = list
      .slice()
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map((m) => ({ ...m, property_name: propMap[m.property_id] || '' }));
    res.json(success(result, 'Maintenance tasks fetched'));
  }),
);

api.post(
  '/maintenance',
  requireManagerPermission('can_manage_maintenance'),
  wrap((req, res) => {
    const { property_id, title, description, priority, assigned_to, due_date } = req.body || {};
    const propId = assertPropertyInScope(req.user, property_id);
    const doc = {
      id: newId(),
      property_id: propId,
      title: String(title || '').trim(),
      description: String(description || '').trim(),
      status: 'open',
      priority: priority || 'medium',
      assigned_to: assigned_to || '',
      due_date: due_date || isoDate(addDays(new Date(), 3)),
      created_at: new Date().toISOString(),
    };
    db.maintenance_tasks.unshift(doc);
    logAudit(req.user.id, 'create', 'maintenance_task', doc.id, { title: doc.title });
    res.status(201).json(success(doc, 'Maintenance task created'));
  }),
);

api.patch(
  '/maintenance/:id',
  requireManagerPermission('can_manage_maintenance'),
  wrap((req, res) => {
    const task = db.maintenance_tasks.find((m) => m.id === req.params.id);
    if (!task) return res.status(404).json(fail('Maintenance task not found'));
    assertPropertyInScope(req.user, task.property_id);
    const { status, priority, assigned_to, due_date } = req.body || {};
    if (status !== undefined) task.status = status;
    if (priority !== undefined) task.priority = priority;
    if (assigned_to !== undefined) task.assigned_to = assigned_to;
    if (due_date !== undefined) task.due_date = due_date;
    logAudit(req.user.id, 'update', 'maintenance_task', task.id, { status: task.status });
    res.json(success(task, 'Maintenance task updated'));
  }),
);

// --- Reports & Exports ---
api.get(
  '/reports/pnl',
  requireManagerPermission('can_view_reports'),
  wrap((req, res) => {
    const propIds = getScopedPropertyIds(req.user, req.query.property_id || null);
    res.json(success(computePnlData(propIds), 'P&L report generated'));
  }),
);

api.get(
  '/reports/export/pdf',
  requireManagerPermission('can_view_reports'),
  wrap(async (req, res) => {
    const propIds = getScopedPropertyIds(req.user, req.query.property_id || null);
    const pnl = computePnlData(propIds);
    let scopeLabel = 'All Scoped Buildings';
    if (req.query.property_id && propIds.length) {
      const p = db.properties.find((x) => x.id === propIds[0]);
      if (p) scopeLabel = p.name;
    }

    const pdfBuf = await buildPdfBuffer((doc) => {
      doc.rect(0, 0, doc.page.width, 85).fill('#49225B');
      doc.fillColor('#FFFFFF').fontSize(18).text('StayEase Financial & P&L Report', 45, 28);
      doc.fontSize(10).text(`Scope: ${scopeLabel}`, 45, 54);

      doc.fillColor('#49225B').fontSize(11);
      doc.text(`Total Revenue: INR ${pnl.summary.total_revenue.toLocaleString('en-IN')}`, 45, 110);
      doc.text(`Total Expenses: INR ${pnl.summary.total_expenses.toLocaleString('en-IN')}`, 220, 110);
      doc.text(`Net Profit: INR ${pnl.summary.net_profit.toLocaleString('en-IN')}`, 400, 110);

      let y = 148;
      doc.fontSize(12).text('Monthly Profit & Loss', 45, y);
      y += 22;
      doc.fontSize(10).fillColor('#222222');
      for (const row of pnl.monthly) {
        doc.text(`${row.month}   |   Rev: INR ${row.revenue.toLocaleString('en-IN')}   |   Exp: INR ${row.expenses.toLocaleString('en-IN')}   |   Profit: INR ${row.profit.toLocaleString('en-IN')}`, 45, y);
        y += 18;
      }

      y += 14;
      doc.fillColor('#49225B').fontSize(12).text('Building-wise Breakdown', 45, y);
      y += 22;
      doc.fontSize(10).fillColor('#222222');
      for (const row of pnl.by_property) {
        doc.text(`${row.property_name}   |   Rev: INR ${row.revenue.toLocaleString('en-IN')}   |   Exp: INR ${row.expenses.toLocaleString('en-IN')}   |   Net: INR ${row.profit.toLocaleString('en-IN')}`, 45, y);
        y += 18;
      }
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="stayease_financial_report.pdf"');
    res.send(pdfBuf);
  }),
);

api.get(
  '/reports/export/excel',
  requireManagerPermission('can_view_reports'),
  wrap((req, res) => {
    const propIds = getScopedPropertyIds(req.user, req.query.property_id || null);
    const propSet = new Set(propIds);
    const pnl = computePnlData(propIds);
    const propMap = Object.fromEntries(db.properties.map((p) => [p.id, p.name]));
    const stuMap = Object.fromEntries(db.users.map((u) => [u.id, u.name]));

    const wb = XLSX.utils.book_new();
    const pnlRows = pnl.monthly.map((r) => ({
      Month: r.month,
      'Revenue (INR)': r.revenue,
      'Expenses (INR)': r.expenses,
      'Net Profit (INR)': r.profit,
    }));
    pnlRows.push({
      Month: 'TOTAL',
      'Revenue (INR)': pnl.summary.total_revenue,
      'Expenses (INR)': pnl.summary.total_expenses,
      'Net Profit (INR)': pnl.summary.net_profit,
    });
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(pnlRows), 'Monthly PnL');

    const propRows = pnl.by_property.map((r) => ({
      Building: r.property_name,
      'Revenue (INR)': r.revenue,
      'Expenses (INR)': r.expenses,
      'Net Profit (INR)': r.profit,
    }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(propRows), 'By Building');

    const payRows = db.payments
      .filter((p) => propSet.has(p.property_id))
      .map((p) => ({
        'Receipt #': p.receipt_number,
        Building: propMap[p.property_id] || '',
        Resident: stuMap[p.student_id] || '',
        'Amount (INR)': p.amount,
        Method: p.method,
        Reference: p.transaction_ref,
        Date: String(p.created_at).slice(0, 19),
      }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(payRows), 'Payments');

    const expRows = db.expenses
      .filter((e) => propSet.has(e.property_id))
      .map((e) => ({
        Date: e.date,
        Building: propMap[e.property_id] || '',
        Category: e.category,
        'Amount (INR)': e.amount,
        Description: e.description,
      }));
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(expRows), 'Expenses');

    const xlsxBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="stayease_financial_report.xlsx"');
    res.send(xlsxBuf);
  }),
);

// --- Audit Logs ---
api.get('/audit-logs', requireRoles('owner'), (req, res) => {
  const entity = req.query.entity || null;
  const action = req.query.action || null;
  const limit = Math.min(500, Math.max(1, Number(req.query.limit || 100)));
  const userMap = Object.fromEntries(db.users.map((u) => [u.id, u]));

  let list = db.audit_logs;
  if (entity) list = list.filter((l) => l.entity === entity);
  if (action) list = list.filter((l) => l.action === action);

  const result = list.slice(0, limit).map((l) => {
    const u = userMap[l.user_id] || {};
    return {
      ...l,
      user_name: u.name || 'System',
      user_email: u.email || '',
      user_role: u.role || '',
    };
  });
  res.json(success(result, 'Audit logs fetched'));
});

app.use('/api/v1', api);

// ============================================================================
// Convenience Redirects & Static Frontends (Portal at /portal, Website at /)
// ============================================================================
const portalDist = path.join(__dirname, 'portal', 'frontend', 'dist');
const websiteDist = path.join(__dirname, 'website', 'frontend', 'dist');

app.get(['/login', '/owner', '/owner/*', '/manager', '/manager/*', '/resident', '/resident/*', '/student', '/student/*'], (req, res) => {
  res.redirect(302, `/portal${req.originalUrl}`);
});

app.use('/portal', express.static(portalDist));
app.get(['/portal', '/portal/*'], (_req, res) => {
  res.sendFile(path.join(portalDist, 'index.html'));
});

app.use(express.static(websiteDist));
app.get('*', (_req, res) => {
  res.sendFile(path.join(websiteDist, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`MyStayPG unified server listening on http://0.0.0.0:${PORT}`);
});
