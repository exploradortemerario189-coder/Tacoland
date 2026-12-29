import type { Metadata, Viewport } from 'next';
import '@fontsource/limelight/400.css';
import '@fontsource/della-respira/400.css';
import '@fontsource/alegreya-sans/400.css';
import '@fontsource/alegreya-sans/700.css';
import './globals.css';
export const metadata: Metadata = { title: 'Tacoland', description: 'El espectáculo está por comenzar.', robots: { index: false, follow: false } };
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#2b0711' };
export default function Raiz({ children }: { children: React.ReactNode }) {
  return <html lang="es"><body>{children}</body></html>;
}
