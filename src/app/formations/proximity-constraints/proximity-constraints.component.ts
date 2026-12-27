import {
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';

import { ProximityConstraintsPort } from '../application/ports/proximity-constraints.port';
import { ProximityConstraint } from '../domain/proximity-constraint.model';

export interface ProximitySingerOption {
  id: number;
  displayName: string;
  voicePart?: string | null;
}

function httpStatus(error: unknown): number | null {
  return typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null;
}

function formatConstraintError(error: unknown, fallback: string): string {
  const status = httpStatus(error);
  if (status === 403) {
    return 'No tenés permisos para gestionar las restricciones de esta formación.';
  }
  if (status === 400) {
    return 'Revisá los datos de la restricción e intentá nuevamente.';
  }
  if (status === 404) {
    return 'La formación o la restricción indicada ya no está disponible.';
  }
  if (status === 409) {
    return 'La restricción entró en conflicto con el estado actual. Actualizá e intentá nuevamente.';
  }
  if (status === 0) {
    return 'No se pudo conectar con el servidor. Intentá nuevamente.';
  }
  return fallback;
}

@Component({
  selector: 'app-proximity-constraints',
  standalone: true,
  templateUrl: './proximity-constraints.component.html',
  styleUrl: './proximity-constraints.component.scss',
})
export class ProximityConstraintsComponent {
  private readonly api = inject(ProximityConstraintsPort);

  readonly choirId = input<number | null>(null);
  readonly concertId = input<number | null>(null);
  readonly repertoireItemId = input<number | null>(null);
  readonly formationId = input<number | null>(null);
  readonly singers = input<ProximitySingerOption[]>([]);
  readonly rosterSingers = input<ProximitySingerOption[]>([]);

  readonly selectedConstraintChange = output<ProximityConstraint | null>();

  readonly constraints = signal<ProximityConstraint[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly creating = signal(false);
  readonly pendingConstraintIds = signal<number[]>([]);
  readonly actionError = signal<string | null>(null);
  readonly actionSuccess = signal<string | null>(null);
  readonly selectedConstraintId = signal<number | null>(null);

  readonly singerOneId = signal<number | null>(null);
  readonly singerTwoId = signal<number | null>(null);
  readonly maxDistance = signal('10');

  readonly editingConstraintId = signal<number | null>(null);
  readonly editMaxDistance = signal('');
  readonly editActive = signal(true);

  readonly hasContext = computed(
    () =>
      this.choirId() !== null &&
      this.concertId() !== null &&
      this.repertoireItemId() !== null &&
      this.formationId() !== null,
  );

  readonly singerNamesById = computed(() => {
    const map = new Map<number, string>();
    for (const singer of this.rosterSingers()) {
      map.set(singer.id, singer.displayName);
    }
    for (const singer of this.singers()) {
      map.set(singer.id, singer.displayName);
    }
    return map;
  });

  readonly availableSingersForTwo = computed(() => {
    const first = this.singerOneId();
    return this.singers().filter((singer) => singer.id !== first);
  });

  private loadSequence = 0;

  constructor() {
    effect(() => {
      const choirId = this.choirId();
      const concertId = this.concertId();
      const repertoireItemId = this.repertoireItemId();
      const formationId = this.formationId();

      untracked(() => {
        this.resetTransientState();
        if (
          choirId === null ||
          concertId === null ||
          repertoireItemId === null ||
          formationId === null
        ) {
          this.constraints.set([]);
          this.loading.set(false);
          this.loadError.set(null);
          return;
        }

        this.fetchConstraints(choirId, concertId, repertoireItemId, formationId);
      });
    });

    effect(() => {
      const allowedIds = new Set(this.singers().map((singer) => singer.id));
      untracked(() => {
        const first = this.singerOneId();
        if (first !== null && !allowedIds.has(first)) {
          this.singerOneId.set(null);
        }
        const second = this.singerTwoId();
        if (second !== null && !allowedIds.has(second)) {
          this.singerTwoId.set(null);
        }
      });
    });
  }

  retryLoad(): void {
    const choirId = this.choirId();
    const concertId = this.concertId();
    const repertoireItemId = this.repertoireItemId();
    const formationId = this.formationId();

    if (
      choirId === null ||
      concertId === null ||
      repertoireItemId === null ||
      formationId === null
    ) {
      return;
    }

    this.fetchConstraints(choirId, concertId, repertoireItemId, formationId);
  }

  singerName(singerId: number): string {
    return this.singerNamesById().get(singerId) ?? `Coreuta #${singerId}`;
  }

  isPendingConstraint(constraintId: number): boolean {
    return this.pendingConstraintIds().includes(constraintId);
  }

  selectSingerOne(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    const next = Number.isFinite(value) && value > 0 ? value : null;
    this.singerOneId.set(next);
    if (next !== null && this.singerTwoId() === next) {
      this.singerTwoId.set(null);
    }
    this.actionError.set(null);
  }

  selectSingerTwo(event: Event): void {
    const value = Number((event.target as HTMLSelectElement).value);
    const next = Number.isFinite(value) && value > 0 ? value : null;
    this.singerTwoId.set(next);
    this.actionError.set(null);
  }

  updateMaxDistance(event: Event): void {
    this.maxDistance.set((event.target as HTMLInputElement).value);
    this.actionError.set(null);
  }

  createConstraint(event: Event): void {
    event.preventDefault();
    const choirId = this.choirId();
    const concertId = this.concertId();
    const repertoireItemId = this.repertoireItemId();
    const formationId = this.formationId();

    if (
      choirId === null ||
      concertId === null ||
      repertoireItemId === null ||
      formationId === null ||
      this.creating()
    ) {
      return;
    }

    const first = this.singerOneId();
    const second = this.singerTwoId();
    const parsedDistance = Number(this.maxDistance());

    if (first === null || second === null) {
      this.actionError.set('Elegí ambos coreutas para crear la restricción.');
      return;
    }

    if (first === second) {
      this.actionError.set('Elegí dos coreutas distintos para la restricción.');
      return;
    }

    if (!Number.isFinite(parsedDistance) || parsedDistance < 0.001) {
      this.actionError.set(
        'Ingresá una distancia máxima positiva (mínimo 0.001 en unidades del escenario).',
      );
      return;
    }

    this.creating.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);

    this.api
      .create(choirId, concertId, repertoireItemId, formationId, {
        singerOneId: first,
        singerTwoId: second,
        maxDistance: parsedDistance,
      })
      .subscribe({
        next: (created) => {
          this.creating.set(false);
          if (this.formationId() !== formationId) {
            return;
          }
          this.constraints.update((items) => [...items, created]);
          this.singerOneId.set(null);
          this.singerTwoId.set(null);
          this.maxDistance.set('10');
          this.actionSuccess.set('Restricción de proximidad creada.');
        },
        error: (error: unknown) => {
          this.creating.set(false);
          if (this.formationId() !== formationId) {
            return;
          }
          this.actionError.set(
            formatConstraintError(error, 'No pudimos crear la restricción. Intentá nuevamente.'),
          );
        },
      });
  }

  toggleSelection(constraint: ProximityConstraint): void {
    const nextId = this.selectedConstraintId() === constraint.id ? null : constraint.id;
    this.selectedConstraintId.set(nextId);
    this.selectedConstraintChange.emit(nextId === null ? null : constraint);
  }

  startEdit(constraint: ProximityConstraint): void {
    this.editingConstraintId.set(constraint.id);
    this.editMaxDistance.set(String(constraint.maxDistance));
    this.editActive.set(constraint.active);
    this.actionError.set(null);
    this.actionSuccess.set(null);
  }

  cancelEdit(): void {
    this.editingConstraintId.set(null);
    this.actionError.set(null);
  }

  updateEditMaxDistance(event: Event): void {
    this.editMaxDistance.set((event.target as HTMLInputElement).value);
    this.actionError.set(null);
  }

  updateEditActive(event: Event): void {
    this.editActive.set((event.target as HTMLInputElement).checked);
    this.actionError.set(null);
  }

  saveEdit(constraint: ProximityConstraint, event: Event): void {
    event.preventDefault();
    const choirId = this.choirId();
    const concertId = this.concertId();
    const repertoireItemId = this.repertoireItemId();
    const formationId = this.formationId();

    if (
      choirId === null ||
      concertId === null ||
      repertoireItemId === null ||
      formationId === null ||
      this.isPendingConstraint(constraint.id)
    ) {
      return;
    }

    const parsedDistance = Number(this.editMaxDistance());
    if (!Number.isFinite(parsedDistance) || parsedDistance < 0.001) {
      this.actionError.set(
        'Ingresá una distancia máxima positiva (mínimo 0.001 en unidades del escenario).',
      );
      return;
    }

    this.addPendingConstraint(constraint.id);
    this.actionError.set(null);
    this.actionSuccess.set(null);

    this.api
      .update(choirId, concertId, repertoireItemId, formationId, constraint.id, {
        maxDistance: parsedDistance,
        active: this.editActive(),
      })
      .subscribe({
        next: (updated) => {
          this.removePendingConstraint(constraint.id);
          if (this.formationId() !== formationId) {
            return;
          }
          this.constraints.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          if (this.selectedConstraintId() === updated.id) {
            this.selectedConstraintChange.emit(updated);
          }
          this.editingConstraintId.set(null);
          this.actionSuccess.set('Restricción de proximidad actualizada.');
        },
        error: (error: unknown) => {
          this.removePendingConstraint(constraint.id);
          if (this.formationId() !== formationId) {
            return;
          }
          this.actionError.set(
            formatConstraintError(
              error,
              'No pudimos actualizar la restricción. Intentá nuevamente.',
            ),
          );
        },
      });
  }

  deleteConstraint(constraint: ProximityConstraint): void {
    const choirId = this.choirId();
    const concertId = this.concertId();
    const repertoireItemId = this.repertoireItemId();
    const formationId = this.formationId();

    if (
      choirId === null ||
      concertId === null ||
      repertoireItemId === null ||
      formationId === null ||
      this.isPendingConstraint(constraint.id)
    ) {
      return;
    }

    this.addPendingConstraint(constraint.id);
    this.actionError.set(null);
    this.actionSuccess.set(null);

    this.api.delete(choirId, concertId, repertoireItemId, formationId, constraint.id).subscribe({
      next: () => {
        this.removePendingConstraint(constraint.id);
        if (this.formationId() !== formationId) {
          return;
        }
        this.constraints.update((items) => items.filter((item) => item.id !== constraint.id));
        if (this.editingConstraintId() === constraint.id) {
          this.editingConstraintId.set(null);
        }
        if (this.selectedConstraintId() === constraint.id) {
          this.selectedConstraintId.set(null);
          this.selectedConstraintChange.emit(null);
        }
        this.actionSuccess.set('Restricción de proximidad eliminada.');
      },
      error: (error: unknown) => {
        this.removePendingConstraint(constraint.id);
        if (this.formationId() !== formationId) {
          return;
        }
        this.actionError.set(
          formatConstraintError(error, 'No pudimos eliminar la restricción. Intentá nuevamente.'),
        );
      },
    });
  }

  private fetchConstraints(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
  ): void {
    const seq = ++this.loadSequence;
    this.loading.set(true);
    this.loadError.set(null);

    this.api.list(choirId, concertId, repertoireItemId, formationId).subscribe({
      next: (items) => {
        if (seq !== this.loadSequence) {
          return;
        }
        this.constraints.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        if (seq !== this.loadSequence) {
          return;
        }
        this.constraints.set([]);
        this.loading.set(false);
        this.loadError.set(
          formatConstraintError(
            error,
            'No pudimos cargar las restricciones de proximidad. Intentá nuevamente.',
          ),
        );
      },
    });
  }

  private resetTransientState(): void {
    this.actionError.set(null);
    this.actionSuccess.set(null);
    this.editingConstraintId.set(null);
    this.pendingConstraintIds.set([]);
    if (this.selectedConstraintId() !== null) {
      this.selectedConstraintId.set(null);
      this.selectedConstraintChange.emit(null);
    }
  }

  private addPendingConstraint(constraintId: number): void {
    this.pendingConstraintIds.update((ids) =>
      ids.includes(constraintId) ? ids : [...ids, constraintId],
    );
  }

  private removePendingConstraint(constraintId: number): void {
    this.pendingConstraintIds.update((ids) => ids.filter((id) => id !== constraintId));
  }
}
