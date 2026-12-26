import { afterNextRender, Component, effect, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { Deslizar } from '../../directivas/deslizar';
import { Imagen } from '../../modelos/imagen';

/** Muestra una imagen ampliada y avisa a la galería cuando hay que cambiarla. */
@Component({
  selector: 'app-visor-imagen',
  imports: [Deslizar],
  templateUrl: './visor-imagen.html',
  styleUrl: './visor-imagen.css',
})
export class VisorImagen {
  static readonly SEGUNDOS_POR_IMAGEN = 4;

  readonly imagen = input.required<Imagen>();
  readonly posicion = input.required<number>();
  readonly total = input.required<number>();
  readonly favorita = input(false);

  readonly anterior = output<void>();
  readonly siguiente = output<void>();
  readonly alternarFavorita = output<void>();
  readonly cerrar = output<void>();

  readonly reproduciendo = signal(false);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');

  constructor() {
    // showModal() bloquea el fondo, retiene el foco y cierra con Escape.
    afterNextRender(() => this.dialogo().nativeElement.showModal());

    // Al cambiar de imagen se reinicia la cuenta; al pausar o cerrar se cancela.
    effect((alLimpiar) => {
      this.imagen();
      if (!this.reproduciendo()) return;
      const espera = setTimeout(() => this.siguiente.emit(), VisorImagen.SEGUNDOS_POR_IMAGEN * 1000);
      alLimpiar(() => clearTimeout(espera));
    });
  }

  cerrarDialogo(): void {
    this.dialogo().nativeElement.close();
  }

  /** El clic solo llega al propio <dialog> cuando se pulsa fuera del contenido. */
  clicEnFondo(evento: MouseEvent): void {
    if (evento.target === evento.currentTarget) this.cerrarDialogo();
  }
}
