import { APP_CONFIG } from './config.js';
import { INITIAL_STUDENTS } from './data/students.js';

const STORAGE_DEMO_KEY = 'siswa_hp_demo_records_v1';
const SIMPATI_PREFIXES = ['0811', '0812', '0813', '0821', '0822', '0823', '0852', '0853'];
const BYU_PREFIXES = ['0851'];

let students = [];
let selectedStudent = null;
let currentMatches = [];
let activeOptionIndex = -1;
let toastTimer;

const activeGasUrl = (APP_CONFIG.GAS_WEB_APP_URL || '').trim();

// DOM References
const headingEl = document.getElementById('gform-heading');
const subtitleEl = document.getElementById('app-subtitle');
const syncBadgeEl = document.getElementById('form-sync-badge');

const parentForm = document.getElementById('parent-form');
const studentSearchInput = document.getElementById('student-search');
const clearStudentBtn = document.getElementById('clear-student-btn');
const suggestionsList = document.getElementById('student-suggestions');
const selectedNisnInput = document.getElementById('selected-nisn');

const confirmBox = document.getElementById('student-confirm');
const confirmName = document.getElementById('confirm-name');
const confirmKelas = document.getElementById('confirm-kelas');
const confirmIbu = document.getElementById('confirm-ibu');
const confirmNisn = document.getElementById('confirm-nisn');
const existingStatusNote = document.getElementById('existing-status-note');

const phoneInput = document.getElementById('pf-phone');
const prefixTipEl = document.getElementById('pf-prefix-tip');
const noteInput = document.getElementById('pf-note');
const serverErrorEl = document.getElementById('pf-server-error');
const submitBtn = document.getElementById('pf-submit-btn');
const resetBtn = document.getElementById('pf-reset-btn');

const successCard = document.getElementById('pf-success-card');
const receiptName = document.getElementById('receipt-name');
const receiptKelas = document.getElementById('receipt-kelas');
const receiptPhone = document.getElementById('receipt-phone');
const inputAnotherBtn = document.getElementById('pf-input-another-btn');

const toastEl = document.getElementById('toast');

/* ==========================================================================
   Modern Web Guidance: Accessible Error Sync & :user-invalid Fallback
   ========================================================================== */
const linkError = (el, shown) => {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '')
    .split(/\s+/)
    .filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
};

const announcer = document.createElement('div');
announcer.setAttribute('aria-live', 'polite');
announcer.classList.add('visually-hidden');
document.body.append(announcer);
let announceTimer;
let announcedField;

const spokenText = (node) => {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => {
    n.replaceWith(`${n.getAttribute('aria-label')}: `);
  });
  return copy.textContent.replace(/\s+/g, ' ').trim();
};

const announceError = (el) => {
  const error = document.getElementById(el.dataset.error);
  if (!error) return;
  const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
  clearTimeout(announceTimer);
  announcer.textContent = '';
  announcedField = el;
  announceTimer = setTimeout(() => {
    announcer.textContent = label + spokenText(error);
  }, 500);
};

const flagged = new WeakSet();
const announced = new WeakSet();
const supportsUserInvalid = CSS.supports('selector(:user-invalid)');

const syncAria = (el, announce = false) => {
  if (!el.matches?.('input, select, textarea')) return;
  const invalid = supportsUserInvalid
    ? el.matches(':user-invalid')
    : el.classList.contains('user-invalid-fallback');

  if (invalid) {
    if (announce && !announced.has(el)) {
      announceError(el);
      announced.add(el);
    }
    el.setAttribute('aria-invalid', 'true');
    linkError(el, true);
    flagged.add(el);
  } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
    el.setAttribute('aria-invalid', 'false');
    linkError(el, false);
    flagged.delete(el);
    announced.delete(el);
    if (announcedField === el) {
      clearTimeout(announceTimer);
      announcer.textContent = '';
    }
  }
};

function initAriaValidationSync() {
  document.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));

  document.addEventListener('blur', (e) => syncAria(e.target, true), true);
  document.addEventListener('input', (e) => {
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
  });
  document.addEventListener(
    'invalid',
    (e) => {
      announced.add(e.target);
      syncAria(e.target);
    },
    true
  );
  document.addEventListener(
    'reset',
    (e) => {
      setTimeout(() => {
        [...e.target.elements].forEach((el) => {
          el.classList.remove('user-invalid-fallback', 'user-valid-fallback');
          syncAria(el);
        });
      });
    },
    true
  );
}

/* ==========================================================================
   Data Sync (Google Apps Script + Fallback Lokal)
   ========================================================================== */
function loadLocalFallback() {
  let savedMap = {};
  try {
    savedMap = JSON.parse(localStorage.getItem(STORAGE_DEMO_KEY) || '{}');
  } catch {
    savedMap = {};
  }
  return INITIAL_STUDENTS.map((item) => {
    const patch = savedMap[item.nisn];
    return patch ? { ...item, ...patch } : { ...item };
  }).sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

function saveLocalDemo(nisn, patch) {
  let savedMap = {};
  try {
    savedMap = JSON.parse(localStorage.getItem(STORAGE_DEMO_KEY) || '{}');
  } catch {
    savedMap = {};
  }
  savedMap[nisn] = patch;
  localStorage.setItem(STORAGE_DEMO_KEY, JSON.stringify(savedMap));
}

async function loadStudents() {
  // Tampilkan data awal dulu agar auto-suggest langsung siap dipakai tanpa menunggu
  students = loadLocalFallback();

  if (!activeGasUrl) {
    syncBadgeEl.dataset.ready = 'false';
    syncBadgeEl.textContent = 'Mode Demo Lokal';
    return;
  }

  try {
    const res = await fetch(activeGasUrl, { method: 'GET' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.status === 'ok' && Array.isArray(json.data) && json.data.length > 0) {
      students = json.data.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    }
    syncBadgeEl.dataset.ready = 'true';
    syncBadgeEl.textContent = 'Terhubung Google Sheet';
  } catch (err) {
    console.error(err);
    syncBadgeEl.dataset.ready = 'true';
    syncBadgeEl.textContent = 'Siap digunakan';
  }
}

async function submitPhoneToServer({ nisn, noHp, provider, catatan }) {
  if (!activeGasUrl) {
    const patch = { noHp, provider, catatan };
    saveLocalDemo(nisn, patch);
    students = students.map((s) => (s.nisn === nisn ? { ...s, ...patch } : s));
    return { status: 'ok' };
  }

  const res = await fetch(activeGasUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ nisn, noHp, provider, catatan }),
  });

  if (!res.ok) {
    throw new Error(`Gagal menghubungi server (HTTP ${res.status}).`);
  }

  const json = await res.json();
  if (json.status !== 'ok') {
    throw new Error(json.message || 'Gagal menyimpan data. Silakan coba lagi.');
  }

  students = students.map((s) => (s.nisn === nisn ? { ...s, noHp, provider, catatan } : s));
  return json;
}

/* ==========================================================================
   Phone Helpers & Auto Provider Detection (Simpati / by.U)
   ========================================================================== */
function normalizePhoneInput(raw) {
  let cleaned = String(raw || '').replace(/[^\d+]/g, '');
  if (cleaned.startsWith('+62')) cleaned = '0' + cleaned.slice(3);
  else if (cleaned.startsWith('62')) cleaned = '0' + cleaned.slice(2);
  return cleaned.replace(/\D/g, '');
}

function formatPhoneDisplay(phone) {
  if (!phone) return '';
  return phone.replace(/(\d{4})(\d{4})(\d+)/, '$1-$2-$3');
}

function detectProvider(phoneDigits) {
  const prefix = phoneDigits.slice(0, 4);
  if (BYU_PREFIXES.includes(prefix)) return 'by.U';
  return 'Simpati';
}

function updatePrefixTip(phoneValue) {
  const digits = normalizePhoneInput(phoneValue);
  if (digits.length < 4) {
    prefixTipEl.hidden = true;
    prefixTipEl.textContent = '';
    return;
  }

  const prefix = digits.slice(0, 4);
  if (BYU_PREFIXES.includes(prefix)) {
    prefixTipEl.hidden = false;
    prefixTipEl.dataset.tone = 'byu';
    prefixTipEl.textContent = 'Terdeteksi kartu by.U (Telkomsel).';
  } else if (SIMPATI_PREFIXES.includes(prefix)) {
    prefixTipEl.hidden = false;
    prefixTipEl.dataset.tone = 'simpati';
    prefixTipEl.textContent = `Terdeteksi kartu Simpati / Telkomsel (${prefix}).`;
  } else {
    prefixTipEl.hidden = false;
    prefixTipEl.dataset.tone = 'warn';
    prefixTipEl.textContent = `Awalan ${prefix} biasanya bukan Telkomsel. Pastikan nomor yang diinput adalah Simpati / by.U.`;
  }
}

/* ==========================================================================
   Auto-Suggest Student Combobox
   ========================================================================== */
function openSuggestions(query) {
  const q = String(query || '').trim().toLowerCase();

  currentMatches = q
    ? students.filter((s) => {
        const hay = `${s.nama} ${s.kelas} ${s.namaIbu}`.toLowerCase();
        return hay.includes(q);
      })
    : students.slice(0, 10);

  activeOptionIndex = -1;
  suggestionsList.textContent = '';

  if (currentMatches.length === 0) {
    const emptyLi = document.createElement('li');
    emptyLi.className = 'suggestion-empty';
    emptyLi.textContent = 'Nama siswa tidak ditemukan. Coba ketik kata kunci lain.';
    suggestionsList.appendChild(emptyLi);
  } else {
    const frag = document.createDocumentFragment();
    currentMatches.slice(0, 12).forEach((student, idx) => {
      const li = document.createElement('li');
      li.id = `student-opt-${idx}`;
      li.className = 'suggestion-item';
      li.setAttribute('role', 'option');
      li.setAttribute('aria-selected', 'false');

      const main = document.createElement('span');
      main.className = 'suggestion-main';

      const nameEl = document.createElement('span');
      nameEl.className = 'suggestion-name';
      nameEl.textContent = student.nama;

      const subEl = document.createElement('span');
      subEl.className = 'suggestion-sub';
      subEl.textContent = `Ibu: ${student.namaIbu}`;

      main.append(nameEl, subEl);

      const kelasBadge = document.createElement('span');
      kelasBadge.className = `badge ${student.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas'}`;
      kelasBadge.textContent = student.kelas;

      li.append(main, kelasBadge);

      li.addEventListener('mousedown', (e) => {
        // Cegah blur input sebelum pilihan sempat diproses
        e.preventDefault();
        selectStudent(student);
      });

      frag.appendChild(li);
    });
    suggestionsList.appendChild(frag);
  }

  suggestionsList.hidden = false;
  studentSearchInput.setAttribute('aria-expanded', 'true');
  studentSearchInput.removeAttribute('aria-activedescendant');
}

function closeSuggestions() {
  suggestionsList.hidden = true;
  studentSearchInput.setAttribute('aria-expanded', 'false');
  studentSearchInput.removeAttribute('aria-activedescendant');
  activeOptionIndex = -1;
}

function highlightOption(index) {
  const items = suggestionsList.querySelectorAll('.suggestion-item');
  if (items.length === 0) return;

  activeOptionIndex = (index + items.length) % items.length;
  items.forEach((item, i) => {
    const isSelected = i === activeOptionIndex;
    item.setAttribute('aria-selected', String(isSelected));
    if (isSelected) {
      studentSearchInput.setAttribute('aria-activedescendant', item.id);
      item.scrollIntoView({ block: 'nearest' });
    }
  });
}

function selectStudent(student) {
  selectedStudent = student;
  selectedNisnInput.value = student.nisn;
  studentSearchInput.value = student.nama;
  studentSearchInput.setCustomValidity('');
  clearStudentBtn.hidden = false;
  closeSuggestions();

  confirmName.textContent = student.nama;
  confirmKelas.textContent = student.kelas;
  confirmKelas.className = `badge ${student.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas'}`;
  confirmIbu.textContent = student.namaIbu;
  confirmNisn.textContent = student.nisn;
  confirmBox.hidden = false;

  // Demi privasi, jangan tampilkan nomor HP lama di layar — cukup beri info status
  if (student.noHp && student.noHp.trim()) {
    existingStatusNote.hidden = false;
    existingStatusNote.textContent =
      'Data nomor HP untuk siswa ini sudah pernah dikirim sebelumnya. Mengirim ulang akan memperbarui nomor di daftar.';
  } else {
    existingStatusNote.hidden = true;
    existingStatusNote.textContent = '';
  }

  syncAria(studentSearchInput);
  phoneInput.focus();
}

function clearStudentSelection({ refocus = false } = {}) {
  selectedStudent = null;
  selectedNisnInput.value = '';
  studentSearchInput.value = '';
  studentSearchInput.setCustomValidity('');
  clearStudentBtn.hidden = true;
  confirmBox.hidden = true;
  existingStatusNote.hidden = true;
  if (refocus) {
    studentSearchInput.focus();
    openSuggestions('');
  }
}

function resetFormFull() {
  parentForm.reset();
  clearStudentSelection();
  closeSuggestions();
  prefixTipEl.hidden = true;
  prefixTipEl.textContent = '';
  serverErrorEl.hidden = true;
  serverErrorEl.textContent = '';
  successCard.hidden = true;
  parentForm.hidden = false;
}

/* ==========================================================================
   Toast Helper
   ========================================================================== */
function showToast(message, tone = 'info') {
  clearTimeout(toastTimer);
  toastEl.textContent = message;
  toastEl.dataset.tone = tone;
  toastEl.hidden = false;
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 4000);
}

/* ==========================================================================
   Event Listeners & Boot
   ========================================================================== */
function bindEvents() {
  studentSearchInput.addEventListener('focus', () => {
    if (!selectedStudent) {
      openSuggestions(studentSearchInput.value);
    }
  });

  studentSearchInput.addEventListener('input', () => {
    const val = studentSearchInput.value;
    clearStudentBtn.hidden = val.length === 0;

    if (selectedStudent && val.trim().toLowerCase() !== selectedStudent.nama.toLowerCase()) {
      selectedStudent = null;
      selectedNisnInput.value = '';
      confirmBox.hidden = true;
      existingStatusNote.hidden = true;
    }

    studentSearchInput.setCustomValidity('');
    openSuggestions(val);
  });

  studentSearchInput.addEventListener('keydown', (e) => {
    if (e.isComposing) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (suggestionsList.hidden) openSuggestions(studentSearchInput.value);
      highlightOption(activeOptionIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!suggestionsList.hidden) highlightOption(activeOptionIndex - 1);
    } else if (e.key === 'Enter' && !suggestionsList.hidden) {
      if (activeOptionIndex >= 0 && currentMatches[activeOptionIndex]) {
        e.preventDefault();
        selectStudent(currentMatches[activeOptionIndex]);
      } else if (currentMatches.length === 1) {
        e.preventDefault();
        selectStudent(currentMatches[0]);
      }
    } else if (e.key === 'Escape') {
      closeSuggestions();
    }
  });

  studentSearchInput.addEventListener('blur', () => {
    setTimeout(() => {
      closeSuggestions();
      // Jika user mengetik nama persis tanpa klik saran, cocokkan otomatis
      if (!selectedStudent && studentSearchInput.value.trim()) {
        const exact = students.find(
          (s) => s.nama.toLowerCase() === studentSearchInput.value.trim().toLowerCase()
        );
        if (exact) {
          selectStudent(exact);
        } else {
          studentSearchInput.setCustomValidity('Silakan pilih nama siswa dari daftar saran.');
          syncAria(studentSearchInput, true);
        }
      }
    }, 120);
  });

  clearStudentBtn.addEventListener('click', () => clearStudentSelection({ refocus: true }));

  // Phone input formatting & prefix tip
  phoneInput.addEventListener('input', () => {
    phoneInput.setCustomValidity('');
    updatePrefixTip(phoneInput.value);
  });

  phoneInput.addEventListener('blur', () => {
    const normalized = normalizePhoneInput(phoneInput.value);
    if (normalized) {
      phoneInput.value = normalized;
      updatePrefixTip(normalized);
    }
  });

  resetBtn.addEventListener('click', () => {
    resetFormFull();
    studentSearchInput.focus();
  });

  inputAnotherBtn.addEventListener('click', () => {
    resetFormFull();
    studentSearchInput.focus();
  });

  parentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    serverErrorEl.hidden = true;
    serverErrorEl.textContent = '';

    // Pastikan nama siswa valid dari daftar saran
    if (!selectedStudent) {
      const exact = students.find(
        (s) => s.nama.toLowerCase() === studentSearchInput.value.trim().toLowerCase()
      );
      if (exact) {
        selectStudent(exact);
      } else {
        studentSearchInput.setCustomValidity('Silakan pilih nama siswa dari daftar saran.');
      }
    }

    phoneInput.value = normalizePhoneInput(phoneInput.value);

    if (!parentForm.checkValidity()) {
      const firstInvalid = parentForm.querySelector(':invalid');
      parentForm.querySelectorAll('input').forEach((el) => {
        if (!el.validity.valid) {
          el.dispatchEvent(new Event('invalid', { cancelable: true }));
          if (!supportsUserInvalid) el.classList.add('user-invalid-fallback');
        }
      });
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const noHp = phoneInput.value.trim();
    const provider = detectProvider(noHp);
    const catatan = noteInput.value.trim();
    const student = selectedStudent;

    submitBtn.disabled = true;
    const originalLabel = submitBtn.textContent;
    submitBtn.textContent = 'Mengirim...';

    try {
      await submitPhoneToServer({
        nisn: student.nisn,
        noHp,
        provider,
        catatan,
      });

      receiptName.textContent = student.nama;
      receiptKelas.textContent = student.kelas;
      receiptPhone.textContent = formatPhoneDisplay(noHp);

      parentForm.hidden = true;
      successCard.hidden = false;
      successCard.focus();
      showToast('Nomor HP berhasil dikirim!', 'success');
    } catch (err) {
      serverErrorEl.textContent = err.message || 'Gagal mengirim data. Silakan coba lagi.';
      serverErrorEl.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

function init() {
  if (APP_CONFIG.APP_TITLE) headingEl.textContent = APP_CONFIG.APP_TITLE;
  if (APP_CONFIG.APP_SUBTITLE) subtitleEl.textContent = APP_CONFIG.APP_SUBTITLE;

  initAriaValidationSync();
  bindEvents();
  loadStudents();
}

init();
