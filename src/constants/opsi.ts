export const KATEGORI = [
  "Sanitasi",
  "Sampah",
  "Air bersih",
  "Jalan/infrastruktur",
  "Fasilitas umum",
  "Kesehatan",
  "Pendidikan",
  "Lainnya",
] as const;

export const TINGKAT = [
  { value: "merah", label: "Merah (parah)", warna: "#E5493A", teks: "#fff" },
  { value: "kuning", label: "Kuning (sedang)", warna: "#F2B01E", teks: "#1B1B1B" },
  { value: "hijau", label: "Hijau (ringan)", warna: "#4CC47E", teks: "#1B1B1B" },
] as const;

export const STATUS = [
  { value: "belum", label: "Belum ditangani" },
  { value: "proses", label: "Sedang ditangani" },
  { value: "selesai", label: "Selesai" },
] as const;

export type Tingkat = (typeof TINGKAT)[number]["value"];
export type Status = (typeof STATUS)[number]["value"];