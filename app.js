// ─── DATA STORE ───────────────────────────────────────────────────────────────
const STORE = {
  get users() { return JSON.parse(localStorage.getItem('pm_users') || '[]'); },
  set users(v) { localStorage.setItem('pm_users', JSON.stringify(v)); },
  get projects() { return JSON.parse(localStorage.getItem('pm_projects') || '[]'); },
  set projects(v) { localStorage.setItem('pm_projects', JSON.stringify(v)); },
  get tasks() { return JSON.parse(localStorage.getItem('pm_tasks') || '[]'); },
  set tasks(v) { localStorage.setItem('pm_tasks', JSON.stringify(v)); },
  get session() { return JSON.parse(sessionStorage.getItem('pm_session') || 'null'); },
  set session(v) { sessionStorage.setItem('pm_session', JSON.stringify(v)); }
};

// ─── SEED DEMO DATA ───────────────────────────────────────────────────────────
function seedData() {
  if (STORE.users.length === 0) {
    STORE.users = [
      { id: 'u1', name: 'Admin User', username: 'admin', password: 'admin123', role: 'admin' },
      { id: 'u2', name: 'Alice Johnson', username: 'member', password: 'member123', role: 'member' },
      { id: 'u3', name: 'Bob Smith', username: 'bob', password: 'bob123', role: 'member' }
    ];
  }
  if (STORE.projects.length === 0) {
    const today = new Date();
    const fmt = d => d.toISOString().split('T')[0];
    const addDays = n => { const d = new Date(); d.setDate(d.getDate()+n); return fmt(d); };
    STORE.projects = [
      { id: 'p1', name: 'Website Redesign', desc: 'Redesign the company website with a modern UI', start: fmt(today), end: addDays(30), status: 'active', createdBy: 'u1' },
      { id: 'p2', name: 'Mobile App Development', desc: 'Build a cross-platform mobile app for clients', start: fmt(today), end: addDays(60), status: 'active', createdBy: 'u1' },
      { id: 'p3', name: 'Database Migration', desc: 'Migrate legacy database to new cloud infrastructure', start: fmt(today), end: addDays(-2), status: 'on-hold', createdBy: 'u1' }
    ];
    STORE.tasks = [
      { id: 't1', title: 'Design wireframes', desc: 'Create low-fidelity wireframes for all pages', project: 'p1', assignee: 'u2', priority: 'high', deadline: addDays(5), status: 'completed', createdBy: 'u1' },
      { id: 't2', title: 'Build landing page', desc: 'Implement the redesigned landing page', project: 'p1', assignee: 'u2', priority: 'high', deadline: addDays(10), status: 'in-progress', createdBy: 'u1' },
      { id: 't3', title: 'Setup CI/CD pipeline', desc: 'Configure automated deployment pipeline', project: 'p1', assignee: 'u3', priority: 'medium', deadline: addDays(15), status: 'pending', createdBy: 'u1' },
      { id: 't4', title: 'API design', desc: 'Design RESTful API endpoints', project: 'p2', assignee: 'u3', priority: 'high', deadline: addDays(7), status: 'in-progress', createdBy: 'u1' },
      { id: 't5', title: 'UI screens', desc: 'Design all app screens in Figma', project: 'p2', assignee: 'u2', priority: 'medium', deadline: addDays(14), status: 'pending', createdBy: 'u1' },
      { id: 't6', title: 'Schema backup', desc: 'Take full backup of current schema', project: 'p3', assignee: 'u3', priority: 'high', deadline: addDays(-3), status: 'pending', createdBy: 'u1' }
    ];
  }
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function uid() { return 'id_' + Date.now() + '_' + Math.random().toString(36).slice(2,7); }
function today() { return new Date().toISOString().split('T')[0]; }
function fmtDate(d) { if (!d) return '—'; const dt = new Date(d+'T00:00:00'); return dt.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
function isOverdue(deadline, status) { return deadline && status !== 'completed' && deadline < today(); }
function deadlineClass(deadline, status) {
  if (!deadline || status === 'completed') return '';
  const diff = (new Date(deadline) - new Date(today())) / 86400000;
  if (diff < 0) return 'deadline-over';
  if (diff <= 3) return 'deadline-near';
  return '';
}
function getUserName(uid) { const u = STORE.users.find(u=>u.id===uid); return u ? u.name : '—'; }
function getProject(pid) { return STORE.projects.find(p=>p.id===pid); }
function taskProgress(pid) {
  const tasks = STORE.tasks.filter(t=>t.project===pid);
  if (!tasks.length) return 0;
  return Math.round((tasks.filter(t=>t.status==='completed').length / tasks.length) * 100);
}
function showToast(msg, type='success') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'toast';
  t.classList.remove('hidden');
  setTimeout(()=>t.classList.add('hidden'), 2500);
}
function badge(text, cls) { return `<span class="badge badge-${cls}">${text}</span>`; }
function statusBadge(s) {
  const map = { 'pending':'pending', 'in-progress':'in-progress', 'completed':'completed', 'active':'active', 'on-hold':'on-hold' };
  return badge(s.replace('-',' '), map[s] || s);
}
function priorityBadge(p) { return badge(p, p); }
function initials(name) { return (name||'?').split(' ').map(n=>n[0]).join('').toUpperCase().slice(0,2); }
function currentUser() { return STORE.users.find(u=>u.id === STORE.session?.id); }

// ─── AUTH ─────────────────────────────────────────────────────────────────────
function doLogin() {
  const username = document.getElementById('login-username').value.trim();
  const password = document.getElementById('login-password').value;
  const role = document.getElementById('login-role').value;
  const err = document.getElementById('login-error');
  const user = STORE.users.find(u => u.username === username && u.password === password && u.role === role);
  if (!user) { err.textContent = 'Invalid credentials or wrong role selected.'; return; }
  err.textContent = '';
  STORE.session = { id: user.id, role: user.role };
  bootApp();
}

function doLogout() {
  STORE.session = null;
  document.getElementById('app').classList.add('hidden');
  document.getElementById('page-login').classList.add('active');
  document.getElementById('login-username').value = '';
  document.getElementById('login-password').value = '';
}

function showRegister() { openModal('modal-register'); }

function doRegister() {
  const name = document.getElementById('reg-name').value.trim();
  const username = document.getElementById('reg-username').value.trim();
  const password = document.getElementById('reg-password').value;
  const role = document.getElementById('reg-role').value;
  const err = document.getElementById('reg-error');
  if (!name || !username || !password) { err.textContent = 'All fields are required.'; return; }
  if (STORE.users.find(u=>u.username===username)) { err.textContent = 'Username already taken.'; return; }
  const users = STORE.users;
  users.push({ id: uid(), name, username, password, role });
  STORE.users = users;
  err.textContent = '';
  closeModal('modal-register');
  showToast('Account created! You can now log in.');
}

// ─── APP BOOT ─────────────────────────────────────────────────────────────────
function bootApp() {
  const user = currentUser();
  if (!user) return;
  document.getElementById('page-login').classList.remove('active');
  document.getElementById('app').classList.remove('hidden');

  document.getElementById('nav-avatar').textContent = initials(user.name);
  document.getElementById('nav-username').textContent = user.name;
  document.getElementById('nav-role').textContent = user.role === 'admin' ? 'Project Manager' : 'Team Member';

  // Show/hide admin-only elements
  document.querySelectorAll('.admin-only').forEach(el => {
    el.style.display = user.role === 'admin' ? '' : 'none';
  });

  // greeting
  const h = new Date().getHours();
  const greet = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  document.getElementById('dash-greeting').textContent = `${greet}, ${user.name.split(' ')[0]}!`;

  navigate('dashboard');
}

// ─── NAVIGATION ───────────────────────────────────────────────────────────────
function navigate(page) {
  document.querySelectorAll('.app-page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
  document.getElementById('page-' + page).classList.add('active');
  const navEl = document.getElementById('nav-' + page);
  if (navEl) navEl.classList.add('active');

  if (page === 'dashboard') renderDashboard();
  if (page === 'projects') renderProjects();
  if (page === 'tasks') renderTasks();
  if (page === 'board') renderBoard();
  if (page === 'reports') renderReports();
}

// ─── DASHBOARD ────────────────────────────────────────────────────────────────
function renderDashboard() {
  const user = currentUser();
  const allProjects = STORE.projects;
  const allTasks = STORE.tasks;

  const myTasks = user.role === 'admin' ? allTasks : allTasks.filter(t=>t.assignee===user.id);
  const overdue = myTasks.filter(t=>isOverdue(t.deadline, t.status));

  document.getElementById('stat-projects').textContent = allProjects.length;
  document.getElementById('stat-tasks').textContent = myTasks.length;
  document.getElementById('stat-completed').textContent = myTasks.filter(t=>t.status==='completed').length;
  document.getElementById('stat-overdue').textContent = overdue.length;

  // Recent projects
  const pc = document.getElementById('dash-projects');
  const recent = allProjects.slice(-4).reverse();
  if (!recent.length) { pc.innerHTML = '<p class="text-muted" style="font-size:13px">No projects yet.</p>'; }
  else {
    pc.innerHTML = recent.map(p => `
      <div class="project-list-item">
        <div class="project-card-title" style="flex:1">${p.name}</div>
        <div style="flex:1;margin:0 12px">
          <div class="progress-bar"><div class="progress-fill" style="width:${taskProgress(p.id)}%"></div></div>
        </div>
        <span style="font-size:11px;color:var(--text-muted);min-width:36px">${taskProgress(p.id)}%</span>
        ${statusBadge(p.status)}
      </div>`).join('');
  }

  // My tasks
  const tc = document.getElementById('dash-tasks');
  const pending = myTasks.filter(t=>t.status!=='completed').slice(0,5);
  if (!pending.length) { tc.innerHTML = '<p class="text-muted" style="font-size:13px">No pending tasks.</p>'; }
  else {
    tc.innerHTML = pending.map(t => {
      const proj = getProject(t.project);
      return `<div class="task-list-item">
        <div class="task-title">${t.title}</div>
        <span class="task-project">${proj ? proj.name : '—'}</span>
        ${priorityBadge(t.priority)}
        ${statusBadge(t.status)}
        <span class="${deadlineClass(t.deadline, t.status)}" style="font-size:11px">${fmtDate(t.deadline)}</span>
      </div>`;
    }).join('');
  }
}

// ─── PROJECTS ─────────────────────────────────────────────────────────────────
function renderProjects() {
  const user = currentUser();
  const projects = STORE.projects;
  const container = document.getElementById('project-cards');
  const empty = document.getElementById('no-projects');
  if (!projects.length) {
    container.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }
  empty.classList.add('hidden');
  container.innerHTML = projects.map(p => {
    const prog = taskProgress(p.id);
    const taskCount = STORE.tasks.filter(t=>t.project===p.id).length;
    return `
    <div class="project-card">
      <div class="project-card-header">
        <div class="project-card-title">${p.name}</div>
        ${statusBadge(p.status)}
      </div>
      <div class="project-card-desc">${p.desc || 'No description provided.'}</div>
      <div class="project-card-meta">
        <span>📅 ${fmtDate(p.start)} – ${fmtDate(p.end)}</span>
        <span>✓ ${taskCount} tasks</span>
      </div>
      <div class="progress-wrap">
        <div class="progress-label"><span>Progress</span><span>${prog}%</span></div>
        <div class="progress-bar"><div class="progress-fill" style="width:${prog}%"></div></div>
      </div>
      <div class="project-card-actions">
        ${user.role==='admin' ? `
          <button class="btn btn-outline btn-sm" onclick="editProject('${p.id}')">Edit</button>
          <button class="btn btn-outline btn-sm" onclick="confirmDelete('project','${p.id}')">Delete</button>
        ` : ''}
        <button class="btn btn-primary btn-sm" onclick="viewProjectTasks('${p.id}')">View Tasks</button>
      </div>
    </div>`;
  }).join('');
}

function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

function openAddTaskModal(preProject) {
  document.getElementById('task-modal-title').textContent = 'Add Task';
  document.getElementById('task-edit-id').value = '';
  document.getElementById('task-title').value = '';
  document.getElementById('task-desc').value = '';
  document.getElementById('task-priority').value = 'medium';
  document.getElementById('task-deadline').value = '';
  document.getElementById('task-status').value = 'pending';
  document.getElementById('task-error').textContent = '';
  populateTaskProjectSelect(preProject || '');
  populateAssigneeSelect('');
  openModal('modal-task');
}

function populateTaskProjectSelect(selectedId) {
  const sel = document.getElementById('task-project');
  sel.innerHTML = STORE.projects.map(p => `<option value="${p.id}" ${p.id===selectedId?'selected':''}>${p.name}</option>`).join('');
}

function populateAssigneeSelect(selectedId) {
  const sel = document.getElementById('task-assignee');
  sel.innerHTML = `<option value="">Unassigned</option>` + STORE.users.map(u => `<option value="${u.id}" ${u.id===selectedId?'selected':''}>${u.name} (${u.role})</option>`).join('');
}

function saveProject() {
  const id = document.getElementById('project-edit-id').value;
  const name = document.getElementById('project-name').value.trim();
  const desc = document.getElementById('project-desc').value.trim();
  const start = document.getElementById('project-start').value;
  const end = document.getElementById('project-end').value;
  const status = document.getElementById('project-status').value;
  const err = document.getElementById('project-error');
  if (!name) { err.textContent = 'Project name is required.'; return; }
  err.textContent = '';
  const projects = STORE.projects;
  if (id) {
    const i = projects.findIndex(p=>p.id===id);
    if (i>=0) projects[i] = { ...projects[i], name, desc, start, end, status };
  } else {
    projects.push({ id: uid(), name, desc, start, end, status, createdBy: STORE.session.id });
  }
  STORE.projects = projects;
  closeModal('modal-project');
  renderProjects();
  renderDashboard();
  showToast(id ? 'Project updated.' : 'Project created!');
}

function editProject(id) {
  const p = getProject(id);
  if (!p) return;
  document.getElementById('project-modal-title').textContent = 'Edit Project';
  document.getElementById('project-edit-id').value = id;
  document.getElementById('project-name').value = p.name;
  document.getElementById('project-desc').value = p.desc || '';
  document.getElementById('project-start').value = p.start || '';
  document.getElementById('project-end').value = p.end || '';
  document.getElementById('project-status').value = p.status;
  document.getElementById('project-error').textContent = '';
  openModal('modal-project');
}

function confirmDelete(type, id) {
  const msg = document.getElementById('confirm-msg');
  const btn = document.getElementById('confirm-action-btn');
  if (type === 'project') {
    msg.textContent = 'Delete this project? All its tasks will also be deleted.';
    btn.onclick = () => { deleteProject(id); closeModal('modal-confirm'); };
  } else {
    msg.textContent = 'Delete this task?';
    btn.onclick = () => { deleteTask(id); closeModal('modal-confirm'); };
  }
  openModal('modal-confirm');
}

function deleteProject(id) {
  STORE.projects = STORE.projects.filter(p=>p.id!==id);
  STORE.tasks = STORE.tasks.filter(t=>t.project!==id);
  renderProjects();
  renderDashboard();
  showToast('Project deleted.');
}

function viewProjectTasks(pid) {
  document.getElementById('filter-project').value = pid;
  navigate('tasks');
}

// ─── TASKS ────────────────────────────────────────────────────────────────────
function populateFilterDropdowns() {
  const pSel = document.getElementById('filter-project');
  const bSel = document.getElementById('board-project-filter');
  const opts = `<option value="">All Projects</option>` + STORE.projects.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');
  pSel.innerHTML = opts;
  bSel.innerHTML = opts;
}

function renderTasks() {
  populateFilterDropdowns();
  const user = currentUser();
  const fp = document.getElementById('filter-project').value;
  const fs = document.getElementById('filter-status').value;
  const fpr = document.getElementById('filter-priority').value;

  let tasks = STORE.tasks;
  if (user.role === 'member') tasks = tasks.filter(t=>t.assignee===user.id);
  if (fp) tasks = tasks.filter(t=>t.project===fp);
  if (fs) tasks = tasks.filter(t=>t.status===fs);
  if (fpr) tasks = tasks.filter(t=>t.priority===fpr);

  const tbody = document.getElementById('task-tbody');
  const noTasks = document.getElementById('no-tasks');
  const table = document.getElementById('task-table');

  if (!tasks.length) {
    tbody.innerHTML = '';
    table.style.display = 'none';
    noTasks.classList.remove('hidden');
    return;
  }
  noTasks.classList.add('hidden');
  table.style.display = '';

  tbody.innerHTML = tasks.map(t => {
    const proj = getProject(t.project);
    const over = isOverdue(t.deadline, t.status);
    const dc = deadlineClass(t.deadline, t.status);
    return `<tr>
      <td><strong>${t.title}</strong>${t.desc?`<br><span class="text-muted" style="font-size:11px">${t.desc}</span>`:''}</td>
      <td>${proj ? proj.name : '—'}</td>
      <td>${getUserName(t.assignee)}</td>
      <td>${priorityBadge(t.priority)}</td>
      <td><span class="${dc}">${fmtDate(t.deadline)}${over?' ⚠':''}</span></td>
      <td>${statusBadge(t.status)}</td>
      <td>
        <div class="task-actions">
          <button class="btn btn-outline btn-icon" onclick="viewTask('${t.id}')">View</button>
          ${user.role==='admin' ? `<button class="btn btn-outline btn-icon" onclick="editTask('${t.id}')">Edit</button>
          <button class="btn btn-outline btn-icon" onclick="confirmDelete('task','${t.id}')">Del</button>` : ''}
          ${user.role==='member' ? `<button class="btn btn-primary btn-icon" onclick="quickStatus('${t.id}')">Update</button>` : ''}
        </div>
      </td>
    </tr>`;
  }).join('');
}

function saveTask() {
  const id = document.getElementById('task-edit-id').value;
  const title = document.getElementById('task-title').value.trim();
  const desc = document.getElementById('task-desc').value.trim();
  const project = document.getElementById('task-project').value;
  const assignee = document.getElementById('task-assignee').value;
  const priority = document.getElementById('task-priority').value;
  const deadline = document.getElementById('task-deadline').value;
  const status = document.getElementById('task-status').value;
  const err = document.getElementById('task-error');
  if (!title) { err.textContent = 'Task title is required.'; return; }
  if (!project) { err.textContent = 'Please select a project.'; return; }
  err.textContent = '';
  const tasks = STORE.tasks;
  if (id) {
    const i = tasks.findIndex(t=>t.id===id);
    if (i>=0) tasks[i] = { ...tasks[i], title, desc, project, assignee, priority, deadline, status };
  } else {
    tasks.push({ id: uid(), title, desc, project, assignee, priority, deadline, status, createdBy: STORE.session.id });
  }
  STORE.tasks = tasks;
  closeModal('modal-task');
  renderTasks();
  renderDashboard();
  showToast(id ? 'Task updated.' : 'Task added!');
}

function editTask(id) {
  const t = STORE.tasks.find(t=>t.id===id);
  if (!t) return;
  document.getElementById('task-modal-title').textContent = 'Edit Task';
  document.getElementById('task-edit-id').value = id;
  document.getElementById('task-title').value = t.title;
  document.getElementById('task-desc').value = t.desc || '';
  document.getElementById('task-priority').value = t.priority;
  document.getElementById('task-deadline').value = t.deadline || '';
  document.getElementById('task-status').value = t.status;
  document.getElementById('task-error').textContent = '';
  populateTaskProjectSelect(t.project);
  populateAssigneeSelect(t.assignee);
  openModal('modal-task');
}

function deleteTask(id) {
  STORE.tasks = STORE.tasks.filter(t=>t.id!==id);
  renderTasks();
  renderBoard();
  renderDashboard();
  showToast('Task deleted.');
}

function viewTask(id) {
  const t = STORE.tasks.find(t=>t.id===id);
  if (!t) return;
  const proj = getProject(t.project);
  const user = currentUser();
  const over = isOverdue(t.deadline, t.status);
  document.getElementById('view-task-content').innerHTML = `
    <div class="view-row"><span class="view-label">Title</span><span class="view-val"><strong>${t.title}</strong></span></div>
    <div class="view-row"><span class="view-label">Description</span><span class="view-val">${t.desc||'—'}</span></div>
    <div class="view-row"><span class="view-label">Project</span><span class="view-val">${proj?proj.name:'—'}</span></div>
    <div class="view-row"><span class="view-label">Assigned To</span><span class="view-val">${getUserName(t.assignee)}</span></div>
    <div class="view-row"><span class="view-label">Priority</span><span class="view-val">${priorityBadge(t.priority)}</span></div>
    <div class="view-row"><span class="view-label">Deadline</span><span class="view-val ${deadlineClass(t.deadline,t.status)}">${fmtDate(t.deadline)}${over?' ⚠ Overdue':''}</span></div>
    <div class="view-row"><span class="view-label">Status</span><span class="view-val">${statusBadge(t.status)}</span></div>
  `;
  const actions = document.getElementById('view-task-actions');
  if (user.role === 'member') {
    const nextStatus = t.status === 'pending' ? 'in-progress' : t.status === 'in-progress' ? 'completed' : null;
    actions.innerHTML = `
      <button class="btn btn-outline" onclick="closeModal('modal-view-task')">Close</button>
      ${nextStatus ? `<button class="btn btn-primary" onclick="updateStatus('${t.id}','${nextStatus}')">
        Mark as ${nextStatus.replace('-',' ')}
      </button>` : '<span class="badge badge-completed">Completed</span>'}
    `;
  } else {
    actions.innerHTML = `
      <button class="btn btn-outline" onclick="closeModal('modal-view-task')">Close</button>
      <button class="btn btn-primary" onclick="closeModal('modal-view-task');editTask('${t.id}')">Edit Task</button>
    `;
  }
  openModal('modal-view-task');
}

function updateStatus(id, newStatus) {
  const tasks = STORE.tasks;
  const i = tasks.findIndex(t=>t.id===id);
  if (i>=0) { tasks[i].status = newStatus; STORE.tasks = tasks; }
  closeModal('modal-view-task');
  renderTasks();
  renderBoard();
  renderDashboard();
  showToast(`Task marked as ${newStatus.replace('-',' ')}.`);
}

function quickStatus(id) { viewTask(id); }

// ─── TASK BOARD ───────────────────────────────────────────────────────────────
function renderBoard() {
  populateFilterDropdowns();
  const user = currentUser();
  const fp = document.getElementById('board-project-filter').value;
  let tasks = STORE.tasks;
  if (user.role === 'member') tasks = tasks.filter(t=>t.assignee===user.id);
  if (fp) tasks = tasks.filter(t=>t.project===fp);

  const cols = { pending: [], 'in-progress': [], completed: [] };
  tasks.forEach(t => { if (cols[t.status]) cols[t.status].push(t); });

  document.getElementById('count-pending').textContent = cols.pending.length;
  document.getElementById('count-inprogress').textContent = cols['in-progress'].length;
  document.getElementById('count-completed').textContent = cols.completed.length;

  function renderCards(arr) {
    if (!arr.length) return '<p style="font-size:12px;color:var(--text-muted);padding:6px 4px">No tasks</p>';
    return arr.map(t => {
      const proj = getProject(t.project);
      const dc = deadlineClass(t.deadline, t.status);
      return `<div class="board-card" onclick="viewTask('${t.id}')">
        <div class="board-card-title">${t.title}</div>
        <div class="board-card-meta">
          <span class="board-card-project">${proj ? proj.name : ''}</span>
          ${priorityBadge(t.priority)}
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px">
          <span style="font-size:11px" class="${dc}">${fmtDate(t.deadline)}</span>
          <span style="font-size:11px;color:var(--text-muted)">${getUserName(t.assignee)}</span>
        </div>
        ${user.role==='admin' ? `<div class="board-card-actions">
          <button class="btn btn-outline btn-icon" onclick="event.stopPropagation();editTask('${t.id}')">Edit</button>
          <button class="btn btn-outline btn-icon" onclick="event.stopPropagation();confirmDelete('task','${t.id}')">Del</button>
        </div>` : ''}
      </div>`;
    }).join('');
  }
  document.getElementById('board-pending').innerHTML = renderCards(cols.pending);
  document.getElementById('board-inprogress').innerHTML = renderCards(cols['in-progress']);
  document.getElementById('board-completed').innerHTML = renderCards(cols.completed);
}

// ─── REPORTS ──────────────────────────────────────────────────────────────────
function renderReports() {
  const user = currentUser();
  const projects = STORE.projects;
  const tasks = STORE.tasks;

  const totalTasks = tasks.length;
  const completed = tasks.filter(t=>t.status==='completed').length;
  const inProgress = tasks.filter(t=>t.status==='in-progress').length;
  const pending = tasks.filter(t=>t.status==='pending').length;
  const overdue = tasks.filter(t=>isOverdue(t.deadline, t.status)).length;
  const pct = totalTasks ? Math.round((completed/totalTasks)*100) : 0;

  // Team performance
  const memberStats = STORE.users.filter(u=>u.role==='member').map(u => {
    const ut = tasks.filter(t=>t.assignee===u.id);
    const uc = ut.filter(t=>t.status==='completed').length;
    return { name: u.name, total: ut.length, completed: uc };
  });

  let html = `
  <div class="report-grid">
    <div class="report-card">
      <h3>Overall Task Summary</h3>
      <div class="report-stat"><span>Total Tasks</span><span class="report-stat-val">${totalTasks}</span></div>
      <div class="report-stat"><span>Completed</span><span class="report-stat-val text-success">${completed}</span></div>
      <div class="report-stat"><span>In Progress</span><span class="report-stat-val" style="color:var(--info)">${inProgress}</span></div>
      <div class="report-stat"><span>Pending</span><span class="report-stat-val text-warning">${pending}</span></div>
      <div class="report-stat"><span>Overdue</span><span class="report-stat-val text-danger">${overdue}</span></div>
    </div>
    <div class="report-card">
      <h3>Overall Completion</h3>
      <div style="text-align:center;margin:1rem 0">
        <div style="font-size:42px;font-weight:700;color:var(--primary)">${pct}%</div>
        <div style="font-size:13px;color:var(--text-muted)">of all tasks completed</div>
      </div>
      <div class="big-progress-wrap">
        <div class="big-progress-bar"><div class="big-progress-fill" style="width:${pct}%"></div></div>
      </div>
    </div>
    <div class="report-card">
      <h3>Project Summary</h3>
      <div class="report-stat"><span>Total Projects</span><span class="report-stat-val">${projects.length}</span></div>
      <div class="report-stat"><span>Active</span><span class="report-stat-val text-success">${projects.filter(p=>p.status==='active').length}</span></div>
      <div class="report-stat"><span>On Hold</span><span class="report-stat-val text-warning">${projects.filter(p=>p.status==='on-hold').length}</span></div>
      <div class="report-stat"><span>Completed</span><span class="report-stat-val" style="color:var(--text-muted)">${projects.filter(p=>p.status==='completed').length}</span></div>
    </div>
  </div>

  <div class="section-title">Project Progress</div>
  <div class="report-card" style="margin-bottom:1.5rem">
    ${projects.length ? projects.map(p => {
      const prog = taskProgress(p.id);
      const tc = STORE.tasks.filter(t=>t.project===p.id).length;
      return `<div class="big-progress-wrap" style="padding:8px 0;border-bottom:1px solid var(--border)">
        <div class="big-progress-label">
          <span><strong>${p.name}</strong> <span class="text-muted">(${tc} tasks)</span></span>
          <span>${statusBadge(p.status)} <strong style="margin-left:8px">${prog}%</strong></span>
        </div>
        <div class="big-progress-bar"><div class="big-progress-fill" style="width:${prog}%;background:${prog>=100?'var(--success)':prog>=50?'var(--primary)':'var(--warning)'}"></div></div>
      </div>`;
    }).join('') : '<p class="text-muted">No projects.</p>'}
  </div>

  <div class="section-title">Team Performance</div>
  <div class="report-card">
    ${memberStats.length ? memberStats.map(m => {
      const pct2 = m.total ? Math.round((m.completed/m.total)*100) : 0;
      return `<div class="team-row">
        <div class="team-avatar">${initials(m.name)}</div>
        <div class="team-name">${m.name}</div>
        <div style="flex:1;margin:0 12px"><div class="big-progress-bar"><div class="big-progress-fill" style="width:${pct2}%"></div></div></div>
        <div class="team-count">${m.completed}/${m.total} tasks (${pct2}%)</div>
      </div>`;
    }).join('') : '<p class="text-muted">No team members.</p>'}
  </div>
  `;
  document.getElementById('report-content').innerHTML = html;
}

// ─── MODAL SETUP ──────────────────────────────────────────────────────────────
document.getElementById('modal-project').addEventListener('click', function(e){ if(e.target===this) closeModal('modal-project'); });
document.getElementById('modal-task').addEventListener('click', function(e){ if(e.target===this) closeModal('modal-task'); });
document.getElementById('modal-register').addEventListener('click', function(e){ if(e.target===this) closeModal('modal-register'); });
document.getElementById('modal-confirm').addEventListener('click', function(e){ if(e.target===this) closeModal('modal-confirm'); });
document.getElementById('modal-view-task').addEventListener('click', function(e){ if(e.target===this) closeModal('modal-view-task'); });

// Clear project modal on open
document.getElementById('modal-project').addEventListener('click', function(){});
const origOpen = window.openModal;
window.openModal = function(id) {
  if (id === 'modal-project') {
    const editId = document.getElementById('project-edit-id').value;
    if (!editId) {
      document.getElementById('project-modal-title').textContent = 'Create Project';
      document.getElementById('project-name').value = '';
      document.getElementById('project-desc').value = '';
      document.getElementById('project-start').value = '';
      document.getElementById('project-end').value = '';
      document.getElementById('project-status').value = 'active';
      document.getElementById('project-error').textContent = '';
    }
  }
  document.getElementById(id).classList.remove('hidden');
};

// Enter key on login
document.getElementById('login-password').addEventListener('keydown', e => { if(e.key==='Enter') doLogin(); });

// ─── INIT ─────────────────────────────────────────────────────────────────────
seedData();
if (STORE.session) { bootApp(); }
