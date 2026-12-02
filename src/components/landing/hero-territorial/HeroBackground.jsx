import styles from "./hero-v3.module.css";

/**
 * El fondo del hero: plano, azul noche (2026-12-01, propuesta A «corporativo
 * sereno»). Sustituye a la «carta hidrográfica» animada (luz que deriva, curvas
 * de nivel, retícula y cauces con pulso): competía con el mapa y con el texto, y
 * movía el primer pantallazo sin que nadie lo pidiera. Decorativo, sin texto ni
 * cifras, y de servidor (llega como hueco `fondo`).
 */
export default function HeroBackground() {
  return <div className={styles.fondo} aria-hidden="true" />;
}
