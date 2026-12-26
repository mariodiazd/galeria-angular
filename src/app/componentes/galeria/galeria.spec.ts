import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Galeria } from './galeria';
import { VisorImagen } from '../visor-imagen/visor-imagen';

describe('Galeria', () => {
  let fixture: ComponentFixture<Galeria>;
  let dom: HTMLElement;

  const crear = () => {
    fixture = TestBed.createComponent(Galeria);
    dom = fixture.nativeElement;
    document.body.appendChild(dom);
    fixture.detectChanges();
  };
  const titulos = () => [...dom.querySelectorAll('figcaption strong')].map((e) => e.textContent);
  const boton = (texto: string) => [...dom.querySelectorAll('button')].find((b) => b.textContent!.includes(texto) || b.ariaLabel === texto)!;
  const pulsar = async (texto: string) => { boton(texto).click(); await fixture.whenStable(); fixture.detectChanges(); };
  const buscar = (texto: string) => {
    const campo = dom.querySelector('input')!;
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };
  const tituloVisor = () => dom.querySelector('dialog h2')?.textContent;

  beforeEach(() => { localStorage.clear(); crear(); });
  afterEach(() => { fixture.destroy(); dom.remove(); });

  it('pinta una tarjeta por cada elemento del array', () => {
    expect(titulos().length).toBe(fixture.componentInstance.imagenes.length);
  });

  it('todas las imágenes del array existen', async () => {
    for (const { id } of fixture.componentInstance.imagenes) {
      for (const ruta of [`/img/${id}.webp`, `/img/${id}-mini.webp`]) {
        expect((await fetch(ruta)).headers.get('content-type')).withContext(ruta).toContain('image');
      }
    }
  });

  it('filtra por categoría', async () => {
    await pulsar('Desierto');
    expect(titulos()).toEqual(['Dunas doradas', 'Desierto rojo', 'Duna bajo la luna']);
  });

  it('busca sin distinguir tildes ni mayúsculas', () => {
    buscar('BAHIA');
    expect(titulos()).toEqual(['Atardecer en la bahía']);
  });

  it('avisa si no hay resultados y permite volver a ver todas', async () => {
    buscar('zzz');
    expect(dom.textContent).toContain('Ninguna imagen coincide');
    await pulsar('Ver todas');
    expect(titulos().length).toBe(12);
  });

  it('amplía la imagen pulsada y la cierra', async () => {
    await pulsar('Ampliar Vía Láctea');
    expect(dom.querySelector('dialog')!.open).toBeTrue();
    expect(tituloVisor()).toBe('Vía Láctea');
    const cerrado = new Promise((fin) => dom.querySelector('dialog')!.addEventListener('close', fin));
    await pulsar('Cerrar');
    await cerrado;
    fixture.detectChanges();
    expect(dom.querySelector('dialog')).toBeNull();
  });

  it('navega en círculo y respeta el filtro activo', async () => {
    await pulsar('Costa');
    await pulsar('Ampliar Atardecer en la bahía');
    await pulsar('Imagen anterior');
    expect(tituloVisor()).toBe('Marea violeta');
    dom.querySelector('dialog')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    fixture.detectChanges();
    expect(tituloVisor()).toBe('Atardecer en la bahía');
  });

  it('guarda las favoritas y las recupera al volver', async () => {
    await pulsar('Marcar Luna llena como favorita');
    fixture.destroy();
    dom.remove();
    crear();
    await pulsar('Favoritas');
    expect(titulos()).toEqual(['Luna llena']);
  });

  it('no falla si los datos guardados están dañados', () => {
    localStorage.setItem('horizontes.favoritas', '{mal');
    expect(() => crear()).not.toThrow();
  });

  it('pasa de imagen con un gesto horizontal, no con uno vertical', async () => {
    await pulsar('Ampliar Dunas doradas');
    const gesto = (dx: number, dy: number) => {
      const target = dom.querySelector('dialog')!;
      const toque = (x: number, y: number) => new Touch({ identifier: 1, target, clientX: x, clientY: y });
      target.dispatchEvent(new TouchEvent('touchstart', { touches: [toque(200, 200)] }));
      target.dispatchEvent(new TouchEvent('touchend', { changedTouches: [toque(200 + dx, 200 + dy)] }));
      fixture.detectChanges();
    };
    gesto(-60, 150);
    expect(tituloVisor()).toBe('Dunas doradas');
    gesto(-120, 10);
    expect(tituloVisor()).toBe('Cumbres nevadas');
  });

  it('la presentación avanza sola y se detiene al pausar', async () => {
    await pulsar('Ampliar Dunas doradas');
    jasmine.clock().install();
    try {
      boton('Presentación').click();
      fixture.detectChanges();
      jasmine.clock().tick(VisorImagen.SEGUNDOS_POR_IMAGEN * 1000);
      fixture.detectChanges();
      expect(tituloVisor()).toBe('Cumbres nevadas');
      boton('Pausar').click();
      fixture.detectChanges();
      jasmine.clock().tick(60_000);
      fixture.detectChanges();
      expect(tituloVisor()).toBe('Cumbres nevadas');
    } finally {
      jasmine.clock().uninstall();
    }
  });
});
