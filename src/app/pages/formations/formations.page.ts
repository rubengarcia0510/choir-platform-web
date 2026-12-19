import {
  Component,
  computed,
  inject,
  signal
} from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { concat, finalize, map, of, switchMap } from 'rxjs';
import { AuthService } from '../../auth/auth.service';
import { Choir, ChoirsPort } from '../../choirs/public';
import {
  Concert,
  ConcertRepertoireEntry,
  ConcertsPort
} from '../../concerts/public';
import {
  SingersRosterPort,
  SingersRosterState
} from '../../singers/public';
import { ChangeFormationPositionLockUseCase } from '../../formations/application/change-formation-position-lock.use-case';
import {
  CreateFormationUseCase,
  FormationNameRequiredError
} from '../../formations/application/create-formation.use-case';
import { SaveFormationPositionsUseCase } from '../../formations/application/save-formation-positions.use-case';
import { FormationDraftsPort } from '../../formations/application/ports/formation-drafts.port';
import { FormationPositionLocksPort } from '../../formations/application/ports/formation-position-locks.port';
import { FormationStageComponent } from '../../formations/formation-stage/formation-stage.component';
import { TransitionRankingComponent } from '../../transitions/transition-ranking/transition-ranking.component';
import { OptimizationPreferencesComponent } from '../../optimization/optimization-preferences/optimization-preferences.component';
import { FormationStageSinger } from '../../formations/formation-stage.model';
import { mapFormationStageSingers } from '../../formations/formation-stage.mapper';
import { FormationDraft } from '../../formations/domain/formation-draft.model';
import { Formation } from '../../formations/domain/formation.model';
import { TransitionsApiService } from '../../transitions/transitions-api.service';
import { TransitionSummary, TransitionVersion, TransitionAlternativeRankingResult } from '../../transitions/transition.model';

function httpStatus(error: unknown): number | null {
  return typeof error === 'object'
    && error !== null
    && 'status' in error
    && typeof (error as { status?: unknown }).status === 'number'
    ? (error as { status: number }).status
    : null;
}

const EMPTY_ROSTER: SingersRosterState = {
  singers: [],
  loading: false,
  error: null
};

interface ChoirRosterSnapshot {
  choirId: number | null;
  state: SingersRosterState;
}

const EMPTY_ROSTER_SNAPSHOT: ChoirRosterSnapshot = {
  choirId: null,
  state: EMPTY_ROSTER
};

@Component({
  standalone: true,
  imports: [FormationStageComponent, OptimizationPreferencesComponent, TransitionRankingComponent],
  templateUrl: './formations.page.html',
  styleUrl: './formations.page.scss',
})
export class FormationsPage {
  readonly auth = inject(AuthService);
  private readonly choirsApi = inject(ChoirsPort);
  private readonly concertsApi = inject(ConcertsPort);
  private readonly formationDrafts = inject(FormationDraftsPort);
  private readonly createFormationUseCase = inject(CreateFormationUseCase);
  private readonly saveFormationPositions = inject(SaveFormationPositionsUseCase);
  private readonly changePositionLock = inject(ChangeFormationPositionLockUseCase);
  private readonly transitionsApi = inject(TransitionsApiService);
  private readonly singersRoster = inject(SingersRosterPort);

  readonly concerts = signal<Concert[]>([]);
  readonly repertoire = signal<ConcertRepertoireEntry[]>([]);
  readonly formations = signal<Formation[]>([]);
  readonly selectedConcertId = signal<number | null>(null);
  readonly selectedRepertoireItemId = signal<number | null>(null);
  readonly selectedFormationId = signal<number | null>(null);
  readonly selectedDraft = signal<FormationDraft | null>(null);

  readonly concertsLoading = signal(false);
  readonly repertoireLoading = signal(false);
  readonly formationsLoading = signal(false);
  readonly draftLoading = signal(false);
  readonly savingDraft = signal(false);
  readonly workflowError = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly positionLockError = signal<string | null>(null);
  readonly saveSuccess = signal(false);
  readonly creatingFormation = signal(false);
  readonly createFormationFormOpen = signal(false);
  readonly createFormationName = signal('');
  readonly createFormationDescription = signal('');
  readonly createFormationError = signal<string | null>(null);
  readonly pendingPositionLocks = signal<Record<number, number>>({});
  readonly pendingPositionIds = computed(
    () => Object.keys(this.pendingPositionLocks()).map(Number)
  );
  readonly hasPendingPositionLocks = computed(
    () => Object.keys(this.pendingPositionLocks()).length > 0
  );
  private positionLockOperationSequence = 0;

  readonly formationSingerIds = signal<number[] | null>(null);

  readonly canSaveDraft = computed(
    () => this.selectedDraft() !== null
      && this.selectedFormationId() !== null
      && this.selectedConcertId() !== null
      && this.selectedRepertoireItemId() !== null
      && this.selectedChoirId() !== null
  );

  readonly choirs = signal<Choir[]>([]);
  readonly choirsLoading = signal(true);
  readonly choirsError = signal(false);
  readonly selectedChoirId = signal<number | null>(null);
  private readonly rosterSnapshot = toSignal(
    toObservable(this.selectedChoirId).pipe(
      switchMap(choirId => choirId === null
        ? of(EMPTY_ROSTER_SNAPSHOT)
        : concat(
          of({
            choirId,
            state: { ...EMPTY_ROSTER, loading: true }
          }),
          this.singersRoster.watchRoster(choirId).pipe(
            map(state => ({ choirId, state }))
          )
        )
      )
    ),
    { initialValue: EMPTY_ROSTER_SNAPSHOT }
  );
  readonly rosterState = computed(() => {
    const selectedChoirId = this.selectedChoirId();
    const snapshot = this.rosterSnapshot();
    if (snapshot.choirId === selectedChoirId) return snapshot.state;
    return selectedChoirId === null
      ? EMPTY_ROSTER
      : { ...EMPTY_ROSTER, loading: true };
  });
  readonly transitions = signal<TransitionSummary[]>([]);
  readonly selectedTransitionId = signal<number | null>(null);
  readonly transitionVersions = signal<TransitionVersion[]>([]);
  readonly selectedTransitionVersionId = signal<number | null>(null);
  readonly transitionAlternatives = signal<TransitionAlternativeRankingResult[]>([]);
  readonly transitionsLoading = signal(false);
  readonly transitionVersionsLoading = signal(false);
  readonly transitionAlternativesLoading = signal(false);
  readonly transitionsError = signal<string | null>(null);

  readonly choirKey = computed(() => String(this.selectedChoirId() ?? ''));
  readonly selectedChoirName = computed(
    () => this.choirs().find(choir => choir.id === this.selectedChoirId())?.name ?? ''
  );
  readonly selectedSingers = computed(
    () => this.rosterState().singers
  );

  readonly singerPositions = signal<Record<number, { x: number; y: number }>>({});

  private readonly rosterStageSingers = computed(() =>
    mapFormationStageSingers(
      this.selectedSingers(),
      this.selectedDraft()?.positions ?? [],
      this.singerPositions()
    )
  );

  isLockMutationPending(positionId: number | null): boolean {
    return positionId !== null
      && this.pendingPositionLocks()[positionId] !== undefined;
  }

  togglePositionLock(person: FormationStageSinger): void {
    if (person.positionId === null
      || this.isLockMutationPending(person.positionId)) {
      return;
    }

    this.setPositionLocked(person, !person.locked);
  }

  private setPositionLocked(
    person: FormationStageSinger,
    locked: boolean
  ): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();
    const formationId = this.selectedFormationId();
    const draft = this.selectedDraft();
    const positionId = person.positionId;

    if (choirId === null || concertId === null
      || repertoireItemId === null || formationId === null || draft === null
      || positionId === null || this.draftLoading() || this.savingDraft()) {
      return;
    }

    const operation = this.changePositionLock.execute({
      choirId,
      concertId,
      repertoireItemId,
      formationId,
      draft,
      singerId: person.id,
      positionId,
      locked
    });
    if (operation === null) {
      return;
    }

    const operationId = ++this.positionLockOperationSequence;
    this.pendingPositionLocks.update(pending => ({
      ...pending,
      [positionId]: operationId
    }));
    this.positionLockError.set(null);

    operation.pipe(
      finalize(() => this.clearPendingPositionLock(positionId, operationId))
    ).subscribe({
      next: () => {
        if (!this.isSelectedDraft(
          choirId, concertId, repertoireItemId,
          formationId, draft.draftVersionId
        )) {
          return;
        }

        this.selectedDraft.update(current => current === null
          ? null
          : {
            ...current,
            positions: current.positions.map(candidate =>
              candidate.id === positionId
                ? { ...candidate, locked }
                : candidate
            )
          });
      },
      error: error => {
        if (!this.isSelectedDraft(
          choirId, concertId, repertoireItemId,
          formationId, draft.draftVersionId
        )) {
          return;
        }

        this.positionLockError.set(this.positionLockErrorMessage(error));
      }
    });
  }

  private isSelectedDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number
  ): boolean {
    return this.selectedChoirId() === choirId
      && this.selectedConcertId() === concertId
      && this.selectedRepertoireItemId() === repertoireItemId
      && this.selectedFormationId() === formationId
      && this.selectedDraft()?.draftVersionId === versionId;
  }

  private clearPendingPositionLock(
    positionId: number,
    operationId: number
  ): void {
    this.pendingPositionLocks.update(pending => {
      if (pending[positionId] !== operationId) {
        return pending;
      }

      const { [positionId]: _pending, ...remaining } = pending;
      return remaining;
    });
  }

  private positionLockErrorMessage(error: unknown): string {
    if (httpStatus(error) === 403) {
      return 'No estás autorizado para cambiar el bloqueo de esta posición.';
    }
    if (httpStatus(error) === 409) {
      return 'La versión ya no permite cambiar el bloqueo. Recargá el borrador e intentá nuevamente.';
    }
    return 'No se pudo cambiar el bloqueo de la posición. El estado no fue modificado; podés reintentar.';
  }

  readonly stageSingers = computed(() => {
    const formationId = this.selectedFormationId();
    const draft = this.selectedDraft();

    if (formationId !== null && draft === null) {
      return [];
    }

    const singerIds = this.formationSingerIds()
      ?? draft?.positions.map(position => position.singerId)
      ?? null;
    const singers = this.rosterStageSingers();

    return singerIds === null
      ? singers
      : singers.filter(singer => singerIds.includes(singer.id));
  });

  isSingerInFormation(singerId: number): boolean {
    const singerIds = this.formationSingerIds()
      ?? this.selectedDraft()?.positions.map(position => position.singerId)
      ?? [];
    return singerIds.includes(singerId);
  }

  toggleSingerInFormation(singerId: number): void {
    const draft = this.selectedDraft();
    if (!draft || this.savingDraft() || this.draftLoading()) {
      return;
    }

    const singerIds = this.formationSingerIds()
      ?? draft.positions.map(position => position.singerId);
    this.formationSingerIds.set(
      singerIds.includes(singerId)
        ? singerIds.filter(id => id !== singerId)
        : [...singerIds, singerId]
    );
    this.saveError.set(null);
    this.saveSuccess.set(false);
  }

  constructor() {
    this.loadChoirs();
  }

  loadChoirs(): void {
    this.choirsLoading.set(true);
    this.choirsError.set(false);

    this.choirsApi.list().subscribe({
      next: choirs => {
        this.choirs.set(choirs);
        this.choirsLoading.set(false);

        const currentId = this.selectedChoirId();
        if (currentId !== null && choirs.some(choir => choir.id === currentId)) {
          this.chooseChoir(currentId);
        } else if (choirs.length === 1) {
          this.chooseChoir(choirs[0].id);
        } else {
          this.selectedChoirId.set(null);
        }
      },
      error: () => {
        this.choirsError.set(true);
        this.choirsLoading.set(false);
      }
    });
  }

  selectChoir(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const choirId = Number(value);

    if (!Number.isSafeInteger(choirId) || choirId <= 0) {
      this.selectedChoirId.set(null);
      this.resetWorkflow();
      return;
    }

    this.chooseChoir(choirId);
  }

  selectConcert(event: Event): void {
    const concertId = this.parseSelection(event);
    this.selectedConcertId.set(concertId);
    this.transitionAlternatives.set([]);
    this.transitionAlternativesLoading.set(false);
    this.transitionsError.set(null);
    this.selectedRepertoireItemId.set(null);
    this.selectedFormationId.set(null);
    this.selectedDraft.set(null);
    this.repertoireLoading.set(false);
    this.formationsLoading.set(false);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.repertoire.set([]);
    this.formations.set([]);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.clearWorkflowMessages();

    const choirId = this.selectedChoirId();
    if (choirId === null || concertId === null) {
      return;
    }

    this.loadTransitionAlternatives();
    this.repertoireLoading.set(true);
    this.concertsApi.listConcertRepertoire(choirId, concertId)
      .subscribe({
        next: entries => {
          if (this.selectedChoirId() !== choirId
            || this.selectedConcertId() !== concertId) {
            return;
          }
          this.repertoire.set(entries);
          this.repertoireLoading.set(false);
        },
        error: () => {
          if (this.selectedChoirId() !== choirId
            || this.selectedConcertId() !== concertId) {
            return;
          }
          this.repertoireLoading.set(false);
          this.workflowError.set('No se pudo cargar el repertorio del concierto.');
        }
      });
  }

  selectRepertoireItem(event: Event): void {
    const repertoireItemId = this.parseSelection(event);
    this.selectedRepertoireItemId.set(repertoireItemId);
    this.selectedFormationId.set(null);
    this.selectedDraft.set(null);
    this.formationsLoading.set(false);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.formations.set([]);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.clearWorkflowMessages();

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();

    if (choirId === null || concertId === null || repertoireItemId === null) {
      return;
    }

    this.formationsLoading.set(true);
    this.formationDrafts.listFormations(
      choirId, concertId, repertoireItemId
    ).subscribe({
      next: formations => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId) {
          return;
        }
        this.formations.set(formations);
        this.formationsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId) {
          return;
        }
        this.formationsLoading.set(false);
        this.workflowError.set('No se pudieron cargar las formaciones de esta obra.');
      }
    });
  }

  selectFormation(event: Event): void {
    const formationId = this.parseSelection(event);
    this.selectedFormationId.set(formationId);
    this.selectedDraft.set(null);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.clearWorkflowMessages();

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();

    if (choirId === null || concertId === null
      || repertoireItemId === null || formationId === null) {
      return;
    }

    this.loadSelectedDraft(
      choirId, concertId, repertoireItemId, formationId
    );
  }

  openCreateFormationForm(): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();

    if (choirId === null || concertId === null || repertoireItemId === null) {
      return;
    }

    this.createFormationError.set(null);
    this.createFormationFormOpen.set(true);
    this.createFormationName.set('');
    this.createFormationDescription.set('');
  }

  cancelCreateFormation(): void {
    this.createFormationFormOpen.set(false);
    this.createFormationError.set(null);
    this.createFormationName.set('');
    this.createFormationDescription.set('');
  }

  updateCreateFormationName(event: Event): void {
    this.createFormationName.set((event.target as HTMLInputElement).value);
    this.createFormationError.set(null);
  }

  updateCreateFormationDescription(event: Event): void {
    this.createFormationDescription.set((event.target as HTMLTextAreaElement).value);
  }

  createFormation(event: Event): void {
    event.preventDefault();

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();

    if (choirId === null || concertId === null || repertoireItemId === null) {
      return;
    }

    this.creatingFormation.set(true);
    this.createFormationError.set(null);
    const previousWorkflowError = this.workflowError();
    this.workflowError.set(null);

    this.createFormationUseCase.execute(
      choirId,
      concertId,
      repertoireItemId,
      {
        name: this.createFormationName(),
        description: this.createFormationDescription()
      }
    ).subscribe({
      next: createdFormation => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId) {
          return;
        }

        this.formations.update(current => {
          const existing = current.some(item => item.id === createdFormation.id);
          return existing ? current : [createdFormation, ...current];
        });
        this.createFormationFormOpen.set(false);
        this.createFormationName.set('');
        this.createFormationDescription.set('');
        this.selectedFormationId.set(createdFormation.id);
        this.selectedDraft.set(null);
        this.singerPositions.set({});
        this.formationSingerIds.set(null);
        this.saveError.set(null);
        this.saveSuccess.set(false);

        this.loadSelectedDraft(
          choirId,
          concertId,
          repertoireItemId,
          createdFormation.id,
          true
        );
      },
      error: error => {
        const activeContextMatches = this.selectedChoirId() === choirId
          && this.selectedConcertId() === concertId
          && this.selectedRepertoireItemId() === repertoireItemId;

        if (!activeContextMatches) {
          return;
        }

        this.creatingFormation.set(false);
        if (error instanceof FormationNameRequiredError) {
          this.workflowError.set(previousWorkflowError);
          this.createFormationError.set('El nombre de la formación no puede estar vacío.');
          return;
        }

        const message = httpStatus(error) === 400
          ? 'No se pudo crear la formación. Revisá el nombre y el contenido del borrador.'
          : 'No se pudo crear la formación. Intentá nuevamente.';
        this.createFormationError.set(message);
      }
    });
  }

  savePositions(): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();
    const formationId = this.selectedFormationId();
    const draft = this.selectedDraft();

    if (choirId === null || concertId === null
      || repertoireItemId === null || formationId === null || draft === null
      || this.savingDraft() || this.hasPendingPositionLocks()) {
      return;
    }

    const request = {
      positions: this.stageSingers().map(person => ({
        singerId: person.id,
        x: person.x,
        y: person.y
      }))
    };

    this.savingDraft.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(false);

    this.saveFormationPositions.execute({
      choirId,
      concertId,
      repertoireItemId,
      formationId,
      draft,
      positions: request.positions
    }).subscribe({
      next: savedDraft => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }

        this.selectedDraft.set(savedDraft);
        this.applyDraftPositions(savedDraft);
        this.savingDraft.set(false);
        this.saveSuccess.set(true);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }

        this.savingDraft.set(false);
        this.saveError.set(
          'No se pudieron guardar las posiciones. Tus cambios siguen en pantalla; podés reintentar.'
        );
      }
    });
  }

  retryWorkflow(): void {
    this.workflowError.set(null);

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();
    const formationId = this.selectedFormationId();

    if (choirId === null) {
      return;
    }

    if (concertId === null) {
      this.loadConcerts(choirId);
    } else if (repertoireItemId === null) {
      this.selectConcert({
        target: { value: String(concertId) }
      } as unknown as Event);
    } else if (formationId === null) {
      this.selectRepertoireItem({
        target: { value: String(repertoireItemId) }
      } as unknown as Event);
    } else {
      this.loadSelectedDraft(
        choirId, concertId, repertoireItemId, formationId
      );
    }
  }

  updateStagePosition(change: { singerId: number; x: number; y: number }): void {
    this.singerPositions.update(current => ({
      ...current,
      [change.singerId]: { x: change.x, y: change.y }
    }));
    this.saveError.set(null);
    this.saveSuccess.set(false);
  }

  retrySingers(): void {
    const choirId = this.selectedChoirId();
    if (choirId !== null) {
      this.singersRoster.refreshRoster(choirId);
    }
  }

  private chooseChoir(choirId: number): void {
    this.selectedChoirId.set(choirId);
    this.resetWorkflow();
    this.singersRoster.loadRoster(choirId);
    this.loadTransitions(choirId);
    this.loadConcerts(choirId);
  }

  private loadConcerts(choirId: number): void {
    this.concertsLoading.set(true);
    this.workflowError.set(null);

    this.concertsApi.listConcerts(choirId).subscribe({
      next: concerts => {
        if (this.selectedChoirId() !== choirId) {
          return;
        }
        this.concerts.set(concerts);
        this.concertsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId) {
          return;
        }
        this.concertsLoading.set(false);
        this.workflowError.set('No se pudieron cargar los conciertos del coro.');
      }
    });
  }

  selectTransition(event: Event): void {
    const transitionId = this.parseSelection(event);
    this.selectedTransitionId.set(transitionId);
    this.selectedTransitionVersionId.set(null);
    this.transitionVersionsLoading.set(false);
    this.transitionAlternativesLoading.set(false);
    this.transitionVersions.set([]);
    this.transitionAlternatives.set([]);
    this.transitionsError.set(null);
    const choirId = this.selectedChoirId();
    if (choirId === null || transitionId === null) return;
    this.transitionVersionsLoading.set(true);
    this.transitionsApi.listVersions(choirId, transitionId).subscribe({
      next: versions => {
        if (this.selectedChoirId() !== choirId || this.selectedTransitionId() !== transitionId) return;
        this.transitionVersions.set(versions);
        this.transitionVersionsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId || this.selectedTransitionId() !== transitionId) return;
        this.transitionVersionsLoading.set(false);
        this.transitionsError.set("No se pudieron cargar las versiones de la transición.");
      }
    });
  }

  selectTransitionVersion(event: Event): void {
    const versionId = this.parseSelection(event);
    this.selectedTransitionVersionId.set(versionId);
    this.transitionAlternativesLoading.set(false);
    this.transitionAlternatives.set([]);
    this.transitionsError.set(null);
    if (versionId !== null) this.loadTransitionAlternatives();
  }

  private loadTransitions(choirId: number): void {
    this.transitionsLoading.set(true);
    this.transitionsError.set(null);
    this.transitionsApi.listTransitions(choirId).subscribe({
      next: transitions => {
        if (this.selectedChoirId() !== choirId) return;
        this.transitions.set(transitions);
        this.transitionsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId) return;
        this.transitionsLoading.set(false);
        this.transitionsError.set("No se pudieron cargar las transiciones del coro.");
      }
    });
  }

  private loadTransitionAlternatives(): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const transitionId = this.selectedTransitionId();
    const versionId = this.selectedTransitionVersionId();
    if (choirId === null || concertId === null || transitionId === null || versionId === null) return;
    this.transitionAlternativesLoading.set(true);
    this.transitionsError.set(null);
    this.transitionsApi.listAlternatives(choirId, transitionId, versionId, concertId).subscribe({
      next: alternatives => {
        if (this.selectedChoirId() !== choirId || this.selectedConcertId() !== concertId || this.selectedTransitionId() !== transitionId || this.selectedTransitionVersionId() !== versionId) return;
        this.transitionAlternatives.set(alternatives);
        this.transitionAlternativesLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId || this.selectedConcertId() !== concertId || this.selectedTransitionId() !== transitionId || this.selectedTransitionVersionId() !== versionId) return;
        this.transitionAlternativesLoading.set(false);
        this.transitionsError.set("No se pudieron cargar las alternativas de la transición.");
      }
    });
  }

  private loadSelectedDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    isCreationFlow = false
  ): void {
    this.draftLoading.set(true);

    this.formationDrafts.getDraft(
      choirId, concertId, repertoireItemId, formationId
    ).subscribe({
      next: draft => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }
        this.selectedDraft.set(draft);
        this.applyDraftPositions(draft);
        this.draftLoading.set(false);
        if (isCreationFlow) {
          this.creatingFormation.set(false);
        }
      },
      error: () => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }
        this.draftLoading.set(false);
        if (isCreationFlow) {
          this.creatingFormation.set(false);
          this.workflowError.set(
            'La formación fue creada, pero no se pudieron cargar sus posiciones. Podés reintentar la carga.'
          );
          return;
        }
        this.workflowError.set('No se pudo cargar el borrador de la formación.');
      }
    });
  }

  private applyDraftPositions(draft: FormationDraft): void {
    const positions: Record<number, { x: number; y: number }> = {};

    for (const position of draft.positions) {
      positions[position.singerId] = {
        x: position.x,
        y: position.y
      };
    }

    this.singerPositions.set(positions);
    this.formationSingerIds.set(
      draft.positions.map(position => position.singerId)
    );
  }

  private parseSelection(event: Event): number | null {
    const value = (event.target as HTMLSelectElement).value;
    const id = Number(value);
    return value !== '' && Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private clearWorkflowMessages(): void {
    this.workflowError.set(null);
    this.saveError.set(null);
    this.positionLockError.set(null);
    this.createFormationError.set(null);
    this.createFormationFormOpen.set(false);
    this.createFormationName.set('');
    this.createFormationDescription.set('');
    this.creatingFormation.set(false);
    this.pendingPositionLocks.set({});
    this.saveSuccess.set(false);
  }

  private resetWorkflow(): void {
    this.concerts.set([]);
    this.repertoire.set([]);
    this.formations.set([]);
    this.transitions.set([]);
    this.selectedTransitionId.set(null);
    this.transitionVersions.set([]);
    this.selectedTransitionVersionId.set(null);
    this.transitionAlternatives.set([]);
    this.transitionsLoading.set(false);
    this.transitionVersionsLoading.set(false);
    this.transitionAlternativesLoading.set(false);
    this.transitionsError.set(null);
    this.selectedConcertId.set(null);
    this.selectedRepertoireItemId.set(null);
    this.selectedFormationId.set(null);
    this.selectedDraft.set(null);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.concertsLoading.set(false);
    this.repertoireLoading.set(false);
    this.formationsLoading.set(false);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.clearWorkflowMessages();
    this.workflowError.set(null);
  }
}
