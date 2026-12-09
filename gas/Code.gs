/**
 * Google Apps Script Backend — Input No. HP Siswa (Simpati / by.U)
 * Database: Google Sheets
 *
 * Cara Setup:
 * 1. Buka Google Sheets baru, lalu klik Ekstensi (Extensions) > Apps Script.
 * 2. Hapus kode default dan tempel seluruh isi file ini ke Code.gs.
 * 3. Simpan (Ctrl+S), pilih fungsi "setupSheet" di toolbar atas, lalu klik Jalankan (Run).
 *    (Ini otomatis membuat sheet "Data_Siswa" beserta 30 data awal siswa dan format teks agar angka 0 di depan tidak hilang).
 * 4. Klik Terapkan (Deploy) > Deployment baru (New deployment) > Jenis: Aplikasi web (Web app).
 *    - Jalankan sebagai (Execute as): Saya (Me)
 *    - Yang memiliki akses (Who has access): Siapa saja (Anyone)
 * 5. Salin URL Aplikasi Web dan tempel ke file config.js di proyek Vercel Anda.
 */

const SHEET_NAME = 'Data_Siswa';
const TIMEZONE = 'Asia/Jakarta';

const HEADERS = [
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

const INITIAL_STUDENTS = [
  ['1', 'AFKAR YUANDRA', '3148860228', '21803', 'L', 'Kelas 6 A', 'SIAK', '2014-10-25', 'YUSELFI DESMANINGSIH'],
  ['2', 'ALIF CANIAGO', '3143279641', '21805', 'L', 'Kelas 6 A', 'BUNGA PASANG', '2014-05-14', 'JUSNAINI'],
  ['3', 'AMEERA AZKA', '3149019606', '21823', 'P', 'Kelas 6 A', 'BUNGA PASANG', '2014-11-13', 'FIKA DANI PUTRI'],
  ['4', 'ARTAN PUTRA BAKTI', '3150466240', '21806', 'L', 'Kelas 6 A', 'PAINAN', '2015-01-07', 'NOFRIANTI'],
  ['7', 'AZIRA PURNAMA KHANZA', '3148559575', '21807', 'P', 'Kelas 6 A', 'PAINAN', '2014-11-18', 'CHICY PURNAMA SARI'],
  ['8', 'BAGAS', '3140653442', '21808', 'L', 'Kelas 6 A', 'SAGO', '2014-11-25', 'SANDRI NOFRIYANI'],
  ['9', 'BELVA UFAIRA CALISTA', '3141880306', '21809', 'P', 'Kelas 6 A', 'BATAM', '2014-11-15', 'YULI ANGGRAINI'],
  ['10', 'BILQIS HUMAIRAH', '3145558358', '21810', 'P', 'Kelas 6 A', 'PAINAN', '2014-11-03', 'NEL SUMARNI'],
  ['11', 'BRILIAN HABIB SEPTRIZAL', '3149934878', '21811', 'L', 'Kelas 6 A', 'BUNGA PASANG', '2014-09-25', 'NORMA DEWI'],
  ['12', 'CELLISTA TRI JOVITA DARLA', '3157077523', '21812', 'P', 'Kelas 6 A', 'PAINAN', '2015-01-27', 'NAFROZA'],
  ['14', 'DEVANO RASYA RICHARDO', '3150788371', '21814', 'L', 'Kelas 6 A', 'SAGO', '2015-05-18', 'NORA PUSPITA SARI'],
  ['16', 'FANI NURHANIFA', '0151050475', '21815', 'P', 'Kelas 6 A', 'AIR HAJI', '2015-10-04', 'YENI SUSANTI'],
  ['20', 'FIQA FEBRIANI', '3158845433', '21817', 'P', 'Kelas 6 A', 'PAINAN', '2015-02-15', 'MERI BASIR'],
  ['21', 'MAHIRA HASNA ANDINI', '3147777926', '21818', 'P', 'Kelas 6 A', 'PAINAN', '2014-09-15', 'ELSANDRA'],
  ['24', 'Muhammad Ghani Zafiro', '3157990072', '251008', 'L', 'Kelas 6 A', 'Padang', '2015-04-12', 'Silvia Febriani'],
  ['27', 'SALSABILA NADIFA', '3148977757', '21820', 'P', 'Kelas 6 A', 'BUNGA PASANG', '2014-01-24', 'FIRDA FARDILA'],
  ['5', 'ASKA WIDI PRATAMA', '3159650963', '21824', 'L', 'Kelas 6 B', 'BUNGA PASANG', '2015-04-14', 'WIWI SYAFRI YENTI'],
  ['6', 'AZHIFA TALIA', '3153682017', '261015', 'P', 'Kelas 6 B', 'Perawang', '2015-06-13', 'RENI PUTRI'],
  ['13', 'DAFAN MULYA PUTRA', '3156979993', '23919', 'L', 'Kelas 6 B', 'Bunga Pasang', '2015-07-11', 'FITRIANI'],
  ['15', 'Faiza Aqilla Azzahra', '3140914142', '23913', 'P', 'Kelas 6 B', 'Painan', '2014-12-31', 'Tristin Emilda'],
  ['17', 'FARIEDZ TAUFIQURRAHMAN', '3158799209', '21825', 'L', 'Kelas 6 B', 'BUNGA PASANG', '2015-01-17', 'LILI SYOFIA'],
  ['18', 'FATHAN HARIDH MAULANA', '3149328979', '22883', 'L', 'Kelas 6 B', 'PESISIR SELATAN', '2014-10-23', 'DEVI MAULANA ANDRIANI'],
  ['19', 'FHAREZ ADRIANOFELA', '0144301523', '21827', 'L', 'Kelas 6 B', 'PAINAN', '2014-11-13', 'MELA NILAM SARI'],
  ['22', 'MUHAMAD ZAFRAN', '3157872223', '21831', 'L', 'Kelas 6 B', 'PAINAN', '2015-08-22', 'SUSRI CENDRAWATI'],
  ['23', 'MUHAMMAD ALFARIZI', '3159162504', '21832', 'L', 'Kelas 6 B', 'PAINAN', '2015-06-01', 'RUSITA YENTI'],
  ['25', 'NATHAN HARIDH MAULANA', '3147225084', '22882', 'L', 'Kelas 6 B', 'PESISIR SELATAN', '2014-10-23', 'DEVI MAULANA ANDRIANI'],
  ['26', 'RAHIMA TALITA SHALIHA', '0133712423', '21833', 'P', 'Kelas 6 B', 'BUNGA PASANG', '2013-08-31', 'NURHAYANI'],
  ['28', 'SUBAHAN KIZUHIKO SUTHA', '3150059795', '21835', 'L', 'Kelas 6 B', 'PAINAN', '2015-04-11', 'RANI JASRITA'],
  ['29', 'SYAKILA AZIZAH', '3144187899', '21836', 'P', 'Kelas 6 B', 'BUNGA PASANG', '2014-12-22', 'ROSSY NOFITA SARI'],
  ['30', 'ZAKYLA TRI WULANDARI', '3140103832', '21837', 'P', 'Kelas 6 B', 'INDERAPURA', '2014-12-18', 'VITRI YANTI'],
];

/**
 * Jalankan fungsi ini SEKALI dari editor Apps Script untuk membuat & mengisi sheet awal.
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  // Jangan timpa jika data sudah terisi lebih dari 1 baris
  if (sheet.getLastRow() > 1) {
    Logger.log('Sheet "' + SHEET_NAME + '" sudah memiliki data (' + (sheet.getLastRow() - 1) + ' baris). Setup dilewati agar data tidak tertimpa.');
    return;
  }

  sheet.clear();

  // Set format teks (@) pada kolom NISN (3), NIPD (4), Tanggal Lahir (8), dan No HP (10)
  // agar angka 0 di depan tidak terpotong oleh Google Sheets.
  const totalRows = INITIAL_STUDENTS.length + 1;
  sheet.getRange(1, 3, totalRows, 1).setNumberFormat('@');
  sheet.getRange(1, 4, totalRows, 1).setNumberFormat('@');
  sheet.getRange(1, 8, totalRows, 1).setNumberFormat('@');
  sheet.getRange(1, 10, totalRows, 1).setNumberFormat('@');

  // Tulis header
  const headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
  headerRange.setValues([HEADERS]);
  headerRange
    .setFontWeight('bold')
    .setBackground('#0f172a')
    .setFontColor('#ffffff')
    .setHorizontalAlignment('center');

  // Tulis data awal siswa
  const rows = INITIAL_STUDENTS.map(function (student) {
    return student.concat(['', '', '', '']);
  });

  sheet.getRange(2, 1, rows.length, HEADERS.length).setValues(rows);
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, HEADERS.length);

  Logger.log('Setup selesai: ' + rows.length + ' data siswa berhasil dimasukkan ke "' + SHEET_NAME + '".');
}

/**
 * Mengambil seluruh data siswa dalam format JSON.
 */
function doGet(e) {
  try {
    const sheet = getOrInitSheet_();
    const values = sheet.getDataRange().getDisplayValues();

    if (values.length <= 1) {
      return jsonResponse_({ status: 'ok', data: [] });
    }

    const students = [];
    for (let i = 1; i < values.length; i++) {
      const row = values[i];
      if (!row[1] && !row[2]) continue;

      students.push({
        no: row[0] || '',
        nama: row[1] || '',
        nisn: row[2] || '',
        nipd: row[3] || '',
        jenisKelamin: row[4] || '',
        kelas: row[5] || '',
        tempatLahir: row[6] || '',
        tanggalLahir: row[7] || '',
        namaIbu: row[8] || '',
        noHp: row[9] || '',
        provider: row[10] || '',
        catatan: row[11] || '',
        updatedAt: row[12] || '',
      });
    }

    return jsonResponse_({
      status: 'ok',
      total: students.length,
      data: students,
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: 'Gagal membaca data: ' + err.message,
    });
  }
}

/**
 * Menyimpan atau memperbarui No. HP dan Provider (Simpati / by.U) siswa.
 * Menggunakan Content-Type text/plain dari frontend agar bebas hambatan CORS preflight.
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ status: 'error', message: 'Payload kosong.' });
    }

    const payload = JSON.parse(e.postData.contents);
    const nisn = String(payload.nisn || '').trim();
    const rawPhone = String(payload.noHp || '').replace(/[\s\-().]/g, '');
    const provider = String(payload.provider || '').trim();
    const catatan = String(payload.catatan || '').trim().slice(0, 120);

    // Normalisasi +62 atau 62 menjadi 08...
    let normalizedPhone = rawPhone;
    if (normalizedPhone.indexOf('+62') === 0) {
      normalizedPhone = '0' + normalizedPhone.slice(3);
    } else if (normalizedPhone.indexOf('62') === 0) {
      normalizedPhone = '0' + normalizedPhone.slice(2);
    }

    if (!nisn) {
      return jsonResponse_({ status: 'error', message: 'NISN siswa wajib diisi.' });
    }

    if (!/^08\d{8,12}$/.test(normalizedPhone)) {
      return jsonResponse_({
        status: 'error',
        message: 'Format No. HP tidak valid. Gunakan 10-14 digit angka yang diawali 08.',
      });
    }

    if (provider !== 'Simpati' && provider !== 'by.U') {
      return jsonResponse_({
        status: 'error',
        message: 'Provider wajib dipilih: Simpati atau by.U.',
      });
    }

    const sheet = getOrInitSheet_();
    const values = sheet.getDataRange().getDisplayValues();
    let targetRowIndex = -1;

    for (let i = 1; i < values.length; i++) {
      if (String(values[i][2]).trim() === nisn) {
        targetRowIndex = i + 1; // 1-based row index
        break;
      }
    }

    if (targetRowIndex === -1) {
      return jsonResponse_({
        status: 'error',
        message: 'Siswa dengan NISN ' + nisn + ' tidak ditemukan di Google Sheet.',
      });
    }

    const timestamp = Utilities.formatDate(new Date(), TIMEZONE, 'yyyy-MM-dd HH:mm:ss') + ' WIB';

    // Pastikan kolom No HP diformat sebagai teks agar angka 0 di depan tetap utuh
    sheet.getRange(targetRowIndex, 10).setNumberFormat('@').setValue(normalizedPhone);
    sheet.getRange(targetRowIndex, 11).setValue(provider);
    sheet.getRange(targetRowIndex, 12).setValue(catatan);
    sheet.getRange(targetRowIndex, 13).setValue(timestamp);

    return jsonResponse_({
      status: 'ok',
      message: 'No. HP berhasil disimpan.',
      data: {
        nisn: nisn,
        noHp: normalizedPhone,
        provider: provider,
        catatan: catatan,
        updatedAt: timestamp,
      },
    });
  } catch (err) {
    return jsonResponse_({
      status: 'error',
      message: 'Terjadi kesalahan server: ' + err.message,
    });
  } finally {
    lock.releaseLock();
  }
}

function getOrInitSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    setupSheet();
    sheet = ss.getSheetByName(SHEET_NAME);
  }
  return sheet;
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
