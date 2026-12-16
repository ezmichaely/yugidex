import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '../public/taste/system.css';
import '../public/taste/ui/cards.css';
import '../public/taste/motion/motion.css';
import '../public/taste/backgrounds/backgrounds.css';
import '../public/taste/layout/layout.css';
import '../public/taste/icons/icon.css';
import '../public/taste/ui/base.css';
import './globals.css';

export const metadata: Metadata = {
  title: 'Yu-Gi-Oh Card Browser',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      data-type="software"
      data-radius="soft"
      data-ground="sand"
      data-buttons="solid"
      data-motion
    >
      <body>
        <script src="/taste/system.js" type="module" />
        <script src="/taste/motion/motion.js" type="module" />
        <script src="/taste/layout/layout.js" type="module" />
        <script src="/taste/backgrounds/backgrounds.js" />
        {children}
      </body>
    </html>
  );
}
