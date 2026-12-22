import type { Metadata } from 'next';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';

export const metadata: Metadata = {
  title: 'Daftar | Limetra',
  description: 'Buat akun Limetra untuk mulai menegosiasikan harga kreator sesuai anggaran.',
};

export default function DaftarPage() {
  return <AuthSplitLayout mode="register" />;
}
