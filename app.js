import { APP_CONFIG } from './config.js';
import { INITIAL_STUDENTS } from './data/students.js';

const STORAGE_DEMO_KEY = 'siswa_hp_demo_records_v1';
const STORAGE_GAS_URL_KEY = 'siswa_hp_gas_url_v1';

const SIMPATI_PREFIXES = ['0811', '0812', '0813', '0821', '0822', '0823', '0852', '0853'];
const BYU_PREFIXES = ['0851'];

let students = [];
let activeGasUrl = '';
let userPickedProviderManually = false;
let toastTimer;

// DOM References
const appTitleEl = document.getElementById('app-title');
const appSubtitleEl = document.getElementById('app-subtitle');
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
  try {
    if (!activeGasUrl) {
      students = loadDemoStudents();
      renderAll();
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
    if (showToastOnSuccess) showToast('Data berhasil disinkronkan dari Google Sheet.', 'success');
  } catch (err) {
    console.error(err);
    if (students.length === 0) {
      students = loadDemoStudents();
      renderAll();
    }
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

  // Kirim dengan text/plain agar tidak memicu CORS preflight (OPTIONS) yang ditolak GAS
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

function updatePrefixHint(phoneValue) {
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
    prefixTipEl.textContent = 'Terdeteksi awalan 0851 — umumnya kartu by.U (Telkomsel).';
    if (!userPickedProviderManually) {
      radioByu.checked = true;
      syncAria(radioByu);
      syncAria(radioSimpati);
    }
  } else if (SIMPATI_PREFIXES.includes(prefix)) {
    prefixTipEl.hidden = false;
    prefixTipEl.dataset.tone = 'simpati';
    prefixTipEl.textContent = `Terdeteksi awalan ${prefix} — kartu Telkomsel (Simpati).`;
    if (!userPickedProviderManually) {
      radioSimpati.checked = true;
      syncAria(radioSimpati);
      syncAria(radioByu);
    }
  } else {
    prefixTipEl.hidden = false;
    prefixTipEl.dataset.tone = 'warn';
    prefixTipEl.textContent = `Awalan ${prefix} biasanya bukan Telkomsel. Pastikan nomor yang diinput benar-benar kartu Simpati atau by.U.`;
  }
}

/* ==========================================================================
   Rendering (Safe DOM Construction, No innerHTML with User Data)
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

    // Col 1: No
    const tdNo = document.createElement('td');
    tdNo.textContent = student.no;
    tr.appendChild(tdNo);

    // Col 2: Nama Siswa (Row Header)
    const thName = document.createElement('th');
    thName.scope = 'row';
    thName.textContent = student.nama;

    const genderSub = document.createElement('span');
    genderSub.className = 'student-sub';
    const jkLabel = student.jenisKelamin === 'L' ? 'Laki-laki' : student.jenisKelamin === 'P' ? 'Perempuan' : student.jenisKelamin;
    genderSub.textContent = `${jkLabel} • ${student.tempatLahir}, ${student.tanggalLahir}`;
    thName.appendChild(genderSub);
    tr.appendChild(thName);

    // Col 3: Kelas
    const tdKelas = document.createElement('td');
    const kelasClass = student.kelas === 'Kelas 6 B' ? 'badge-kelas-b' : 'badge-kelas';
    tdKelas.appendChild(createBadge(student.kelas, kelasClass));
    tr.appendChild(tdKelas);

    // Col 4: NISN / NIPD
    const tdIds = document.createElement('td');
    const nisnSpan = document.createElement('div');
    nisnSpan.className = 'mono-text';
    nisnSpan.textContent = student.nisn;
    const nipdSpan = document.createElement('span');
    nipdSpan.className = 'student-sub mono-text';
    nipdSpan.textContent = `NIPD: ${student.nipd}`;
    tdIds.append(nisnSpan, nipdSpan);
    tr.appendChild(tdIds);

    // Col 5: Nama Ibu
    const tdIbu = document.createElement('td');
    tdIbu.textContent = student.namaIbu;
    tr.appendChild(tdIbu);

    // Col 6: No HP + Provider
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

    // Col 7: Action Button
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
}

/* ==========================================================================
   Modal Flows
   ========================================================================== */
function openPhoneDialog(student) {
  phoneForm.reset();
  formServerErrorEl.hidden = true;
  formServerErrorEl.textContent = '';
  prefixTipEl.hidden = true;
  prefixTipEl.textContent = '';
  userPickedProviderManually = Boolean(student.provider);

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
    updatePrefixHint(student.noHp);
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
   Event Listeners & Boot
   ========================================================================== */
function bindEvents() {
  // Prevent filter form reload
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

  // Phone input smart cleanup + prefix detection
  inputPhone.addEventListener('input', () => {
    inputPhone.setCustomValidity('');
    updatePrefixHint(inputPhone.value);
  });

  inputPhone.addEventListener('blur', () => {
    const normalized = normalizePhoneInput(inputPhone.value);
    if (normalized) {
      inputPhone.value = normalized;
      updatePrefixHint(normalized);
    }
  });

  radioSimpati.addEventListener('change', () => {
    userPickedProviderManually = true;
  });
  radioByu.addEventListener('change', () => {
    userPickedProviderManually = true;
  });

  // Phone form submit
  phoneForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    formServerErrorEl.hidden = true;
    formServerErrorEl.textContent = '';

    inputPhone.value = normalizePhoneInput(inputPhone.value);

    if (!phoneForm.checkValidity()) {
      const firstInvalid = phoneForm.querySelector(':invalid');
      phoneForm.querySelectorAll('input, select, textarea').forEach((el) => {
        if (!el.validity.valid) {
          el.dispatchEvent(new Event('invalid', { cancelable: true }));
          if (!supportsUserInvalid) el.classList.add('user-invalid-fallback');
        }
      });
      if (firstInvalid) firstInvalid.focus();
      return;
    }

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

  // Settings form submit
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

  fetchStudents();
}

init();
