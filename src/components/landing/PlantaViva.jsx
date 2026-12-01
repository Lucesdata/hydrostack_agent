"use client";

import { useState } from "react";
import styles from "./observatorio.module.css";

/**
 * El clarificador de «Proyectos adjudicados», en ligero (2026-12-01).
 *
 * Sustituye a la escena Three.js en iframe (`AguaViva`, ≈534 KB comprimidos y
 * tres pasadas de WebGL por fotograma). Es la ilustración estática del mismo
 * clarificador con el agua animada encima: ondas que salen del puente central y
 * un brillo que cruza la lámina. Solo se anima `transform` y `opacity`, así que
 * lo mueve el compositor y no el hilo principal. Las capas van en una caja con
 * la proporción de la imagen, de modo que los porcentajes caen sobre el agua.
 *
 * Decorativa (`aria-hidden`, `alt=""`). Con «reducir movimiento» queda quieta y
 * sin botón (por CSS, sin estado que hidratar); el botón de pausa cubre WCAG
 * 2.2.2 para el resto.
 */
export default function PlantaViva() {
  const [paused, setPaused] = useState(false);

  return (
    <>
      <div className={`${styles.scene} ${styles.animatedScene}`} aria-hidden="true">
        <div className={styles.planta} data-paused={paused ? "" : undefined}>
          <img
            src="/portada/observatorio/planta-adjudicados.webp"
            alt=""
            width="1100"
            height="733"
            loading="lazy"
            decoding="async"
          />
          <div className={styles.lamina}>
            <span className={styles.onda} />
            <span className={styles.onda} />
            <span className={styles.onda} />
            <span className={styles.brillo} />
          </div>
          <span className={styles.baliza} />
        </div>
      </div>
      <button
        className={styles.pauseScene}
        type="button"
        onClick={() => setPaused(!paused)}
        aria-pressed={paused}
      >
        {paused ? "Reanudar animación" : "Pausar animación"}
      </button>
    </>
  );
}
