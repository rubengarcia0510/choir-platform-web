import { Component, effect, inject, input, signal, untracked } from '@angular/core';
import { forkJoin } from 'rxjs';

import { MobilityConstraintsPort } from '../application/ports/mobility-constraints.port';
import { VisibilityConstraintsPort } from '../application/ports/visibility-constraints.port';
import { MobilityConstraint } from '../domain/mobility-constraint.model';
import { VisibilityConstraint } from '../domain/visibility-constraint.model';

export interface PhysicalConstraintSingerOption {
  id: number;
  displayName: string;
}

interface FormationContext {
  choirId: number;
  concertId: number;
  repertoireItemId: number;
  formationId: number;
}

function httpStatus(error: unknown): number | null {
  return typeof error === 'object' &&
    error !== null &&
    'status' in error &&
    typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null;
}

function formatError(error: unknown, fallback: string): string {
  switch (httpStatus(error)) {
    case 400:
      return 'Revisá los datos de la restricción e intentá nuevamente.';
    case 403:
      return 'No tenés permisos para gestionar las restricciones de esta formación.';
    case 404:
      return 'La formación o la restricción ya no está disponible. Recargá e intentá nuevamente.';
    case 409:
      return 'La restricción entra en conflicto con el estado actual. Recargá e intentá nuevamente.';
    case 0:
      return 'No se pudo conectar con el servidor. Intentá nuevamente.';
    default:
      return fallback;
  }
}

function numericValue(value: string): number | null {
  if (value.trim() === '') {
    return null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

@Component({
  selector: 'app-physical-constraints',
  standalone: true,
  templateUrl: './physical-constraints.component.html',
  styleUrl: './physical-constraints.component.scss',
})
export class PhysicalConstraintsComponent {
  private readonly mobilityApi = inject(MobilityConstraintsPort);
  private readonly visibilityApi = inject(VisibilityConstraintsPort);

  readonly choirId = input<number | null>(null);
  readonly concertId = input<number | null>(null);
  readonly repertoireItemId = input<number | null>(null);
  readonly formationId = input<number | null>(null);
  readonly singers = input<PhysicalConstraintSingerOption[]>([]);
  readonly rosterSingers = input<PhysicalConstraintSingerOption[]>([]);

  readonly mobilityConstraints = signal<MobilityConstraint[]>([]);
  readonly visibilityConstraints = signal<VisibilityConstraint[]>([]);
  readonly loading = signal(false);
  readonly loadError = signal<string | null>(null);
  readonly actionBusy = signal(false);
  readonly actionError = signal<string | null>(null);
  readonly actionSuccess = signal<string | null>(null);

  readonly createMobilitySingerId = signal('');
  readonly createMinX = signal('0');
  readonly createMaxX = signal('100');
  readonly createMinY = signal('0');
  readonly createMaxY = signal('100');
  readonly createProtectedSingerId = signal('');

  readonly editingMobilityId = signal<number | null>(null);
  readonly editMinX = signal('');
  readonly editMaxX = signal('');
  readonly editMinY = signal('');
  readonly editMaxY = signal('');
  readonly editingVisibilityId = signal<number | null>(null);
  readonly editVisibilityActive = signal(false);

  private loadSequence = 0;

  constructor() {
    effect(() => {
      const context = this.currentContext();
      untracked(() => {
        this.loadSequence++;
        this.actionBusy.set(false);
        this.actionError.set(null);
        this.actionSuccess.set(null);
        this.editingMobilityId.set(null);
        this.editingVisibilityId.set(null);

        if (context === null) {
          this.mobilityConstraints.set([]);
          this.visibilityConstraints.set([]);
          this.loading.set(false);
          this.loadError.set(null);
          return;
        }

        this.fetchConstraints(context);
      });
    });
  }

  retryLoad(): void {
    const context = this.currentContext();
    if (context !== null) {
      this.fetchConstraints(context);
    }
  }

  singerName(singerId: number): string {
    return (
      this.singers().find((singer) => singer.id === singerId)?.displayName ??
      this.rosterSingers().find((singer) => singer.id === singerId)?.displayName ??
      `Coreuta #${singerId}`
    );
  }

  selectCreateMobilitySinger(event: Event): void {
    this.createMobilitySingerId.set((event.target as HTMLSelectElement).value);
    this.clearActionMessage();
  }

  updateCreateMobilityField(field: 'minX' | 'maxX' | 'minY' | 'maxY', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const setters = {
      minX: this.createMinX,
      maxX: this.createMaxX,
      minY: this.createMinY,
      maxY: this.createMaxY,
    };
    setters[field].set(value);
    this.clearActionMessage();
  }

  createMobility(event: Event): void {
    event.preventDefault();
    const context = this.currentContext();
    const singerId = numericValue(this.createMobilitySingerId());
    const minX = numericValue(this.createMinX());
    const maxX = numericValue(this.createMaxX());
    const minY = numericValue(this.createMinY());
    const maxY = numericValue(this.createMaxY());
    if (context === null || this.actionBusy()) {
      return;
    }
    if ([singerId, minX, maxX, minY, maxY].some((value) => value === null)) {
      this.actionError.set('Completá el coreuta y los cuatro límites de la región.');
      return;
    }

    this.beginAction();
    this.mobilityApi
      .create(context.choirId, context.concertId, context.repertoireItemId, context.formationId, {
        singerId: singerId!,
        minX: minX!,
        maxX: maxX!,
        minY: minY!,
        maxY: maxY!,
      })
      .subscribe({
        next: (created) => {
          if (!this.isCurrent(context)) {
            return;
          }
          this.mobilityConstraints.update((items) => [...items, created]);
          this.createMobilitySingerId.set('');
          this.finishAction('Restricción de movilidad creada.');
        },
        error: (error: unknown) => {
          if (this.isCurrent(context)) {
            this.failAction(
              error,
              'No pudimos crear la restricción de movilidad. Intentá nuevamente.',
            );
          }
        },
      });
  }

  startEditMobility(constraint: MobilityConstraint): void {
    this.editingMobilityId.set(constraint.id);
    this.editMinX.set(String(constraint.minX));
    this.editMaxX.set(String(constraint.maxX));
    this.editMinY.set(String(constraint.minY));
    this.editMaxY.set(String(constraint.maxY));
    this.clearActionMessage();
  }

  updateEditMobilityField(field: 'minX' | 'maxX' | 'minY' | 'maxY', event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    const setters = {
      minX: this.editMinX,
      maxX: this.editMaxX,
      minY: this.editMinY,
      maxY: this.editMaxY,
    };
    setters[field].set(value);
    this.clearActionMessage();
  }

  cancelEditMobility(): void {
    this.editingMobilityId.set(null);
    this.clearActionMessage();
  }

  saveMobility(constraint: MobilityConstraint, event: Event): void {
    event.preventDefault();
    const context = this.currentContext();
    const minX = numericValue(this.editMinX());
    const maxX = numericValue(this.editMaxX());
    const minY = numericValue(this.editMinY());
    const maxY = numericValue(this.editMaxY());
    if (context === null || this.actionBusy()) {
      return;
    }
    if ([minX, maxX, minY, maxY].some((value) => value === null)) {
      this.actionError.set('Completá los cuatro límites de la región.');
      return;
    }

    this.beginAction();
    this.mobilityApi
      .update(
        context.choirId,
        context.concertId,
        context.repertoireItemId,
        context.formationId,
        constraint.id,
        {
          minX: minX!,
          maxX: maxX!,
          minY: minY!,
          maxY: maxY!,
          active: constraint.active,
        },
      )
      .subscribe({
        next: (updated) => {
          if (!this.isCurrent(context)) {
            return;
          }
          this.mobilityConstraints.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.editingMobilityId.set(null);
          this.finishAction('Restricción de movilidad actualizada.');
        },
        error: (error: unknown) => {
          if (this.isCurrent(context)) {
            this.failAction(
              error,
              'No pudimos actualizar la restricción de movilidad. Intentá nuevamente.',
            );
          }
        },
      });
  }

  deleteMobility(constraint: MobilityConstraint): void {
    const context = this.currentContext();
    if (context === null || this.actionBusy()) {
      return;
    }
    this.beginAction();
    this.mobilityApi
      .delete(
        context.choirId,
        context.concertId,
        context.repertoireItemId,
        context.formationId,
        constraint.id,
      )
      .subscribe({
        next: () => {
          if (!this.isCurrent(context)) {
            return;
          }
          this.mobilityConstraints.update((items) =>
            items.filter((item) => item.id !== constraint.id),
          );
          this.finishAction('Restricción de movilidad eliminada.');
        },
        error: (error: unknown) => {
          if (this.isCurrent(context)) {
            this.failAction(
              error,
              'No pudimos eliminar la restricción de movilidad. Intentá nuevamente.',
            );
          }
        },
      });
  }

  selectCreateProtectedSinger(event: Event): void {
    this.createProtectedSingerId.set((event.target as HTMLSelectElement).value);
    this.clearActionMessage();
  }

  createVisibility(event: Event): void {
    event.preventDefault();
    const context = this.currentContext();
    const protectedSingerId = numericValue(this.createProtectedSingerId());
    if (context === null || this.actionBusy()) {
      return;
    }
    if (protectedSingerId === null) {
      this.actionError.set('Elegí el coreuta que querés proteger.');
      return;
    }

    this.beginAction();
    this.visibilityApi
      .create(context.choirId, context.concertId, context.repertoireItemId, context.formationId, {
        protectedSingerId,
      })
      .subscribe({
        next: (created) => {
          if (!this.isCurrent(context)) {
            return;
          }
          this.visibilityConstraints.update((items) => [...items, created]);
          this.createProtectedSingerId.set('');
          this.finishAction('Restricción de visibilidad creada.');
        },
        error: (error: unknown) => {
          if (this.isCurrent(context)) {
            this.failAction(
              error,
              'No pudimos crear la restricción de visibilidad. Intentá nuevamente.',
            );
          }
        },
      });
  }

  startEditVisibility(constraint: VisibilityConstraint): void {
    this.editingVisibilityId.set(constraint.id);
    this.editVisibilityActive.set(constraint.active);
    this.clearActionMessage();
  }

  updateEditVisibilityActive(event: Event): void {
    this.editVisibilityActive.set((event.target as HTMLInputElement).checked);
    this.clearActionMessage();
  }

  cancelEditVisibility(): void {
    this.editingVisibilityId.set(null);
    this.clearActionMessage();
  }

  saveVisibility(constraint: VisibilityConstraint, event: Event): void {
    event.preventDefault();
    const context = this.currentContext();
    if (context === null || this.actionBusy()) {
      return;
    }
    this.beginAction();
    this.visibilityApi
      .update(
        context.choirId,
        context.concertId,
        context.repertoireItemId,
        context.formationId,
        constraint.id,
        {
          active: this.editVisibilityActive(),
        },
      )
      .subscribe({
        next: (updated) => {
          if (!this.isCurrent(context)) {
            return;
          }
          this.visibilityConstraints.update((items) =>
            items.map((item) => (item.id === updated.id ? updated : item)),
          );
          this.editingVisibilityId.set(null);
          this.finishAction('Restricción de visibilidad actualizada.');
        },
        error: (error: unknown) => {
          if (this.isCurrent(context)) {
            this.failAction(
              error,
              'No pudimos actualizar la restricción de visibilidad. Intentá nuevamente.',
            );
          }
        },
      });
  }

  deleteVisibility(constraint: VisibilityConstraint): void {
    const context = this.currentContext();
    if (context === null || this.actionBusy()) {
      return;
    }
    this.beginAction();
    this.visibilityApi
      .delete(
        context.choirId,
        context.concertId,
        context.repertoireItemId,
        context.formationId,
        constraint.id,
      )
      .subscribe({
        next: () => {
          if (!this.isCurrent(context)) {
            return;
          }
          this.visibilityConstraints.update((items) =>
            items.filter((item) => item.id !== constraint.id),
          );
          this.finishAction('Restricción de visibilidad eliminada.');
        },
        error: (error: unknown) => {
          if (this.isCurrent(context)) {
            this.failAction(
              error,
              'No pudimos eliminar la restricción de visibilidad. Intentá nuevamente.',
            );
          }
        },
      });
  }

  private fetchConstraints(context: FormationContext): void {
    const sequence = ++this.loadSequence;
    this.loading.set(true);
    this.loadError.set(null);
    forkJoin({
      mobility: this.mobilityApi.list(
        context.choirId,
        context.concertId,
        context.repertoireItemId,
        context.formationId,
      ),
      visibility: this.visibilityApi.list(
        context.choirId,
        context.concertId,
        context.repertoireItemId,
        context.formationId,
      ),
    }).subscribe({
      next: (result) => {
        if (sequence !== this.loadSequence || !this.isCurrent(context)) {
          return;
        }
        this.mobilityConstraints.set(result.mobility);
        this.visibilityConstraints.set(result.visibility);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        if (sequence !== this.loadSequence || !this.isCurrent(context)) {
          return;
        }
        this.mobilityConstraints.set([]);
        this.visibilityConstraints.set([]);
        this.loading.set(false);
        this.loadError.set(
          formatError(
            error,
            'No pudimos cargar las restricciones de la formación. Intentá nuevamente.',
          ),
        );
      },
    });
  }

  private currentContext(): FormationContext | null {
    const choirId = this.choirId();
    const concertId = this.concertId();
    const repertoireItemId = this.repertoireItemId();
    const formationId = this.formationId();
    return choirId !== null &&
      concertId !== null &&
      repertoireItemId !== null &&
      formationId !== null
      ? { choirId, concertId, repertoireItemId, formationId }
      : null;
  }

  private isCurrent(context: FormationContext): boolean {
    const current = this.currentContext();
    return (
      current !== null &&
      current.choirId === context.choirId &&
      current.concertId === context.concertId &&
      current.repertoireItemId === context.repertoireItemId &&
      current.formationId === context.formationId
    );
  }

  private beginAction(): void {
    this.actionBusy.set(true);
    this.actionError.set(null);
    this.actionSuccess.set(null);
  }

  private finishAction(message: string): void {
    this.actionBusy.set(false);
    this.actionSuccess.set(message);
  }

  private failAction(error: unknown, fallback: string): void {
    this.actionBusy.set(false);
    this.actionError.set(formatError(error, fallback));
  }

  private clearActionMessage(): void {
    this.actionError.set(null);
    this.actionSuccess.set(null);
  }
}
