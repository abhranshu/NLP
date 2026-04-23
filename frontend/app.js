/**
 * app.js — GrievanceAI Frontend Logic
 * Communicates with the FastAPI backend at http://localhost:8000
 */

// ── Config ─────────────────────────────────────────────────────────────────────
const backendHost = window.location.hostname || 'localhost';
const API_BASE = `http://${backendHost === '127.0.0.1' ? '127.0.0.1' : 'localhost'}:8000/api`;

// ── State ──────────────────────────────────────────────────────────────────────
let authToken = localStorage.getItem('grievance_token') || null;
let currentUser = JSON.parse(localStorage.getItem('grievance_user') || 'null');
let currentPage = 1;

// ── Init ───────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  updateAuthUI();

  // Attach char counter to complaint textarea
  const ta = document.getElementById('complaintText');
  if (ta) {
    ta.addEventListener('input', () => {
      document.getElementById('charCount').textContent = ta.value.length;
    });
  }

  // Check if page hash navigates somewhere
  const hash = window.location.hash.replace('#', '');
  if (['submit', 'track', 'complaints'].includes(hash)) {
    showPage(hash);
  }
});

// ── Page Navigation ─────────────────────────────────────────────────────────────
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));

  const page = document.getElementById(`page-${name}`);
  if (page) page.classList.add('active');

  const link = document.querySelector(`.nav-link[onclick="showPage('${name}')"]`);
  if (link) link.classList.add('active');

  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (name === 'submit') handleSubmitPageAuth();
  if (name === 'complaints') loadComplaints();

  // Close mobile nav
  document.getElementById('navLinks').classList.remove('open');
}

function handleSubmitPageAuth() {
  if (authToken) {
    document.getElementById('submitAuthGate').style.display = 'none';
    document.getElementById('submitForm').style.display = 'block';
  } else {
    document.getElementById('submitAuthGate').style.display = 'flex';
    document.getElementById('submitForm').style.display = 'none';
  }
}

function toggleNav() {
  document.getElementById('navLinks').classList.toggle('open');
}

// ── Auth UI ─────────────────────────────────────────────────────────────────────
function updateAuthUI() {
  const authButtons = document.getElementById('authButtons');
  const userMenu = document.getElementById('userMenu');
  const myComplaintsLink = document.getElementById('myComplaintsLink');

  if (authToken && currentUser) {
    authButtons.style.display = 'none';
    userMenu.style.display = 'flex';
    myComplaintsLink.style.display = 'inline';

    const initials = (currentUser.name || currentUser.email)
      .split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase();
    document.getElementById('userAvatar').textContent = initials;
    document.getElementById('userName').textContent = currentUser.name || currentUser.email;
  } else {
    authButtons.style.display = 'flex';
    userMenu.style.display = 'none';
    myComplaintsLink.style.display = 'none';
  }
}

// ── Auth: Register ──────────────────────────────────────────────────────────────
async function register(event) {
  event.preventDefault();
  const name     = document.getElementById('regName').value.trim();
  const email    = document.getElementById('regEmail').value.trim();
  const password = document.getElementById('regPassword').value;

  setLoading('register', true);
  clearError('registerError');

  try {
    const data = await apiPost('/auth/register', { name, email, password });
    authToken = data.access_token;
    currentUser = { name, email, user_id: data.user_id };
    localStorage.setItem('grievance_token', authToken);
    localStorage.setItem('grievance_user', JSON.stringify(currentUser));
    updateAuthUI();
    closeModal('registerModal');
    showToast('Account created! Welcome to GrievanceAI.', 'success');
  } catch (err) {
    showError('registerError', err.message);
  } finally {
    setLoading('register', false);
  }
}

// ── Auth: Login ─────────────────────────────────────────────────────────────────
async function login(event) {
  event.preventDefault();
  const email    = document.getElementById('loginEmail').value.trim();
  const password = document.getElementById('loginPassword').value;

  setLoading('login', true);
  clearError('loginError');

  try {
    const data = await apiPost('/auth/login', { email, password });
    authToken = data.access_token;
    currentUser = { email, user_id: data.user_id, name: email.split('@')[0] };
    localStorage.setItem('grievance_token', authToken);
    localStorage.setItem('grievance_user', JSON.stringify(currentUser));
    updateAuthUI();
    closeModal('loginModal');
    showToast('Logged in successfully!', 'success');
    handleSubmitPageAuth();
  } catch (err) {
    showError('loginError', err.message);
  } finally {
    setLoading('login', false);
  }
}

// ── Auth: Logout ────────────────────────────────────────────────────────────────
function logout() {
  authToken = null;
  currentUser = null;
  localStorage.removeItem('grievance_token');
  localStorage.removeItem('grievance_user');
  updateAuthUI();
  showPage('home');
  showToast('Logged out.', 'info');
}

// ── Submit Complaint ─────────────────────────────────────────────────────────────
async function submitComplaint() {
  const text     = document.getElementById('complaintText').value.trim();
  const nameOvr  = document.getElementById('nameOverride').value.trim();
  const phoneOvr = document.getElementById('phoneOverride').value.trim();
  const locOvr   = document.getElementById('locationOverride').value.trim();

  if (!text) {
    showToast('Please enter your complaint text.', 'error');
    return;
  }
  if (text.length < 10) {
    showToast('Complaint must be at least 10 characters.', 'error');
    return;
  }

  const submitBtn = document.getElementById('submitBtn');
  document.getElementById('submitBtnText').style.display = 'none';
  document.getElementById('submitSpinner').style.display = 'inline-block';
  submitBtn.disabled = true;

  try {
    const body = { text };
    if (nameOvr)  body.name_override     = nameOvr;
    if (phoneOvr) body.phone_override    = phoneOvr;
    if (locOvr)   body.location_override = locOvr;

    const res = await apiPost('/complaint/submit', body, true);
    renderSubmitResult(res);
    showToast('Complaint submitted successfully!', 'success');
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    document.getElementById('submitBtnText').style.display = 'inline';
    document.getElementById('submitSpinner').style.display = 'none';
    submitBtn.disabled = false;
  }
}

function renderSubmitResult(res) {
  const panel = document.getElementById('submitResult');
  const grid  = document.getElementById('resultGrid');

  document.getElementById('resultTicketId').textContent = res.ticket_id;

  const form = res.form;
  const routing = form?.routing || {};
  const complaint = form?.complaint || {};
  const complainant = form?.complainant || {};

  const urgency = complaint.urgency_level || 'low';
  const status  = form?.status || 'submitted';

  grid.innerHTML = [
    { label: 'Department', value: routing.dept_name || '—' },
    { label: 'Contact',    value: routing.dept_contact ? `📞 ${routing.dept_contact}` : '—' },
    { label: 'Urgency',    value: `<span class="badge badge-${urgency}">${urgency.toUpperCase()}</span>` },
    { label: 'Status',     value: `<span class="badge badge-${status}">${status.replace('_', ' ')}</span>` },
    { label: 'Language',   value: res.lang_detection?.lang_name || complaint.language || 'English' },
    { label: 'Intent',     value: complaint.intent?.replace('_', ' ') || '—' },
    { label: 'Extracted Name',     value: complainant.name || '<em style="color:var(--text-muted)">Not found</em>' },
    { label: 'Extracted Location', value: complaint.location  || '<em style="color:var(--text-muted)">Not found</em>' },
    { label: 'Processing Time', value: `${res.processing_time_ms} ms` },
    { label: 'Portal', value: routing.dept_portal
        ? `<a href="${routing.dept_portal}" target="_blank" style="color:var(--accent-1)">${routing.dept_portal}</a>`
        : '—' },
  ].map(item => `
    <div class="result-item">
      <div class="result-item-label">${item.label}</div>
      <div class="result-item-value">${item.value}</div>
    </div>
  `).join('');

  panel.style.display = 'block';
  panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function copyTicketId() {
  const id = document.getElementById('resultTicketId').textContent;
  navigator.clipboard.writeText(id).then(() => showToast('Ticket ID copied!', 'success'));
}

function resetSubmitForm() {
  document.getElementById('complaintText').value = '';
  document.getElementById('nameOverride').value = '';
  document.getElementById('phoneOverride').value = '';
  document.getElementById('locationOverride').value = '';
  document.getElementById('charCount').textContent = '0';
  document.getElementById('submitResult').style.display = 'none';
}

// ── Track Complaint ──────────────────────────────────────────────────────────────
async function trackComplaint() {
  const id = document.getElementById('trackTicketId').value.trim();
  if (!id) { showToast('Enter a ticket ID.', 'error'); return; }

  document.getElementById('trackBtnText').style.display = 'none';
  document.getElementById('trackSpinner').style.display = 'inline-block';

  try {
    const data = await apiGet(`/status/${encodeURIComponent(id)}`);
    renderTrackResult(data);
  } catch (err) {
    document.getElementById('trackResult').style.display = 'block';
    document.getElementById('trackResult').innerHTML = `
      <div class="form-error">Ticket not found or an error occurred: ${err.message}</div>`;
  } finally {
    document.getElementById('trackBtnText').style.display = 'inline';
    document.getElementById('trackSpinner').style.display = 'none';
  }
}

function renderTrackResult(data) {
  const status  = data.status || 'submitted';
  const urgency = data.urgency_level || 'low';
  const dept = {
    submitted:    { label: 'Submitted', icon: '📨' },
    under_review: { label: 'Under Review', icon: '🔍' },
    resolved:     { label: 'Resolved', icon: '✅' },
    rejected:     { label: 'Rejected', icon: '❌' },
  }[status] || { label: status, icon: '📋' };

  document.getElementById('trackResult').style.display = 'block';
  document.getElementById('trackResult').innerHTML = `
    <div class="track-result-card">
      <div style="display:flex; align-items:center; gap:12px; margin-bottom:20px; padding-bottom:16px; border-bottom:1px solid var(--border)">
        <span style="font-size:32px">${dept.icon}</span>
        <div>
          <div style="font-size:11px;color:var(--text-muted);text-transform:uppercase;letter-spacing:.5px; margin-bottom:4px">Current Status</div>
          <spanning class="badge badge-${status}">${dept.label}</spanning>
        </div>
      </div>
      <div class="track-field">
        <div class="track-field-label">Ticket ID</div>
        <div class="track-field-value" style="font-family:var(--ff-mono);color:var(--accent-1)">${data.ticket_id}</div>
      </div>
      <div class="track-field">
        <div class="track-field-label">Department</div>
        <div class="track-field-value">${data.dept_name}</div>
      </div>
      <div class="track-field">
        <div class="track-field-label">Urgency</div>
        <div class="track-field-value"><span class="badge badge-${urgency}">${urgency.toUpperCase()}</span></div>
      </div>
      <div class="track-field">
        <div class="track-field-label">Submitted At</div>
        <div class="track-field-value">${formatDate(data.submitted_at)}</div>
      </div>
      ${data.updated_at ? `
        <div class="track-field">
          <div class="track-field-label">Last Updated</div>
          <div class="track-field-value">${formatDate(data.updated_at)}</div>
        </div>` : ''}
      ${data.remarks ? `
        <div class="track-field">
          <div class="track-field-label">Staff Remarks</div>
          <div class="track-field-value" style="color:var(--text-secondary);font-weight:400">${data.remarks}</div>
        </div>` : ''}
    </div>
  `;
}

// ── My Complaints ───────────────────────────────────────────────────────────────
async function loadComplaints() {
  if (!authToken) return;
  const status  = document.getElementById('statusFilter').value;
  const urgency = document.getElementById('urgencyFilter').value;
  const container = document.getElementById('complaintsContainer');

  container.innerHTML = `<div class="loading-state"><div class="loading-spinner"></div><p>Loading...</p></div>`;

  try {
    let url = `/complaint/list/mine?page=${currentPage}&page_size=10`;
    if (status)  url += `&status_filter=${status}`;
    if (urgency) url += `&urgency_filter=${urgency}`;

    const data = await apiGet(url, true);
    renderComplaintsList(data);
  } catch (err) {
    container.innerHTML = `<div class="form-error">Failed to load complaints: ${err.message}</div>`;
  }
}

function renderComplaintsList(data) {
  const { complaints, total, page, page_size } = data;
  const container = document.getElementById('complaintsContainer');

  if (!complaints || complaints.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📭</div>
        <div class="empty-state-title">No Complaints Found</div>
        <p>You haven't submitted any complaints yet, or none match your filter.</p>
        <button class="btn btn-primary" style="margin-top:20px" onclick="showPage('submit')">File First Complaint</button>
      </div>`;
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  container.innerHTML = complaints.map(c => {
    const status  = c.status || 'submitted';
    const urgency = c.urgency_level || 'low';
    return `
      <div class="complaint-card" onclick="viewComplaint('${c.ticket_id}')">
        <div class="complaint-card-header">
          <div class="complaint-ticket">${c.ticket_id}</div>
          <div class="complaint-meta">
            <span class="badge badge-${urgency}">${urgency}</span>
            <span class="badge badge-${status}">${status.replace('_', ' ')}</span>
          </div>
        </div>
        <div class="complaint-dept">🏛️ ${c.dept_name}</div>
        <div class="complaint-date">📅 ${formatDate(c.submitted_at)}</div>
        ${c.remarks ? `<div class="complaint-text-preview" style="margin-top:8px">💬 ${c.remarks}</div>` : ''}
      </div>
    `;
  }).join('');

  renderPagination(total, page, page_size);
}

function renderPagination(total, page, page_size) {
  const totalPages = Math.ceil(total / page_size);
  const pag = document.getElementById('pagination');
  if (totalPages <= 1) { pag.innerHTML = ''; return; }

  let html = '';
  if (page > 1) html += `<button class="page-btn" onclick="goToPage(${page-1})">← Prev</button>`;
  html += `<button class="page-btn active">Page ${page} / ${totalPages}</button>`;
  if (page < totalPages) html += `<button class="page-btn" onclick="goToPage(${page+1})">Next →</button>`;
  pag.innerHTML = html;
}

function goToPage(p) {
  currentPage = p;
  loadComplaints();
}

function viewComplaint(ticketId) {
  document.getElementById('trackTicketId').value = ticketId;
  showPage('track');
  trackComplaint();
}

// ── API Helpers ──────────────────────────────────────────────────────────────────
async function apiPost(endpoint, body, auth = false) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth && authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const res = await fetch(`${API_BASE}${endpoint}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `HTTP ${res.status}`);
  }
  return data;
}

async function apiGet(endpoint, auth = false) {
  const headers = {};
  if (auth && authToken) headers['Authorization'] = `Bearer ${authToken}`;

  const res = await fetch(`${API_BASE}${endpoint}`, { headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.detail || `HTTP ${res.status}`);
  }
  return data;
}

// ── Modal Helpers ─────────────────────────────────────────────────────────────────
function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}
function closeModalOnOverlay(event, id) {
  if (event.target.id === id) closeModal(id);
}
function switchModal(from, to) {
  closeModal(from);
  setTimeout(() => openModal(to), 200);
}

// ── Loading State Helpers ─────────────────────────────────────────────────────────
function setLoading(type, isLoading) {
  const btn     = document.getElementById(`${type}Btn`);
  const text    = document.getElementById(`${type}BtnText`);
  const spinner = document.getElementById(`${type}Spinner`);
  btn.disabled  = isLoading;
  text.style.display    = isLoading ? 'none' : 'inline';
  spinner.style.display = isLoading ? 'inline-block' : 'none';
}

// ── Error Helpers ─────────────────────────────────────────────────────────────────
function showError(id, msg) {
  const el = document.getElementById(id);
  el.textContent = msg;
  el.style.display = 'block';
}
function clearError(id) {
  const el = document.getElementById(id);
  el.style.display = 'none';
  el.textContent = '';
}

// ── Toast ─────────────────────────────────────────────────────────────────────────
function showToast(message, type = 'info') {
  const icons = { success: '✅', error: '❌', info: 'ℹ️' };
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerHTML = `<span class="toast-icon">${icons[type]}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-fade-out');
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// ── Formatters ─────────────────────────────────────────────────────────────────────
function formatDate(iso) {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

// ── Keyboard ─────────────────────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open').forEach(m => {
      closeModal(m.id);
    });
  }
});
