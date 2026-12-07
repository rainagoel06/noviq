import Link from 'next/link';

export default function NotFound() {
  return (
    <div style={{ padding: '60px 20px', textAlign: 'center', color: '#fff' }}>
      <h2>404 - Page Not Found</h2>
      <p style={{ margin: '16px 0', color: '#999' }}>The page you are looking for does not exist.</p>
      <Link href="/dashboard" style={{ color: '#00d2b4', textDecoration: 'none' }}>
        Return to Dashboard &rarr;
      </Link>
    </div>
  );
}
