import { APP_CONFIG } from './config.js';
import { INITIAL_STUDENTS } from './data/students.js';

const STORAGE_DEMO_KEY = 'siswa_hp_demo_records_v1';
const STORAGE_GAS_URL_KEY = 'siswa_hp_gas_url_v1';

const SIMPATI_PREFIXES = ['0811', '0812', '0813', '0821', '0822', '0823', '0852', '0853'];
const BYU_PREFIXES = ['0851'];

let students = [];
let activeGasUrl = '';
let modalPickedProviderManually = false;
let pfPickedProviderManually = false;
let toastTimer;

// Header & View Switcher
const appTitleEl = document.getElementById('app-title');
const appSubtitleEl = document.getElementById('app-subtitle');
const tabFormBtn = document.getElementById('tab-form-btn');
const tabRekapBtn = document.getElementById('tab-rekap-btn');
const parentFormView = document.getElementById('parent-form-view');
const rekapView = document.getElementById('rekap-view');

// Parent Form (Google Form Style) References
const formSyncBadge = document.getElementById('form-sync-badge');
const parentForm = document.getElementById('parent-form');
const pfKelas6A = document.getElementById('pf-kelas-6a');
const pfKelas6B = document.getElementById('pf-kelas-6b');
const count6aHint = document.getElementById('count-6a-hint');
const count6bHint = document.getElementById('count-6b-hint');
const pfStudentSelect = document.getElementById('pf-student-select');
const pfStudentConfirm = document.getElementById('pf-student-confirm');
const pfConfirmName = document.getElementById('pf-confirm-name');
const pfConfirmIbu = document.getElementById('pf-confirm-ibu');
const pfConfirmNisn = document.getElementById('pf-confirm-nisn');
const pfExistingBadge = document.getElementById('pf-existing-badge');
const pfExistingNote = document.getElementById('pf-existing-note');
const pfPhone = document.getElementById('pf-phone');
const pfPrefixTip = document.getElementById('pf-prefix-tip');
const pfProviderSimpati = document.getElementById('pf-provider-simpati');
const pfProviderByu = document.getElementById('pf-provider-byu');
const pfNote = document.getElementById('pf-note');
const pfServerError = document.getElementById('pf-server-error');
const pfSubmitBtn = document.getElementById('pf-submit-btn');
const pfResetBtn = document.getElementById('pf-reset-btn');

const pfSuccessCard = document.getElementById('pf-success-card');
const receiptName = document.getElementById('receipt-name');
const receiptKelas = document.getElementById('receipt-kelas');
const receiptPhone = document.getElementById('receipt-phone');
const receiptProvider = document.getElementById('receipt-provider');
const pfInputAnotherBtn = document.getElementById('pf-input-another-btn');

// Rekap Guru References
const connectionBtn = document.getElementById('connection-btn');
const connectionLabel = document.getElementById('connection-label');
const refreshBtn = document.getElementById('refresh-btn');
const exportBtn = document.getElementById('export-btn');

const statTotalEl = document.getElementById('stat-total');
const statFilledEl = document.getElementById('stat-filled');
const statEmptyEl = document.getElementById('stat-empty');
const statProgressEl = document.getElementById('stat-progress');
const statPercentEl = document.getElementById('stat-percent');
const statSimpatiEl = document.getElementById('stat-simpati');
const statByuEl = document.getElementById('stat-byu');

const filterForm = document.getElementById('filter-form');
const searchInput = document.getElementById('search-input');
const filterKelas = document.getElementById('filter-kelas');
const filterStatus = document.getElementById('filter-status');
const filterProvider = document.getElementById('filter-provider');
const resetFilterBtn = document.getElementById('reset-filter-btn');
const resultsCountEl = document.getElementById('results-count');

const tbody = document.getElementById('students-tbody');
const emptyStateEl = document.getElementById('empty-state');

// Modal Edit (Rekap Guru) References
const phoneDialog = document.getElementById('phone-dialog');
const closePhoneDialogBtn = document.getElementById('close-phone-dialog');
const cancelPhoneBtn = document.getElementById('cancel-phone-btn');
const phoneForm = document.getElementById('phone-form');
const savePhoneBtn = document.getElementById('save-phone-btn');
const modalStudentName = document.getElementById('modal-student-name');
const modalStudentKelas = document.getElementById('modal-student-kelas');
const modalStudentNisn = document.getElementById('modal-student-nisn');
const modalStudentNipd = document.getElementById('modal-student-nipd');
const modalStudentIbu = document.getElementById('modal-student-ibu');
const inputNisn = document.getElementById('input-nisn');
const inputPhone = document.getElementById('input-phone');
const inputNote = document.getElementById('input-note');
const radioSimpati = document.getElementById('provider-simpati');
const radioByu = document.getElementById('provider-byu');
const prefixTipEl = document.getElementById('prefix-tip');
const formServerErrorEl = document.getElementById('form-server-error');

// Settings Modal References
const settingsDialog = document.getElementById('settings-dialog');
const closeSettingsDialogBtn = document.getElementById('close-settings-dialog');
const settingsForm = document.getElementById('settings-form');
const inputGasUrl = document.getElementById('input-gas-url');
const clearGasBtn = document.getElementById('clear-gas-btn');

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

const UserInvalidFallback = (() => {
  const dirtyState = new WeakMap();

  const updateState = (input) => {
    const isValid = input.validity.valid;
    input.classList.toggle('user-invalid-fallback', !isValid);
    input.classList.toggle('user-valid-fallback', isValid);
    syncAria(input, !isValid);
  };

  const handleEvent = (event) => {
    const input = event.target;
    if (event.type === 'reset') {
      const controls = input.elements || [];
      for (const control of controls) {
        dirtyState.delete(control);
        control.classList.remove('user-invalid-fallback', 'user-valid-fallback');
        syncAria(control);
      }
      return;
    }
    if (!input.checkValidity) return;

    if (event.type === 'invalid') {
      dirtyState.set(input, { hasInteracted: true, hasBlurred: true });
      updateState(input);
      return;
    }

    if (event.type === 'input' || event.type === 'change') {
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasInteracted = true;
      dirtyState.set(input, state);
      if (state.hasBlurred) updateState(input);
    } else if (event.type === 'blur') {
      const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
      state.hasBlurred = true;
      dirtyState.set(input, state);
      if (state.hasInteracted) updateState(input);
    }
  };

  const init = (root = document) => {
    if (supportsUserInvalid) return;
    root.addEventListener('blur', handleEvent, true);
    root.addEventListener('input', handleEvent);
    root.addEventListener('change', handleEvent);
    root.addEventListener('invalid', handleEvent, true);
    root.addEventListener('reset', handleEvent, true);
  };

  return { init };
})();

function initAriaValidationSync() {
  document.querySelectorAll('input, select, textarea').forEach((el) => syncAria(el));
  UserInvalidFallback.init(document);

  document.addEventListener('blur', (e) => syncAria(e.target, true), true);
  document.addEventListener('input', (e) => {
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
  });
  document.addEventListener('change', (e) => syncAria(e.target, true), true);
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
        [...e.target.elements].forEach((el) => syncAria(el));
      });
    },
    true
  );
}

/* ==========================================================================
   Modern Web Guidance: Top-Layer Dialog Exit & closedby Fallback
   ========================================================================== */
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
    return false;
  }
  const probe = document.createElement('div');
  probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = 'none';
  supportsDisplayTransition = getComputedStyle(probe).display === 'block';
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
}

async function closeTopLayer(dialog) {
  if (!dialog.open) return;
  if (!supportsTopLayerExit()) {
    dialog.setAttribute('data-closing', '');
    const animations = dialog.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map((a) => a.finished)),
        new Promise((r) => setTimeout(r, 400)),
      ]);
    }
    if (!dialog.hasAttribute('data-closing')) return;
    dialog.removeAttribute('data-closing');
  }
  dialog.close();
}

function setupDialogEnhancements(dialog) {
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeTopLayer(dialog);
  });

  dialog.addEventListener('close', () => {
    dialog.returnValue = '';
  });

  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutside(e);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutside(e)) closeTopLayer(dialog);
    });
  }
}

/* ==========================================================================
   View Switching (Form Orang Tua vs Rekap Guru)
   ========================================================================== */
function setActiveView(viewName) {
  const isRekap = viewName === 'rekap';
  parentFormView.hidden = isRekap;
  rekapView.hidden = !isRekap;
  tabFormBtn.setAttribute('aria-pressed', String(!isRekap));
  tabRekapBtn.setAttribute('aria-pressed', String(isRekap));

  const targetHash = isRekap ? '#rekap' : '#form';
  if (window.location.hash !== targetHash) {
    history.replaceState(null, '', targetHash);
  }
}

/* ==========================================================================
   Data Management (Google Apps Script + Demo Local Fallback)
   ========================================================================== */
function resolveGasUrl() {
  const saved = localStorage.getItem(STORAGE_GAS_URL_KEY);
  if (saved && saved.trim()) return saved.trim();
  return (APP_CONFIG.GAS_WEB_APP_URL || '').trim();
}

function updateConnectionBadge() {
  const connected = Boolean(activeGasUrl);
  connectionBtn.dataset.connected = connected ? 'true' : 'false';
  connectionLabel.textContent = connected ? 'Terhubung Google Sheet' : 'Mode Demo Lokal';
  formSyncBadge.dataset.ready = connected ? 'true' : 'false';
  formSyncBadge.textContent = connected ? 'Terhubung Google Sheet' : 'Mode Demo Lokal';
}

function loadDemoStudents() {
  const savedRaw = localStorage.getItem(STORAGE_DEMO_KEY);
  let savedMap = {};
  if (savedRaw) {
    try {
      savedMap = JSON.parse(savedRaw);
    } catch {
      savedMap = {};
    }
  }
  return INITIAL_STUDENTS.map((item) => {
    const patch = savedMap[item.nisn];
    return patch ? { ...item, ...patch } : { ...item };
  });
}

function saveDemoRecord(nisn, patch) {
  let savedMap = {};
  try {
    savedMap = JSON.parse(localStorage.getItem(STORAGE_DEMO_KEY) || '{}');
  } catch {
    savedMap = {};
  }
  savedMap[nisn] = patch;
  localStorage.setItem(STORAGE_DEMO_KEY, JSON.stringify(savedMap));
}

async function fetchStudents({ showToastOnSuccess = false } = {}) {
  refreshBtn.disabled = true;
  formSyncBadge.textContent = 'Memuat data...';
  try {
    if (!activeGasUrl) {
      students = loadDemoStudents();
      renderAll();
      updateConnectionBadge();
      if (showToastOnSuccess) showToast('Data lokal dimuat (Mode Demo).', 'info');
      return;
    }

    const res = await fetch(activeGasUrl, { method: 'GET' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();

    if (json.status !== 'ok' || !Array.isArray(json.data)) {
      throw new Error(json.message || 'Respons Google Apps Script tidak valid.');
    }

    students = json.data;
    renderAll();
    updateConnectionBadge();
    if (showToastOnSuccess) showToast('Data berhasil disinkronkan dari Google Sheet.', 'success');
  } catch (err) {
    console.error(err);
    if (students.length === 0) {
      students = loadDemoStudents();
      renderAll();
    }
    formSyncBadge.dataset.ready = 'false';
    formSyncBadge.textContent = 'Gagal sinkron (pakai data cadangan)';
    showToast(`Gagal memuat dari Google Sheet: ${err.message}`, 'error');
  } finally {
    refreshBtn.disabled = false;
  }
}

async function submitPhoneUpdate({ nisn, noHp, provider, catatan }) {
  if (!activeGasUrl) {
    const now = new Date();
    const updatedAt = `${now.toLocaleDateString('id-ID')} ${now.toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
    })} WIB (Lokal)`;

    const patch = { noHp, provider, catatan, updatedAt };
    saveDemoRecord(nisn, patch);
    students = students.map((s) => (s.nisn === nisn ? { ...s, ...patch } : s));
    renderAll();
    return { status: 'ok', data: { nisn, ...patch } };
  }

  // Kirim dengan text/plain agar bebas hambatan CORS preflight (OPTIONS) di GAS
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
    throw new Error(json.message || 'Gagal menyimpan data ke Google Sheet.');
  }

  const updated = json.data || { noHp, provider, catatan, updatedAt: '' };
  students = students.map((s) =>
    s.nisn === nisn
      ? {
          ...s,
          noHp: updated.noHp ?? noHp,
          provider: updated.provider ?? provider,
          catatan: updated.catatan ?? catatan,
          updatedAt: updated.updatedAt ?? s.updatedAt,
        }
      : s
  );
  renderAll();
  return json;
}

/* ==========================================================================
   Phone Normalization & Telkomsel (Simpati / by.U) Prefix Detection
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

function applyPrefixHint({ phoneValue, tipEl, simpatiRadio, byuRadio, manualFlag }) {
  const digits = normalizePhoneInput(phoneValue);
  if (digits.length < 4) {
    tipEl.hidden = true;
    tipEl.textContent = '';
    return;
  }

  const prefix = digits.slice(0, 4);

  if (BYU_PREFIXES.includes(prefix)) {
    tipEl.hidden = false;
    tipEl.dataset.tone = 'byu';
    tipEl.textContent = 'Terdeteksi awalan 0851 — umumnya kartu by.U (Telkomsel).';
    if (!manualFlag) {
      byuRadio.checked = true;
      syncAria(byuRadio);
      syncAria(simpatiRadio);
    }
  } else if (SIMPATI_PREFIXES.includes(prefix)) {
    tipEl.hidden = false;
    tipEl.dataset.tone = 'simpati';
    tipEl.textContent = `Terdeteksi awalan ${prefix} — kartu Telkomsel (Simpati).`;
    if (!manualFlag) {
      simpatiRadio.checked = true;
      syncAria(simpatiRadio);
      syncAria(byuRadio);
    }
  } else {
    tipEl.hidden = false;
    tipEl.dataset.tone = 'warn';
    tipEl.textContent = `Awalan ${prefix} biasanya bukan Telkomsel. Pastikan nomor yang diinput benar-benar kartu Simpati atau by.U.`;
  }
}

/* ==========================================================================
   Parent Form (Google Form Style) Logic
   ========================================================================== */
function getSelectedParentKelas() {
  if (pfKelas6A.checked) return 'Kelas 6 A';
  if (pfKelas6B.checked) return 'Kelas 6 B';
  return '';
}

function updateParentKelasCounts() {
  const c6a = students.filter((s) => s.kelas === 'Kelas 6 A').length;
  const c6b = students.filter((s) => s.kelas === 'Kelas 6 B').length;
  count6aHint.textContent = `${c6a} siswa`;
  count6bHint.textContent = `${c6b} siswa`;
}

function populateParentStudentSelect(kelas, preserveNisn = '') {
  pfStudentSelect.textContent = '';

  if (!kelas) {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '-- Pilih Kelas Terlebih Dahulu --';
    pfStudentSelect.appendChild(opt);
    pfStudentSelect.disabled = true;
    pfStudentConfirm.hidden = true;
    return;
  }

  const list = students
    .filter((s) => s.kelas === kelas)
    .slice()
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));

  const placeholder = document.createElement('option');
  placeholder.value = '';
  placeholder.textContent = `-- Pilih Nama Siswa ${kelas} --`;
  pfStudentSelect.appendChild(placeholder);

  for (const s of list) {
    const opt = document.createElement('option');
    opt.value = s.nisn;
    const statusMark = s.noHp ? ' (Sudah diisi)' : '';
    opt.textContent = `${s.nama}${statusMark}`;
    pfStudentSelect.appendChild(opt);
  }

  pfStudentSelect.disabled = false;
  if (preserveNisn && list.some((s) => s.nisn === preserveNisn)) {
    pfStudentSelect.value = preserveNisn;
    handleParentStudentSelected();
  } else {
    pfStudentSelect.value = '';
    pfStudentConfirm.hidden = true;
  }
}

function handleParentStudentSelected() {
  const nisn = pfStudentSelect.value;
  const student = students.find((s) => s.nisn === nisn);

  if (!student) {
    pfStudentConfirm.hidden = true;
    return;
  }

  pfConfirmName.textContent = student.nama;
  pfConfirmIbu.textContent = student.namaIbu;
  pfConfirmNisn.textContent = student.nisn;
  pfStudentConfirm.hidden = false;

  const hasPhone = Boolean(student.noHp && student.noHp.trim());
  pfExistingBadge.hidden = false;
  if (hasPhone) {
    pfExistingBadge.className = 'badge badge-byu';
    pfExistingBadge.textContent = 'Sudah diisi';
    pfExistingNote.hidden = false;
    pfExistingNote.textContent = `Nomor tersimpan saat ini: ${formatPhoneDisplay(student.noHp)} (${student.provider || 'Telkomsel'}). Anda dapat memperbarui datanya di bawah ini jika ada perubahan.`;

    pfPhone.value = student.noHp;
    pfNote.value = student.catatan || '';
    pfPickedProviderManually = Boolean(student.provider);
    pfProviderSimpati.checked = student.provider === 'Simpati';
    pfProviderByu.checked = student.provider === 'by.U';
    applyPrefixHint({
      phoneValue: student.noHp,
      tipEl: pfPrefixTip,
      simpatiRadio: pfProviderSimpati,
      byuRadio: pfProviderByu,
      manualFlag: pfPickedProviderManually,
    });
    pfSubmitBtn.textContent = 'Perbarui Data No. HP';
  } else {
    pfExistingBadge.className = 'badge badge-empty';
    pfExistingBadge.textContent = 'Belum diisi';
    pfExistingNote.hidden = true;
    pfExistingNote.textContent = '';

    pfPhone.value = '';
    pfNote.value = '';
    pfPickedProviderManually = false;
    pfProviderSimpati.checked = false;
    pfProviderByu.checked = false;
    pfPrefixTip.hidden = true;
    pfPrefixTip.textContent = '';
    pfSubmitBtn.textContent = 'Kirim Data No. HP';
  }
}

function resetParentFormFull() {
  parentForm.reset();
  pfServerError.hidden = true;
  pfServerError.textContent = '';
  pfPrefixTip.hidden = true;
  pfPrefixTip.textContent = '';
  pfPickedProviderManually = false;
  pfSubmitBtn.textContent = 'Kirim Data No. HP';
  populateParentStudentSelect('');
  pfSuccessCard.hidden = true;
  parentForm.hidden = false;
}

/* ==========================================================================
   Rekap Guru Rendering (Safe DOM Construction)
   ========================================================================== */
function getFilteredStudents() {
  const q = searchInput.value.trim().toLowerCase();
  const kelas = filterKelas.value;
  const status = filterStatus.value;
  const provider = filterProvider.value;

  return students.filter((s) => {
    if (kelas !== 'all' && s.kelas !== kelas) return false;
    const hasPhone = Boolean(s.noHp && s.noHp.trim());
    if (status === 'filled' && !hasPhone) return false;
    if (status === 'empty' && hasPhone) return false;
    if (provider !== 'all' && s.provider !== provider) return false;

    if (q) {
      const haystack = [s.nama, s.nisn, s.nipd, s.namaIbu, s.kelas, s.noHp, s.provider, s.catatan]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

function renderStats() {
  const total = students.length;
  const filled = students.filter((s) => s.noHp && s.noHp.trim()).length;
  const empty = total - filled;
  const simpati = students.filter((s) => s.provider === 'Simpati').length;
  const byu = students.filter((s) => s.provider === 'by.U').length;
  const pct = total > 0 ? Math.round((filled / total) * 100) : 0;

  statTotalEl.textContent = String(total);
  statFilledEl.textContent = String(filled);
  statEmptyEl.textContent = String(empty);
  statProgressEl.max = Math.max(total, 1);
  statProgressEl.value = filled;
  statPercentEl.textContent = `${pct}%`;
  statSimpatiEl.textContent = String(simpati);
  statByuEl.textContent = String(byu);
}

function createBadge(text, className) {
  const span = document.createElement('span');
  span.className = `badge ${className}`;
  span.textContent = text;
  return span;
}

function renderTable() {
  const list = getFilteredStudents();
  tbody.textContent = '';

  resultsCountEl.textContent = `Menampilkan ${list.length} dari ${students.length} siswa`;
  emptyStateEl.hidden = list.length > 0;

  const frag = document.createDocumentFragment();

  for (const student of list) {
    const tr = document.createElement('tr');
    const hasPhone = Boolean(student.noHp && student.noHp.trim());

    const tdNo = document.createElement('td');
    tdNo.textContent = student.no;
    tr.appendChild(tdNo);

    const thName = document.createElement('th');
    thName.scope = 'row';
    thName.textContent = student.nama;

    const genderSub = document.createElement('span');
    genderSub.className = 'student-sub';
    const jkLabel =
      student.jenisKelamin === 'L'
        ? 'Laki-laki'
        : student.jenisKelamin === 'P'
          ? 'Perempuan'
          : student.jenisKelamin;
    genderSub.textContent = `${jkLabel} • ${student.tempatLahir}, ${student.tanggalLahir}`;
    thName.appendChild(genderSub);
    tr.appendChild(thName);

    const tdKelas = document.createElement('td');
    const kelasClass = student.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas';
    tdKelas.appendChild(createBadge(student.kelas, kelasClass));
    tr.appendChild(tdKelas);

    const tdIds = document.createElement('td');
    const nisnSpan = document.createElement('div');
    nisnSpan.className = 'mono-text';
    nisnSpan.textContent = student.nisn;
    const nipdSpan = document.createElement('span');
    nipdSpan.className = 'student-sub mono-text';
    nipdSpan.textContent = `NIPD: ${student.nipd}`;
    tdIds.append(nisnSpan, nipdSpan);
    tr.appendChild(tdIds);

    const tdIbu = document.createElement('td');
    tdIbu.textContent = student.namaIbu;
    tr.appendChild(tdIbu);

    const tdPhone = document.createElement('td');
    const stack = document.createElement('div');
    stack.className = 'phone-cell-stack';

    if (hasPhone) {
      const row = document.createElement('div');
      row.className = 'phone-number-display';
      const numText = document.createElement('span');
      numText.textContent = formatPhoneDisplay(student.noHp);
      row.appendChild(numText);

      if (student.provider === 'Simpati') {
        row.appendChild(createBadge('Simpati', 'badge-simpati'));
      } else if (student.provider === 'by.U') {
        row.appendChild(createBadge('by.U', 'badge-byu'));
      }
      stack.appendChild(row);

      if (student.catatan) {
        const noteEl = document.createElement('span');
        noteEl.className = 'phone-note';
        noteEl.textContent = student.catatan;
        stack.appendChild(noteEl);
      }
    } else {
      stack.appendChild(createBadge('Belum diisi', 'badge-empty'));
    }

    tdPhone.appendChild(stack);
    tr.appendChild(tdPhone);

    const tdAction = document.createElement('td');
    const actionBtn = document.createElement('button');
    actionBtn.type = 'button';
    actionBtn.className = hasPhone ? 'btn btn-row-edit' : 'btn btn-row-input';
    actionBtn.textContent = hasPhone ? 'Ubah No. HP' : 'Input No. HP';
    actionBtn.addEventListener('click', () => openPhoneDialog(student));
    tdAction.appendChild(actionBtn);
    tr.appendChild(tdAction);

    frag.appendChild(tr);
  }

  tbody.appendChild(frag);
}

function renderAll() {
  renderStats();
  renderTable();
  updateParentKelasCounts();
  const selectedKelas = getSelectedParentKelas();
  if (selectedKelas) {
    populateParentStudentSelect(selectedKelas, pfStudentSelect.value);
  }
}

/* ==========================================================================
   Modal Flows (Rekap Guru)
   ========================================================================== */
function openPhoneDialog(student) {
  phoneForm.reset();
  formServerErrorEl.hidden = true;
  formServerErrorEl.textContent = '';
  prefixTipEl.hidden = true;
  prefixTipEl.textContent = '';
  modalPickedProviderManually = Boolean(student.provider);

  modalStudentName.textContent = student.nama;
  modalStudentKelas.textContent = student.kelas;
  modalStudentKelas.className = `badge ${student.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas'}`;
  modalStudentNisn.textContent = student.nisn;
  modalStudentNipd.textContent = student.nipd;
  modalStudentIbu.textContent = student.namaIbu;

  inputNisn.value = student.nisn;
  inputPhone.value = student.noHp || '';
  inputNote.value = student.catatan || '';

  if (student.provider === 'Simpati') {
    radioSimpati.checked = true;
  } else if (student.provider === 'by.U') {
    radioByu.checked = true;
  }

  if (student.noHp) {
    applyPrefixHint({
      phoneValue: student.noHp,
      tipEl: prefixTipEl,
      simpatiRadio: radioSimpati,
      byuRadio: radioByu,
      manualFlag: modalPickedProviderManually,
    });
  }

  savePhoneBtn.disabled = false;
  savePhoneBtn.textContent = student.noHp ? 'Simpan Perubahan' : 'Simpan No. HP';

  phoneDialog.showModal();
  inputPhone.focus();
}

function openSettingsDialog() {
  settingsForm.reset();
  inputGasUrl.value = activeGasUrl;
  settingsDialog.showModal();
  inputGasUrl.focus();
}

/* ==========================================================================
   Export CSV (UTF-8 BOM + Leading-Zero Safe)
   ========================================================================== */
function exportCsv() {
  const headers = [
    'No',
    'Nama',
    'NISN',
    'NIPD / NIS',
    'Jenis Kelamin',
    'Kelas / Rombel',
    'Tempat Lahir',
    'Tanggal Lahir',
    'Nama Ibu',
    'No HP',
    'Provider',
    'Catatan',
    'Terakhir Diperbarui',
  ];

  const escapeCsv = (val, forceText = false) => {
    const str = String(val ?? '');
    if (forceText && str) {
      return `="${str.replace(/"/g, '""')}"`;
    }
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.join(',')];
  for (const s of students) {
    lines.push(
      [
        escapeCsv(s.no),
        escapeCsv(s.nama),
        escapeCsv(s.nisn, true),
        escapeCsv(s.nipd, true),
        escapeCsv(s.jenisKelamin),
        escapeCsv(s.kelas),
        escapeCsv(s.tempatLahir),
        escapeCsv(s.tanggalLahir),
        escapeCsv(s.namaIbu),
        escapeCsv(s.noHp, true),
        escapeCsv(s.provider),
        escapeCsv(s.catatan),
        escapeCsv(s.updatedAt),
      ].join(',')
    );
  }

  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `rekap-no-hp-siswa-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  showToast('File CSV berhasil diunduh.', 'success');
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
   Shared Form Validation Helper
   ========================================================================== */
function validateFormAndFocusFirst(formEl) {
  if (formEl.checkValidity()) return true;
  const firstInvalid = formEl.querySelector(':invalid');
  formEl.querySelectorAll('input, select, textarea').forEach((el) => {
    if (!el.validity.valid) {
      el.dispatchEvent(new Event('invalid', { cancelable: true }));
      if (!supportsUserInvalid) el.classList.add('user-invalid-fallback');
    }
  });
  if (firstInvalid) firstInvalid.focus();
  return false;
}

/* ==========================================================================
   Event Listeners & Boot
   ========================================================================== */
function bindEvents() {
  // View Switcher
  tabFormBtn.addEventListener('click', () => setActiveView('form'));
  tabRekapBtn.addEventListener('click', () => setActiveView('rekap'));

  // Parent Form Events
  const onKelasChange = () => {
    populateParentStudentSelect(getSelectedParentKelas());
    syncAria(pfKelas6A);
    syncAria(pfKelas6B);
  };
  pfKelas6A.addEventListener('change', onKelasChange);
  pfKelas6B.addEventListener('change', onKelasChange);
  pfStudentSelect.addEventListener('change', handleParentStudentSelected);

  pfPhone.addEventListener('input', () => {
    pfPhone.setCustomValidity('');
    applyPrefixHint({
      phoneValue: pfPhone.value,
      tipEl: pfPrefixTip,
      simpatiRadio: pfProviderSimpati,
      byuRadio: pfProviderByu,
      manualFlag: pfPickedProviderManually,
    });
  });

  pfPhone.addEventListener('blur', () => {
    const normalized = normalizePhoneInput(pfPhone.value);
    if (normalized) {
      pfPhone.value = normalized;
      applyPrefixHint({
        phoneValue: normalized,
        tipEl: pfPrefixTip,
        simpatiRadio: pfProviderSimpati,
        byuRadio: pfProviderByu,
        manualFlag: pfPickedProviderManually,
      });
    }
  });

  pfProviderSimpati.addEventListener('change', () => {
    pfPickedProviderManually = true;
  });
  pfProviderByu.addEventListener('change', () => {
    pfPickedProviderManually = true;
  });

  pfResetBtn.addEventListener('click', () => {
    resetParentFormFull();
    pfKelas6A.focus();
  });

  pfInputAnotherBtn.addEventListener('click', () => {
    resetParentFormFull();
    pfKelas6A.focus();
  });

  parentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    pfServerError.hidden = true;
    pfServerError.textContent = '';

    pfPhone.value = normalizePhoneInput(pfPhone.value);

    if (!validateFormAndFocusFirst(parentForm)) return;

    const formData = new FormData(parentForm);
    const payload = {
      nisn: String(formData.get('nisn') || '').trim(),
      noHp: String(formData.get('noHp') || '').trim(),
      provider: String(formData.get('provider') || '').trim(),
      catatan: String(formData.get('catatan') || '').trim(),
    };

    const student = students.find((s) => s.nisn === payload.nisn);

    pfSubmitBtn.disabled = true;
    const originalLabel = pfSubmitBtn.textContent;
    pfSubmitBtn.textContent = 'Mengirim data...';

    try {
      await submitPhoneUpdate(payload);

      receiptName.textContent = student ? student.nama : '-';
      receiptKelas.textContent = student ? student.kelas : '-';
      receiptPhone.textContent = formatPhoneDisplay(payload.noHp);
      receiptProvider.textContent = payload.provider;

      parentForm.hidden = true;
      pfSuccessCard.hidden = false;
      pfSuccessCard.focus();
      showToast('Data No. HP berhasil dikirim!', 'success');
    } catch (err) {
      pfServerError.textContent = err.message || 'Gagal mengirim data. Silakan coba lagi.';
      pfServerError.hidden = false;
    } finally {
      pfSubmitBtn.disabled = false;
      pfSubmitBtn.textContent = originalLabel;
    }
  });

  // Rekap Guru Filter Events
  filterForm.addEventListener('submit', (e) => e.preventDefault());
  searchInput.addEventListener('input', renderTable);
  filterKelas.addEventListener('change', renderTable);
  filterStatus.addEventListener('change', renderTable);
  filterProvider.addEventListener('change', renderTable);

  resetFilterBtn.addEventListener('click', () => {
    filterForm.reset();
    renderTable();
    searchInput.focus();
  });

  refreshBtn.addEventListener('click', () => fetchStudents({ showToastOnSuccess: true }));
  exportBtn.addEventListener('click', exportCsv);
  connectionBtn.addEventListener('click', openSettingsDialog);

  closePhoneDialogBtn.addEventListener('click', () => closeTopLayer(phoneDialog));
  cancelPhoneBtn.addEventListener('click', () => closeTopLayer(phoneDialog));
  closeSettingsDialogBtn.addEventListener('click', () => closeTopLayer(settingsDialog));

  // Modal Phone Input Events
  inputPhone.addEventListener('input', () => {
    inputPhone.setCustomValidity('');
    applyPrefixHint({
      phoneValue: inputPhone.value,
      tipEl: prefixTipEl,
      simpatiRadio: radioSimpati,
      byuRadio: radioByu,
      manualFlag: modalPickedProviderManually,
    });
  });

  inputPhone.addEventListener('blur', () => {
    const normalized = normalizePhoneInput(inputPhone.value);
    if (normalized) {
      inputPhone.value = normalized;
      applyPrefixHint({
        phoneValue: normalized,
        tipEl: prefixTipEl,
        simpatiRadio: radioSimpati,
        byuRadio: radioByu,
        manualFlag: modalPickedProviderManually,
      });
    }
  });

  radioSimpati.addEventListener('change', () => {
    modalPickedProviderManually = true;
  });
  radioByu.addEventListener('change', () => {
    modalPickedProviderManually = true;
  });

  phoneForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    formServerErrorEl.hidden = true;
    formServerErrorEl.textContent = '';

    inputPhone.value = normalizePhoneInput(inputPhone.value);

    if (!validateFormAndFocusFirst(phoneForm)) return;

    const formData = new FormData(phoneForm);
    const payload = {
      nisn: String(formData.get('nisn') || '').trim(),
      noHp: String(formData.get('noHp') || '').trim(),
      provider: String(formData.get('provider') || '').trim(),
      catatan: String(formData.get('catatan') || '').trim(),
    };

    savePhoneBtn.disabled = true;
    const originalLabel = savePhoneBtn.textContent;
    savePhoneBtn.textContent = 'Menyimpan...';

    try {
      await submitPhoneUpdate(payload);
      await closeTopLayer(phoneDialog);
      showToast(
        activeGasUrl
          ? `No. HP (${payload.provider}) berhasil disimpan ke Google Sheet.`
          : `No. HP (${payload.provider}) tersimpan di Mode Demo Lokal.`,
        'success'
      );
    } catch (err) {
      formServerErrorEl.textContent = err.message || 'Gagal menyimpan data. Silakan coba lagi.';
      formServerErrorEl.hidden = false;
    } finally {
      savePhoneBtn.disabled = false;
      savePhoneBtn.textContent = originalLabel;
    }
  });

  // Settings Modal Events
  settingsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!settingsForm.checkValidity()) {
      inputGasUrl.focus();
      return;
    }
    const url = inputGasUrl.value.trim();
    if (url) {
      localStorage.setItem(STORAGE_GAS_URL_KEY, url);
    } else {
      localStorage.removeItem(STORAGE_GAS_URL_KEY);
    }
    activeGasUrl = resolveGasUrl();
    updateConnectionBadge();
    await closeTopLayer(settingsDialog);
    await fetchStudents({ showToastOnSuccess: true });
  });

  clearGasBtn.addEventListener('click', async () => {
    localStorage.removeItem(STORAGE_GAS_URL_KEY);
    activeGasUrl = (APP_CONFIG.GAS_WEB_APP_URL || '').trim();
    updateConnectionBadge();
    await closeTopLayer(settingsDialog);
    await fetchStudents({ showToastOnSuccess: true });
  });
}

function init() {
  if (APP_CONFIG.APP_TITLE) appTitleEl.textContent = APP_CONFIG.APP_TITLE;
  if (APP_CONFIG.APP_SUBTITLE) appSubtitleEl.textContent = APP_CONFIG.APP_SUBTITLE;

  activeGasUrl = resolveGasUrl();
  updateConnectionBadge();

  setupDialogEnhancements(phoneDialog);
  setupDialogEnhancements(settingsDialog);
  initAriaValidationSync();
  bindEvents();

  // Default buka Form Orang Tua, kecuali URL berakhiran #rekap
  setActiveView(window.location.hash === '#rekap' ? 'rekap' : 'form');

  fetchStudents();
}

init();
