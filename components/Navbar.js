'use client';
import Link from 'next/link';
import Logo from './Logo';

export default function Navbar({ signedIn, activeSection = 'home' }) {
  return (
    <header className="nav">
      <div className="nav-in">
        <Link href="/" aria-label="Noviq home"><Logo size={28} /></Link>
        <nav className="nav-links" aria-label="Primary navigation">
          <a href="#home" className={activeSection === 'home' ? 'active' : ''}>Home</a>
          <a href="#features" className={activeSection === 'features' ? 'active' : ''}>Features</a>
          <a href="#about" className={activeSection === 'about' ? 'active' : ''}>About</a>
        </nav>
        <div className="nav-cta">
          {signedIn ? (
            <Link className="btn btn-primary btn-sm" href="/dashboard">Open dashboard &rarr;</Link>
          ) : (
            <>
              <Link className="btn btn-primary btn-sm" href="/auth?mode=signup">Get Started &rarr;</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
