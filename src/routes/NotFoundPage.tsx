export const notFoundTitle = 'Página no encontrada | Padel Check'

export function NotFoundPage() {
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#120F18', color: '#fff', fontFamily: 'Inter, system-ui, sans-serif' }}>
      <section style={{ maxWidth: 440, padding: 28 }}>
        <p style={{ color: '#C9CF38', fontWeight: 700 }}>Padel Check · Error 404</p>
        <h1 style={{ fontSize: 32, lineHeight: 1.2, margin: '16px 0' }}>No encontramos esta página</h1>
        <p style={{ lineHeight: 1.5, color: '#ddd' }}>Revisá el enlace o buscá el torneo en la lista de eventos.</p>
        <nav aria-label="Enlaces útiles" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 20, marginTop: 28 }}>
          <a href="/" style={{ background: '#C9CF38', color: '#120F18', padding: '12px 18px', borderRadius: 8, fontWeight: 600, textDecoration: 'none' }}>Volver al inicio</a>
          <a href="/tournaments" style={{ color: '#fff', textDecoration: 'underline' }}>Ver torneos</a>
        </nav>
      </section>
    </main>
  )
}
