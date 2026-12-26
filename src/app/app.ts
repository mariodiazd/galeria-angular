import { Component } from '@angular/core';
import { Galeria } from './componentes/galeria/galeria';

@Component({
  selector: 'app-root',
  imports: [Galeria],
  template: '<app-galeria />',
})
export class App {}
