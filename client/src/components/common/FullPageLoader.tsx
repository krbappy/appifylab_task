export default function FullPageLoader() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'Poppins, sans-serif',
        color: '#377DFF',
        gap: 12,
      }}
    >
      <span className="_spinner" aria-hidden />
      <span>Loading…</span>
    </div>
  );
}
