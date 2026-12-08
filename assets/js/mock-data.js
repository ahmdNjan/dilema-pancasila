
/* Backend palsu untuk MODE DEMO. Data baru disimpan di localStorage browser ini. */
import { store } from './storage.js';
import { LINK_RE, LIMITS } from './config.js';

const delay = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
const jamLalu = function (n) { return new Date(Date.now() - n * 3600000).toISOString(); };

function S(id, urutan, judul, konteks, pilihan, plan) {
  return {
    id: id, urutan: urutan, judul: judul, konteks: konteks, plan: plan,
    pilihan: pilihan.map(function (p, i) { return { kode: 'abcd'[i], teks: p[0], sila: p[1] }; })
  };
}

const BASE = [
  S('s1', 1, 'Hoaks di Grup Keluarga',
    'Pamanmu membagikan kabar yang kamu tahu hoaks, berisi tuduhan terhadap penganut agama tertentu, ke grup WhatsApp keluarga besar.',
    [['Japri paman, kirim sumber yang benar, tanpa mempermalukannya di depan grup.', 2],
     ['Ingatkan di grup bahwa menuduh keyakinan orang lain bukan nilai yang kita pegang.', 1],
     ['Usulkan aturan grup: cek dulu sebelum sebar, disepakati bersama.', 4],
     ['Klarifikasi di grup dengan tautan fakta supaya anggota keluarga yang berbeda keyakinan tidak tersinggung dan tetap satu.', 3]],
    [6, 3, 4, 2]),
  S('s2', 2, 'Kerja Kelompok yang Timpang',
    'Satu anggota kelompok kampusmu tidak pernah muncul, tapi namanya tetap tercantum di laporan. Dosen menilai satu kelompok dengan nilai sama.',
    [['Kerjakan bagiannya dulu agar kelompok selesai tepat waktu demi nama baik bersama.', 3],
     ['Ajak kelompok rapat, cari tahu alasannya, lalu bagi ulang tugas secara terbuka.', 4],
     ['Laporkan kontribusi sebenarnya ke dosen agar penilaian adil bagi yang bekerja.', 5],
     ['Hubungi dia secara pribadi dan tanya apakah ada masalah sebelum menyimpulkan apa pun.', 2]],
    [5, 4, 3, 6]),
  S('s3', 3, 'Ibadah di Gang Sempit',
    'Tetangga baru rutin beribadah bersama di rumahnya tiap akhir pekan. Beberapa warga mengeluh parkir menutup gang dan ingin melarangnya.',
    [['Datangi tetangga itu, berkenalan dulu, lalu cari solusi parkir bersama.', 3],
     ['Bela hak mereka beribadah di forum warga dan ingatkan bahwa kebebasan beragama dijamin.', 1],
     ['Usulkan musyawarah RT untuk mengatur parkir semua warga, bukan hanya mereka.', 4],
     ['Tawarkan halaman rumahmu untuk parkir agar bebannya tidak ditanggung satu pihak saja.', 5]],
    [4, 3, 7, 2]),
  S('s4', 4, 'Antrean yang Diserobot',
    'Di loket puskesmas, seorang bapak yang tampak sakit menyerobot antrean. Orang-orang di belakangmu mulai marah.',
    [['Persilakan bapak itu duluan karena kondisinya terlihat tidak sehat.', 2],
     ['Minta petugas menertibkan supaya aturan antrean berlaku sama untuk semua.', 5],
     ['Tenangkan yang marah dan ajak semua sepakat menyediakan jalur prioritas.', 4],
     ['Jaga suasana agar tidak pecah jadi pertengkaran antarwarga; yang penting semua tetap rukun.', 3]],
    [8, 4, 3, 3]),
  S('s5', 5, 'Dana Kas RT',
    'Kas RT tinggal sedikit. Ada dua usulan: memperbaiki jalan gang yang rusak (dipakai semua) atau membantu biaya berobat warga yang sakit parah.',
    [['Pilih bantu biaya berobat; nyawa dan martabat warga tidak bisa menunggu.', 2],
     ['Usulkan voting terbuka setelah semua warga diberi kesempatan bicara.', 4],
     ['Galang gotong royong tambahan agar kedua kebutuhan terpenuhi dan tidak ada yang dikorbankan.', 5],
     ['Buka rapat dengan doa dan ajak semua memutuskan dengan hati jernih, tanpa kepentingan pribadi.', 1]],
    [5, 4, 3, 4])
];

const BASE_KOMENTAR = [
  { id: 'k1', skenario_id: 's1', nama: 'Dina', waktu: jamLalu(30),
    alasan: 'Aku pilih japri. Orang tua lebih mudah menerima koreksi kalau tidak malu di depan banyak orang.' },
  { id: 'k2', skenario_id: 's2', nama: 'Bayu', waktu: jamLalu(26),
    alasan: 'Rapat terbuka paling adil. Kadang temanmu menghilang karena ada masalah yang tidak kita tahu.' },
  { id: 'k3', skenario_id: 's3', nama: 'Anonim', waktu: jamLalu(20),
    alasan: 'Parkir itu masalah semua warga, jadi aturannya juga harus untuk semua. Jangan satu keluarga saja yang disorot.' },
  { id: 'k4', skenario_id: 's4', nama: 'Sari', waktu: jamLalu(12),
    alasan: 'Aturan antrean memang penting, tapi orang yang jelas-jelas sakit perlu didahulukan. Kita bisa sepakat soal itu.' },
  { id: 'k5', skenario_id: 's5', nama: 'Anonim', waktu: jamLalu(5),
    alasan: 'Gotong royong sering lebih mungkin daripada yang kita kira. Coba tanya warga dulu sebelum memilih salah satu.' }
];

const emptyH = function () {
  return { total: 0, pilihan: { a: 0, b: 0, c: 0, d: 0 }, sila: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } };
};

function db() {
  return store.get('mock-db', null) || { votes: [], komentar: [], usulan: [] };
}

function hasilUntuk(id, d) {
  const sk = BASE.filter(function (s) { return s.id === id; })[0];
  const h = emptyH();
  if (!sk) return h;
  sk.pilihan.forEach(function (p, i) {
    h.pilihan[p.kode] += sk.plan[i];
    h.sila[p.sila] += sk.plan[i];
    h.total += sk.plan[i];
  });
  d.votes.forEach(function (v) {
    if (v.skenario_id !== id) return;
    h.pilihan[v.pilihan]++;
    h.sila[v.sila]++;
    h.total++;
  });
  return h;
}

export function mockLoad() {
  const d = db();
  const hasil = {};
  BASE.forEach(function (s) { hasil[s.id] = hasilUntuk(s.id, d); });
  const komentar = d.komentar.concat(BASE_KOMENTAR).sort(function (a, b) {
    return String(b.waktu).localeCompare(String(a.waktu));
  });
  return {
    skenario: BASE.map(function (s) {
      return { id: s.id, urutan: s.urutan, judul: s.judul, konteks: s.konteks, pilihan: s.pilihan };
    }),
    hasil: hasil,
    komentar: komentar,
    diperbarui: new Date().toISOString()
  };
}

export async function mockVote(skenarioId, pilihan, session) {
  await delay(350);
  const sk = BASE.filter(function (s) { return s.id === skenarioId; })[0];
  if (!sk) return { ok: false, error: 'skenario_tidak_ditemukan' };
  const p = sk.pilihan.filter(function (x) { return x.kode === pilihan; })[0];
  if (!p) return { ok: false, error: 'pilihan_tidak_valid' };
  const d = db();
  const sudah = d.votes.some(function (v) { return v.skenario_id === skenarioId && v.session === session; });
  if (sudah) return { ok: false, error: 'sudah_memilih', hasil: hasilUntuk(skenarioId, d) };
  d.votes.push({ skenario_id: skenarioId, pilihan: pilihan, sila: p.sila, session: session });
  store.set('mock-db', d);
  return { ok: true, sila: p.sila, hasil: hasilUntuk(skenarioId, d) };
}

function bersih(s, max) {
  return String(s == null ? '' : s).replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
}

export async function mockKomentar(payload) {
  await delay(350);
  if (!BASE.some(function (s) { return s.id === payload.skenario_id; })) {
    return { ok: false, error: 'skenario_tidak_ditemukan' };
  }
  const nama = bersih(payload.nama, LIMITS.nama) || 'Anonim';
  const alasan = bersih(payload.alasan, LIMITS.alasan);
  if (alasan.length < 3) return { ok: false, error: 'alasan_terlalu_pendek' };
  if (LINK_RE.test(alasan) || LINK_RE.test(nama)) return { ok: false, error: 'tautan_tidak_diizinkan' };
  const k = {
    id: 'm' + Date.now().toString(36),
    skenario_id: payload.skenario_id,
    nama: nama,
    alasan: alasan,
    waktu: new Date().toISOString()
  };
  const d = db();
  d.komentar.unshift(k);
  store.set('mock-db', d);
  return { ok: true, komentar: k };
}

export async function mockUsulan(payload) {
  await delay(350);
  const judul = bersih(payload.judul, LIMITS.judul);
  const konteks = bersih(payload.konteks, LIMITS.konteks);
  const pilihan = bersih(payload.pilihan_ringkas, LIMITS.pilihan);
  if (judul.length < 5) return { ok: false, error: 'judul_terlalu_pendek' };
  if (konteks.length < 10) return { ok: false, error: 'konteks_terlalu_pendek' };
  if (pilihan.length < 5) return { ok: false, error: 'pilihan_terlalu_pendek' };
  if (LINK_RE.test(judul + ' ' + konteks + ' ' + pilihan)) return { ok: false, error: 'tautan_tidak_diizinkan' };
  const d = db();
  d.usulan.push({ judul: judul, konteks: konteks, pilihan: pilihan, waktu: new Date().toISOString() });
  store.set('mock-db', d);
  return { ok: true };
}
