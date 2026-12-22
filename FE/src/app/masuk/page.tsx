import type { Metadata } from 'next';
import AuthSplitLayout from '@/components/auth/AuthSplitLayout';

export const metadata: Metadata = {
  title: 'Masuk | Limetra',
  description: 'Masuk ke dashboard Limetra untuk mengelola negosiasi rate card kreator.',
};

export default function MasukPage() {
  return <AuthSplitLayout mode="login" />;
}
