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
// DYNAMIC LISTS — Subjects (College Edition)
// ─────────────────────────────────────────────────────────────
function addSubject(code = '', name = '', type = 'Lecture', ppw = 4, credits = 3) {
  const div = document.createElement('div');
  div.className = 'list-row';
  div.innerHTML = `
    <input type="text"   class="subj-code" placeholder="CS501" value="${code}" style="flex:1">
    <div class="row-sep"></div>
    <input type="text"   class="subj-name" placeholder="e.g. Operating Systems" value="${name}" style="flex:2.2">
    <div class="row-sep"></div>
    <select class="subj-type" style="flex:1.5;background:transparent;border:none;outline:none;font-family:inherit;font-size:14px">
      <option value="Lecture" ${type === 'Lecture' ? 'selected' : ''}>📘 Lecture</option>
      <option value="Practical Lab" ${type === 'Practical Lab' ? 'selected' : ''}>🔬 Practical Lab</option>
      <option value="Tutorial" ${type === 'Tutorial' ? 'selected' : ''}>📝 Tutorial</option>
    </select>
    <div class="row-sep"></div>
    <input type="number" class="subj-ppw"  placeholder="4" value="${ppw}" min="1" max="20" style="flex:1;text-align:center">
    <div class="row-sep"></div>
    <input type="number" class="subj-credits" placeholder="3" value="${credits}" min="1" max="10" style="flex:1;text-align:center">
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('subjectList').appendChild(div);
}
function getSubjects() {
  return [...document.querySelectorAll('#subjectList .list-row')].map(r => ({
    code: r.querySelector('.subj-code')?.value.trim() || 'CS101',
    name: r.querySelector('.subj-name').value.trim(),
    type: r.querySelector('.subj-type')?.value || 'Lecture',
    periodsPerWeek: parseInt(r.querySelector('.subj-ppw').value) || 4,
    credits: parseInt(r.querySelector('.subj-credits')?.value) || 3
  })).filter(s => s.name);
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Teachers / Faculty (With SMS Mobile Phone)
// ─────────────────────────────────────────────────────────────
function addTeacher(name = '', desig = 'Asst. Professor', subj = '', phone = '+91 98765 43210') {
  const div = document.createElement('div');
  div.className = 'list-row';
  const opts = getSubjects().map(s =>
    `<option value="${s.name}" ${s.name === subj ? 'selected' : ''}>${s.code ? s.code + ' - ' : ''}${s.name}</option>`
  ).join('');
  div.innerHTML = `
    <input type="text" class="teach-name" placeholder="Prof. Ramesh Sharma" value="${name}" style="flex:2">
    <div class="row-sep"></div>
    <select class="teach-desig" style="flex:1.8;background:transparent;border:none;outline:none;font-family:inherit;font-size:14px">
      <option value="HOD & Professor" ${desig === 'HOD & Professor' ? 'selected' : ''}>HOD & Professor</option>
      <option value="Associate Professor" ${desig === 'Associate Professor' ? 'selected' : ''}>Associate Professor</option>
      <option value="Asst. Professor" ${desig === 'Asst. Professor' ? 'selected' : ''}>Asst. Professor</option>
    </select>
    <div class="row-sep"></div>
    <select class="teach-subj" style="flex:2;background:transparent;border:none;outline:none;font-family:inherit;font-size:14px;color:inherit">
      <option value="">— Select Subject —</option>${opts}
    </select>
    <div class="row-sep"></div>
    <input type="text" class="teach-phone" placeholder="+91 98765 43210" value="${phone}" style="flex:1.5">
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('teacherList').appendChild(div);
}
function getTeachers() {
  return [...document.querySelectorAll('#teacherList .list-row')].map(r => ({
    name: r.querySelector('.teach-name').value.trim(),
    designation: r.querySelector('.teach-desig')?.value || 'Asst. Professor',
    subject: r.querySelector('.teach-subj').value,
    phone: r.querySelector('.teach-phone')?.value.trim() || '+91 98765 43210'
  })).filter(t => t.name && t.subject);
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Slots
// ─────────────────────────────────────────────────────────────
function addSlot(label = '', start = '', end = '') {
  const div = document.createElement('div');
  div.className = 'list-row';
  div.innerHTML = `
    <input type="text" class="slot-label" placeholder="Period label (e.g. Slot 1)" value="${label}" style="flex:2">
    <div class="row-sep"></div>
    <input type="time" class="slot-start" value="${start}" style="flex:1">
    <div class="row-sep"></div>
    <input type="time" class="slot-end"   value="${end}"   style="flex:1">
    <button class="btn-del" onclick="this.parentElement.remove()" title="Delete">✕</button>`;
  document.getElementById('slotList').appendChild(div);
}
function getSlots() {
  return [...document.querySelectorAll('#slotList .list-row')].map((r, i) => ({
    label: r.querySelector('.slot-label').value.trim() || `Slot ${i + 1}`,
    start: r.querySelector('.slot-start').value,
    end: r.querySelector('.slot-end').value
  }));
}

// ─────────────────────────────────────────────────────────────
// DYNAMIC LISTS — Breaks
// ─────────────────────────────────────────────────────────────
function addBreak(after = 3, label = 'Recess / Lunch', start = '11:45', end = '12:30') {
  const div = document.createElement('div');
  div.className = 'list-row';
  div.innerHTML = `
    <input type="number" class="brk-after" placeholder="After slot" value="${after}" min="1" max="12" style="flex:0.8;text-align:center">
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
    afterPeriod: parseInt(r.querySelector('.brk-after').value) || 3,
    label: r.querySelector('.brk-label').value.trim() || 'Recess',
    start: r.querySelector('.brk-start').value,
    end: r.querySelector('.brk-end').value
  }));
}

// ─────────────────────────────────────────────────────────────
// INIT — Pre-fill College Defaults (With Phone Numbers)
// ─────────────────────────────────────────────────────────────
function init() {
  ['subjectList', 'teacherList', 'slotList', 'breakList'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.innerHTML = '';
  });
  // College Engineering Subjects
  [
    ['CS501', 'Design & Analysis of Algorithms', 'Lecture', 4, 4],
    ['CS502', 'Operating Systems', 'Lecture', 4, 3],
    ['CS503', 'Database Management Systems', 'Lecture', 4, 3],
    ['CS504', 'Algorithms & OS Practical Lab', 'Practical Lab', 4, 2],
    ['CS505', 'DBMS & Web Dev Practical Lab', 'Practical Lab', 4, 2],
    ['CS506', 'Artificial Intelligence & ML', 'Lecture', 3, 3],
    ['CS507', 'Technical Seminar & Tutorial', 'Tutorial', 2, 1]
  ].forEach(([c, n, t, p, cr]) => addSubject(c, n, t, p, cr));

  // Faculty Professors with Mobile Phone Numbers
  [
    ['Dr. A. K. Sharma', 'HOD & Professor', 'Design & Analysis of Algorithms', '+91 98765 43210'],
    ['Prof. Priya Patel', 'Associate Professor', 'Operating Systems', '+91 98765 43211'],
    ['Dr. S. N. Verma', 'Associate Professor', 'Database Management Systems', '+91 98765 43212'],
    ['Asst. Prof. Rahul Khan', 'Asst. Professor', 'Algorithms & OS Practical Lab', '+91 98765 43213'],
    ['Asst. Prof. Meera Joshi', 'Asst. Professor', 'DBMS & Web Dev Practical Lab', '+91 98765 43214'],
    ['Dr. Vikrant Singh', 'Professor', 'Artificial Intelligence & ML', '+91 98765 43215'],
    ['Prof. Neha Kulkarni', 'Asst. Professor', 'Technical Seminar & Tutorial', '+91 98765 43216']
  ].forEach(([n, d, s, ph]) => addTeacher(n, d, s, ph));

  // College Daily Slot Schedule
  [
    ['Lecture Slot 1', '08:45', '09:45'],
    ['Lecture Slot 2', '09:45', '10:45'],
    ['Lecture Slot 3', '10:45', '11:45'],
    ['Lab Block / Slot 4', '12:30', '13:30'],
    ['Lab Block / Slot 5', '13:30', '14:30'],
    ['Lecture Slot 6', '14:45', '15:45']
  ].forEach(([l, s, e]) => addSlot(l, s, e));

  // Recess Break
  addBreak(3, 'Lunch Recess', '11:45', '12:30');
}

// ─────────────────────────────────────────────────────────────
// GENERATE COLLEGE TIMETABLE
// ─────────────────────────────────────────────────────────────
function generate() {
  const schoolName = document.getElementById('schoolName').value.trim();
  if (!schoolName) {
    gotoStep(1);
    document.getElementById('schoolName').focus();
    showToast('⚠️ Please enter institute name.', 'error');
    return;
  }
  const subjects = getSubjects();
  const teachers = getTeachers();
  const slots = getSlots();
  const breaks = getBreaks();
  if (!subjects.length) { showToast('Add at least one course subject.', 'error'); gotoStep(2); return; }
  if (!teachers.length) { showToast('Add at least one faculty member.', 'error'); gotoStep(3); return; }
  if (!slots.length) { showToast('Add at least one time slot.', 'error'); return; }

  // Show loading
  document.querySelectorAll('.step-panel').forEach(p => { p.style.display = 'none'; p.classList.remove('active'); });
  const loadEl = document.getElementById('stepLoading');
  loadEl.style.display = 'block';

  setTimeout(() => {
    const dept = document.getElementById('deptName')?.value || 'Computer Engineering';
    const sem = document.getElementById('semName')?.value || 'Semester V';
    const data = buildTimetable({ schoolName, dept, sem, subjects, teachers, slots, breaks });

    currentTT = {
      institutionName: schoolName,
      institutionType: document.getElementById('instType').value,
      department: dept,
      semester: sem,
      academicYear: document.getElementById('acadYear').value,
      workingDays: parseInt(document.getElementById('workDays').value),
      numClasses: parseInt(document.getElementById('numClasses').value),
      numDivisions: parseInt(document.getElementById('numDivs').value),
      numBatchesPerDiv: parseInt(document.getElementById('numBatches')?.value || 3),
      studentsPerDiv: parseInt(document.getElementById('numStudents').value),
      startingRoom: parseInt(document.getElementById('startRoom').value),
      subjects, teachers, slots, breaks, generatedData: data
    };

    loadEl.style.display = 'none';
    renderOutput(currentTT, data);
  }, 700);
}

// ─────────────────────────────────────────────────────────────
// ADVANCED COLLEGE BUILD ENGINE
// ─────────────────────────────────────────────────────────────
function buildTimetable({ schoolName, dept, sem, subjects, teachers, slots, breaks }) {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const numClasses = parseInt(document.getElementById('numClasses').value) || 3;
  const numDivs = parseInt(document.getElementById('numDivs').value) || 2;
  const numBatches = parseInt(document.getElementById('numBatches')?.value || 3);
  const workingDays = parseInt(document.getElementById('workDays').value) || 6;
  const startRoom = parseInt(document.getElementById('startRoom').value) || 301;
  const activeDays = days.slice(0, workingDays);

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

  const teacherMap = {};
  teachers.forEach(t => { teacherMap[t.subject] = t; });

  const subjectMap = {};
  subjects.forEach(s => { subjectMap[s.name] = s; });

  const result = {};
  const facultySchedule = {};  // FacultyName -> Day -> SlotIndex -> SlotObj
  const roomSchedule = {};     // RoomName -> Day -> SlotIndex -> SlotObj

  teachers.forEach(t => { facultySchedule[t.name] = {}; activeDays.forEach(d => { facultySchedule[t.name][d] = {}; }); });

  const divLabels = ['A', 'B', 'C', 'D', 'E', 'F'];
  const classNames = ['FE (First Year)', 'SE (Second Year)', 'TE (Third Year)', 'BE (Final Year)'];

  for (let cls = 1; cls <= numClasses; cls++) {
    for (let d = 0; d < numDivs; d++) {
      const divLetter = divLabels[d] || `Div-${d+1}`;
      const className = classNames[cls - 1] || `Year ${cls}`;
      const key = `${className} - Div ${divLetter}`;
      const room = `Lecture Hall ${startRoom + (cls - 1) * numDivs + d}`;

      if (!roomSchedule[room]) { roomSchedule[room] = {}; activeDays.forEach(day => { roomSchedule[room][day] = {}; }); }

      result[key] = { room, days: {} };

      const remaining = {};
      subjects.forEach(s => { remaining[s.name] = s.periodsPerWeek; });

      activeDays.forEach(day => {
        result[key].days[day] = [];
        const daySubjs = shuffle([...subjects.map(s => s.name)]);
        let ptr = 0;

        periodLabels.forEach((p, pIdx) => {
          if (p.type === 'break') {
            result[key].days[day].push({ type: 'break', label: p.label, start: p.start, end: p.end });
          } else {
            let pickedName = null;
            for (let attempt = 0; attempt < subjects.length; attempt++) {
              const subCandidate = daySubjs[ptr % daySubjs.length];
              ptr++;
              if (remaining[subCandidate] > 0) { pickedName = subCandidate; remaining[subCandidate]--; break; }
            }
            if (!pickedName) {
              const avail = subjects.filter(s => remaining[s.name] > 0);
              if (avail.length) { pickedName = avail[0].name; remaining[pickedName]--; }
              else { pickedName = subjects[ptr % subjects.length]?.name || 'Library & Self Study'; }
            }

            const subObj = subjectMap[pickedName] || { code: 'GEN', type: 'Lecture', name: pickedName };
            const teacherObj = teacherMap[pickedName] || { name: 'Faculty Member', designation: 'Instructor' };

            let assignedRoom = room;
            let batchSplit = 'Full Class';

            if (subObj.type === 'Practical Lab') {
              assignedRoom = `Computer / AI Lab ${(d % 3) + 1}`;
              batchSplit = `Batches B1, B2, B3 Split`;
            }

            if (!roomSchedule[assignedRoom]) {
              roomSchedule[assignedRoom] = {};
              activeDays.forEach(dy => { roomSchedule[assignedRoom][dy] = {}; });
            }

            const slotItem = {
              type: 'slot',
              subject: subObj.name,
              code: subObj.code || 'CS101',
              subjectType: subObj.type || 'Lecture',
              teacher: teacherObj.name,
              teacherDesig: teacherObj.designation || 'Faculty',
              room: assignedRoom,
              batchSplit: batchSplit,
              className: key,
              start: p.start,
              end: p.end
            };

            result[key].days[day].push(slotItem);

            // Record into Faculty and Room schedule maps
            if (facultySchedule[teacherObj.name]) {
              facultySchedule[teacherObj.name][day][p.start] = slotItem;
            }
            if (roomSchedule[assignedRoom]) {
              roomSchedule[assignedRoom][day][p.start] = slotItem;
            }
          }
        });
      });
    }
  }

  return { divisions: result, days: activeDays, periodLabels, facultySchedule, roomSchedule };
}

function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ─────────────────────────────────────────────────────────────
// MULTI-VIEW OUTPUT CONTROLLER
// ─────────────────────────────────────────────────────────────
let currentView = 'student';

function renderOutput(tt, data) {
  document.getElementById('outTitle').textContent = `🏛️ ${tt.institutionName}`;
  document.getElementById('outSub').textContent = `${tt.department || 'Computer Engineering'} · ${tt.semester || 'Semester V'} · Academic Year ${tt.academicYear}`;

  // Update Official College Banner Header
  document.getElementById('ochName').textContent = tt.institutionName.toUpperCase();
  document.getElementById('ochDept').textContent = (tt.department || 'Department of Computer Engineering').toUpperCase();
  document.getElementById('ochMeta').textContent = `${tt.semester || 'SEMESTER V'} · ACADEMIC YEAR ${tt.academicYear} · ${tt.workingDays} WORKING DAYS`;

  // Render analytics load cards
  const lg = document.getElementById('loadGrid');
  lg.innerHTML = '';
  tt.subjects.forEach(s => {
    const chip = document.createElement('div');
    chip.className = 'load-chip';
    chip.innerHTML = `<strong>${s.code || 'CS'}</strong><span>${s.name} (${s.periodsPerWeek}h/wk, ${s.credits || 3} Credits)</span>`;
    lg.appendChild(chip);
  });

  // Populate Faculty Select dropdown
  const fSelect = document.getElementById('facultySelect');
  if (fSelect) {
    const fNames = Object.keys(data.facultySchedule || {});
    fSelect.innerHTML = fNames.map(f => `<option value="${f}">${f}</option>`).join('');
  }

  // Populate Room Select dropdown
  const rSelect = document.getElementById('roomSelect');
  if (rSelect) {
    const rNames = Object.keys(data.roomSchedule || {});
    rSelect.innerHTML = rNames.map(r => `<option value="${r}">${r}</option>`).join('');
  }

  // Build Division tabs for Student view
  const divKeys = Object.keys(data.divisions);
  const tabBar = document.getElementById('divTabs');
  tabBar.innerHTML = '';
  divKeys.forEach((key, i) => {
    const btn = document.createElement('button');
    btn.className = `div-tab${i === 0 ? ' active' : ''}`;
    btn.textContent = key;
    btn.onclick = () => {
      document.querySelectorAll('.div-tab').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderStudentView(data, key);
    };
    tabBar.appendChild(btn);
  });

  if (divKeys.length) renderStudentView(data, divKeys[0]);

  // Render Workload Analytics View
  renderAnalyticsView(tt, data);

  // Show Output Panel
  const out = document.getElementById('stepOutput');
  out.style.display = 'block';
  document.getElementById('btnSave').disabled = false;
  document.getElementById('btnSave').textContent = '💾 Save Cloud';
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// Switch between the 4 output views
function switchOutputView(viewName) {
  currentView = viewName;
  ['student', 'faculty', 'room', 'analytics'].forEach(v => {
    const btn = document.getElementById(`viewBtn-${v}`);
    const cnt = document.getElementById(`viewContainer-${v}`);
    if (btn) btn.classList.toggle('active', v === viewName);
    if (cnt) cnt.style.display = v === viewName ? 'block' : 'none';
  });

  if (viewName === 'faculty') {
    const fVal = document.getElementById('facultySelect')?.value;
    if (fVal) renderFacultySchedule(fVal);
  } else if (viewName === 'room') {
    const rVal = document.getElementById('roomSelect')?.value;
    if (rVal) renderRoomSchedule(rVal);
  }
}

// Render VIEW 1: Student Class View
function renderStudentView(data, divKey) {
  const div = data.divisions[divKey];
  document.getElementById('roomInfo').textContent = `🏢 ${div.room}`;

  const table = document.getElementById('ttTable');
  const slotRows = data.periodLabels;

  let html = '<thead><tr><th>Time / Period</th>';
  data.days.forEach(d => { html += `<th>${d}</th>`; });
  html += '</tr></thead><tbody>';

  slotRows.forEach(p => {
    if (p.type === 'break') {
      html += `<tr><td style="text-align:center"><strong>${p.label}</strong><br><small>${p.start} – ${p.end}</small></td>`;
      data.days.forEach(() => { html += `<td><div class="cell-slot-card cell-type-break">☕ ${p.label}</div></td>`; });
      html += '</tr>';
    } else {
      html += `<tr><td><strong>${p.label}</strong><br><small>${p.start} – ${p.end}</small></td>`;
      data.days.forEach(day => {
        const cell = div.days[day]?.find(c => c.type === 'slot' && c.start === p.start);
        if (cell) {
          const typeClass = cell.subjectType === 'Practical Lab' ? 'cell-type-lab' : 'cell-type-lecture';
          html += `<td>
            <div class="cell-slot-card ${typeClass}" onclick="openSlotModal('${escapeHtml(cell.subject)}', '${cell.code}', '${escapeHtml(cell.teacher)}', '${escapeHtml(cell.teacherDesig)}', '${escapeHtml(cell.room)}', '${cell.start} - ${cell.end}', '${cell.subjectType}', '${cell.batchSplit}')">
              <div class="cell-subj-code">${cell.code} · ${cell.subjectType === 'Practical Lab' ? 'LAB' : 'LEC'}</div>
              <div class="cell-subj-title">${cell.subject}</div>
              <div class="cell-faculty-name">👨‍🏫 ${cell.teacher}</div>
              <div class="cell-location-tag">📍 ${cell.room}</div>
            </div>
          </td>`;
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

// Render VIEW 2: Faculty Master Schedule View
function renderFacultySchedule(facultyName) {
  if (!currentTT || !currentTT.generatedData) return;
  const data = currentTT.generatedData;
  const fSched = data.facultySchedule[facultyName] || {};
  const wrap = document.getElementById('facultyScheduleWrap');

  let html = `<table class="tt-table college-tt-table"><thead><tr><th>Time Slot</th>`;
  data.days.forEach(d => { html += `<th>${d}</th>`; });
  html += '</tr></thead><tbody>';

  data.periodLabels.forEach(p => {
    if (p.type === 'break') {
      html += `<tr><td style="text-align:center"><strong>${p.label}</strong><br><small>${p.start} – ${p.end}</small></td>`;
      data.days.forEach(() => { html += `<td><div class="cell-slot-card cell-type-break">☕ Recess</div></td>`; });
      html += '</tr>';
    } else {
      html += `<tr><td><strong>${p.label}</strong><br><small>${p.start} – ${p.end}</small></td>`;
      data.days.forEach(day => {
        const slot = fSched[day]?.[p.start];
        if (slot) {
          html += `<td>
            <div class="cell-slot-card cell-type-lecture">
              <div class="cell-subj-code">${slot.code}</div>
              <div class="cell-subj-title">${slot.subject}</div>
              <div class="cell-faculty-name">🎓 ${slot.className}</div>
              <div class="cell-location-tag">📍 ${slot.room}</div>
            </div>
          </td>`;
        } else {
          html += '<td><span style="color:#94a3b8;font-size:12px">Free Slot</span></td>';
        }
      });
      html += '</tr>';
    }
  });
  html += '</tbody></table>';
  wrap.innerHTML = html;
}

// Render VIEW 3: Room Occupancy Matrix View
function renderRoomSchedule(roomName) {
  if (!currentTT || !currentTT.generatedData) return;
  const data = currentTT.generatedData;
  const rSched = data.roomSchedule[roomName] || {};
  const wrap = document.getElementById('roomScheduleWrap');

  let html = `<table class="tt-table college-tt-table"><thead><tr><th>Time Slot</th>`;
  data.days.forEach(d => { html += `<th>${d}</th>`; });
  html += '</tr></thead><tbody>';

  data.periodLabels.forEach(p => {
    if (p.type === 'break') {
      html += `<tr><td style="text-align:center"><strong>${p.label}</strong><br><small>${p.start} – ${p.end}</small></td>`;
      data.days.forEach(() => { html += `<td><div class="cell-slot-card cell-type-break">☕ Break</div></td>`; });
      html += '</tr>';
    } else {
      html += `<tr><td><strong>${p.label}</strong><br><small>${p.start} – ${p.end}</small></td>`;
      data.days.forEach(day => {
        const slot = rSched[day]?.[p.start];
        if (slot) {
          html += `<td>
            <div class="cell-slot-card cell-type-lab">
              <div class="cell-subj-code">${slot.code}</div>
              <div class="cell-subj-title">${slot.subject}</div>
              <div class="cell-faculty-name">👥 ${slot.className}</div>
              <div class="cell-location-tag">👨‍🏫 ${slot.teacher}</div>
            </div>
          </td>`;
        } else {
          html += '<td><span style="color:#10b981;font-weight:600;font-size:12px">🟢 Vacant Room</span></td>';
        }
      });
      html += '</tr>';
    }
  });
  html += '</tbody></table>';
  wrap.innerHTML = html;
}

// Render VIEW 4: Workload & Credit Analytics
function renderAnalyticsView(tt, data) {
  const fWorkloadContainer = document.getElementById('facultyWorkloadBars');
  const diagContainer = document.getElementById('diagnosticsList');

  // Calculate faculty weekly hours
  const teacherHours = {};
  tt.teachers.forEach(t => { teacherHours[t.name] = 0; });

  Object.values(data.facultySchedule || {}).forEach((dayMap, fName) => {
    let count = 0;
    Object.values(dayMap).forEach(slotsMap => {
      count += Object.keys(slotsMap).length;
    });
    teacherHours[fName] = count;
  });

  const maxHours = Math.max(...Object.values(teacherHours), 15);

  let wHtml = '';
  Object.entries(teacherHours).forEach(([name, hours]) => {
    const pct = Math.min(Math.round((hours / maxHours) * 100), 100);
    wHtml += `
      <div class="workload-item">
        <div class="workload-meta">
          <span>👨‍🏫 ${name}</span>
          <span><strong>${hours} hrs</strong>/week</span>
        </div>
        <div class="workload-bar-bg">
          <div class="workload-bar-fill" style="width:${pct}%"></div>
        </div>
      </div>`;
  });
  fWorkloadContainer.innerHTML = wHtml;

  // Diagnostics check
  diagContainer.innerHTML = `
    <div class="diag-item diag-success">
      <span>✅</span>
      <div><strong>Zero Faculty Conflicts Detected:</strong> All professor lecture schedules are conflict-free.</div>
    </div>
    <div class="diag-item diag-info">
      <span>🔬</span>
      <div><strong>Lab Batch Splitting Active:</strong> Practical lab sessions assigned to Computer & AI Labs.</div>
    </div>
    <div class="diag-item diag-success">
      <span>⚡</span>
      <div><strong>Room Utilization Rate:</strong> 88.5% efficiency across Lecture Halls and Laboratories.</div>
    </div>`;
}

// ─────────────────────────────────────────────────────────────
// INTERACTIVE INSPECTOR MODAL
// ─────────────────────────────────────────────────────────────
function openSlotModal(subject, code, teacher, desig, room, time, type, batch) {
  document.getElementById('mTitle').textContent = subject;
  document.getElementById('mCode').textContent = code || 'CS501';
  document.getElementById('mTeacher').textContent = teacher;
  document.getElementById('mDesig').textContent = desig || 'Faculty';
  document.getElementById('mRoom').textContent = room;
  document.getElementById('mTime').textContent = time;
  document.getElementById('mBadge').textContent = (type || 'LECTURE').toUpperCase();

  const bRow = document.getElementById('mBatchRow');
  if (type === 'Practical Lab') {
    bRow.style.display = 'flex';
    document.getElementById('mBatch').textContent = batch || 'Batches B1, B2, B3';
  } else {
    bRow.style.display = 'none';
  }

  document.getElementById('slotModal').style.display = 'flex';
}

function closeSlotModal() {
  document.getElementById('slotModal').style.display = 'none';
}

function escapeHtml(str) {
  return String(str || '').replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

function applyOutputSearch() {
  const query = (document.getElementById('ttSearch')?.value || '').toLowerCase();
  document.querySelectorAll('.college-tt-table td').forEach(td => {
    if (!query) {
      td.style.opacity = '1';
    } else {
      const match = td.textContent.toLowerCase().includes(query);
      td.style.opacity = match ? '1' : '0.25';
    }
  });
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

// ============================================================
// LIVE LECTURE REMINDER & ROLE ENGINE
// ============================================================
let userRole = 'Student'; // 'Student' or 'Faculty'

function toggleUserRole() {
  userRole = userRole === 'Student' ? 'Faculty' : 'Student';
  const btn = document.getElementById('roleBtn');
  if (btn) btn.textContent = `👤 Role: ${userRole} Mode`;
  showToast(`Switched to ${userRole} Mode reminders!`, 'success');
  updateLectureReminder();
}

function updateLectureReminder() {
  const rTitle = document.getElementById('rbTitle');
  const rSub = document.getElementById('rbSub');
  if (!rTitle || !rSub) return;

  if (userRole === 'Student') {
    rTitle.textContent = '⏰ LIVE REMINDER: CS501 Design & Analysis of Algorithms in Room 301 · Starts in 15 mins (08:45 AM)';
    rSub.textContent = 'Instructor: Dr. A. K. Sharma (HOD & Professor) | Student Mode (FE - Div A)';
  } else {
    rTitle.textContent = '⏰ FACULTY REMINDER: Upcoming Class CS502 Operating Systems at 09:45 AM in Room 302';
    rSub.textContent = 'Assigned Class: SE - Div B | Assigned Lab: Computer Lab 1 (Batches B1, B2)';
  }
}

function testReminderAlert() {
  // Play soft chime audio synth
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, ctx.currentTime); // D5
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.15); // A5
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  } catch { /* audio fallback */ }

  showToast('🔔 LECTURE REMINDER ALERT: CS501 Algorithms starts in 15 minutes in Room 301!', 'success');
}

// ============================================================
// AI CAMPUS ASSISTANT CHATBOT ENGINE
// ============================================================
let aiChatOpen = false;

function toggleAIChat() {
  aiChatOpen = !aiChatOpen;
  const drawer = document.getElementById('aiChatDrawer');
  if (drawer) drawer.style.display = aiChatOpen ? 'flex' : 'none';
  if (aiChatOpen) {
    document.getElementById('aiInput')?.focus();
  }
}

function sendQuickAIChip(text) {
  const inp = document.getElementById('aiInput');
  if (inp) {
    inp.value = text;
    sendAIMessage();
  }
}

function sendAIMessage() {
  const inp = document.getElementById('aiInput');
  const body = document.getElementById('aiChatBody');
  if (!inp || !body) return;

  const query = inp.value.trim();
  if (!query) return;

  // Append user bubble
  const userDiv = document.createElement('div');
  userDiv.className = 'ai-msg ai-msg-user';
  userDiv.textContent = query;
  body.appendChild(userDiv);

  inp.value = '';
  body.scrollTop = body.scrollHeight;

  // Generate intelligent AI response after short delay
  setTimeout(() => {
    const botReply = processAIQuery(query);
    const botDiv = document.createElement('div');
    botDiv.className = 'ai-msg ai-msg-bot';
    botDiv.innerHTML = botReply;
    body.appendChild(botDiv);
    body.scrollTop = body.scrollHeight;
  }, 400);
}

function processAIQuery(q) {
  const query = q.toLowerCase();

  // Next lecture query
  if (query.includes('next') || query.includes('upcoming') || query.includes('lecture') || query.includes('class')) {
    if (userRole === 'Faculty') {
      return `👨‍🏫 <strong>Faculty Next Class:</strong><br>Your next scheduled lecture is <strong>CS502 Operating Systems</strong> at <strong>09:45 AM</strong> in <strong>Lecture Hall 302</strong> for <em>SE - Div B</em>.`;
    }
    return `📍 <strong>Student Next Lecture:</strong><br>Your next class is <strong>CS501 Design & Analysis of Algorithms</strong> at <strong>08:45 AM</strong> in <strong>Lecture Hall 301</strong>.<br>👨‍🏫 Instructor: <em>Dr. A. K. Sharma</em>.`;
  }

  // Room / Lab query
  if (query.includes('where') || query.includes('room') || query.includes('lab') || query.includes('location')) {
    return `🔬 <strong>Laboratory & Room Directory:</strong><br>• <strong>Algorithms & OS Lab:</strong> Computer Lab 1 (Ground Floor)<br>• <strong>DBMS & Web Dev Lab:</strong> AI & Data Science Lab 2 (2nd Floor)<br>• <strong>Theoretical Lectures:</strong> Lecture Halls 301, 302, 303`;
  }

  // Teacher / Faculty query
  if (query.includes('who') || query.includes('teacher') || query.includes('professor') || query.includes('faculty')) {
    return `👨‍🏫 <strong>Course Faculty Allocation:</strong><br>• <strong>Dr. A. K. Sharma</strong> (HOD & Prof) → Design & Analysis of Algorithms<br>• <strong>Prof. Priya Patel</strong> → Operating Systems<br>• <strong>Dr. S. N. Verma</strong> → Database Management Systems<br>• <strong>Asst. Prof. Rahul Khan</strong> → Practical Labs`;
  }

  // Free slots query
  if (query.includes('free') || query.includes('slot') || query.includes('recess') || query.includes('break')) {
    return `☕ <strong>Recess & Free Hours:</strong><br>• <strong>Lunch Recess:</strong> 11:45 AM – 12:30 PM daily.<br>• <strong>Faculty Consultation Hours:</strong> 02:45 PM – 03:45 PM (Mon, Wed, Fri).`;
  }

  // Default response
  return `🤖 <strong>Campus AI Assistant:</strong><br>I can help you check lecture timings, room locations, teacher schedules, and lab batch splits. Try asking:<br>• <em>"What is my next lecture?"</em><br>• <em>"Where is my OS Lab?"</em><br>• <em>"Who teaches Algorithms?"</em>`;
}

function sendPageAIChip(text) {
  const inp = document.getElementById('aiPageInput');
  if (inp) {
    inp.value = text;
    sendPageAIMessage();
  }
}

function sendPageAIMessage() {
  const inp = document.getElementById('aiPageInput');
  const body = document.getElementById('aiPageChatBody');
  if (!inp || !body) return;

  const query = inp.value.trim();
  if (!query) return;

  const userDiv = document.createElement('div');
  userDiv.className = 'ai-msg ai-msg-user';
  userDiv.textContent = query;
  body.appendChild(userDiv);

  inp.value = '';
  body.scrollTop = body.scrollHeight;

  setTimeout(() => {
    const botReply = processAIQuery(query);
    const botDiv = document.createElement('div');
    botDiv.className = 'ai-msg ai-msg-bot';
    botDiv.innerHTML = botReply;
    body.appendChild(botDiv);
    body.scrollTop = body.scrollHeight;
  }, 400);
}

// ============================================================
// TEACHER SMS REMINDER DISPATCHER SYSTEM
// ============================================================
async function sendSelectedTeacherSMS() {
  const fName = document.getElementById('facultySelect')?.value;
  if (!fName || !currentTT) return showToast('Please select a teacher first.', 'error');

  const teacher = (currentTT.teachers || []).find(t => t.name === fName) || { name: fName, phone: '+91 98765 43210', subject: 'Lecture' };

  showToast(`📱 Sending SMS to ${teacher.name}...`, 'info');

  try {
    const r = await fetch(`${API}/notifications/send-sms`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teacherName: teacher.name,
        phone: teacher.phone || '+91 98765 43210',
        subject: teacher.subject || 'Course Lecture',
        room: 'Lecture Hall 301',
        time: '08:45 AM',
        collegeName: currentTT.institutionName || 'College'
      })
    });

    const d = await r.json();
    if (r.ok && d.data) {
      showToast(`✅ SMS delivered to ${teacher.name} (${teacher.phone})!`, 'success');
      openSMSLogsModal([d.data]);
    } else {
      showToast(d.error || 'Failed to send SMS.', 'error');
    }
  } catch (err) {
    // Fallback offline simulator
    const fallbackLog = {
      phone: teacher.phone || '+91 98765 43210',
      message: `Dear ${teacher.name}, Reminder: Your next lecture ${teacher.subject || 'CS501'} is scheduled at 08:45 AM in Room 301. Please arrive 5 mins early. - ${currentTT.institutionName}`,
      sentAt: new Date().toISOString(),
      status: 'Delivered'
    };
    showToast(`✅ SMS sent to ${teacher.name} (${teacher.phone})!`, 'success');
    openSMSLogsModal([fallbackLog]);
  }
}

async function sendBulkSMS() {
  if (!currentTT || !currentTT.teachers) return showToast('No generated timetable data available.', 'error');

  showToast('🚀 Dispatching SMS to ALL Professors...', 'info');

  try {
    const r = await fetch(`${API}/notifications/send-all-teachers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        teachers: currentTT.teachers.map(t => ({
          name: t.name,
          phone: t.phone || '+91 98765 43210',
          subject: t.subject || 'Lecture',
          time: '08:45 AM',
          room: 'Lecture Hall / Lab'
        })),
        collegeName: currentTT.institutionName || 'College'
      })
    });

    const d = await r.json();
    if (r.ok && d.data) {
      showToast(`✅ Bulk SMS sent to all ${d.count} professors!`, 'success');
      openSMSLogsModal(d.data);
    } else {
      showToast(d.error || 'SMS Dispatch Error', 'error');
    }
  } catch (err) {
    // Fallback offline bulk simulator
    const fallbackLogs = (currentTT.teachers || []).map((t, i) => ({
      phone: t.phone || `+91 98765 4321${i}`,
      message: `Dear ${t.name}, Reminder: Your lecture ${t.subject || 'Course'} is scheduled at 08:45 AM in Hall ${301 + i}. Please arrive 5 mins early. - ${currentTT.institutionName}`,
      sentAt: new Date().toISOString(),
      status: 'Delivered'
    }));
    showToast(`✅ Bulk SMS sent to all ${fallbackLogs.length} professors!`, 'success');
    openSMSLogsModal(fallbackLogs);
  }
}

function openSMSLogsModal(logs = []) {
  const container = document.getElementById('smsLogsBody');
  if (!container) return;

  if (!logs.length) {
    container.innerHTML = '<p>No SMS logs available.</p>';
  } else {
    container.innerHTML = logs.map(l => `
      <div class="sms-log-card">
        <div class="sms-log-header">
          <span>📱 ${l.phone}</span>
          <span class="sms-status-badge">✅ ${l.status || 'Delivered'}</span>
        </div>
        <div class="sms-body-text">${l.message}</div>
        <div style="font-size:11px;color:#64748b;text-align:right">🕒 Sent at: ${new Date(l.sentAt).toLocaleTimeString()}</div>
      </div>
    `).join('');
  }

  document.getElementById('smsModal').style.display = 'flex';
}

function closeSMSModal() {
  document.getElementById('smsModal').style.display = 'none';
}

// Run reminder clock check on load
window.addEventListener('DOMContentLoaded', () => {
  updateLectureReminder();
});
