import { ErrorView } from "@/components/ErrorView";

export default function NotFound() {
  return (
    <ErrorView
      code="404"
      title="Halaman Tidak Ditemukan"
      description="Halaman yang Anda cari sudah dihapus, dipindahkan, atau memang belum pernah ada."
      homeLabel="Kembali ke Beranda"
    />
  );
}
