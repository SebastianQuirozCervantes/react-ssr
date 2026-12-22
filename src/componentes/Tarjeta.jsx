const ESTADOS = { Alive: "Vivo", Dead: "Muerto", unknown: "Desconocido" }

export default function Tarjeta({ personaje: p, prioridad }) {
  const estado = ESTADOS[p.estado] ?? p.estado
  return (
    <li className="tarjeta">
      <img src={p.imagen} alt="" width="300" height="300" loading={prioridad ? "eager" : "lazy"} decoding="async" />
      <div className="tarjeta-cuerpo">
        <h2>{p.nombre}</h2>
        <p className={`estado estado-${String(p.estado).toLowerCase()}`}>
          <span className="punto" aria-hidden="true" />
          {estado} · {p.especie}
        </p>
        <dl>
          <dt>Origen</dt>
          <dd>{p.origen ?? "—"}</dd>
          <dt>Última ubicación</dt>
          <dd>{p.ubicacion ?? "—"}</dd>
          <dt>Episodios</dt>
          <dd>{p.episodios}</dd>
        </dl>
      </div>
    </li>
  )
}
