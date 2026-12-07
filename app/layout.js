import './globals.css';

export const metadata = {
  title: 'Noviq — AI-powered text intelligence',
  description: 'Understand More. Do More. Summarize, analyze and organize text with Noviq.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
