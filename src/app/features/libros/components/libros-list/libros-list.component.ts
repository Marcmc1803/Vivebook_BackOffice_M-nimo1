import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnInit, Output, signal, inject } from '@angular/core';

import { Libro } from '../../../../Core/models/libro.model';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { Subject } from 'rxjs';
import { ListasService, Lista } from '../../../../Core/services/listas.service';
import { ToastService, ToastType } from '../../../../Core/services/toast.service';

@Component({
  selector: 'app-libros-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule],
  templateUrl: './libros-list.component.html',
  styleUrl: './libros-list.component.css',
})
export class LibrosListComponent implements OnInit {
  @Input() libros: Libro[] = [];
  @Input() selectedLibroId: string | null = null;
  @Input() isLoading = false;
  @Input() currentPage = 1;
  @Input() totalPages = 1;
  @Input() totalItems = 0;
  @Input() pageSize = 8;

  @Output() selectLibro = new EventEmitter<Libro>();
  @Output() createNew = new EventEmitter<void>();
  @Output() pageChange = new EventEmitter<number>();
  @Output() nextPage = new EventEmitter<void>();
  @Output() previousPage = new EventEmitter<void>();
  
  @Output() search = new EventEmitter<string>();
  @Output() deletePermanent = new EventEmitter<string>();
  searchBook = new FormControl('');
  private destroy = new Subject<void>();

  private readonly listasService = inject(ListasService);
  private readonly toastService = inject(ToastService);
  readonly availableListas = signal<Lista[]>([]);
  selectedListaId: string = '';

  ngOnInit(): void {
    this.listasService.getListas(1, 100).subscribe((res: any) => {
      this.availableListas.set(res.docs);
    });

    this.searchBook.valueChanges.subscribe((value) => {
      this.search.emit(value ?? '');
    });
  }

  onAddToList(libroId: string, event: Event): void {
    event.stopPropagation();
    if (!this.selectedListaId) {
        this.toastService.show('error', 'Selecciona una lista primero');
        return;
    }

    const lista = this.availableListas().find(l => l._id === this.selectedListaId);
    if (lista) {
        const elementos = [...(lista.elementos.map(e => typeof e === 'string' ? e : e._id)), libroId];
        // Eliminar duplicados
        const uniqueElementos = [...new Set(elementos)];
        
        this.listasService.updateLista(this.selectedListaId, { elementos: uniqueElementos }).subscribe({
            next: () => {
                this.toastService.show('info', 'Añadido a la lista');
                this.selectedListaId = '';
            },
            error: () => this.toastService.show('error', 'Error al añadir')
        });
    }
  }

  ngOnDestroy(): void {
    this.destroy.next();
    this.destroy.complete();
  }

  onSelect(libro: Libro): void {
    this.selectLibro.emit(libro);
  }

  onCreateNew(): void {
    this.createNew.emit();
  }

  onGoToPage(page: number): void {
    this.pageChange.emit(page);
  }

  onNextPage(): void {
    this.nextPage.emit();
  }

  onPreviousPage(): void {
    this.previousPage.emit();
  }

  onDeletePermanent(libroId: string, event: Event): void {
    event.stopPropagation();
    if (confirm('¿Estás seguro de que quieres borrar este libro definitivamente?')) {
      this.deletePermanent.emit(libroId);
    }
  }

  isSelected(libro: Libro): boolean {
    return !!libro._id && libro._id === this.selectedLibroId;
  }

  trackByLibroId(index: number, libro: Libro): string | number {
    return libro._id ?? index;
  }

  getAuthorsDisplay(libro: Libro): string {
    if (!Array.isArray(libro.authors) || libro.authors.length === 0) {
      return 'Sin autores';
    }

    return libro.authors
      .map((author) => {
        if (typeof author === 'string') {
          return author;
        }

        return author.fullName || author._id;
      })
      .join(', ');
  }

  getVisibleFields(libro: Libro): Array<{ label: string; value: string }> {
    return [
      {
        label: 'Título',
        value: libro.title || '-',
      },
      {
        label: 'ISBN',
        value: libro.isbn || '-',
      },
      {
        label: 'Autores',
        value: this.getAuthorsDisplay(libro),
      },
      {
        label: 'Estado',
        value: libro.IsDeleted ? 'Eliminado' : 'Activo',
      },
      {
        label: 'ID',
        value: libro._id || '-',
      },
    ];
  }

  get pages(): number[] {
    return Array.from({ length: this.totalPages }, (_, index) => index + 1);
  }

  get showingFrom(): number {
    if (this.totalItems === 0) {
      return 0;
    }

    return (this.currentPage - 1) * this.pageSize + 1;
  }

  get showingTo(): number {
    return Math.min(this.currentPage * this.pageSize, this.totalItems);
  }
}