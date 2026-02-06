import { Sidebar } from '@/components/layout/sidebar';
import { Header } from '@/components/layout/header';
import { VerificationReminderWrapper } from '@/components/auth/verification-reminder-wrapper';

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <div className="pl-64">
        <Header />
        <main className="p-6">{children}</main>
        <VerificationReminderWrapper />
      </div>
    </div>
  );
}
