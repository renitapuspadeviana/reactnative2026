<img width="591" height="1280" alt="beranda" src="https://github.com/user-attachments/assets/df607cb8-48de-43fb-b194-661d6a2e13fc" />
<img width="591" height="1280" alt="laporan" src="https://github.com/user-attachments/assets/76d006fa-1920-4ead-9215-d7e8639c58ab" />
<img width="591" height="1280" alt="popup" src="https://github.com/user-attachments/assets/d9f7a390-65e0-494e-a68f-7e734020351c" />
<img width="591" height="1280" alt="form_edit" src="https://github.com/user-attachments/assets/b0ab36ff-75da-4f05-a3d6-af66a7bf8701" />
<img width="591" height="1280" alt="form_tambah" src="https://github.com/user-attachments/assets/fea3f5c2-6824-4d43-a2c6-1955ea22511c" />
<img width="591" height="1280" alt="info_login" src="https://github.com/user-attachments/assets/5e70a8e6-7d67-499a-90e8-37aa102a2909" />
# Peta Masalah Desa

Aplikasi mobile untuk mencatat, memantau, dan mengevaluasi masalah desa hasil survei KKN, berbasis peta.

Pengembang: Renita Puspa Deviana (NIM 24/536201/SV/24408)

---

## 1. Nama Produk

**Peta Masalah Desa** (Sistem Monitoring dan Evaluasi KKN)

## 2. Deskripsi Produk

Survei kebutuhan desa adalah langkah awal KKN, tetapi hasilnya sering berhenti sebagai laporan arsip. Koordinasi antar unit lewat grup percakapan membuat data sulit dilacak, dan angkatan berikutnya tidak tahu masalah mana yang sudah tuntas atau masih tersisa.

Peta Masalah Desa menjawab hal itu dengan mengubah hasil survei menjadi peta yang hidup. Mahasiswa mencatat masalah di lokasi kejadian, lalu memantau penanganannya sampai selesai.

**Fitur utama**

- **Login dan pendaftaran dengan kode unit.** Setiap pengguna terhubung ke unit KKN-nya.
- **Tambah laporan** dengan nama, deskripsi, kategori, tingkat keseriusan, status penanganan, koordinat (dari GPS atau diisi manual), dan foto (kamera atau galeri).
- **Peta** dengan marker berwarna sesuai tingkat keseriusan. Ketuk marker untuk melihat detail dan foto.
- **Data laporan** dengan pencarian serta filter tingkat dan status, plus tombol lihat di peta, edit, dan hapus.
- **Edit laporan** dengan riwayat perubahan status yang tidak menimpa data lama.
- **Beranda** berisi persentase penanganan, ringkasan angka, dan daftar masalah yang perlu perhatian.
- **Profil** berisi info akun, unit KKN, dan jumlah laporan.

**Aturan klasifikasi**

| Tingkat keseriusan | Arti |
|---|---|
| Merah | Parah dan mendesak, perlu ditangani lebih dulu |
| Kuning | Sedang, perlu ditinjau dan dijadwalkan |
| Hijau | Ringan, cukup dipantau |

| Status penanganan | Arti |
|---|---|
| Belum ditangani | Masalah baru ditemukan |
| Sedang ditangani | Program kerja sedang berjalan |
| Selesai | Masalah sudah teratasi |

Tingkat dan status dipisah, sehingga satu laporan bisa "merah tetapi sudah selesai". Data seperti ini berguna untuk evaluasi lintas angkatan.

Kategori masalah: Sanitasi, Sampah, Air bersih, Jalan/infrastruktur, Fasilitas umum, Kesehatan, Pendidikan, dan Lainnya.

## 3. Komponen Pembangun Produk

| Komponen | Fungsi |
|---|---|
| Expo dan React Native | Kerangka aplikasi mobile |
| Expo Router | Navigasi antar layar berbasis file |
| TypeScript | Bahasa pemrograman |
| Firebase Authentication | Login dan pendaftaran (email dan kata sandi) |
| Firebase Realtime Database | Penyimpanan data laporan, pengguna, unit, dan foto |
| react-native-maps | Tampilan peta dan marker |
| expo-location | Mengambil koordinat GPS |
| expo-image-picker | Mengambil foto dari kamera atau galeri |
| @react-native-async-storage/async-storage | Menyimpan sesi login di perangkat |
| @react-native-vector-icons/fontawesome6 | Ikon antarmuka |

**Berkas utama**

| Berkas | Fungsi |
|---|---|
| `_layout.tsx` | Pembungkus aplikasi dan penjaga login |
| `login.tsx`, `register.tsx` | Layar masuk dan daftar |
| `index.tsx` | Beranda |
| `forminputlocation.tsx` | Form tambah laporan |
| `gmap.tsx` | Peta dan kartu detail laporan |
| `lokasi.tsx` | Data laporan (daftar, filter, hapus) |
| `formeditlocation.tsx` | Form edit laporan dan riwayat status |
| `profile.tsx` | Profil pengguna |
| `AuthContext.tsx` | Menyimpan data pengguna yang sedang login |
| `firebase.ts` | Inisialisasi Firebase (satu kali untuk seluruh aplikasi) |
| `opsi.ts`, `tema.ts` | Daftar kategori, tingkat, status, serta warna dan ukuran tampilan |

## 4. Sumber Data

Data dikumpulkan sendiri (data primer) oleh mahasiswa KKN melalui survei lapangan, lalu diinput lewat aplikasi: koordinat dari GPS perangkat, foto kondisi di lokasi, serta kategori, tingkat, status, dan deskripsi masalah.

Seluruh data disimpan di Firebase Realtime Database. Peta dasar ditampilkan melalui `react-native-maps`.

**Struktur data**

| Node | Isi |
|---|---|
| `points/{id}` | `name`, `description`, `coordinates` ("lat,lng"), `accuration`, `kategori`, `tingkat`, `status`, `adaFoto`, `unitId`, `dibuatOleh`, `namaPembuat`, `tanggalDibuat`, `riwayat[]` |
| `fotos/{id}` | `data` (foto dalam format base64, dipisah agar peta tetap ringan) |
| `users/{uid}` | `nama`, `email`, `role`, `unitId` |
| `unit/{unitId}` | `nama`, `desa`, `tahunKKN` |
| `kodeUnit/{KODE}` | `unitId` tujuan |

## 5. Tangkapan Layar Komponen Penting

| Beranda | Tambah laporan | Peta dan detail |
|---|---|---|
| ![Beranda](docs/screenshots/beranda.jpeg) | ![Tambah laporan](docs/screenshots/form_tambah.jpeg) | ![Peta dan detail](docs/screenshots/popup.jpeg) |
| Progres dan masalah yang perlu perhatian | Kategori, tingkat, status, GPS, dan foto | Marker berwarna, foto, dan rincian laporan |

| Data laporan | Edit laporan | Profil |
|---|---|---|
| ![Data laporan](docs/screenshots/laporan.jpeg) | ![Edit laporan](docs/screenshots/form_edit.jpeg) | ![Profil](docs/screenshots/info_login.jpeg) |
| Pencarian dan filter | Ubah status dengan riwayat | Info akun dan unit KKN |

## 6. Cara Menjalankan

**Prasyarat**

- Node.js (versi LTS) dan Git
- Aplikasi **Expo Go** di HP (HP dan laptop pada jaringan Wi-Fi yang sama)
- Akun Google untuk Firebase

**Langkah**

1. Unduh proyek lalu pasang dependensi:

   ```bash
   git clone <URL-REPOSITORI-INI>
   cd <NAMA-FOLDER>
   npm install
   ```

2. Buat proyek di [Firebase Console](https://console.firebase.google.com/), lalu:
   - Tambahkan **Web App** untuk mendapatkan konfigurasi.
   - Aktifkan **Authentication** dengan metode Email/Password.
   - Buat **Realtime Database**.

3. Salin `.env.example` menjadi `.env` di folder paling luar (sejajar `package.json`), lalu isi nilainya dari konfigurasi Firebase:

   ```
   EXPO_PUBLIC_FIREBASE_API_KEY=
   EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
   EXPO_PUBLIC_FIREBASE_DATABASE_URL=
   EXPO_PUBLIC_FIREBASE_PROJECT_ID=
   EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
   EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
   EXPO_PUBLIC_FIREBASE_APP_ID=
   ```

4. Isi data awal di Realtime Database (tab Data) supaya pendaftaran bisa dilakukan:

   ```json
   {
     "unit": { "unit1": { "nama": "Unit 1", "desa": "Nama Desa", "tahunKKN": 2026 } },
     "kodeUnit": { "UNIT-ABC": "unit1" }
   }
   ```

5. Pasang aturan sementara di tab Rules, lalu tekan Publish:

   ```json
   { "rules": { ".read": "auth != null", ".write": "auth != null" } }
   ```

6. Jalankan aplikasi, lalu scan kode QR dengan Expo Go:

   ```bash
   npx expo start -c
   ```

7. Daftar akun memakai kode unit (contoh: `UNIT-ABC`), lalu masuk.

**Catatan**

- Berkas `.env` berisi konfigurasi pribadi dan **tidak boleh diunggah** ke GitHub. Pastikan `.env` tercantum di `.gitignore`.
- Aturan database di atas hanya membatasi akses ke pengguna yang sudah login. Siapa pun yang login dapat membaca dan mengubah data. Cocok untuk uji coba dan kelompok kecil, tetapi perlu dibatasi per unit dan peran sebelum dipakai lebih luas.
- Fitur foto menyimpan gambar sebagai teks (base64) di Realtime Database, sehingga cocok untuk satu foto berukuran kecil per laporan.
