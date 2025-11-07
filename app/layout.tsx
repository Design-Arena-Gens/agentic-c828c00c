import './globals.css';
import type { ReactNode } from 'react';

export const metadata = {
  title: 'Agentic Starter - Groq/Gemini + Orchestrator',
  description: 'Free-friendly agentic app with mock fallbacks',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <div className="container">
          <header className="header">
            <h1>Agentic Starter</h1>
            <p className="subtitle">Groq / Gemini / Mock + Orchestrator</p>
          </header>
          <main>{children}</main>
          <footer className="footer">
            <span>Deploy-ready on Vercel</span>
          </footer>
        </div>
      </body>
    </html>
  );
}
