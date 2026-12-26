import { Directive, output } from '@angular/core';

/** Convierte un gesto horizontal en pantalla táctil en un evento de navegación. */
@Directive({
  selector: '[appDeslizar]',
  host: {
    '(touchstart)': 'empezar($event)',
    '(touchend)': 'terminar($event)',
  },
})
export class Deslizar {
  readonly haciaIzquierda = output<void>();
  readonly haciaDerecha = output<void>();

  private static readonly DISTANCIA_MINIMA = 50;
  private inicio: { x: number; y: number } | null = null;

  empezar(evento: TouchEvent): void {
    // Con dos dedos el usuario está haciendo zoom, no pasando de imagen.
    const toque = evento.touches.length === 1 ? evento.touches[0] : null;
    this.inicio = toque && { x: toque.clientX, y: toque.clientY };
  }

  terminar(evento: TouchEvent): void {
    if (!this.inicio) return;
    const dx = evento.changedTouches[0].clientX - this.inicio.x;
    const dy = evento.changedTouches[0].clientY - this.inicio.y;
    this.inicio = null;
    if (Math.abs(dx) < Deslizar.DISTANCIA_MINIMA || Math.abs(dx) < Math.abs(dy)) return;
    (dx < 0 ? this.haciaIzquierda : this.haciaDerecha).emit();
  }
}
