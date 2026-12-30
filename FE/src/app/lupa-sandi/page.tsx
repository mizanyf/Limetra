import type { Metadata } from 'next';
import ForgotPasswordClient from '@/components/auth/ForgotPasswordClient';

export const metadata: Metadata = {
  title: 'Lupa Kata Sandi',
  description: 'Reset kata sandi akun Limetra menggunakan verifikasi kode email 6 digit.',
};

export default function LupaSandiPage() {
  return <ForgotPasswordClient />;
}
