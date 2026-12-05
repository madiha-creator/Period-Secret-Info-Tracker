import './globals.css';
export const metadata = { title: 'Notes', manifest: '/manifest.json' };
export const viewport = { width: 'device-width', initialScale: 1 };
export default function Layout({ children }) {
  return <html lang="en"><head><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;600;800&family=Archivo+Black&display=swap" /></head><body>{children}</body></html>;
}
