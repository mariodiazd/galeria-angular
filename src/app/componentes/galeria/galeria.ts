import { Component, computed, signal } from '@angular/core';
import { Categoria, Imagen } from '../../modelos/imagen';
import { TarjetaImagen } from '../tarjeta-imagen/tarjeta-imagen';
import { VisorImagen } from '../visor-imagen/visor-imagen';

type Filtro = Categoria | 'Todas' | 'Favoritas';
const CLAVE_FAVORITAS = 'horizontes.favoritas';

/** Componente principal: contiene los datos y el estado de la galería. */
@Component({
  selector: 'app-galeria',
  imports: [TarjetaImagen, VisorImagen],
  templateUrl: './galeria.html',
  styleUrl: './galeria.css',
})
export class Galeria {
  readonly imagenes: Imagen[] = [
    { id: 'amanecer-en-la-sierra', titulo: 'Amanecer en la sierra', categoria: 'Montaña', descripcion: 'El sol asoma entre cumbres malvas sobre un bosque en sombra.' },
    { id: 'atardecer-en-la-bahia', titulo: 'Atardecer en la bahía', categoria: 'Costa', descripcion: 'Cielo naranja y rosa reflejado en el agua de una bahía.' },
    { id: 'via-lactea', titulo: 'Vía Láctea', categoria: 'Noche', descripcion: 'La Vía Láctea cruza el cielo sobre un bosque de abetos.' },
    { id: 'dunas-doradas', titulo: 'Dunas doradas', categoria: 'Desierto', descripcion: 'Dunas de color miel bajo el sol de la mañana.' },
    { id: 'cumbres-nevadas', titulo: 'Cumbres nevadas', categoria: 'Montaña', descripcion: 'Montañas nevadas junto a un lago rodeado de abetos.' },
    { id: 'aurora-sobre-el-lago', titulo: 'Aurora sobre el lago', categoria: 'Noche', descripcion: 'Una aurora verde y violeta ilumina un lago oscuro.' },
    { id: 'calma-azul', titulo: 'Calma azul', categoria: 'Costa', descripcion: 'Mar abierto en calma con el sol alto y nubes blancas.' },
    { id: 'desierto-rojo', titulo: 'Desierto rojo', categoria: 'Desierto', descripcion: 'El sol se pone sobre dunas de arena rojiza.' },
    { id: 'niebla-entre-pinos', titulo: 'Niebla entre pinos', categoria: 'Montaña', descripcion: 'Capas de montañas verdes que se pierden en la niebla.' },
    { id: 'luna-llena', titulo: 'Luna llena', categoria: 'Noche', descripcion: 'La luna llena se refleja en un lago entre montañas.' },
    { id: 'marea-violeta', titulo: 'Marea violeta', categoria: 'Costa', descripcion: 'Últimas luces violetas sobre un mar tranquilo.' },
    { id: 'duna-bajo-la-luna', titulo: 'Duna bajo la luna', categoria: 'Desierto', descripcion: 'Dunas azuladas a la luz de la luna y las estrellas.' },
  ];
  readonly filtros: Filtro[] = ['Todas', 'Montaña', 'Costa', 'Desierto', 'Noche', 'Favoritas'];

  readonly filtro = signal<Filtro>('Todas');
  readonly busqueda = signal('');
  readonly favoritas = signal<ReadonlySet<string>>(this.leerFavoritas());

  readonly visibles = computed(() => {
    const filtro = this.filtro();
    const texto = this.normalizar(this.busqueda());
    return this.imagenes.filter(
      (imagen) =>
        (filtro === 'Todas' || (filtro === 'Favoritas' ? this.favoritas().has(imagen.id) : imagen.categoria === filtro)) &&
        this.normalizar(`${imagen.titulo} ${imagen.descripcion}`).includes(texto),
    );
  });

  // El visor recorre la lista que había al abrirlo, aunque después cambien las favoritas.
  private readonly serie = signal<Imagen[]>([]);
  readonly total = computed(() => this.serie().length);
  readonly indice = signal(0);
  readonly ampliada = computed<Imagen | undefined>(() => this.serie()[this.indice()]);

  ampliar(imagen: Imagen): void {
    this.serie.set(this.visibles());
    this.indice.set(this.visibles().indexOf(imagen));
  }

  mover(paso: 1 | -1): void {
    const total = this.total();
    if (total) this.indice.update((i) => (i + paso + total) % total);
  }

  cerrarVisor(): void {
    this.serie.set([]);
  }

  alternarFavorita(id: string): void {
    const nuevas = new Set(this.favoritas());
    if (!nuevas.delete(id)) nuevas.add(id);
    this.favoritas.set(nuevas);
    try {
      localStorage.setItem(CLAVE_FAVORITAS, JSON.stringify([...nuevas]));
    } catch {
      // Sin almacenamiento disponible, las favoritas duran hasta recargar.
    }
  }

  quitarFiltros(): void {
    this.filtro.set('Todas');
    this.busqueda.set('');
  }

  private leerFavoritas(): Set<string> {
    try {
      const datos: unknown = JSON.parse(localStorage.getItem(CLAVE_FAVORITAS) ?? '[]');
      return new Set(Array.isArray(datos) ? datos : []);
    } catch {
      return new Set();
    }
  }

  /** Pasa a minúsculas y quita las tildes: «bahia» encuentra «bahía». */
  private normalizar(texto: string): string {
    return texto.trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
  }
}
