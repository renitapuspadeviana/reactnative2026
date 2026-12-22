# Peta Masalah Desa

**Aplikasi Monitoring dan Evaluasi Permasalahan Desa Berbasis Peta**

Peta Masalah Desa merupakan aplikasi mobile yang dikembangkan untuk membantu pencatatan dan pemantauan permasalahan yang ditemukan selama kegiatan survei KKN. Setiap laporan dilengkapi informasi lokasi, foto, kategori, tingkat keseriusan, serta status penanganan sehingga kondisi di lapangan dapat dipantau melalui satu aplikasi.

**Pengembang:** Renita Puspa Deviana  
**NIM:** 24/536201/SV/24408

---

## 1. Tentang Aplikasi

Dalam kegiatan KKN, survei lapangan menghasilkan berbagai temuan mengenai kondisi dan kebutuhan masyarakat desa. Namun, informasi tersebut terkadang hanya tersimpan dalam catatan atau laporan masing-masing kelompok. Akibatnya, data sulit ditelusuri kembali ketika diperlukan untuk menentukan prioritas penanganan maupun mengevaluasi perkembangan program kerja.

Aplikasi Peta Masalah Desa dikembangkan sebagai media pencatatan yang menghubungkan informasi permasalahan dengan lokasi ditemukannya masalah. Pengguna dapat menambahkan laporan secara langsung, melihat persebarannya pada peta, serta memperbarui status penanganannya.

### Fitur yang tersedia

- **Autentikasi pengguna** — Pendaftaran dan login menggunakan email, kata sandi, serta kode unit KKN.
- **Pencatatan laporan** — Menambahkan nama masalah, deskripsi, kategori, tingkat keseriusan, status, koordinat, dan foto.
- **Pengambilan koordinat** — Menggunakan GPS perangkat atau memasukkan koordinat secara manual.
- **Peta persebaran masalah** — Menampilkan lokasi laporan dalam bentuk marker dengan warna berdasarkan tingkat keseriusan.
- **Detail lokasi** — Menampilkan informasi laporan dan foto ketika marker dipilih.
- **Pengelolaan laporan** — Melakukan pencarian, penyaringan, melihat lokasi pada peta, mengedit, dan menghapus laporan.
- **Riwayat penanganan** — Mencatat perubahan status agar perkembangan penanganan dapat ditelusuri.
- **Beranda** — Menampilkan ringkasan jumlah laporan, persentase penanganan, dan masalah yang membutuhkan perhatian.
- **Profil pengguna** — Menampilkan informasi akun dan unit KKN.

### Klasifikasi laporan

Laporan dikelompokkan berdasarkan dua aspek, yaitu tingkat keseriusan dan status penanganan. Keduanya memiliki fungsi yang berbeda sehingga tidak saling menentukan.

**Tingkat keseriusan**

| Warna | Keterangan |
|---|---|
| 🔴 Merah | Permasalahan parah dan mendesak sehingga perlu diprioritaskan. |
| 🟡 Kuning | Permasalahan dengan tingkat sedang yang perlu ditinjau dan dijadwalkan penanganannya. |
| 🟢 Hijau | Permasalahan ringan yang masih dapat dipantau. |

**Status penanganan**

| Status | Keterangan |
|---|---|
| Belum ditangani | Permasalahan sudah dicatat, tetapi belum mendapatkan penanganan. |
| Sedang ditangani | Penanganan permasalahan sedang berlangsung. |
| Selesai | Permasalahan telah mendapatkan penyelesaian. |

Pemisahan kedua aspek tersebut memungkinkan kondisi laporan digambarkan dengan lebih tepat. Sebagai contoh, permasalahan dengan tingkat keseriusan merah tetap dapat memiliki status selesai apabila penanganannya sudah dilakukan.

Kategori laporan yang tersedia meliputi Sanitasi, Sampah, Air Bersih, Jalan/Infrastruktur, Fasilitas Umum, Kesehatan, Pendidikan, dan Lainnya.

---

## 2. Teknologi yang Digunakan

Aplikasi dibangun menggunakan React Native dengan Expo sehingga pengembangan antarmuka dan pengelolaan navigasi dapat dilakukan dalam satu proyek.

| Teknologi atau pustaka | Penggunaan |
|---|---|
| Expo dan React Native | Pengembangan aplikasi mobile dan antarmuka pengguna. |
| Expo Router | Mengatur perpindahan halaman berdasarkan struktur berkas. |
| TypeScript | Menulis kode dengan dukungan tipe data. |
| Firebase Authentication | Mengelola proses pendaftaran dan login pengguna. |
| Firebase Realtime Database | Menyimpan data pengguna, unit, laporan, dan foto. |
| react-native-maps | Menampilkan peta dan titik lokasi laporan. |
| expo-location | Mengakses koordinat GPS perangkat. |
| expo-image-picker | Mengambil gambar melalui kamera atau galeri. |
| @react-native-async-storage/async-storage | Mendukung penyimpanan sesi autentikasi pada perangkat. |
| @react-native-vector-icons/fontawesome6 | Menyediakan ikon pada antarmuka aplikasi. |

### Struktur berkas utama

| Berkas | Kegunaan |
|---|---|
| `_layout.tsx` | Mengatur navigasi utama dan pemeriksaan autentikasi. |
| `login.tsx` dan `register.tsx` | Menangani proses masuk dan pendaftaran akun. |
| `index.tsx` | Menampilkan halaman beranda. |
| `forminputlocation.tsx` | Menyediakan formulir penambahan laporan. |
| `gmap.tsx` | Menampilkan peta, marker, dan detail lokasi. |
| `lokasi.tsx` | Menampilkan daftar serta pengelolaan laporan. |
| `formeditlocation.tsx` | Mengubah informasi laporan dan mencatat riwayat status. |
| `profile.tsx` | Menampilkan informasi profil pengguna. |
| `AuthContext.tsx` | Mengelola informasi autentikasi dan pengguna aktif. |
| `firebase.ts` | Menginisialisasi koneksi Firebase. |
| `opsi.ts` dan `tema.ts` | Mengatur pilihan kategori, status, tingkat keseriusan, dan tema tampilan. |

---

## 3. Sumber dan Pengelolaan Data

Data yang digunakan dalam aplikasi merupakan data primer yang diperoleh melalui survei lapangan. Pengguna mencatat permasalahan yang ditemukan, kemudian memasukkan informasi tersebut melalui formulir aplikasi.

Informasi yang dikumpulkan mencakup nama dan deskripsi permasalahan, kategori, tingkat keseriusan, status penanganan, koordinat lokasi, serta dokumentasi foto. Koordinat dapat diperoleh menggunakan GPS perangkat atau dimasukkan secara manual.

Firebase Realtime Database digunakan sebagai tempat penyimpanan data agar informasi yang dimasukkan dapat ditampilkan kembali pada halaman daftar laporan maupun peta.

### Struktur database

| Node | Informasi yang disimpan |
|---|---|
| `points/{id}` | Identitas dan informasi laporan, koordinat, akurasi, kategori, tingkat, status, unit, pembuat, waktu pencatatan, serta riwayat perubahan. |
| `fotos/{id}` | Dokumentasi foto dalam bentuk data Base64 yang disimpan terpisah dari data utama laporan. |
| `users/{uid}` | Nama, email, peran, dan identitas unit pengguna. |
| `unit/{unitId}` | Nama unit, desa, dan tahun KKN. |
| `kodeUnit/{KODE}` | Kode pendaftaran yang terhubung dengan unit KKN. |

Pemisahan data foto dari node laporan dilakukan agar informasi utama laporan tidak bercampur dengan data gambar. Dengan demikian, pengambilan data laporan pada peta dapat dilakukan tanpa harus memuat seluruh foto sekaligus.

---

## 4. Tampilan Aplikasi

Berikut beberapa tampilan utama aplikasi yang menunjukkan alur penggunaan mulai dari melihat ringkasan laporan, memeriksa persebaran masalah, hingga menambahkan dan memperbarui informasi.

<table>
  <tr>
    <td align="center" width="33%">
      <strong>Beranda</strong>
    </td>
    <td align="center" width="33%">
      <strong>Data Laporan</strong>
    </td>
    <td align="center" width="33%">
      <strong>Peta dan Detail</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="https://github.com/user-attachments/assets/df607cb8-48de-43fb-b194-661d6a2e13fc" width="190" alt="Tampilan beranda aplikasi" />
    </td>
    <td align="center">
      <img src="https://github.com/user-attachments/assets/76d006fa-1920-4ead-9215-d7e8639c58ab" width="190" alt="Tampilan daftar laporan" />
    </td>
    <td align="center">
      <img src="https://github.com/user-attachments/assets/d9f7a390-65e0-494e-a68f-7e734020351c" width="190" alt="Tampilan peta dan detail lokasi" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub>Ringkasan kondisi dan progres penanganan.</sub></td>
    <td align="center"><sub>Daftar laporan dengan pencarian dan filter.</sub></td>
    <td align="center"><sub>Persebaran marker dan informasi lokasi.</sub></td>
  </tr>
  <tr>
    <td align="center" colspan="3"><br /></td>
  </tr>
  <tr>
    <td align="center" width="33%">
      <strong>Edit Laporan</strong>
    </td>
    <td align="center" width="33%">
      <strong>Tambah Laporan</strong>
    </td>
    <td align="center" width="33%">
      <strong>Informasi Akun</strong>
    </td>
  </tr>
  <tr>
    <td align="center">
      <img src="https://github.com/user-attachments/assets/b0ab36ff-75da-4f05-a3d6-af66a7bf8701" width="190" alt="Tampilan formulir edit laporan" />
    </td>
    <td align="center">
      <img src="https://github.com/user-attachments/assets/fea3f5c2-6824-4d43-a2c6-1955ea22511c" width="190" alt="Tampilan formulir tambah laporan" />
    </td>
    <td align="center">
      <img src="https://github.com/user-attachments/assets/5e70a8e6-7d67-499a-90e8-37aa102a2909" width="190" alt="Tampilan informasi akun" />
    </td>
  </tr>
  <tr>
    <td align="center"><sub>Memperbarui informasi dan status laporan.</sub></td>
    <td align="center"><sub>Mencatat masalah beserta lokasi dan foto.</sub></td>
    <td align="center"><sub>Informasi pengguna dan unit KKN.</sub></td>
  </tr>
</table>

---

## 5. Menjalankan Aplikasi

### Persiapan

Sebelum menjalankan proyek, pastikan perangkat telah memiliki:

- Node.js versi LTS.
- Git.
- Aplikasi Expo Go pada ponsel.
- Koneksi internet untuk mengakses layanan Firebase.

### Instalasi proyek

Clone repositori dan masuk ke direktori proyek:

```bash
git clone <URL-REPOSITORI-INI>
cd <NAMA-FOLDER>
npm install
```

### Konfigurasi Firebase

1. Buat proyek melalui [Firebase Console](https://console.firebase.google.com/).
2. Tambahkan aplikasi Web untuk memperoleh konfigurasi Firebase.
3. Aktifkan Firebase Authentication dengan metode Email/Password.
4. Buat Realtime Database.

Selanjutnya, salin berkas `.env.example` menjadi `.env` pada direktori utama proyek. Isi konfigurasi menggunakan informasi dari Firebase:

```env
EXPO_PUBLIC_FIREBASE_API_KEY=
EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN=
EXPO_PUBLIC_FIREBASE_DATABASE_URL=
EXPO_PUBLIC_FIREBASE_PROJECT_ID=
EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET=
EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
EXPO_PUBLIC_FIREBASE_APP_ID=
```

### Menyiapkan data awal

Sebelum melakukan pendaftaran, tambahkan data unit dan kode unit pada Realtime Database. Contoh struktur awal:

```json
{
  "unit": {
    "unit1": {
      "nama": "Unit 1",
      "desa": "Nama Desa",
      "tahunKKN": 2026
    }
  },
  "kodeUnit": {
    "UNIT-ABC": "unit1"
  }
}
```

Kode unit tersebut nantinya digunakan ketika pengguna mendaftarkan akun.

### Aturan akses database

Untuk pengujian awal, aturan berikut dapat digunakan agar database hanya dapat diakses oleh pengguna yang sudah login:

```json
{
  "rules": {
    ".read": "auth != null",
    ".write": "auth != null"
  }
}
```

Aturan ini masih bersifat dasar. Pembatasan akses berdasarkan unit dan peran pengguna perlu ditambahkan apabila aplikasi digunakan dalam lingkungan yang lebih luas.

### Menjalankan aplikasi

Jalankan perintah berikut dari direktori proyek:

```bash
npx expo start -c
```

Setelah server Expo berjalan, pindai kode QR menggunakan aplikasi Expo Go. Pastikan ponsel dan komputer terhubung ke jaringan yang sama apabila menggunakan koneksi lokal.

Pengguna dapat membuat akun dengan email, kata sandi, dan kode unit yang telah disiapkan sebelumnya.

---

## 6. Catatan Penggunaan

- Jangan mengunggah berkas `.env` ke repositori publik. Pastikan berkas tersebut sudah tercantum dalam `.gitignore`.
- Aturan Firebase yang digunakan pada contoh instalasi masih memberikan hak baca dan tulis kepada seluruh pengguna yang telah login. Untuk penggunaan sebenarnya, akses sebaiknya dibatasi sesuai unit dan peran masing-masing.
- Foto disimpan dalam bentuk Base64 pada Realtime Database. Oleh karena itu, ukuran gambar dibatasi agar penyimpanan dan pengambilan data tidak terlalu berat.
- Data laporan yang telah tersimpan dapat digunakan untuk memantau kondisi permasalahan dan melihat perkembangan penanganannya dari waktu ke waktu.

---

*Peta Masalah Desa — Pencatatan lapangan, persebaran lokasi, dan pemantauan penanganan dalam satu aplikasi.*
