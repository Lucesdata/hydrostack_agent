import Link from "next/link";
import styles from "./hero-v3.module.css";

/**
 * Marketplace: un texto con su botón a `/marketplace`, en el sitio que tuvieron
 * los gemelos digitales (2026-11-12, pedido del usuario). Desde el 2026-12-01
 * (propuesta A) va sin las tres ilustraciones de las familias: eran decorativas
 * y competían con la Ficha Viva.
 */
export default function MarketplacePreview() {
  return (
    <section className={styles.marketplace} aria-labelledby="aq-marketplace-titulo">
      <div className={styles.marketplaceTexto}>
        <p className={styles.eyebrow}>Marketplace</p>
        <h2 id="aq-marketplace-titulo">Explora el mercado en el mapa.</h2>
        <p>
          Busca por proceso, entidad o proyecto, elige un departamento en el mapa 3D y abre la Ficha
          Viva de cada oportunidad de agua y saneamiento.
        </p>
        <Link className={styles.ctaContorno} href="/marketplace">
          Abrir el marketplace <span aria-hidden="true">→</span>
        </Link>
      </div>
    </section>
  );
}
