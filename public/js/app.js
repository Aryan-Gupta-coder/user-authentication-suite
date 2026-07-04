/**
   =========================================================================
   User Authentication Suite - Client JavaScript Application Engine
   =========================================================================
 */

// Application Core State
let appState = {
  user: null,
  accessToken: localStorage.getItem('accessToken') || null,
  consoleOpen: false,
  unreadLogs: 0
};

// =========================================================================
// Initialization & Startup Flows
// =========================================================================
document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupConsoleDrawer();
  setupFormListeners();
  resolveInitialView();
  checkSession();
});

/**
 * Check if the user is already authenticated.
 * Hits /api/users/profile to verify token validity.
 */
async function checkSession() {
  if (!appState.accessToken) {
    updateUIForAuthState(false);
    return;
  }

  try {
    const res = await apiCall('/api/users/profile', { method: 'GET' });
    if (res.status === 'success') {
      appState.user = res.data.user;
      updateUIForAuthState(true);
      populateDashboard(res.data.user);
      loadActiveSessions(); // Retrieve session logs
      loadSecurityLogs(); // Retrieve security logs
      showView('dashboard-view');
      showToast('Welcome back!', 'success');
    } else {
      logoutLocal();
    }
  } catch (error) {
    logoutLocal();
  }
}

/**
 * Handle initial URL parameters (like email verification or password reset redirects)
 */
function resolveInitialView() {
  const urlParams = new URLSearchParams(window.location.search);
  const resetToken = urlParams.get('token');
  const magicToken = urlParams.get('magicToken');

  if (magicToken && !appState.user) {
    verifyMagicTokenDirect(magicToken);
    return;
  }

  // Check if we are on a reset password path
  if (resetToken && window.location.search.includes('token') && !appState.user) {
    showView('reset-view');
    showToast('Reset token detected. Please enter a new password.', 'info');
    return;
  }

  // Email verification token flow
  if (urlParams.has('token') && window.location.pathname.includes('verify')) {
    verifyEmailDirect(urlParams.get('token'));
  }
}

async function verifyEmailDirect(token) {
  try {
    showToast('Verifying your email address...', 'info');
    const res = await apiCall(`/api/auth/verify-email?token=${token}`, { method: 'GET' });
    if (res.status === 'success') {
      showToast(res.message, 'success');
      showView('login-view');
    } else {
      showToast(res.message || 'Verification failed', 'error');
    }
    // Clean URL
    window.history.replaceState({}, document.title, '/');
  } catch (err) {
    showToast(err.message || 'Verification error', 'error');
  }
}

async function verifyMagicTokenDirect(token) {
  try {
    showToast('Logging in via secure Magic Link...', 'info');
    const res = await apiCall(`/api/auth/magic-login?token=${token}`, { method: 'GET' });
    if (res.status === 'success') {
      appState.user = res.data.user;
      appState.accessToken = res.data.accessToken;
      localStorage.setItem('accessToken', res.data.accessToken);

      updateUIForAuthState(true);
      populateDashboard(res.data.user);
      loadActiveSessions();
      loadSecurityLogs();
      showView('dashboard-view');
      showToast('Successfully logged in via Magic Link!', 'success');
    } else {
      showToast(res.message || 'Magic link verification failed', 'error');
    }
    // Clean URL
    window.history.replaceState({}, document.title, '/');
  } catch (err) {
    showToast(err.message || 'Magic login error', 'error');
  }
}

// =========================================================================
// Console Drawer Controllers
// =========================================================================
function setupConsoleDrawer() {
  const drawer = document.getElementById('logger-drawer');
  const fab = document.getElementById('toggle-logger-btn');
  const closeBtn = document.getElementById('close-logger-btn');
  const navLogBtn = document.getElementById('toggle-console-nav-btn');

  const toggleDrawer = () => {
    appState.consoleOpen = !appState.consoleOpen;
    if (appState.consoleOpen) {
      drawer.classList.add('open');
      // Clear unread badge
      appState.unreadLogs = 0;
      updateConsoleBadge();
    } else {
      drawer.classList.remove('open');
    }
  };

  fab.addEventListener('click', toggleDrawer);
  closeBtn.addEventListener('click', () => {
    appState.consoleOpen = false;
    drawer.classList.remove('open');
  });
  if (navLogBtn) {
    navLogBtn.addEventListener('click', toggleDrawer);
  }
}

function updateConsoleBadge() {
  const badge = document.getElementById('logger-badge');
  const fab = document.getElementById('toggle-logger-btn');
  
  if (appState.unreadLogs > 0 && !appState.consoleOpen) {
    badge.textContent = appState.unreadLogs;
    badge.classList.remove('hidden');
    fab.classList.add('pulse');
  } else {
    badge.classList.add('hidden');
    fab.classList.remove('pulse');
  }
}

// =========================================================================
// Password Strength Analytics
// =========================================================================
function checkPasswordStrength(password, barId, textId) {
  const bar = document.getElementById(barId);
  const text = document.getElementById(textId);
  
  if (!password) {
    bar.style.width = '0%';
    text.textContent = 'Password Strength';
    text.style.color = 'var(--text-muted)';
    return;
  }

  let score = 0;
  if (password.length >= 6) score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  let width = (score / 5) * 100;
  bar.style.width = `${width}%`;

  if (score <= 2) {
    bar.style.backgroundColor = 'var(--error-color)';
    text.textContent = 'Password Strength: Weak';
    text.style.color = 'var(--error-color)';
  } else if (score === 3 || score === 4) {
    bar.style.backgroundColor = 'var(--warning-color)';
    text.textContent = 'Password Strength: Medium';
    text.style.color = 'var(--warning-color)';
  } else {
    bar.style.backgroundColor = 'var(--success-color)';
    text.textContent = 'Password Strength: Strong';
    text.style.color = 'var(--success-color)';
  }
}
// Expose strength checker globally so inline event handler can trigger
window.checkPasswordStrength = checkPasswordStrength;

// =========================================================================
// Navigation & Routing Setup
// =========================================================================
function setupNavigation() {
  // Navigation Links click handler
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const target = link.getAttribute('data-target');
      showView(target);
    });
  });

  // Logout Button
  document.getElementById('logout-btn').addEventListener('click', logoutUser);

  // Clear Logs Button
  document.getElementById('clear-logs-btn').addEventListener('click', () => {
    const output = document.getElementById('logs-output');
    output.innerHTML = `
      <div class="log-entry system">
        <span class="timestamp">${getCurrentTime()}</span>
        <span class="log-message">Console logs cleared.</span>
      </div>
    `;
  });
}

/**
 * Display a specific card view and highlight navigation
 */
function showView(viewId) {
  // Toggle Views
  document.querySelectorAll('.app-view').forEach(view => {
    view.classList.remove('active');
  });
  const targetView = document.getElementById(viewId);
  if (targetView) targetView.classList.add('active');

  // Toggle Active Nav Link
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.remove('active');
    if (link.getAttribute('data-target') === viewId) {
      link.classList.add('active');
    }
  });
}
window.showView = showView;

/**
 * Toggle navigation controls based on authentication state
 */
function updateUIForAuthState(isAuthenticated) {
  const guestLinks = document.querySelectorAll('.guest-only');
  const authLinks = document.querySelectorAll('.auth-only');
  const adminLinks = document.querySelectorAll('.admin-only');
  const logoutBtn = document.getElementById('logout-btn');

  if (isAuthenticated) {
    guestLinks.forEach(l => l.classList.add('hidden'));
    authLinks.forEach(l => l.classList.remove('hidden'));
    logoutBtn.classList.remove('hidden');

    // Show Admin Link only if user role is ADMIN
    if (appState.user && appState.user.role === 'ADMIN') {
      adminLinks.forEach(l => l.classList.remove('hidden'));
    } else {
      adminLinks.forEach(l => l.classList.add('hidden'));
    }
  } else {
    guestLinks.forEach(l => l.classList.remove('hidden'));
    authLinks.forEach(l => l.classList.add('hidden'));
    adminLinks.forEach(l => l.classList.add('hidden'));
    logoutBtn.classList.add('hidden');
  }
}

// =========================================================================
// Form Submit Handlers (AJAX to Backend API)
// =========================================================================
function setupFormListeners() {
  
  // 1. User Registration
  document.getElementById('register-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      firstName: document.getElementById('reg-first-name').value,
      lastName: document.getElementById('reg-last-name').value,
      username: document.getElementById('reg-username').value,
      email: document.getElementById('reg-email').value,
      password: document.getElementById('reg-password').value
    };

    try {
      const res = await apiCall('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.status === 'success') {
        const action = res.data && res.data.devLink ? { url: res.data.devLink, label: 'Auto Verify' } : null;
        showToast('Registration successful! Click the button to verify instantly.', 'success', 10000, action);
        document.getElementById('register-form').reset();
        checkPasswordStrength('', 'reg-pw-strength-bar', 'reg-pw-strength-text');
        showView('login-view');
      } else {
        showToast(res.message || 'Registration failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Registration error', 'error');
    }
  });

  // 2. User Login
  document.getElementById('login-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      loginIdentifier: document.getElementById('login-identifier').value,
      password: document.getElementById('login-password').value
    };

    try {
      const res = await apiCall('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload)
      });

      if (res.status === 'success') {
        appState.user = res.data.user;
        appState.accessToken = res.data.accessToken;
        localStorage.setItem('accessToken', res.data.accessToken);

        updateUIForAuthState(true);
        populateDashboard(res.data.user);
        loadActiveSessions();
        loadSecurityLogs();
        document.getElementById('login-form').reset();
        showView('dashboard-view');
        showToast('Successfully logged in!', 'success');
      } else {
        showToast(res.message || 'Login failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Login error', 'error');
    }
  });

  // 2b. Magic Link Request Form Handler
  document.getElementById('magic-link-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const identifier = document.getElementById('magic-identifier').value;
    try {
      const res = await apiCall('/api/auth/magic-link', {
        method: 'POST',
        body: JSON.stringify({ emailOrUsername: identifier })
      });
      if (res.status === 'success') {
        const action = res.data && res.data.devLink ? { url: res.data.devLink, label: 'Login Now' } : null;
        showToast('Magic login link generated! Click to login automatically.', 'success', 10000, action);
        document.getElementById('magic-link-form').reset();
      } else {
        showToast(res.message || 'Request failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Request error', 'error');
    }
  });

  function toggleLoginTab(tab) {
    const pTab = document.getElementById('tab-password-btn');
    const mTab = document.getElementById('tab-magic-btn');
    const pForm = document.getElementById('login-form');
    const mForm = document.getElementById('magic-link-form');

    if (tab === 'password') {
      pTab.classList.add('active');
      mTab.classList.remove('active');
      pForm.classList.remove('hidden');
      mForm.classList.add('hidden');
    } else {
      pTab.classList.remove('active');
      mTab.classList.add('active');
      pForm.classList.add('hidden');
      mForm.classList.remove('hidden');
    }
  }
  window.toggleLoginTab = toggleLoginTab;

  // 3. Forgot Password Request
  document.getElementById('forgot-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('forgot-email').value;

    try {
      const res = await apiCall('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email })
      });

      if (res.status === 'success') {
        const action = res.data && res.data.devLink ? { url: res.data.devLink, label: 'Reset Password' } : null;
        showToast('Password reset link generated! Click to reset now.', 'success', 10000, action);
        document.getElementById('forgot-form').reset();
        showView('login-view');
      } else {
        showToast(res.message || 'Request failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Error occurred', 'error');
    }
  });

  // 4. Reset Password Action
  document.getElementById('reset-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');
    const password = document.getElementById('reset-password').value;

    try {
      const res = await apiCall(`/api/auth/reset-password?token=${token}`, {
        method: 'POST',
        body: JSON.stringify({ password })
      });

      if (res.status === 'success') {
        showToast('Password updated! You can now log in.', 'success');
        document.getElementById('reset-form').reset();
        checkPasswordStrength('', 'reset-pw-strength-bar', 'reset-pw-strength-text');
        
        // Clean URL params
        window.history.replaceState({}, document.title, '/');
        showView('login-view');
      } else {
        showToast(res.message || 'Reset failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Reset error', 'error');
    }
  });

  // 5. Update Profile Details
  document.getElementById('update-profile-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      firstName: document.getElementById('update-first-name').value,
      lastName: document.getElementById('update-last-name').value
    };

    try {
      const res = await apiCall('/api/users/profile', {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });

      if (res.status === 'success') {
        appState.user = res.data.user;
        populateDashboard(res.data.user);
        loadSecurityLogs();
        showToast('Profile details updated successfully.', 'success');
      } else {
        showToast(res.message || 'Update failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Update error', 'error');
    }
  });

  // 6. Change Password (Protected)
  document.getElementById('change-password-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      currentPassword: document.getElementById('change-current-pass').value,
      newPassword: document.getElementById('change-new-pass').value
    };

    try {
      const res = await apiCall('/api/users/change-password', {
        method: 'PUT',
        body: JSON.stringify(payload)
      });

      if (res.status === 'success') {
        showToast('Password changed successfully!', 'success');
        document.getElementById('change-password-form').reset();
        checkPasswordStrength('', 'change-pw-strength-bar', 'change-pw-strength-text');
        loadSecurityLogs();
      } else {
        showToast(res.message || 'Change failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Change error', 'error');
    }
  });
}

// =========================================================================
// API Dashboard and List Populators
// =========================================================================
function populateDashboard(user) {
  document.getElementById('dash-fullname').textContent = `${user.firstName} ${user.lastName || ''}`;
  document.getElementById('dash-username').textContent = user.username;
  document.getElementById('dash-email').textContent = user.email;
  document.getElementById('dash-joined').textContent = new Date(user.createdAt).toLocaleDateString(undefined, {
    year: 'numeric', month: 'long', day: 'numeric'
  });

  // Dynamic Avatar text
  const initials = `${user.firstName.charAt(0)}${(user.lastName || '').charAt(0)}`.toUpperCase();
  document.getElementById('dash-avatar-text').textContent = initials;

  // Status badge
  const statusBadge = document.getElementById('dash-status-badge');
  if (user.isVerified) {
    statusBadge.textContent = 'Verified';
    statusBadge.className = 'badge verified';
  } else {
    statusBadge.textContent = 'Unverified';
    statusBadge.className = 'badge';
  }

  // Security Rating Bar score
  const scoreBar = document.getElementById('dash-security-score');
  const scoreText = document.querySelector('.security-score-text');
  if (user.isVerified && user.role === 'ADMIN') {
    scoreBar.style.width = '100%';
    scoreText.textContent = 'Account Safety: Excellent (Admin Mode)';
    scoreText.style.color = 'var(--success-color)';
  } else if (user.isVerified) {
    scoreBar.style.width = '80%';
    scoreText.textContent = 'Account Safety: Good';
    scoreText.style.color = 'var(--success-color)';
  } else {
    scoreBar.style.width = '30%';
    scoreText.textContent = 'Account Safety: Critical (Verify Email)';
    scoreText.style.color = 'var(--error-color)';
  }

  // Role badge
  const roleBadge = document.getElementById('dash-role-badge');
  roleBadge.textContent = user.role;
  if (user.role === 'ADMIN') {
    roleBadge.className = 'badge admin';
    loadAdminUsers();
  } else {
    roleBadge.className = 'badge';
  }

  // Set Profile update field placeholders
  document.getElementById('update-first-name').value = user.firstName;
  document.getElementById('update-last-name').value = user.lastName || '';
}

/**
 * Advanced Feature: Fetch active database refresh tokens
 */
async function loadActiveSessions() {
  const container = document.getElementById('sessions-list-container');
  try {
    const res = await apiCall('/api/users/sessions', { method: 'GET' });
    if (res.status === 'success' && res.data.sessions) {
      if (res.data.sessions.length === 0) {
        container.innerHTML = '<div class="text-muted text-center py-2">No active sessions.</div>';
        return;
      }
      
      container.innerHTML = '';
      res.data.sessions.forEach(sess => {
        const row = document.createElement('div');
        row.className = 'session-row';
        row.innerHTML = `
          <div class="session-info">
            <i class="fa-solid fa-laptop-code"></i>
            <div class="session-meta">
              <span class="session-device">Device Session #${sess.device}</span>
              <span class="session-time">Logged in: ${new Date(sess.createdAt).toLocaleString()}</span>
            </div>
          </div>
          <button class="session-action-btn" onclick="revokeSession('${sess.id}')" title="Revoke Session & Logout device">
            <i class="fa-solid fa-trash-can"></i>
          </button>
        `;
        container.appendChild(row);
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="text-center text-danger py-2">Error loading sessions.</div>`;
  }
}

async function revokeSession(id) {
  try {
    if (!confirm('Are you sure you want to revoke this session? It will immediately force log out that device.')) {
      return;
    }
    const res = await apiCall(`/api/users/sessions/${id}`, { method: 'DELETE' });
    if (res.status === 'success') {
      showToast(res.message, 'success');
      loadActiveSessions();
      loadSecurityLogs();
    } else {
      showToast(res.message || 'Revocation failed', 'error');
    }
  } catch (err) {
    showToast('Failed to revoke session', 'error');
  }
}
window.revokeSession = revokeSession; // Expose globally for HTML onclick

/**
 * Advanced Feature: Fetch profile audit and security trail
 */
async function loadSecurityLogs() {
  const container = document.getElementById('security-logs-container');
  if (!container) return;

  try {
    const res = await apiCall('/api/users/security-logs', { method: 'GET' });
    if (res.status === 'success' && res.data.logs) {
      if (res.data.logs.length === 0) {
        container.innerHTML = '<div class="text-muted text-center py-2">No security event logs found.</div>';
        return;
      }

      container.innerHTML = '';
      res.data.logs.forEach(log => {
        const item = document.createElement('div');
        item.className = 'timeline-item';
        
        let actionClass = 'event-action';
        let actionName = log.action;
        
        if (actionName.includes('SUCCESS') || actionName.includes('VERIFIED')) actionClass += ' text-success';
        if (actionName.includes('CHANGE') || actionName.includes('UPDATE') || actionName.includes('REVOKED')) actionClass += ' text-warning';
        
        item.innerHTML = `
          <div class="timeline-event">
            <span class="${actionClass}">${actionName}</span>
            <span class="event-meta"><i class="fa-solid fa-earth-americas"></i> ${log.ipAddress} • ${log.userAgent}</span>
          </div>
          <span class="event-time">${new Date(log.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
        `;
        container.appendChild(item);
      });
    }
  } catch (err) {
    container.innerHTML = `<div class="text-center text-danger py-2">Error loading audit trail.</div>`;
  }
}
window.loadSecurityLogs = loadSecurityLogs;

/**
 * Admin action: Query users database
 */
async function loadAdminUsers() {
  const tbody = document.getElementById('users-table-body');
  try {
    const res = await apiCall('/api/users/admin', { method: 'GET' });
    
    if (res.status === 'success' && res.data.users) {
      tbody.innerHTML = '';
      res.data.users.forEach(user => {
        const isSelf = user.id === appState.user.id;
        
        const row = document.createElement('tr');
        row.innerHTML = `
          <td><strong>${user.firstName} ${user.lastName || ''}</strong> ${isSelf ? '<small class="text-muted">(You)</small>' : ''}</td>
          <td><code>${user.username}</code></td>
          <td>${user.email}</td>
          <td><span class="badge ${user.role === 'ADMIN' ? 'admin' : ''}">${user.role}</span></td>
          <td>
            <i class="fa-solid ${user.isVerified ? 'fa-circle-check' : 'fa-circle-xmark'}" 
               style="color: ${user.isVerified ? 'var(--success-color)' : 'var(--error-color)'}"></i>
          </td>
          <td>${new Date(user.createdAt).toLocaleDateString()}</td>
          <td class="admin-actions-cell">
            ${isSelf ? '<span class="text-muted">No Actions</span>' : `
              <button class="admin-btn role" onclick="toggleRole('${user.id}', '${user.role}')" title="Toggle User/Admin Role">
                <i class="fa-solid fa-user-shield"></i> Role
              </button>
              <button class="admin-btn verify" onclick="toggleVerify('${user.id}')" title="Toggle Verification status">
                <i class="fa-solid fa-envelope-circle-check"></i> Verify
              </button>
              <button class="admin-btn delete" onclick="deleteUserRecord('${user.id}')" title="Delete User account">
                <i class="fa-solid fa-trash"></i> Delete
              </button>
            `}
          </td>
        `;
        tbody.appendChild(row);
      });
    } else {
      tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">${res.message || 'Access Forbidden'}</td></tr>`;
    }
  } catch (err) {
    tbody.innerHTML = `<tr><td colspan="7" class="text-center text-danger">Error: ${err.message}</td></tr>`;
  }
}

// Admin Action handlers
async function toggleRole(userId, currentRole) {
  const newRole = currentRole === 'ADMIN' ? 'USER' : 'ADMIN';
  try {
    const res = await apiCall(`/api/users/admin/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role: newRole })
    });
    if (res.status === 'success') {
      showToast(res.message, 'success');
      loadAdminUsers();
    } else {
      showToast(res.message, 'error');
    }
  } catch (err) {
    showToast('Failed to modify role', 'error');
  }
}
window.toggleRole = toggleRole;

async function toggleVerify(userId) {
  try {
    const res = await apiCall(`/api/users/admin/users/${userId}/verify`, { method: 'PATCH' });
    if (res.status === 'success') {
      showToast(res.message, 'success');
      loadAdminUsers();
    } else {
      showToast(res.message, 'error');
    }
  } catch (err) {
    showToast('Failed to toggle verification', 'error');
  }
}
window.toggleVerify = toggleVerify;

async function deleteUserRecord(userId) {
  try {
    if (!confirm('Are you sure you want to permanently delete this user account? This cannot be undone.')) {
      return;
    }
    const res = await apiCall(`/api/users/admin/users/${userId}`, { method: 'DELETE' });
    if (res.status === 'success') {
      showToast(res.message, 'success');
      loadAdminUsers();
    } else {
      showToast(res.message, 'error');
    }
  } catch (err) {
    showToast('Failed to delete user', 'error');
  }
}
window.deleteUserRecord = deleteUserRecord;

// =========================================================================
// API Logout Procedures
// =========================================================================
async function logoutUser() {
  try {
    await apiCall('/api/auth/logout', { method: 'POST' });
  } catch (e) {
    // Ignore errors on logout network call
  }
  logoutLocal();
}

function logoutLocal() {
  appState.user = null;
  appState.accessToken = null;
  localStorage.removeItem('accessToken');
  updateUIForAuthState(false);
  showView('landing-view');
  showToast('Logged out successfully.', 'info');
}

// =========================================================================
// Custom API Fetch Wrapper (with Live Console Log and Silent Refreshes)
// =========================================================================
async function apiCall(endpoint, options = {}) {
  const method = options.method || 'GET';
  
  // Set default JSON headers
  options.headers = {
    'Content-Type': 'application/json',
    ...options.headers
  };

  // Add Bearer Authorization header if token exists
  if (appState.accessToken) {
    options.headers['Authorization'] = `Bearer ${appState.accessToken}`;
  }

  // Extract payload preview for logger
  let bodyPreview = '';
  if (options.body) {
    try {
      const parsedBody = JSON.parse(options.body);
      // Filter password out of logs for security
      if (parsedBody.password) parsedBody.password = '••••••••';
      if (parsedBody.currentPassword) parsedBody.currentPassword = '••••••••';
      if (parsedBody.newPassword) parsedBody.newPassword = '••••••••';
      bodyPreview = JSON.stringify(parsedBody, null, 2);
    } catch (e) {
      bodyPreview = options.body;
    }
  }

  // 1. Log the Outgoing request
  logToConsole('request', `
    <span class="log-method ${method}">${method}</span> ${endpoint}
    ${options.body ? `<pre class="log-payload">Payload: ${bodyPreview}</pre>` : ''}
  `);

  try {
    let response = await fetch(endpoint, options);
    
    // Check for HTTP 401 Unauthorized - trigger silent token refresh rotation
    if (response.status === 401 && endpoint !== '/api/auth/login' && endpoint !== '/api/auth/refresh') {
      
      logToConsole('system', 'HTTP 401 detected. Triggering silent refresh token flow...');
      
      const refreshSuccess = await triggerSilentRefresh();
      
      if (refreshSuccess) {
        // Retry initial API request with the new access token
        options.headers['Authorization'] = `Bearer ${appState.accessToken}`;
        
        logToConsole('system', `Retrying request: ${method} ${endpoint}`);
        response = await fetch(endpoint, options);
      } else {
        // Refresh token failed or expired. Force logout.
        logoutLocal();
        throw new Error('Session expired. Please log in again.');
      }
    }

    const data = await response.json();

    // 2. Log the Incoming response
    const isOk = response.ok;
    logToConsole(
      isOk ? 'success' : 'error',
      `Response: Status ${response.status} (${response.statusText})
      <pre class="log-payload">${JSON.stringify(data, null, 2)}</pre>`
    );

    return data;
  } catch (error) {
    logToConsole('error', `Network/API Error: ${error.message}`);
    throw error;
  }
}

/**
 * Run Silent Token Refresh Rotation (RTR)
 */
async function triggerSilentRefresh() {
  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' }
    });

    if (response.ok) {
      const resData = await response.json();
      if (resData.status === 'success') {
        appState.accessToken = resData.data.accessToken;
        localStorage.setItem('accessToken', resData.data.accessToken);
        logToConsole('success', 'Token rotated successfully via Cookie session.');
        return true;
      }
    }
    return false;
  } catch (e) {
    return false;
  }
}

// =========================================================================
// UI Utility functions (Console logger, time formatting, toasts)
// =========================================================================
function logToConsole(type, htmlContent) {
  const output = document.getElementById('logs-output');
  const entry = document.createElement('div');
  entry.className = `log-entry ${type}`;
  entry.innerHTML = `
    <span class="timestamp">${getCurrentTime()}</span>
    <span class="log-message">${htmlContent}</span>
  `;
  output.appendChild(entry);
  
  // Scroll to bottom
  output.scrollTop = output.scrollHeight;

  // Increment unread log counter if console is closed
  if (!appState.consoleOpen && type !== 'system') {
    appState.unreadLogs++;
    updateConsoleBadge();
  }
}

function getCurrentTime() {
  const now = new Date();
  return now.toTimeString().split(' ')[0];
}

function showToast(message, type = 'info', duration = 4000, action = null) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  
  // Pick icon
  let icon = '<i class="fa-solid fa-circle-info"></i>';
  if (type === 'success') icon = '<i class="fa-solid fa-circle-check"></i>';
  if (type === 'error') icon = '<i class="fa-solid fa-circle-exclamation"></i>';

  let actionHtml = '';
  if (action && action.url && action.label) {
    if (action.url.includes('verify-email')) {
      actionHtml = `<button class="toast-action-btn" onclick="verifyEmailDirectFromToast('${action.url}')">${action.label}</button>`;
    } else {
      actionHtml = `<a class="toast-action-btn" href="${action.url}">${action.label}</a>`;
    }
  }

  toast.innerHTML = `
    ${icon}
    <div style="display: flex; flex-direction: column; gap: 0.15rem; flex: 1; min-width: 0;">
      <span>${message}</span>
    </div>
    ${actionHtml}
  `;
  
  container.appendChild(toast);

  // Auto remove
  setTimeout(() => {
    if (toast.parentNode) {
      toast.style.animation = 'slideIn 0.3s reverse forwards';
      toast.addEventListener('animationend', () => {
        toast.remove();
      });
    }
  }, duration);
}

async function verifyEmailDirectFromToast(url) {
  try {
    showToast('Verifying registered email address...', 'info');
    const urlParams = new URL(url);
    const token = urlParams.searchParams.get('token');
    await verifyEmailDirect(token);
  } catch (e) {
    showToast('Failed to auto-verify email', 'error');
  }
}
window.verifyEmailDirectFromToast = verifyEmailDirectFromToast;
