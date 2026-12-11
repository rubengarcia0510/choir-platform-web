import { Component, inject, signal } from '@angular/core';
import { Choir } from '../../choirs/choir.model';
import { ChoirsApiService } from '../../choirs/choirs-api.service';
import { ChoirSingersComponent } from '../../singers/choir-singers/choir-singers.component';

@Component({
  standalone: true,
  imports: [ChoirSingersComponent],
  templateUrl: './choir.page.html',
  styleUrl: './choir.page.scss'
})
export class ChoirPage {
  private readonly api = inject(ChoirsApiService);

  readonly choirs = signal<Choir[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly name = signal('');
  readonly description = signal('');
  readonly editingId = signal<number | null>(null);
  readonly archiveConfirmationId = signal<number | null>(null);
  readonly archivingId = signal<number | null>(null);
  readonly managingChoirId = signal<number | null>(null);

  constructor() {
    this.loadChoirs();
  }

  setName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
    this.formError.set(null);
    this.successMessage.set(null);
  }

  setDescription(event: Event): void {
    this.description.set((event.target as HTMLTextAreaElement).value);
    this.formError.set(null);
    this.successMessage.set(null);
  }

  toggleMembers(choirId: number): void {
    this.managingChoirId.update(current =>
      current === choirId ? null : choirId
    );
  }

  loadChoirs(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.list(true).subscribe({
      next: items => {
        this.choirs.set([...items].sort((a, b) =>
          Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)
        ));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No pudimos cargar los coros. Revisá la conexión e intentá nuevamente.');
        this.loading.set(false);
      }
    });
  }

  beginEdit(choir: Choir): void {
    if (choir.archived) return;
    this.editingId.set(choir.id);
    this.successMessage.set(null);
    this.name.set(choir.name);
    this.description.set(choir.description ?? '');
    this.formError.set(null);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.name.set('');
    this.description.set('');
    this.formError.set(null);
    this.successMessage.set(null);
  }

  save(event?: Event): void {
    event?.preventDefault();

    const name = this.name().trim();
    const description = this.description().trim();

    if (!name) {
      this.formError.set('El nombre del coro es obligatorio.');
      return;
    }
    if (name.length > 160 || description.length > 1000) {
      this.formError.set('El nombre admite hasta 160 caracteres y la descripción hasta 1000.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);
    this.successMessage.set(null);

    const request = { name, description: description || null };
    const id = this.editingId();
    const operation = id === null
      ? this.api.create(request)
      : this.api.update(id, request);

    operation.subscribe({
      next: saved => {
        this.choirs.update(items => [...items.filter(item => item.id !== saved.id), saved]
          .sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)));
        this.saving.set(false);
        this.cancelEdit();
        this.successMessage.set(id === null
          ? 'Coro creado correctamente.' : 'Coro actualizado correctamente.');
      },
      error: () => {
        this.saving.set(false);
        this.successMessage.set(null);
        this.formError.set('No pudimos guardar los datos. Intentá nuevamente.');
      }
    });
  }

  requestArchive(id: number): void {
    this.archiveConfirmationId.set(id);
  }

  cancelArchive(): void {
    this.archiveConfirmationId.set(null);
  }

  confirmArchive(choir: Choir): void {
    if (choir.archived || this.archiveConfirmationId() !== choir.id) return;

    this.archivingId.set(choir.id);
    this.error.set(null);

    this.api.archive(choir.id).subscribe({
      next: () => {
        this.choirs.update(items => items.map(item =>
          item.id === choir.id ? { ...item, archived: true } : item
        ).sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)));
        this.archivingId.set(null);
        this.archiveConfirmationId.set(null);
        if (this.editingId() === choir.id) this.cancelEdit();
      },
      error: () => {
        this.archivingId.set(null);
        this.archiveConfirmationId.set(null);
        this.error.set('No pudimos archivar el coro. Intentá nuevamente.');
      }
    });
  }
}
