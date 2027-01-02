import './globals.css';
import ViewportHeightFix from './ViewportHeightFix';
import ServiceWorkerRegister from './ServiceWorkerRegister';
import AccentApplier from './AccentApplier';
import BottomNav from './components/BottomNav';

export const metadata = {
  title: 'Chat Pareja',
  description: 'Chat privado para dos personas',
  manifest: '/manifest.webmanifest',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Chat Pareja',
  },
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport = {
  themeColor: '#121212',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  interactiveWidget: 'resizes-content',
};

export default function RootLayout({ children }) {
  return (
    <html lang="es">
      <body>
        <ViewportHeightFix />
        <ServiceWorkerRegister />
        <AccentApplier />
        {children}
        <body>
        <ViewportHeightFix />
        <ServiceWorkerRegister />
        <AccentApplier />
        {children}
        <BottomNav />
      </body>
      </body>
    </html>
  );
}
