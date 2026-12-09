import { APP_CONFIG } from './config.js';
import { INITIAL_STUDENTS } from './data/students.js';

const STORAGE_DEMO_KEY = 'siswa_hp_demo_records_v1';
const SIMPATI_PREFIXES = ['0811', '0812', '0813', '0821', '0822', '0823', '0852', '0853'];
const BYU_PREFIXES = ['0851'];

let students = [];
let selectedStudent = null;
let currentMatches = [];
let activeOptionIndex = -1;
let currentStep = 1;
let toastTimer;

const activeGasUrl = (APP_CONFIG.GAS_WEB_APP_URL || '').trim();

// DOM References
const headingEl = document.getElementById('gform-heading');
const subtitleEl = document.getElementById('app-subtitle');
const progressNav = document.getElementById('wizard-progress-nav');
const stepIndicatorText = document.getElementById('step-indicator-text');
const progressBar = document.getElementById('wizard-progress-bar');
const stepDots = document.querySelectorAll('[data-step-dot]');

const parentForm = document.getElementById('parent-form');
const stepSections = {
  1: document.getElementById('step-1'),
  2: document.getElementById('step-2'),
  3: document.getElementById('step-3'),
};

// Slide 1
const studentSearchInput = document.getElementById('student-search');
const clearStudentBtn = document.getElementById('clear-student-btn');
const suggestionsList = document.getElementById('student-suggestions');
const selectedNisnInput = document.getElementById('selected-nisn');
const step1Actions = document.getElementById('step-1-actions');
const toStep2Btn = document.getElementById('to-step-2-btn');

// Slide 2
const stripName = document.getElementById('strip-name');
const stripKelas = document.getElementById('strip-kelas');
const stripIbu = document.getElementById('strip-ibu');
const existingStatusNote = document.getElementById('existing-status-note');
const phoneInput = document.getElementById('pf-phone');
const prefixTipEl = document.getElementById('pf-prefix-tip');
const backTo1Btn = document.getElementById('back-to-1-btn');
const toStep3Btn = document.getElementById('to-step-3-btn');

// Slide 3
const reviewName = document.getElementById('review-name');
const reviewKelas = document.getElementById('review-kelas');
const reviewPhone = document.getElementById('review-phone');
const quickChipBtns = document.querySelectorAll('.chip-btn');
const noteInput = document.getElementById('pf-note');
const serverErrorEl = document.getElementById('pf-server-error');
const backTo2Btn = document.getElementById('back-to-2-btn');
const submitBtn = document.getElementById('pf-submit-btn');

// Success Card
const successCard = document.getElementById('pf-success-card');
const receiptName = document.getElementById('receipt-name');
const receiptKelas = document.getElementById('receipt-kelas');
const receiptPhone = document.getElementById('receipt-phone');
const receiptNoteWrap = document.getElementById('receipt-note-wrap');
const receiptNote = document.getElementById('receipt-note');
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
  students = loadLocalFallback();
  if (!activeGasUrl) return;

  try {
    const res = await fetch(activeGasUrl, { method: 'GET' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    if (json.status === 'ok' && Array.isArray(json.data) && json.data.length > 0) {
      students = json.data.slice().sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
    }
  } catch (err) {
    console.error(err);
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
   3-Step Slide Wizard Navigation
   ========================================================================== */
function updateProgressUI(step) {
  progressNav.hidden = false;
  stepIndicatorText.textContent = `Langkah ${step} dari 3`;
  progressBar.value = step;

  stepDots.forEach((dot) => {
    const n = Number(dot.dataset.stepDot);
    dot.classList.toggle('is-active', n === step);
    dot.classList.toggle('is-done', n < step);
    if (n === step) dot.setAttribute('aria-current', 'step');
    else dot.removeAttribute('aria-current');
  });
}

function goToStep(targetStep, direction = 'next') {
  currentStep = targetStep;
  updateProgressUI(targetStep);

  for (const [stepNum, section] of Object.entries(stepSections)) {
    const isTarget = Number(stepNum) === targetStep;
    section.hidden = !isTarget;
    if (isTarget) {
      section.dataset.anim = direction;
    } else {
      delete section.dataset.anim;
    }
  }

  if (targetStep === 1) {
    step1Actions.hidden = !selectedStudent;
    studentSearchInput.focus();
  } else if (targetStep === 2) {
    phoneInput.focus();
  } else if (targetStep === 3) {
    reviewName.textContent = selectedStudent ? selectedStudent.nama : '-';
    reviewKelas.textContent = selectedStudent ? selectedStudent.kelas : '-';
    reviewKelas.className = `badge ${selectedStudent?.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas'}`;
    reviewPhone.textContent = formatPhoneDisplay(normalizePhoneInput(phoneInput.value));
    noteInput.focus();
  }
}

function validatePhoneStepAndAdvance() {
  phoneInput.value = normalizePhoneInput(phoneInput.value);
  if (!phoneInput.checkValidity()) {
    phoneInput.dispatchEvent(new Event('invalid', { cancelable: true }));
    if (!supportsUserInvalid) phoneInput.classList.add('user-invalid-fallback');
    phoneInput.focus();
    return false;
  }
  goToStep(3, 'next');
  return true;
}

/* ==========================================================================
   Auto-Suggest Student Combobox (Slide 1)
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
        e.preventDefault();
        selectStudent(student, { autoAdvance: true });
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

function selectStudent(student, { autoAdvance = true } = {}) {
  selectedStudent = student;
  selectedNisnInput.value = student.nisn;
  studentSearchInput.value = student.nama;
  studentSearchInput.setCustomValidity('');
  clearStudentBtn.hidden = false;
  step1Actions.hidden = false;
  closeSuggestions();

  stripName.textContent = student.nama;
  stripKelas.textContent = student.kelas;
  stripKelas.className = `badge ${student.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas'}`;
  stripIbu.textContent = `Ibu: ${student.namaIbu}`;

  if (student.noHp && student.noHp.trim()) {
    existingStatusNote.hidden = false;
    existingStatusNote.textContent =
      'Nomor HP untuk siswa ini sudah pernah dikirim. Mengirim ulang akan memperbarui data lama.';
  } else {
    existingStatusNote.hidden = true;
    existingStatusNote.textContent = '';
  }

  syncAria(studentSearchInput);

  if (autoAdvance) {
    goToStep(2, 'next');
  }
}

function clearStudentSelection({ refocus = false } = {}) {
  selectedStudent = null;
  selectedNisnInput.value = '';
  studentSearchInput.value = '';
  studentSearchInput.setCustomValidity('');
  clearStudentBtn.hidden = true;
  step1Actions.hidden = true;
  existingStatusNote.hidden = true;
  if (refocus) {
    studentSearchInput.focus();
    openSuggestions('');
  }
}

function syncQuickChips() {
  const val = noteInput.value.trim();
  quickChipBtns.forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.chip === val));
  });
}

function resetWizardFull() {
  parentForm.reset();
  clearStudentSelection();
  closeSuggestions();
  prefixTipEl.hidden = true;
  prefixTipEl.textContent = '';
  serverErrorEl.hidden = true;
  serverErrorEl.textContent = '';
  syncQuickChips();
  successCard.hidden = true;
  parentForm.hidden = false;
  goToStep(1, 'prev');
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
  // Slide 1: Auto-suggest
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
      step1Actions.hidden = true;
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
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (!suggestionsList.hidden) {
        if (activeOptionIndex >= 0 && currentMatches[activeOptionIndex]) {
          selectStudent(currentMatches[activeOptionIndex], { autoAdvance: true });
        } else if (currentMatches.length === 1) {
          selectStudent(currentMatches[0], { autoAdvance: true });
        }
      } else if (selectedStudent) {
        goToStep(2, 'next');
      }
    } else if (e.key === 'Escape') {
      closeSuggestions();
    }
  });

  studentSearchInput.addEventListener('blur', () => {
    setTimeout(() => {
      closeSuggestions();
    }, 120);
  });

  clearStudentBtn.addEventListener('click', () => clearStudentSelection({ refocus: true }));
  toStep2Btn.addEventListener('click', () => {
    if (selectedStudent) goToStep(2, 'next');
  });

  // Slide 2: Phone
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

  phoneInput.addEventListener('keydown', (e) => {
    if (e.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      validatePhoneStepAndAdvance();
    }
  });

  backTo1Btn.addEventListener('click', () => goToStep(1, 'prev'));
  toStep3Btn.addEventListener('click', validatePhoneStepAndAdvance);

  // Slide 3: Quick chips & Submit
  quickChipBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const val = btn.dataset.chip || '';
      noteInput.value = noteInput.value.trim() === val ? '' : val;
      syncQuickChips();
    });
  });

  noteInput.addEventListener('input', syncQuickChips);
  backTo2Btn.addEventListener('click', () => goToStep(2, 'prev'));
  inputAnotherBtn.addEventListener('click', resetWizardFull);

  parentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    serverErrorEl.hidden = true;
    serverErrorEl.textContent = '';

    if (currentStep === 1) {
      if (selectedStudent) goToStep(2, 'next');
      return;
    }

    if (currentStep === 2) {
      validatePhoneStepAndAdvance();
      return;
    }

    if (!selectedStudent) {
      goToStep(1, 'prev');
      return;
    }

    phoneInput.value = normalizePhoneInput(phoneInput.value);
    if (!phoneInput.checkValidity()) {
      goToStep(2, 'prev');
      phoneInput.dispatchEvent(new Event('invalid', { cancelable: true }));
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
      if (catatan) {
        receiptNote.textContent = catatan;
        receiptNoteWrap.hidden = false;
      } else {
        receiptNoteWrap.hidden = true;
      }

      parentForm.hidden = true;
      progressNav.hidden = true;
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
  updateProgressUI(1);
  loadStudents();
}

init();
