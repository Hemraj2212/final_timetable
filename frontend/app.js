/* ============================================================
   TimetablePro — app.js
   Auth (JWT) + LocalStorage Persistence + Timetable Generator
   ============================================================ */

const API = 'http://localhost:5001/api';

// ── State ─────────────────────────────────────────────────────
let currentUser = null;
let authToken = null;
let currentTT = null;      // Last generated timetable
let savedCache = [];         // In-memory cache of saved TTs
let apiOnline = false;

// ── Startup ───────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  // Try to restore session from localStorage
  const stored = localStorage.getItem('tp_auth');
  if (stored) {
    try {
      const { token, user } = JSON.parse(stored);
      authToken = token;
      currentUser = user;
      showApp();
    } catch { localStorage.removeItem('tp_auth'); }
  }
  checkAPI();
});

// ── API Health Check ──────────────────────────────────────────
async function checkAPI() {
  try {
    const r = await fetch(`${API}/health`, { signal: AbortSignal.timeout(5000) });
    const d = await r.json();
    apiOnline = d.status === 'ok';
  } catch { apiOnline = false; }
  updateAPIPill();
}
function updateAPIPill() {
  const dot = document.getElementById('pillDot');
  const text = document.getElementById('pillText');
  if (!dot) return;
  if (apiOnline) {
    dot.className = 'pill-dot connected';
    text.textContent = 'API Online';
  } else {
    dot.className = 'pill-dot error';
    text.textContent = 'API Offline';
  }
}

// ── Auth Helpers ──────────────────────────────────────────────
function apiHeaders() {
  return {
    'Content-Type': 'application/json',
    ...(authToken ? { 'Authorization': `Bearer ${authToken}` } : {})
  };
}
function persistAuth(token, user) {
  authToken = token;
  currentUser = user;
  localStorage.setItem('tp_auth', JSON.stringify({ token, user }));
}
function clearAuth() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('tp_auth');
  localStorage.removeItem('tp_saved');
}

// ── Show/Hide Auth vs App ─────────────────────────────────────
function showApp() {
  document.getElementById('authScreen').style.display = 'none';
  document.getElementById('appWrap').style.display = 'block';
  // Update user pill
  if (currentUser) {
    document.getElementById('userAvatar').textContent = currentUser.name.charAt(0).toUpperCase();
    document.getElementById('userName').textContent = currentUser.name.split(' ')[0];
  }
  checkAPI();
  init();
  loadSaved();
}
function showAuthScreen() {
  document.getElementById('authScreen').style.display = 'flex';
  document.getElementById('appWrap').style.display = 'none';
}

// ── Toggle Auth Form ──────────────────────────────────────────
function switchAuth(mode) {
  document.getElementById('loginForm').style.display = mode === 'login' ? 'block' : 'none';
  document.getElementById('registerForm').style.display = mode === 'register' ? 'block' : 'none';
  clearAuthErrors();
}
function clearAuthErrors() {
  ['loginError', 'registerError'].forEach(id => {
    const el = document.getElementById(id);
    el.textContent = ''; el.classList.remove('show');
  });
}
function showAuthError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg; el.classList.add('show');
}
function togglePw(inputId, btn) {
  const inp = document.getElementById(inputId);
  if (inp.type === 'password') { inp.type = 'text'; btn.textContent = '🙈'; }
  else { inp.type = 'password'; btn.textContent = '👁'; }
}

// ── Login ─────────────────────────────────────────────────────
async function doLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;
  if (!email || !password) return showAuthError('loginError', 'Please enter email and password.');

  const btn = document.getElementById('loginBtn');
  btn.textContent = 'Signing in…'; btn.disabled = true;

  try {
    const r = await fetch(`${API}/auth/login`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const d = await r.json();
    if (!r.ok) {
      showAuthError('loginError', d.error || 'Login failed.');
    } else {
      persistAuth(d.token, d.user);
      showApp();
      showToast(d.message || 'Welcome!', 'success');
    }
  } catch {
    showAuthError('loginError', 'Server offline. Please start the backend.');
  } finally {
    btn.textContent = 'Sign In'; btn.disabled = false;
  }
}

// ── Register ──────────────────────────────────────────────────
async function doRegister() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;
  if (!name || !email || !password) return showAuthError('registerError', 'All fields are required.');
  if (password.length < 6) return showAuthError('registerError', 'Password must be at least 6 characters.');

  const btn = document.getElementById('registerBtn');
  btn.textContent = 'Creating…'; btn.disabled = true;

  try {
    const r = await fetch(`${API}/auth/register`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password })
    });
    const d = await r.json();
    if (!r.ok) {
      showAuthError('registerError', d.error || 'Registration failed.');
    } else {
      persistAuth(d.token, d.user);
      showApp();
      showToast(d.message || 'Welcome to TimetablePro!', 'success');
    }
  } catch {
    showAuthError('registerError', 'Server offline. Please start the backend.');
  } finally {
    btn.textContent = 'Create Account'; btn.disabled = false;
  }
}

// ── Logout ────────────────────────────────────────────────────
function doLogout() {
  clearAuth();
  savedCache = [];
  showAuthScreen();
  showToast('Logged out successfully.', 'success');
}

// ── Enter key support on auth forms ──────────────────────────
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter') return;
  const lf = document.getElementById('loginForm');
  const rf = document.getElementById('registerForm');
  if (lf && lf.style.display !== 'none' && document.getElementById('authScreen').style.display !== 'none') doLogin();
  if (rf && rf.style.display !== 'none' && document.getElementById('authScreen').style.display !== 'none') doRegister();
});

// ─────────────────────────────────────────────────────────────
// PAGE NAVIGATION
// ─────────────────────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.tnav-link').forEach(a => a.classList.remove('active'));
  document.getElementById(`page-${name}`).classList.add('active');
  document.getElementById(`tn-${name}`)?.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (name === 'saved') loadSaved();
}
function toggleMobileNav() {
  document.getElementById('mobileNav').classList.toggle('open');
}
function closeMobileNav() {
  document.getElementById('mobileNav').classList.remove('open');
}

// ─────────────────────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────────────────────
let _toastTimer;
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(() => t.classList.remove('show'), 3200);
}

// ─────────────────────────────────────────────────────────────
// WIZARD STEPS (Generator)
// ─────────────────────────────────────────────────────────────
function gotoStep(n) {
  document.querySelectorAll('.stab').forEach(t => t.classList.remove('active'));
  document.getElementById(`stab${n}`).classList.add('active');
  ['step1', 'step2', 'step3', 'step4', 'stepLoading'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.display = 'none'; el.classList.remove('active'); }
  });
  const target = document.getElementById(`step${n}`);
  if (target) { target.style.display = 'block'; target.classList.add('active'); }
  // Progress bar
  for (let i = 1; i <= 4; i++) {
    const s = document.getElementById(`pb${i}`);
    const l = document.getElementById(`pbl${i}`);
    if (!s) continue;
    s.classList.remove('active', 'done');
    if (i < n) { s.classList.add('done'); if (l) l.classList.add('done'); }
    if (i === n) s.classList.add('active');
    if (i > n) if (l) l.classList.remove('done');
  }
}
function updateLabel() {
  const t = document.getElementById('instType').value;
  document.getElementById('instNameLabel').textContent = `${t} Name`;
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Subjects
// ─────────────────────────────────────────────────────────────
function addSubject(name = '', ppw = 5) {
  const div = document.createElement('div');
  div.className = 'list-row';
  div.innerHTML = `
    <input type="text"   class="subj-name" placeholder="e.g. Mathematics" value="${name}" style="flex:2">
    <div class="row-sep"></div>
    <input type="number" class="subj-ppw"  placeholder="5" value="${ppw}" min="1" max="20" style="flex:1;text-align:center">
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('subjectList').appendChild(div);
}
function getSubjects() {
  return [...document.querySelectorAll('#subjectList .list-row')].map(r => ({
    name: r.querySelector('.subj-name').value.trim(),
    periodsPerWeek: parseInt(r.querySelector('.subj-ppw').value) || 5
  })).filter(s => s.name);
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Teachers
// ─────────────────────────────────────────────────────────────
function addTeacher(name = '', subj = '') {
  const div = document.createElement('div');
  div.className = 'list-row';
  const opts = getSubjects().map(s =>
    `<option value="${s.name}" ${s.name === subj ? 'selected' : ''}>${s.name}</option>`
  ).join('');
  div.innerHTML = `
    <input type="text" class="teach-name" placeholder="Teacher name" value="${name}" style="flex:2">
    <div class="row-sep"></div>
    <select class="teach-subj" style="flex:2;background:transparent;border:none;outline:none;font-family:inherit;font-size:14px;color:inherit">
      <option value="">— Select Subject —</option>${opts}
    </select>
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('teacherList').appendChild(div);
}
function getTeachers() {
  return [...document.querySelectorAll('#teacherList .list-row')].map(r => ({
    name: r.querySelector('.teach-name').value.trim(),
    subject: r.querySelector('.teach-subj').value
  })).filter(t => t.name && t.subject);
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Slots
// ─────────────────────────────────────────────────────────────
function addSlot(label = '', start = '', end = '') {
  const div = document.createElement('div');
  div.className = 'list-row';
  div.innerHTML = `
    <input type="text" class="slot-label" placeholder="Period label (e.g. 1st Period)" value="${label}" style="flex:2">
    <div class="row-sep"></div>
    <input type="time" class="slot-start" value="${start}" style="flex:1">
    <div class="row-sep"></div>
    <input type="time" class="slot-end"   value="${end}"   style="flex:1">
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('slotList').appendChild(div);
}
function getSlots() {
  return [...document.querySelectorAll('#slotList .list-row')].map((r, i) => ({
    label: r.querySelector('.slot-label').value.trim() || `Period ${i + 1}`,
    start: r.querySelector('.slot-start').value,
    end: r.querySelector('.slot-end').value
  }));
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Breaks
// ─────────────────────────────────────────────────────────────
function addBreak(after = 2, label = 'Lunch Break', start = '12:00', end = '12:30') {
  const div = document.createElement('div');
  div.className = 'list-row';
  div.innerHTML = `
    <input type="number" class="brk-after" placeholder="After period" value="${after}" min="1" max="12" style="flex:0.8;text-align:center" title="After which period?">
    <div class="row-sep"></div>
    <input type="text"   class="brk-label" placeholder="Break name" value="${label}" style="flex:2">
    <div class="row-sep"></div>
    <input type="time"   class="brk-start" value="${start}" style="flex:1">
    <div class="row-sep"></div>
    <input type="time"   class="brk-end"   value="${end}"   style="flex:1">
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('breakList').appendChild(div);
}
function getBreaks() {
  return [...document.querySelectorAll('#breakList .list-row')].map(r => ({
    afterPeriod: parseInt(r.querySelector('.brk-after').value) || 2,
    label: r.querySelector('.brk-label').value.trim() || 'Break',
    start: r.querySelector('.brk-start').value,
    end: r.querySelector('.brk-end').value
  }));
}

// ─────────────────────────────────────────────────────────────
// INIT — Pre-fill defaults
// ─────────────────────────────────────────────────────────────
function init() {
  ['subjectList', 'teacherList', 'slotList', 'breakList'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  // Default subjects
  [['Mathematics', 6], ['Science', 5], ['English', 5], ['History', 4], ['Geography', 3],
  ['Computer', 3], ['Physical Education', 2]].forEach(([n, p]) => addSubject(n, p));
  // Default teachers
  [['Mr. Sharma', 'Mathematics'], ['Mrs. Patel', 'Science'], ['Ms. Khan', 'English'],
  ['Mr. Verma', 'History'], ['Mrs. Joshi', 'Geography'], ['Mr. Singh', 'Computer']
  ].forEach(([n, s]) => addTeacher(n, s));
  // Default slots
  [['1st Period', '08:00', '08:45'], ['2nd Period', '08:45', '09:30'], ['3rd Period', '09:30', '10:15'],
  ['4th Period', '10:30', '11:15'], ['5th Period', '11:15', '12:00'], ['6th Period', '12:45', '13:30'],
  ['7th Period', '13:30', '14:15']].forEach(([l, s, e]) => addSlot(l, s, e));
  // Default break
  addBreak(3, 'Lunch Break', '12:00', '12:45');
}

// ─────────────────────────────────────────────────────────────
// GENERATE TIMETABLE
// ─────────────────────────────────────────────────────────────
function generate() {
  const schoolName = document.getElementById('schoolName').value.trim();
  if (!schoolName) {
    gotoStep(1);
    document.getElementById('schoolName').focus();
    showToast('⚠️ Please enter institution name first.', 'error');
    return;
  }
  const subjects = getSubjects();
  const teachers = getTeachers();
  const slots = getSlots();
  const breaks = getBreaks();
  if (!subjects.length) { showToast('Add at least one subject.', 'error'); gotoStep(2); return; }
  if (!teachers.length) { showToast('Add at least one teacher.', 'error'); gotoStep(3); return; }
  if (!slots.length) { showToast('Add at least one time slot.', 'error'); return; }

  // Show loading
  document.querySelectorAll('.step-panel').forEach(p => { p.style.display = 'none'; p.classList.remove('active'); });
  const loadEl = document.getElementById('stepLoading');
  loadEl.style.display = 'block';

  setTimeout(() => {
    const data = buildTimetable({ schoolName, subjects, teachers, slots, breaks });
    currentTT = {
      institutionName: schoolName,
      institutionType: document.getElementById('instType').value,
      academicYear: document.getElementById('acadYear').value,
      workingDays: parseInt(document.getElementById('workDays').value),
      numClasses: parseInt(document.getElementById('numClasses').value),
      numDivisions: parseInt(document.getElementById('numDivs').value),
      studentsPerDiv: parseInt(document.getElementById('numStudents').value),
      startingRoom: parseInt(document.getElementById('startRoom').value),
      subjects, teachers, slots, breaks, generatedData: data
    };
    loadEl.style.display = 'none';
    renderOutput(currentTT, data);
  }, 800);
}

// ─────────────────────────────────────────────────────────────
// BUILD TIMETABLE ALGORITHM
// ─────────────────────────────────────────────────────────────
function buildTimetable({ schoolName, subjects, teachers, slots, breaks }) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const numClasses = parseInt(document.getElementById('numClasses').value) || 3;
  const numDivs = parseInt(document.getElementById('numDivs').value) || 2;
  const workingDays = parseInt(document.getElementById('workDays').value) || 6;
  const startRoom = parseInt(document.getElementById('startRoom').value) || 101;
  const activeDays = days.slice(0, workingDays);

  // Build period labels (including breaks)
  const breakMap = {};
  breaks.forEach(b => { breakMap[b.afterPeriod] = b; });

  const periodLabels = [];
  slots.forEach((s, i) => {
    periodLabels.push({ type: 'slot', idx: i, label: s.label, start: s.start, end: s.end });
    if (breakMap[i + 1]) {
      const b = breakMap[i + 1];
      periodLabels.push({ type: 'break', label: b.label, start: b.start, end: b.end });
    }
  });

  // Build teacher lookup
  const teacherMap = {};
  teachers.forEach(t => { teacherMap[t.subject] = t.name; });

  // Generate per-class-division
  const result = {};
  const divLabels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

  for (let cls = 1; cls <= numClasses; cls++) {
    for (let d = 0; d < numDivs; d++) {
      const key = `${cls}-${divLabels[d]}`;
      const room = startRoom + (cls - 1) * numDivs + d;
      result[key] = { room, days: {} };

      // Count remaining periods per subject this week
      const remaining = {};
      subjects.forEach(s => { remaining[s.name] = s.periodsPerWeek; });

      activeDays.forEach(day => {
        result[key].days[day] = [];
        const daySubjs = shuffle([...subjects.map(s => s.name)]);
        let ptr = 0;

        periodLabels.forEach(p => {
          if (p.type === 'break') {
            result[key].days[day].push({ type: 'break', label: p.label, start: p.start, end: p.end });
          } else {
            // Pick a subject with remaining periods
            let picked = null;
            for (let attempt = 0; attempt < subjects.length; attempt++) {
              const sub = daySubjs[ptr % daySubjs.length];
              ptr++;
              if (remaining[sub] > 0) { picked = sub; remaining[sub]--; break; }
            }
            if (!picked) {
              // fallback: any subject
              const available = subjects.filter(s => remaining[s.name] > 0);
              if (available.length) {
                picked = available[0].name;
                remaining[picked]--;
              } else {
                picked = subjects[ptr % subjects.length]?.name || '—';
              }
            }
            result[key].days[day].push({
              type: 'slot',
              subject: picked,
              teacher: teacherMap[picked] || '—',
              start: p.start,
              end: p.end
            });
          }
        });
      });
    }
  }

  return { divisions: result, days: activeDays, periodLabels };
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─────────────────────────────────────────────────────────────
// RENDER OUTPUT
// ─────────────────────────────────────────────────────────────
function renderOutput(tt, data) {
  document.getElementById('outTitle').textContent = `📋 ${tt.institutionName} — Timetable ${tt.academicYear}`;
  document.getElementById('outSub').textContent = `${tt.institutionType} · ${tt.workingDays} working days · ${tt.numClasses} classes · ${tt.numDivisions} divisions each`;

  // Subject load chips
  const lg = document.getElementById('loadGrid');
  lg.innerHTML = '';
  tt.subjects.forEach(s => {
    const chip = document.createElement('div');
    chip.className = 'load-chip';
    chip.innerHTML = `<strong>${s.periodsPerWeek}</strong><span>${s.name}</span>`;
    lg.appendChild(chip);
  });

  // Division tabs
  const divKeys = Object.keys(data.divisions);
  const tabBar = document.getElementById('divTabs');
  tabBar.innerHTML = '';
  divKeys.forEach((key, i) => {
    const btn = document.createElement('button');
    btn.className = `div-tab${i === 0 ? ' active' : ''}`;
    btn.textContent = `Class ${key}`;
    btn.onclick = () => {
      document.querySelectorAll('.div-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderTable(data, key);
    };
    tabBar.appendChild(btn);
  });

  if (divKeys.length) renderTable(data, divKeys[0]);

  // Show output
  const out = document.getElementById('stepOutput');
  out.style.display = 'block';
  document.getElementById('btnSave').disabled = false;
  document.getElementById('btnSave').textContent = '💾 Save';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderTable(data, divKey) {
  const div = data.divisions[divKey];
  const room = document.getElementById('roomInfo');
  room.textContent = `🏢 Room ${div.room}`;

  const table = document.getElementById('ttTable');
  const slotRows = data.periodLabels;

  let html = '<thead><tr><th>Period / Time</th>';
  data.days.forEach(d => { html += `<th>${d}</th>`; });
  html += '</tr></thead><tbody>';

  slotRows.forEach(p => {
    if (p.type === 'break') {
      html += `<tr><td><strong>${p.label}</strong><br><small>${p.start || ''}${p.end ? '–' + p.end : ''}</small></td>`;
      data.days.forEach(() => { html += `<td><span class="cell-break">☕ ${p.label}</span></td>`; });
      html += '</tr>';
    } else {
      html += `<tr><td><strong>${p.label}</strong><br><small>${p.start || ''}${p.end ? '–' + p.end : ''}</small></td>`;
      data.days.forEach(day => {
        const cell = div.days[day]?.find(c => c.type === 'slot' && c.start === p.start);
        if (cell) {
          html += `<td><div class="cell-slot"><div class="cell-subj">${cell.subject}</div><div class="cell-teacher">👩‍🏫 ${cell.teacher}</div></div></td>`;
        } else {
          html += '<td>—</td>';
        }
      });
      html += '</tr>';
    }
  });
  html += '</tbody>';
  table.innerHTML = html;
}

// ─────────────────────────────────────────────────────────────
// SAVE TIMETABLE — MongoDB first, localStorage fallback
// ─────────────────────────────────────────────────────────────
async function saveTimetable() {
  if (!currentTT) return;
  const btn = document.getElementById('btnSave');
  btn.disabled = true; btn.textContent = '⏳ Saving…';

  if (apiOnline && authToken) {
    try {
      const r = await fetch(`${API}/timetables`, {
        method: 'POST',
        headers: apiHeaders(),
        body: JSON.stringify(currentTT)
      });
      const d = await r.json();
      if (r.ok) {
        btn.textContent = '✅ Saved!';
        showToast('Timetable saved to cloud! 🎉', 'success');
        // Also cache locally
        saveToLocal(d.data);
        savedCache = [];       // Reset cache so next load fetches fresh
        return;
      } else {
        showToast(d.error || 'API error — saved locally instead.', 'error');
      }
    } catch {
      showToast('Saved locally (offline).', 'success');
    }
  }

  // Local fallback
  const localData = { ...currentTT, _id: 'local_' + Date.now(), createdAt: new Date().toISOString() };
  saveToLocal(localData);
  btn.textContent = '✅ Saved!';
  showToast('Saved locally! (Backend offline)', 'success');
}

// ─────────────────────────────────────────────────────────────
// LOCAL STORAGE helpers
// ─────────────────────────────────────────────────────────────
function saveToLocal(tt) {
  const all = getFromLocal();
  // Avoid duplicates by _id
  const idx = all.findIndex(t => t._id === tt._id);
  if (idx !== -1) all[idx] = tt; else all.unshift(tt);
  localStorage.setItem('tp_saved', JSON.stringify(all.slice(0, 500)));
}
function getFromLocal() {
  try { return JSON.parse(localStorage.getItem('tp_saved')) || []; }
  catch { return []; }
}
function deleteFromLocal(id) {
  const all = getFromLocal().filter(t => t._id !== id);
  localStorage.setItem('tp_saved', JSON.stringify(all));
}

// ─────────────────────────────────────────────────────────────
// LOAD SAVED — MongoDB + localStorage merged
// ─────────────────────────────────────────────────────────────
async function loadSaved() {
  const container = document.getElementById('savedList');
  if (!container) return;
  container.innerHTML = '<div class="empty-state"><div class="empty-icon">⏳</div><p>Loading…</p></div>';

  let combined = [];
  const localItems = getFromLocal();

  if (apiOnline && authToken) {
    try {
      const r = await fetch(`${API}/timetables`, { headers: apiHeaders() });
      const d = await r.json();
      if (r.ok && d.data) {
        // Merge DB + local (local items not in DB)
        const dbIds = new Set(d.data.map(t => t._id));
        const localOnly = localItems.filter(t => !dbIds.has(t._id));
        combined = [...d.data, ...localOnly];
      } else {
        combined = localItems;
      }
    } catch {
      combined = localItems;
    }
  } else {
    combined = localItems;
  }

  savedCache = combined;
  renderSavedCards(combined);
}

function renderSavedCards(list) {
  const container = document.getElementById('savedList');
  if (!container) return;
  if (!list.length) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">📭</div>
        <p>No saved timetables yet.<br>Generate one and click <strong>Save</strong>!</p>
      </div>`;
    return;
  }
  container.innerHTML = list.map(tt => {
    const date = new Date(tt.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const isLocal = String(tt._id).startsWith('local_');
    return `
      <div class="saved-card" id="sc_${tt._id}">
        <div class="sc-header">
          <div class="sc-title">${tt.institutionName || 'Unnamed'}</div>
          <span class="sc-type">${tt.institutionType || 'School'}</span>
        </div>
        <div class="sc-meta">
          <span class="sc-chip">📅 ${tt.academicYear || '—'}</span>
          <span class="sc-chip">🏫 ${tt.numClasses || 0} Classes</span>
          <span class="sc-chip">👥 ${tt.numDivisions || 0} Divisions</span>
          <span class="sc-chip">${isLocal ? '💿 Local' : '☁️ Cloud'}</span>
          <span class="sc-chip">🗓 ${date}</span>
        </div>
        <div class="sc-footer">
          <button class="btn-sm btn-sm-danger"  onclick="deleteTimetable('${tt._id}', ${isLocal})">🗑 Delete</button>
        </div>
      </div>`;
  }).join('');
}

function filterSaved() {
  const q = (document.getElementById('savedSearch')?.value || '').toLowerCase();
  const filtered = savedCache.filter(t =>
    (t.institutionName || '').toLowerCase().includes(q)
  );
  renderSavedCards(filtered);
}

async function deleteTimetable(id, isLocal = false) {
  if (!confirm('Delete this timetable?')) return;

  // Delete from local storage always
  deleteFromLocal(id);

  // Delete from API if cloud item and online
  if (!isLocal && apiOnline && authToken) {
    try {
      await fetch(`${API}/timetables/${id}`, { method: 'DELETE', headers: apiHeaders() });
    } catch { /* ignore */ }
  }

  // Update UI
  const card = document.getElementById(`sc_${id}`);
  if (card) card.remove();
  savedCache = savedCache.filter(t => t._id !== id);
  if (!savedCache.length) renderSavedCards([]);
  showToast('Timetable deleted.', 'success');
}

function resetAll() {
  currentTT = null;
  document.getElementById('stepOutput').style.display = 'none';
  document.getElementById('stepOutput').classList.remove('active');
  ['step1', 'step2', 'step3', 'step4'].forEach(id => {
    const el = document.getElementById(id);
    if (el) { el.style.display = 'none'; el.classList.remove('active'); }
  });
  gotoStep(1);
  init();
  showPage('generator');
}
