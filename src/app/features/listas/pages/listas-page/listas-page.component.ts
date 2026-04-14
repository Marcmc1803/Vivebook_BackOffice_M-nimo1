import { CommonModule } from '@angular/common';
import { Component, OnInit, signal, inject, computed } from '@angular/core';
import { finalize } from 'rxjs';
import { ListasService, Lista } from '../../../../Core/services/listas.service';
import { LibrosService } from '../../../../Core/services/libros.service';
import { ListaFormComponent } from '../../components/lista-form/lista-form.component';
import { Toast } from '../../../../shared/components/toast/toast';
import { ToastService, ToastType } from '../../../../Core/services/toast.service';

@Component({
  selector: 'app-listas-page',
  standalone: true,
  imports: [CommonModule, ListaFormComponent, Toast],
  template: `
<section class="listas-page">
  <div class="listas-page__layout">
    <aside class="listas-page__form-column">
      <app-lista-form
        [lista]="selectedLista()"
        [allLibros]="librosList()"
        [isSaving]="isSaving()"
        [errorMessage]="errorMessage()"
        [successMessage]="successMessage()"
        (save)="onSaveLista($event)"
        (cancel)="onCancelEdit()"
      >
      </app-lista-form>
    </aside>
export class ListasPageComponent implements OnInit {
  private readonly listasService = inject(ListasService);
  private readonly toastService = inject(ToastService);

  readonly listas = signal<Lista[]>([]);
  readonly librosList = signal<any[]>([]);
  readonly selectedLista = signal<Lista | null>(null);
  
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  // Paginación y Búsqueda
  readonly currentPage = signal(1);
  readonly totalPages = signal(1);
  readonly totalItems = signal(0);
  readonly searchQuery = signal('');

  // ID de usuario "hardcoded" para el examen
  private readonly USARIO_ID = '65f1c2a1b2c3d4e5f6789012';

  ngOnInit(): void {
    this.loadListas();
    this.loadLibros();
  }

  loadLibros(): void {
    const librosService = inject(LibrosService);
    librosService.getAllLibros().subscribe({
        next: (libros) => this.librosList.set(libros),
        error: () => this.toastService.show('error', 'Error al cargar libros')
    });
  }

  loadListas(): void {
    this.isLoading.set(true);
    this.listasService.getListas(this.currentPage(), 10, this.searchQuery())
      .pipe(finalize(() => this.isLoading.set(false)))
      .subscribe({
        next: (res) => {
          this.listas.set(res.docs);
          this.totalItems.set(res.total);
          this.totalPages.set(res.pages);
        },
        error: (err) => {
          this.errorMessage.set('Error al cargar las colecciones.');
        }
      });
  }

  onSearch(event: any): void {
    this.searchQuery.set(event.target.value);
    this.currentPage.set(1);
    this.loadListas();
  }

  onPageChange(page: number): void {
    this.currentPage.set(page);
    this.loadListas();
  }

  onSelectLista(lista: Lista): void {
    this.selectedLista.set(lista);
    this.successMessage.set('');
    this.errorMessage.set('');
  }

  onSaveLista(listaData: any): void {
    this.isSaving.set(true);
    this.errorMessage.set('');
    this.successMessage.set('');

    const payload = {
        ...listaData,
        elementos: listaData.elementos.map((e: any) => typeof e === 'string' ? e : e._id)
    };

    if (listaData._id) {
      this.listasService.updateLista(listaData._id, payload)
        .pipe(finalize(() => this.isSaving.set(false)))
        .subscribe({
          next: () => {
            this.successMessage.set('Colección actualizada con éxito.');
            this.loadListas();
          },
          error: () => this.errorMessage.set('Error al actualizar la colección.')
        });
    } else {
      this.listasService.createLista(payload)
        .pipe(finalize(() => this.isSaving.set(false)))
        .subscribe({
          next: () => {
            this.successMessage.set('Colección creada con éxito.');
            this.loadListas();
            this.onCancelEdit();
          },
          error: () => this.errorMessage.set('Error al crear la colección.')
        });
    }
  }

  onDeleteLista(id: string, event: Event): void {
    event.stopPropagation();
    if (confirm('¿Estás seguro de que quieres eliminar esta colección?')) {
      this.listasService.deleteLista(id).subscribe({
        next: () => {
          this.toastService.show('info' as ToastType, 'Colección eliminada');
          this.loadListas();
          if (this.selectedLista()?._id === id) this.onCancelEdit();
        }
      });
    }
  }

  onCancelEdit(): void {
    this.selectedLista.set(null);
    this.errorMessage.set('');
    this.successMessage.set('');
  }
}
