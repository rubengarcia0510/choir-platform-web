import { signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { AuthService } from '../../auth/auth.service';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BehaviorSubject, Observable, of, Subject, throwError } from 'rxjs';
import { vi } from 'vitest';

import { ChoirsPort } from '../../choirs/application/ports/choirs.port';
import { ConcertsPort } from '../../concerts/public';
import { DEFAULT_OPTIMIZATION_PREFERENCES } from '../../optimization/optimization-preferences.model';
import { OptimizationPreferencesPort } from '../../formations/application/ports/optimization-preferences.port';
import { ProximityConstraintsPort } from '../../formations/application/ports/proximity-constraints.port';
import { MobilityConstraintsPort } from '../../formations/application/ports/mobility-constraints.port';
import { VisibilityConstraintsPort } from '../../formations/application/ports/visibility-constraints.port';
import { MobilityConstraint } from '../../formations/domain/mobility-constraint.model';
import { PhysicalConstraintsComponent } from '../../formations/physical-constraints/physical-constraints.component';
import { FormationDraftsPort } from '../../formations/application/ports/formation-drafts.port';
import { FormationPositionsPort } from '../../formations/application/ports/formation-positions.port';
import { FormationPositionLocksPort } from '../../formations/application/ports/formation-position-locks.port';
import { FormationsPage } from './formations.page';
import { Singer } from '../../singers/singer.model';
import {
  SingersRosterPort,
  SingersRosterState
} from '../../singers/public';
import { TransitionsPort } from '../../transitions/application/ports/transitions.port';

describe('FormationsPage - editor de escenario CHOIR-21', () => {
  let fixture: ReturnType<typeof TestBed.createComponent<FormationsPage>>;
  let component: FormationsPage;

  const singers: Singer[] = [
    {
      id: 7,
      choirId: 10,
      displayName: 'Ana Prueba',
      email: null,
      voicePart: 'Soprano',
      voiceSectionId: 1,
      mobility: null,
      restrictions: null,
      active: true
    },
    {
      id: 8,
      choirId: 10,
      displayName: 'Bea Prueba',
      email: null,
      voicePart: 'Contralto',
      voiceSectionId: 2,
      mobility: null,
      restrictions: null,
      active: true
    }
  ];

  const rosterState = new BehaviorSubject<SingersRosterState>({
    singers,
    loading: false,
    error: null
  });

  const currentDirector = signal({
    id: 25,
    displayName: 'Rosa Directora',
    email: 'rosa@example.test'
  });

  const loadSingers = vi.fn();
  const refreshSingers = vi.fn();
  const lockPosition = vi.fn((): Observable<void> => of(undefined));
  const unlockPosition = vi.fn((): Observable<void> => of(undefined));
  const createFormation = vi.fn();
  const getDraft = vi.fn();
  const saveDraftPositions = vi.fn();
  const listTransitions = vi.fn(() => of([]));
  const listVersions = vi.fn(() => of([]));
  const listAlternatives = vi.fn(() => of([]));
  const listProximityConstraints = vi.fn(() => of([]));
  const listMobilityConstraints = vi.fn(() => of([] as MobilityConstraint[]));
  const listVisibilityConstraints = vi.fn(() => of([]));
  const updateMobilityConstraint = vi.fn();

  function draft(
    formationId: number,
    draftVersionId: number,
    locked: boolean,
    withPositions = true
  ) {
    return {
      formationId,
      name: 'Formación de prueba',
      description: null,
      draftVersionId,
      versionNumber: 1,
      status: 'DRAFT' as const,
      notes: null,
      createdAt: null,
      positions: withPositions ? [
        {
          id: 60,
          singerId: 7,
          singerNameSnapshot: 'Ana Prueba',
          voicePartSnapshot: 'Soprano',
          voiceSectionIdSnapshot: 1,
          voiceSectionNameSnapshot: 'Soprano',
          divisionNumberSnapshot: null,
          positionLabel: null,
          x: 30,
          y: 40,
          locked
        },
        {
          id: 61,
          singerId: 8,
          singerNameSnapshot: 'Bea Prueba',
          voicePartSnapshot: 'Contralto',
          voiceSectionIdSnapshot: 2,
          voiceSectionNameSnapshot: 'Contralto',
          divisionNumberSnapshot: null,
          positionLabel: null,
          x: 70,
          y: 40,
          locked: false
        }
      ] : []
    };
  }

  beforeEach(async () => {
    rosterState.next({ singers, loading: false, error: null });
    currentDirector.set({
      id: 25,
      displayName: 'Rosa Directora',
      email: 'rosa@example.test'
    });
    refreshSingers.mockClear();
    lockPosition.mockReset();
    lockPosition.mockReturnValue(of(undefined));
    unlockPosition.mockReset();
    unlockPosition.mockReturnValue(of(undefined));
    createFormation.mockReset();
    getDraft.mockReset().mockReturnValue(of(draft(40, 50, false, false)));
    saveDraftPositions.mockReset().mockReturnValue(of(draft(40, 50, false, false)));
    listTransitions.mockClear();
    listVersions.mockClear();
    listAlternatives.mockClear();
    listProximityConstraints.mockClear();
    listMobilityConstraints.mockClear();
    listVisibilityConstraints.mockClear();
    updateMobilityConstraint.mockReset();

    await TestBed.configureTestingModule({
      imports: [FormationsPage],
      providers: [
        {
          provide: TransitionsPort,
          useValue: {
            listTransitions,
            listVersions,
            listAlternatives
          }
        },
        {
          provide: AuthService,
          useValue: { currentDirector }
        },
        {
          provide: FormationDraftsPort,
          useValue: {
            listFormations: () => of([]),
            createFormation,
            getDraft
          }
        },
        {
          provide: FormationPositionsPort,
          useValue: { saveDraftPositions }
        },
        {
          provide: FormationPositionLocksPort,
          useValue: { lockPosition, unlockPosition }
        },
        {
          provide: ConcertsPort,
          useValue: {
            listConcerts: () => of([]),
            listConcertRepertoire: () => of([])
          }
        },
        {
          provide: ChoirsPort,
          useValue: {
            list: () => of([
              {
                id: 10,
                name: 'Coro de prueba',
                description: null,
                archived: false
              }
            ])
          }
        },
        {
          provide: SingersRosterPort,
          useValue: {
            watchRoster: () => rosterState.asObservable(),
            loadRoster: loadSingers,
            refreshRoster: refreshSingers
          }
        },
        {
          provide: OptimizationPreferencesPort,
          useValue: {
            get: vi.fn().mockReturnValue(of(DEFAULT_OPTIMIZATION_PREFERENCES)),
            update: vi.fn().mockReturnValue(of(DEFAULT_OPTIMIZATION_PREFERENCES))
          }
        },
        {
          provide: ProximityConstraintsPort,
          useValue: {
            list: listProximityConstraints,
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn()
          }
        },
        {
          provide: MobilityConstraintsPort,
          useValue: {
            list: listMobilityConstraints,
            create: vi.fn(),
            update: updateMobilityConstraint,
            delete: vi.fn()
          }
        },
        {
          provide: VisibilityConstraintsPort,
          useValue: {
            list: listVisibilityConstraints,
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FormationsPage);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  function pointerEvent(
    currentTarget: HTMLElement,
    pointerId: number,
    clientX: number,
    clientY: number
  ): PointerEvent {
    return {
      currentTarget,
      pointerId,
      clientX,
      clientY,
      preventDefault: vi.fn()
    } as unknown as PointerEvent;
  }

  function stageAndSinger(): {
    stage: HTMLElement;
    person: HTMLElement;
  } {
    const stage = fixture.nativeElement.querySelector(
      '.stage'
    ) as HTMLElement;

    const person = fixture.nativeElement.querySelector(
      '.stage-person'
    ) as HTMLElement;

    if (!stage || !person) {
      throw new Error('No se encontró el escenario o el integrante.');
    }

    vi.spyOn(stage, 'getBoundingClientRect').mockReturnValue({
      x: 0,
      y: 0,
      left: 0,
      top: 0,
      right: 500,
      bottom: 300,
      width: 500,
      height: 300,
      toJSON: () => ({})
    } as DOMRect);

    person.setPointerCapture = vi.fn();

    return { stage, person };
  }

  function setSelectedDraft(locked = false): void {
    component.selectedChoirId.set(10);
    component.selectedConcertId.set(20);
    component.selectedRepertoireItemId.set(30);
    component.selectedFormationId.set(40);
    component.selectedDraft.set(draft(40, 50, locked));
    fixture.detectChanges();
  }

  function selectFormation(formationId: number, locked: boolean): void {
    const draftVersionId = formationId + 10;
    getDraft.mockReturnValue(of(draft(formationId, draftVersionId, locked)));
    component.selectFormation({
      target: { value: String(formationId) }
    } as unknown as Event);
    fixture.detectChanges();
  }

  it('crea una formación nueva con nombre y descripción y carga su borrador inicial', () => {
    const created = {
      id: 41,
      name: 'Apertura 2026',
      description: 'Versión de prueba',
      draftVersionId: 51,
      versionNumber: 1,
      status: 'DRAFT'
    };
    const draftFromServer = draft(41, 51, false, false);

    component.selectedChoirId.set(10);
    component.selectedConcertId.set(20);
    component.selectedRepertoireItemId.set(30);
    fixture.detectChanges();

    component.openCreateFormationForm();
    component.updateCreateFormationName({
      target: { value: '  Apertura 2026  ' }
    } as unknown as Event);
    component.updateCreateFormationDescription({
      target: { value: '  Versión de prueba  ' }
    } as unknown as Event);
    createFormation.mockReturnValue(of(created));
    getDraft.mockReturnValue(of(draftFromServer));

    component.createFormation({ preventDefault: vi.fn() } as unknown as Event);
    fixture.detectChanges();

    expect(createFormation).toHaveBeenCalledWith(10, 20, 30, {
      name: 'Apertura 2026',
      description: 'Versión de prueba'
    });
    expect(component.formations()).toContainEqual(created);
    expect(component.selectedFormationId()).toBe(41);
    expect(component.selectedDraft()?.draftVersionId).toBe(51);
    expect(component.createFormationFormOpen()).toBe(false);
  });

  it('muestra el error cuando la creación falla y no cambia la selección actual', () => {
    const error = new HttpErrorResponse({ status: 400, statusText: 'Bad Request' });

    component.selectedChoirId.set(10);
    component.selectedConcertId.set(20);
    component.selectedRepertoireItemId.set(30);
    component.selectedFormationId.set(40);
    component.selectedDraft.set(draft(40, 50, false, false));
    fixture.detectChanges();

    component.openCreateFormationForm();
    component.updateCreateFormationName({ target: { value: '   ' } } as unknown as Event);
    component.createFormation({ preventDefault: vi.fn() } as unknown as Event);
    expect(component.createFormationError()).toBe('El nombre de la formación no puede estar vacío.');
    expect(createFormation).not.toHaveBeenCalled();

    createFormation.mockReturnValue(throwError(() => error));
    component.updateCreateFormationName({ target: { value: 'Nueva formación' } } as unknown as Event);
    component.createFormation({ preventDefault: vi.fn() } as unknown as Event);
    fixture.detectChanges();

    expect(component.createFormationError()).toBe(
      'No se pudo crear la formación. Revisá el nombre y el contenido del borrador.'
    );
    expect(component.selectedFormationId()).toBe(40);
  });

  it('representa al director sin contarlo como integrante ni permitir arrastrarlo', () => {
    const element = fixture.nativeElement as HTMLElement;
    const director = element.querySelector<HTMLElement>('.stage-director');

    expect(director).toBeTruthy();
    expect(director?.getAttribute('role')).toBe('img');
    expect(director?.getAttribute('aria-label'))
      .toBe('Director del coro: Rosa Directora');
    expect(director?.textContent).toContain('Dirección');
    expect(director?.textContent).toContain('Rosa Directora');
    expect(director?.querySelector('.stage-director-avatar')?.textContent?.trim())
      .toBe('R');
    expect(director?.classList.contains('stage-person')).toBe(false);
    expect(element.querySelectorAll('.stage-person')).toHaveLength(2);
    expect(getComputedStyle(director!).pointerEvents).toBe('none');
  }, 15_000);

  it('muestra integrantes reales y sus secciones vocales', () => {
    const element = fixture.nativeElement as HTMLElement;
    const people = Array.from(
      element.querySelectorAll<HTMLElement>('.stage-person')
    );

    expect(people).toHaveLength(2);
    expect(people[0].textContent).toContain('Ana Prueba');
    expect(people[0].textContent).toContain('Soprano');
    expect(people[1].textContent).toContain('Bea Prueba');
    expect(people[1].textContent).toContain('Contralto');
    expect(loadSingers).toHaveBeenCalledWith(10);
  });

  it('muestra skeletons mientras carga el elenco, sin simular integrantes', () => {
    rosterState.next({ singers, loading: true, error: null });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.stage')).toBeTruthy();
    expect(element.querySelector('.stage-skeleton')).toBeTruthy();
    expect(element.querySelector('.stage-person')).toBeNull();
    expect(element.querySelector('.stage-empty')).toBeNull();
    expect(element.querySelector('.stage')?.getAttribute('aria-busy'))
      .toBe('true');
  });

  it('muestra el error en el escenario y permite reintentar', () => {
    rosterState.next({
      singers: [],
      loading: false,
      error: 'No se pudo cargar el elenco.'
    });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.stage-error[role="alert"]')).toBeTruthy();
    expect(element.querySelector('.stage-skeleton')).toBeNull();
    expect(element.querySelector('.stage-person')).toBeNull();
    expect(element.querySelector('.stage-empty')).toBeNull();

    loadSingers.mockClear();

    const retry = element.querySelector<HTMLButtonElement>(
      '.stage-error button'
    );
    expect(retry).toBeTruthy();
    retry!.click();

    expect(refreshSingers).toHaveBeenCalledWith(10);
  });

  it('muestra el estado vacío cuando la carga termina sin integrantes', () => {
    rosterState.next({ singers: [], loading: false, error: null });
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('.stage-empty')).toBeTruthy();
    expect(element.querySelector('.stage-skeleton')).toBeNull();
    expect(element.querySelector('.stage-person')).toBeNull();
  });

  it('agrupa la distribución inicial por sección y distingue sus colores', () => {
    rosterState.next({
      singers: [
        singers[0],
        {
          ...singers[0],
          id: 9,
          displayName: 'Carla Prueba'
        },
        singers[1]
      ],
      loading: false,
      error: null
    });
    fixture.detectChanges();

    const people = component.stageSingers();
    const ana = people.find(person => person.id === 7)!;
    const carla = people.find(person => person.id === 9)!;
    const bea = people.find(person => person.id === 8)!;

    expect(ana.sectionHue).toBe(carla.sectionHue);
    expect(ana.sectionHue).not.toBe(bea.sectionHue);

    // Soprano ocupa el primer grupo y Contralto el siguiente.
    expect(ana.x).toBeLessThan(bea.x);
    expect(carla.x).toBeLessThan(bea.x);

    const anaElement = (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLElement>('.stage-person-wrapper');

    expect(anaElement?.getAttribute('style'))
      .toContain(`--section-hue: ${ana.sectionHue}`);
  });

  it('representa las posiciones bloqueadas y ofrece acciones accesibles', () => {
    setSelectedDraft(true);

    const element = fixture.nativeElement as HTMLElement;
    const people = Array.from(
      element.querySelectorAll<HTMLButtonElement>('.stage-person')
    );
    const lockActions = Array.from(
      element.querySelectorAll<HTMLButtonElement>('.stage-person-lock-action')
    );

    expect(people[0].textContent).toContain('Bloqueada');
    expect(people[0].getAttribute('aria-label'))
      .toContain('Posición bloqueada');
    expect(people[1].textContent).not.toContain('Bloqueada');
    expect(lockActions[0].getAttribute('aria-label'))
      .toBe('Desbloquear posición de Ana Prueba');
    expect(lockActions[1].getAttribute('aria-label'))
      .toBe('Bloquear posición de Bea Prueba');
    expect(lockActions[0].disabled).toBe(false);
    expect(lockActions[1].disabled).toBe(false);
  });

  it('actualiza el bloqueo y desbloqueo solo después de la respuesta exitosa', () => {
    setSelectedDraft();
    const lockResponse = new Subject<void>();
    lockPosition.mockReturnValue(lockResponse);

    const element = fixture.nativeElement as HTMLElement;
    element.querySelector<HTMLButtonElement>(
      '[aria-label="Bloquear posición de Ana Prueba"]'
    )!.click();

    expect(lockPosition).toHaveBeenCalledWith(10, 20, 30, 40, 50, 60);
    expect(component.stageSingers()[0].locked).toBe(false);
    expect(component.isLockMutationPending(60)).toBe(true);

    lockResponse.next();
    lockResponse.complete();
    fixture.detectChanges();

    expect(component.stageSingers()[0].locked).toBe(true);
    expect(component.isLockMutationPending(60)).toBe(false);

    const unlockResponse = new Subject<void>();
    unlockPosition.mockReturnValue(unlockResponse);
    fixture.detectChanges();
    element.querySelector<HTMLButtonElement>(
      '[aria-label="Desbloquear posición de Ana Prueba"]'
    )!.click();

    expect(unlockPosition).toHaveBeenCalledWith(10, 20, 30, 40, 50, 60);
    expect(component.stageSingers()[0].locked).toBe(true);

    unlockResponse.next();
    unlockResponse.complete();
    fixture.detectChanges();

    expect(component.stageSingers()[0].locked).toBe(false);
  });

  it('preserva el estado confirmado y muestra errores 403 y 409', () => {
    setSelectedDraft();
    lockPosition.mockReturnValue(throwError(
      () => new HttpErrorResponse({ status: 403, statusText: 'Forbidden' })
    ));

    component.togglePositionLock(component.stageSingers()[0]);
    fixture.detectChanges();

    expect(component.stageSingers()[0].locked).toBe(false);
    expect(component.isLockMutationPending(60)).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('No estás autorizado para cambiar el bloqueo');

    setSelectedDraft(true);
    unlockPosition.mockReturnValue(throwError(
      () => new HttpErrorResponse({ status: 409, statusText: 'Conflict' })
    ));

    component.togglePositionLock(component.stageSingers()[0]);
    fixture.detectChanges();

    expect(component.stageSingers()[0].locked).toBe(true);
    expect(component.isLockMutationPending(60)).toBe(false);
    expect((fixture.nativeElement as HTMLElement).textContent)
      .toContain('La versión ya no permite cambiar el bloqueo');
  });

  it('finaliza un bloqueo tardío sin limpiar otra operación del mismo positionId', () => {
    setSelectedDraft();
    const oldResponse = new Subject<void>();
    lockPosition.mockReturnValueOnce(oldResponse);
    component.togglePositionLock(component.stageSingers()[0]);

    selectFormation(41, false);
    const currentResponse = new Subject<void>();
    lockPosition.mockReturnValue(currentResponse);
    component.togglePositionLock(component.stageSingers()[0]);

    expect(component.isLockMutationPending(60)).toBe(true);

    oldResponse.next();
    oldResponse.complete();
    fixture.detectChanges();

    expect(component.selectedDraft()?.draftVersionId).toBe(51);
    expect(component.stageSingers()[0].locked).toBe(false);
    expect(component.positionLockError()).toBeNull();
    expect(component.isLockMutationPending(60)).toBe(true);

    component.savePositions();
    expect(saveDraftPositions).not.toHaveBeenCalled();

    currentResponse.next();
    currentResponse.complete();
    fixture.detectChanges();

    expect(component.stageSingers()[0].locked).toBe(true);
    expect(component.isLockMutationPending(60)).toBe(false);

    saveDraftPositions.mockReturnValue(of(draft(41, 51, true)));
    component.savePositions();

    expect(saveDraftPositions).toHaveBeenCalledWith(
      10,
      20,
      30,
      41,
      51,
      { positions: [
        { singerId: 7, x: 30, y: 40 },
        { singerId: 8, x: 70, y: 40 }
      ] }
    );
  });

  it('finaliza un bloqueo fallido tardío sin contaminar la formación nueva', () => {
    setSelectedDraft();
    const response = new Subject<void>();
    lockPosition.mockReturnValue(response);
    component.togglePositionLock(component.stageSingers()[0]);

    selectFormation(41, false);
    response.error(new HttpErrorResponse({
      status: 409,
      statusText: 'Conflict'
    }));
    fixture.detectChanges();

    expect(component.selectedDraft()?.draftVersionId).toBe(51);
    expect(component.stageSingers()[0].locked).toBe(false);
    expect(component.positionLockError()).toBeNull();
    expect(component.isLockMutationPending(60)).toBe(false);

    component.savePositions();

    expect(saveDraftPositions).toHaveBeenCalledWith(
      10,
      20,
      30,
      41,
      51,
      { positions: [
        { singerId: 7, x: 30, y: 40 },
        { singerId: 8, x: 70, y: 40 }
      ] }
    );
  });

  it('ignora el desbloqueo exitoso tardío para la formación nueva', () => {
    setSelectedDraft(true);
    const response = new Subject<void>();
    unlockPosition.mockReturnValue(response);
    component.togglePositionLock(component.stageSingers()[0]);

    selectFormation(41, true);
    response.next();
    response.complete();
    fixture.detectChanges();

    expect(component.selectedDraft()?.draftVersionId).toBe(51);
    expect(component.stageSingers()[0].locked).toBe(true);
    expect(component.positionLockError()).toBeNull();
    expect(component.isLockMutationPending(60)).toBe(false);
  });

  it('ignora el error de desbloqueo tardío para la formación nueva', () => {
    setSelectedDraft(true);
    const response = new Subject<void>();
    unlockPosition.mockReturnValue(response);
    component.togglePositionLock(component.stageSingers()[0]);

    selectFormation(41, true);
    response.error(new HttpErrorResponse({
      status: 403,
      statusText: 'Forbidden'
    }));
    fixture.detectChanges();

    expect(component.selectedDraft()?.draftVersionId).toBe(51);
    expect(component.stageSingers()[0].locked).toBe(true);
    expect(component.positionLockError()).toBeNull();
    expect(component.isLockMutationPending(60)).toBe(false);
  });

  it('limita la selección de restricciones de proximidad a los coreutas presentes en la formación', () => {
    component.selectedConcertId.set(20);
    component.selectedRepertoireItemId.set(30);
    selectFormation(41, true);
    component.formationSingerIds.set([7]);
    fixture.detectChanges();

    const firstSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Primer coreuta"]'
    ) as HTMLSelectElement | null;
    expect(firstSelect).not.toBeNull();
    const values = Array.from(firstSelect!.options).map(option => option.value);
    expect(values).toContain('7');
    expect(values).not.toContain('8');
  });

  it('loads all restriction flows for the selected formation and refreshes on selection change', () => {
    component.selectedConcertId.set(20);
    component.selectedRepertoireItemId.set(30);
    selectFormation(41, true);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('app-proximity-constraints')).not.toBeNull();
    expect(fixture.nativeElement.querySelector('app-physical-constraints')).not.toBeNull();
    expect(listProximityConstraints).toHaveBeenNthCalledWith(1, 10, 20, 30, 41);
    expect(listMobilityConstraints).toHaveBeenCalledWith(10, 20, 30, 41);
    expect(listVisibilityConstraints).toHaveBeenCalledWith(10, 20, 30, 41);

    selectFormation(42, true);
    fixture.detectChanges();

    expect(listProximityConstraints).toHaveBeenNthCalledWith(2, 10, 20, 30, 42);
    expect(listMobilityConstraints).toHaveBeenLastCalledWith(10, 20, 30, 42);
    expect(listVisibilityConstraints).toHaveBeenLastCalledWith(10, 20, 30, 42);
  });

  it('keeps the selected formation and locked stage positions when mobility is updated', () => {
    const mobility: MobilityConstraint = {
      id: 4,
      formationId: 41,
      singerId: 7,
      minX: 10,
      maxX: 80,
      minY: 20,
      maxY: 90,
      active: true,
      createdAt: '2026-12-27T10:00:00'
    };
    const updatedMobility = { ...mobility, maxX: 75 };
    listMobilityConstraints.mockReturnValueOnce(of([mobility]));
    updateMobilityConstraint.mockReturnValueOnce(of(updatedMobility));
    component.selectedConcertId.set(20);
    component.selectedRepertoireItemId.set(30);
    selectFormation(41, true);
    fixture.detectChanges();

    const physicalConstraints = fixture.debugElement
      .query(By.directive(PhysicalConstraintsComponent))
      .componentInstance as PhysicalConstraintsComponent;
    physicalConstraints.startEditMobility(mobility);
    physicalConstraints.editMaxX.set('75');
    physicalConstraints.saveMobility(mobility, new Event('submit'));
    fixture.detectChanges();

    expect(physicalConstraints.mobilityConstraints()).toEqual([updatedMobility]);
    expect(component.selectedFormationId()).toBe(41);
    expect(component.stageSingers().find(person => person.id === 7))
      .toMatchObject({ x: 30, y: 40, locked: true });
  });

});
