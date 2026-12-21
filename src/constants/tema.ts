// Satu tempat untuk warna, jarak, dan bentuk yang dipakai semua layar.
// Ubah di sini, maka tampilan seluruh aplikasi ikut berubah.

export const WARNA = {
  utama: '#0F5C4D',        // hijau tua: tombol utama, tab aktif, judul
  utamaGelap: '#0F3D34',   // hijau sangat tua: header, teks judul
  utamaMuda: '#E3F1EC',    // hijau pucat: latar tombol kecil, chip
  latar: '#F5F7F6',        // latar layar
  kartu: '#FFFFFF',        // latar kartu dan panel
  garis: '#DDE5E1',        // garis pemisah dan border
  teks: '#1F2D29',         // teks utama
  teksSedang: '#4F625C',   // teks pendukung
  teksRedup: '#7A8884',    // teks keterangan kecil
  bahaya: '#B3261E',       // pesan error, tombol hapus
} as const;

export const JARAK = { xs: 4, s: 8, m: 12, l: 16, xl: 24 } as const;

export const RADIUS = { s: 8, m: 12, l: 16, bulat: 999 } as const;

export const BAYANGAN = {
  shadowColor: '#000000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.12,
  shadowRadius: 6,
  elevation: 4,
} as const;