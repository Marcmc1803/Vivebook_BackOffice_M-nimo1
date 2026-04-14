import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges, inject } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Lista } from '../../../../Core/services/listas.service';

@Component({
  selector: 'app-lista-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="lista-form">
      <div class="lista-form__header">
        <h3 class="lista-form__title">{{ isEditing ? 'Editar' : 'Nueva' }} Colección</h3>
        <p class="lista-form__subtitle">Define un título y etiquetas para tu colección.</p>
      </div>

      <form [formGroup]="form" (ngSubmit)="onSubmit()" class="lista-form__body">
        <div class="form-group">
          <label for="titulo">Título de la lista</label>
          <input id="titulo" type="text" formControlName="titulo" placeholder="Ej: Mis Favoritos de Terror">
          <span *ngIf="form.get('titulo')?.touched && form.get('titulo')?.invalid" class="error">El título es obligatorio.</span>
        </div>

        <div class="form-group">
          <label for="tagInput">Etiquetas (separadas por comas)</label>
          <input id="tagInput" type="text" formControlName="tagInput" placeholder="Ej: Terror, Clasicos, 2024">
          <p class="help">Ej: "Ficción, Favoritos, 2024"</p>
        </div>

        <div class="form-group">
            <label for="libroSelect">Añadir Libro a la Colección</label>
            <div style="display: flex; gap: 8px;">
                <select id="libroSelect" formControlName="selectedBookId" style="flex: 1;">
                    <option value="" disabled selected>Selecciona un libro...</option>
                    <option *ngFor="let b of allLibros" [value]="b._id">{{ b.title }}</option>
                </select>
                <button type="button" class="btn-add-mini" (click)="onAddLibroToForm()">+</button>
            </div>
        </div>

        <div class="form-group">
            <label>Libros en esta lista ({{ lista?.elementos?.length || 0 }})</label>
            <ul class="elementos-list">
                <li *ngFor="let el of lista?.elementos">
                    {{ el.title }} 
                    <button type="button" class="btn-remove" (click)="onRemoveLibro(el._id)">x</button>
                </li>
            </ul>
        </div>

        <div class="form-actions">
          <button type="button" class="btn-cancel" (click)="onCancel()">Cancelar</button>
          <button type="submit" class="btn-submit" [disabled]="form.invalid || isSaving">
            {{ isSaving ? 'Guardando...' : (isEditing ? 'Actualizar' : 'Crear Lista') }}
          </button>
        </div>

        <div *ngIf="errorMessage" class="alert alert--error">{{ errorMessage }}</div>
        <div *ngIf="successMessage" class="alert alert--success">{{ successMessage }}</div>
      </form>
    </div>
  `,
  styles: [`
    .lista-form { background: white; padding: 24px; border-radius: 12px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); border: 1px solid #eee; }
    .lista-form__title { font-size: 1.25rem; font-weight: 700; color: #111; margin: 0 0 4px; }
    .lista-form__subtitle { font-size: 0.875rem; color: #666; margin-bottom: 24px; }
    .form-group { margin-bottom: 20px; }
    label { display: block; font-size: 0.875rem; font-weight: 600; color: #374151; margin-bottom: 6px; }
    input { width: 100%; padding: 10px 12px; border: 1px solid #d1d5db; border-radius: 6px; font-size: 0.875rem; }
    input:focus { border-color: #3b82f6; outline: none; box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1); }
    .help { font-size: 0.75rem; color: #9ca3af; margin-top: 4px; }
    .error { font-size: 0.75rem; color: #ef4444; margin-top: 4px; }
    .form-actions { display: flex; gap: 12px; margin-top: 24px; }
    .btn-submit { flex: 1; background: #2563eb; color: white; border: none; padding: 10px; border-radius: 6px; font-weight: 600; cursor: pointer; }
    .btn-submit:disabled { background: #94a3b8; cursor: not-allowed; }
    .btn-cancel { padding: 10px 16px; border: 1px solid #d1d5db; background: white; border-radius: 6px; font-weight: 600; color: #4b5563; cursor: pointer; }
    .btn-add-mini { background: #10b981; color: white; border: none; padding: 0 15px; border-radius: 6px; font-weight: bold; cursor: pointer; }
    .btn-remove { background: none; border: none; color: #ef4444; font-weight: bold; cursor: pointer; padding: 0 5px; margin-left: 5px; }
    .elementos-list { margin: 0; padding: 0; list-style: none; font-size: 0.8125rem; color: #4b5563; }
    .elementos-list li { display: flex; justify-content: space-between; padding: 4px 0; border-bottom: 1px solid #f3f4f6; }
    .alert { margin-top: 16px; padding: 12px; border-radius: 6px; font-size: 0.875rem; }
    .alert--error { background: #fee2e2; color: #b91c1c; border: 1px solid #fecaca; }
    .alert--success { background: #dcfce7; color: #15803d; border: 1px solid #bbf7d0; }
  `]
})
export class ListaFormComponent implements OnChanges {
  @Input() lista: Lista | null = null;
  @Input() allLibros: any[] = [];
  @Input() isSaving = false;
  @Input() errorMessage = '';
  @Input() successMessage = '';
  
  @Output() save = new EventEmitter<any>();
  @Output() cancel = new EventEmitter<void>();

  private readonly fb = inject(FormBuilder);
  
  form: FormGroup = this.fb.group({
    titulo: ['', Validators.required],
    tagInput: [''],
    selectedBookId: ['']
  });

  get currentLibros(): any[] {
    if (!this.lista) return [];
    return this.lista.elementos;
  }

  onAddLibroToForm(): void {
    const bookId = this.form.get('selectedBookId')?.value;
    if (!bookId) return;

    const book = this.allLibros.find(b => b._id === bookId);
    if (book && this.lista) {
        if (!this.lista.elementos.some(e => (typeof e === 'string' ? e : e._id) === bookId)) {
            this.lista.elementos = [...this.lista.elementos, book];
        }
    }
    this.form.get('selectedBookId')?.patchValue('');
  }

  onRemoveLibro(bookId: string): void {
      if (this.lista) {
          this.lista.elementos = this.lista.elementos.filter(e => (typeof e === 'string' ? e : e._id) !== bookId);
      }
  }

  get isEditing(): boolean {
    return !!this.lista?._id;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['lista'] && this.lista) {
      this.form.patchValue({
        titulo: this.lista.titulo,
        tagInput: this.lista.etiquetas.join(', ')
      });
    }
    if (changes['successMessage'] && this.successMessage && !this.isEditing) {
        this.form.reset();
    }
  }

  onSubmit(): void {
    if (this.form.valid) {
      const formValue = this.form.value;
      const etiquetas = formValue.tagInput
        ? formValue.tagInput.split(',').map((t: string) => t.trim()).filter((t: string) => t !== '')
        : [];
      
      this.save.emit({
        ...this.lista,
        titulo: formValue.titulo,
        etiquetas: etiquetas
      });
    }
  }

  onCancel(): void {
    this.form.reset();
    this.cancel.emit();
  }
}
