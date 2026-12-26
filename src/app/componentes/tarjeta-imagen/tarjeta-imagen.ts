import { Component, input, output } from '@angular/core';
import { Imagen } from '../../modelos/imagen';

/** Representa una imagen de la galería. No conoce la lista ni guarda estado. */
@Component({
  selector: 'app-tarjeta-imagen',
  templateUrl: './tarjeta-imagen.html',
  styleUrl: './tarjeta-imagen.css',
})
export class TarjetaImagen {
  readonly imagen = input.required<Imagen>();
  readonly favorita = input(false);

  readonly ampliar = output<void>();
  readonly alternarFavorita = output<void>();
}
