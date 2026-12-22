import type { Metadata } from 'next';
import DocsClient from '@/components/docs/DocsClient';

export const metadata: Metadata = {
  title: 'Dokumentasi | Limetra',
  description: 'Panduan produk, arsitektur keamanan, endpoint API, dan instalasi lokal Limetra.',
};

export default function DokumentasiPage() {
  return <DocsClient />;
}
