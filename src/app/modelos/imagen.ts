export type Categoria = 'Montaña' | 'Costa' | 'Desierto' | 'Noche';

export interface Imagen {
  id: string;
  titulo: string;
  categoria: Categoria;
  descripcion: string;
}
