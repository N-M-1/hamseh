import ManageConsole from '@/components/ManageConsole';

export const metadata = {
  title: 'لوحة التحكم',
  robots: { index: false, follow: false },
};

export default async function ManagePage({ params }) {
  const { handle } = await params;
  return (
    <div className="shell console-shell">
      <ManageConsole handle={handle} />
    </div>
  );
}
