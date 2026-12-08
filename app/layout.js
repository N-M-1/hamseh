import './globals.css';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export const metadata = {
  metadataBase: new URL('https://hamseh.vercel.app'),
  title: {
    default: 'همسة — رسائل مجهولة بهدوء',
    template: '%s · همسة',
  },
  description:
    'همسة صفحة شخصية بلينك واحد: أي حد يفتحها يكتب لك اللي في نفسه من غير ما تعرف مين، وانت تختار اللي ترد عليه علنًا.',
  openGraph: {
    title: 'همسة — رسائل مجهولة بهدوء',
    description: 'اعمل صفحتك في دقيقة، شارك اللينك، واستقبل اللي الناس مش بتقدر تقوله في وشك.',
    type: 'website',
    locale: 'ar_EG',
  },
  icons: {
    icon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"%3E%3Ccircle cx="16" cy="16" r="14" fill="%23f5f0e5" stroke="%23a2402a" stroke-width="1.6"/%3E%3Ccircle cx="16" cy="16" r="4" fill="%23a2402a"/%3E%3C/svg%3E',
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=IBM+Plex+Sans+Arabic:wght@300;400;500;600&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#f5f0e5" />
      </head>
      <body>
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
