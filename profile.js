/**
 * Profile Page - Authentication, Form Handling, Validation & Persistence
 *
 * Simulates authenticated user profiles with localStorage persistence.
 * Supports roles: P3 Admin, Broker Admin, Broker Viewer.
 */

(function () {
  'use strict';

  // ── Demo user data (simulates backend user records) ──────────────────────
  var DEFAULT_USERS = {
    p3admin: {
      id: 'usr-001',
      displayName: 'Elmer Holt',
      email: 'elmer.holt@company.com',
      role: 'P3 Admin',
      status: 'Active',
      onBehalfOfCompIDs: ['COMP-1001', 'COMP-1002', 'COMP-1003'],
      brokerAssignment: 'Orders'
    },
    brokeradmin: {
      id: 'usr-004',
      displayName: 'Joaquin Zieme',
      email: 'joaquin.zieme@company.com',
      role: 'Broker Admin',
      status: 'Active',
      onBehalfOfCompIDs: ['COMP-2001', 'COMP-2002'],
      brokerAssignment: 'Broker ID'
    },
    brokerviewer: {
      id: 'usr-005',
      displayName: 'Lonzo Reichert',
      email: 'lonzo.reichert@company.com',
      role: 'Broker Viewer',
      status: 'Active',
      onBehalfOfCompIDs: ['COMP-3001'],
      brokerAssignment: 'Broker ID'
    }
  };

  var STORAGE_KEY_SESSION = 'p3_current_user';
  var STORAGE_KEY_PROFILES = 'p3_user_profiles';

  // ── Display‑name validation rules ────────────────────────────────────────
  var NAME_MIN_LENGTH = 2;
  var NAME_MAX_LENGTH = 100;
  // Allow letters (including accented), spaces, hyphens, apostrophes, periods
  var NAME_PATTERN = /^[A-Za-z\u00C0-\u024F\u1E00-\u1EFF' \-\.]+$/;

  // ── Helpers ──────────────────────────────────────────────────────────────

  function getStoredProfiles() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY_PROFILES);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  }

  function saveStoredProfiles(profiles) {
    localStorage.setItem(STORAGE_KEY_PROFILES, JSON.stringify(profiles));
  }

  function getCurrentSession() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY_SESSION);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setCurrentSession(userKey) {
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify({ userKey: userKey }));
  }

  function clearCurrentSession() {
    localStorage.removeItem(STORAGE_KEY_SESSION);
  }

  /** Merge default user data with any persisted overrides */
  function getUserData(userKey) {
    var base = DEFAULT_USERS[userKey];
    if (!base) return null;

    var profiles = getStoredProfiles();
    var overrides = profiles[userKey] || {};

    return {
      id: base.id,
      displayName: overrides.displayName || base.displayName,
      email: base.email,
      role: base.role,
      status: base.status,
      onBehalfOfCompIDs: base.onBehalfOfCompIDs,
      brokerAssignment: base.brokerAssignment
    };
  }

  function getInitials(name) {
    if (!name) return '?';
    var parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function getRoleBadgeClass(role) {
    switch (role) {
      case 'P3 Admin': return 'role-p3admin';
      case 'Broker Admin': return 'role-brokeradmin';
      case 'Broker Viewer': return 'role-brokerviewer';
      default: return '';
    }
  }

  // ── Validation ───────────────────────────────────────────────────────────

  function validateDisplayName(value) {
    var trimmed = value.trim();

    if (!trimmed) {
      return { valid: false, message: 'Display name is required.' };
    }
    if (trimmed.length < NAME_MIN_LENGTH) {
      return { valid: false, message: 'Display name must be at least ' + NAME_MIN_LENGTH + ' characters.' };
    }
    if (trimmed.length > NAME_MAX_LENGTH) {
      return { valid: false, message: 'Display name must not exceed ' + NAME_MAX_LENGTH + ' characters.' };
    }
    if (!NAME_PATTERN.test(trimmed)) {
      return { valid: false, message: 'Display name can only contain letters, spaces, hyphens, apostrophes, and periods.' };
    }

    return { valid: true, message: '' };
  }

  // ── UI Updates ───────────────────────────────────────────────────────────

  function populateProfile(user) {
    // Header area
    document.getElementById('profile-display-name-header').textContent = user.displayName;
    document.getElementById('profile-email-header').textContent = user.email;

    var roleHeaderEl = document.getElementById('profile-role-header');
    roleHeaderEl.textContent = user.role;
    roleHeaderEl.className = 'role-badge ' + getRoleBadgeClass(user.role);

    var roleBadgeEl = document.getElementById('profile-role-badge');
    roleBadgeEl.textContent = user.role;
    roleBadgeEl.className = 'role-badge ' + getRoleBadgeClass(user.role);

    // Avatar
    document.getElementById('avatar-initials').textContent = getInitials(user.displayName);

    // Editable field
    document.getElementById('displayName').value = user.displayName;

    // Read-only fields
    document.querySelector('#field-email span').textContent = user.email;
    document.querySelector('#field-role span').textContent = user.role;

    var statusSpan = document.querySelector('#field-status span');
    statusSpan.textContent = user.status;
    var statusIcon = document.querySelector('#field-status .fa');
    statusIcon.className = 'fa fa-circle status-' + user.status.toLowerCase();

    document.querySelector('#field-compids span').textContent =
      user.onBehalfOfCompIDs.length > 0 ? user.onBehalfOfCompIDs.join(', ') : 'None assigned';

    document.querySelector('#field-broker-assignment span').textContent =
      user.brokerAssignment || 'Not assigned';
  }

  function showAlert(type, message) {
    var alertEl = document.getElementById('profile-alert');
    var iconEl = document.getElementById('profile-alert-icon');
    var msgEl = document.getElementById('profile-alert-message');

    alertEl.className = 'profile-alert alert-' + type;
    iconEl.innerHTML = type === 'success'
      ? '<i class="fa fa-check-circle"></i>'
      : '<i class="fa fa-exclamation-triangle"></i>';
    msgEl.textContent = message;
    alertEl.style.display = 'flex';

    alertEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

    if (type === 'success') {
      setTimeout(function () {
        alertEl.style.display = 'none';
      }, 4000);
    }
  }

  // Exposed globally for inline onclick
  window.hideAlert = function () {
    document.getElementById('profile-alert').style.display = 'none';
  };

  function showFieldError(fieldId, message) {
    var errorEl = document.getElementById(fieldId + '-error');
    var inputEl = document.getElementById(fieldId);
    errorEl.textContent = message;
    errorEl.style.display = message ? 'block' : 'none';
    if (message) {
      inputEl.classList.add('input-error');
    } else {
      inputEl.classList.remove('input-error');
    }
  }

  function clearFieldErrors() {
    showFieldError('displayName', '');
  }

  // ── Authentication ───────────────────────────────────────────────────────

  function showLoginGate() {
    document.getElementById('login-gate').style.display = 'block';
    document.getElementById('profile-content').style.display = 'none';
    document.getElementById('profile-role-badge').style.display = 'none';
  }

  function showProfile(userKey) {
    var user = getUserData(userKey);
    if (!user) {
      showLoginGate();
      return;
    }

    document.getElementById('login-gate').style.display = 'none';
    document.getElementById('profile-content').style.display = 'block';
    document.getElementById('profile-role-badge').style.display = 'inline-block';

    populateProfile(user);
  }

  window.signOut = function () {
    clearCurrentSession();
    showLoginGate();
    hideAlert();
    clearFieldErrors();
  };

  // ── Form handling ────────────────────────────────────────────────────────

  window.resetForm = function () {
    var session = getCurrentSession();
    if (!session) return;
    var user = getUserData(session.userKey);
    if (!user) return;
    document.getElementById('displayName').value = user.displayName;
    clearFieldErrors();
    hideAlert();
  };

  function handleFormSubmit(e) {
    e.preventDefault();
    clearFieldErrors();

    var session = getCurrentSession();
    if (!session) return;

    var nameInput = document.getElementById('displayName');
    var newName = nameInput.value;
    var validation = validateDisplayName(newName);

    if (!validation.valid) {
      showFieldError('displayName', validation.message);
      showAlert('error', 'Please fix the errors below before saving.');
      nameInput.focus();
      return;
    }

    // Persist the updated display name
    var profiles = getStoredProfiles();
    if (!profiles[session.userKey]) {
      profiles[session.userKey] = {};
    }
    profiles[session.userKey].displayName = newName.trim();
    saveStoredProfiles(profiles);

    // Re-render with updated data
    showProfile(session.userKey);
    showAlert('success', 'Profile updated successfully. Your new display name is now visible across the application.');
  }

  // ── Real-time validation on input ────────────────────────────────────────

  function handleNameInput() {
    var value = document.getElementById('displayName').value;
    if (value.length > 0) {
      var validation = validateDisplayName(value);
      if (!validation.valid) {
        showFieldError('displayName', validation.message);
      } else {
        showFieldError('displayName', '');
      }
    } else {
      showFieldError('displayName', '');
    }
  }

  // ── Initialization ───────────────────────────────────────────────────────

  function init() {
    // Attach form submit
    var form = document.getElementById('profile-form');
    if (form) {
      form.addEventListener('submit', handleFormSubmit);
    }

    // Attach real-time validation
    var nameInput = document.getElementById('displayName');
    if (nameInput) {
      nameInput.addEventListener('input', handleNameInput);
    }

    // Attach demo login buttons
    var demoButtons = document.querySelectorAll('.demo-user-btn');
    for (var i = 0; i < demoButtons.length; i++) {
      (function (btn) {
        btn.addEventListener('click', function () {
          var userKey = btn.getAttribute('data-user');
          setCurrentSession(userKey);
          showProfile(userKey);
        });
      })(demoButtons[i]);
    }

    // Check for existing session
    var session = getCurrentSession();
    if (session && session.userKey && DEFAULT_USERS[session.userKey]) {
      showProfile(session.userKey);
    } else {
      showLoginGate();
    }
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
