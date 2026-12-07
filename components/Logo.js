export default function Logo({ size = 26 }) {
  return (
    <span className="logo">
      <span className="logo-icon" style={{ width: size, height: size, fontSize: size * 0.55, background: 'var(--primary-teal)' }}>N</span>
      <b>NOVIQ</b>
    </span>
  );
}
