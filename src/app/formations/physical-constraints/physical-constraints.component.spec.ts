import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { MobilityConstraintsPort } from '../application/ports/mobility-constraints.port';
import { VisibilityConstraintsPort } from '../application/ports/visibility-constraints.port';
import { MobilityConstraint } from '../domain/mobility-constraint.model';
import { VisibilityConstraint } from '../domain/visibility-constraint.model';
import { PhysicalConstraintsComponent } from './physical-constraints.component';

describe('PhysicalConstraintsComponent', () => {
  let fixture: ComponentFixture<PhysicalConstraintsComponent>;
  let component: PhysicalConstraintsComponent;
  let mobilityApi: {
    list: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };
  let visibilityApi: {
    list: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  const singers = [
    { id: 10, displayName: 'Ana López' },
    { id: 14, displayName: 'Bruno Díaz' },
  ];
  const mobility: MobilityConstraint = {
    id: 4,
    formationId: 19,
    singerId: 10,
    minX: 10,
    maxX: 80,
    minY: 20,
    maxY: 90,
    active: true,
    createdAt: '2026-12-27T10:00:00',
  };
  const visibility: VisibilityConstraint = {
    id: 7,
    formationId: 19,
    protectedSingerId: 14,
    active: true,
    createdAt: '2026-12-27T10:00:00',
  };

  beforeEach(async () => {
    mobilityApi = {
      list: vi.fn().mockReturnValue(of([mobility])),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };
    visibilityApi = {
      list: vi.fn().mockReturnValue(of([visibility])),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [PhysicalConstraintsComponent],
      providers: [
        { provide: MobilityConstraintsPort, useValue: mobilityApi },
        { provide: VisibilityConstraintsPort, useValue: visibilityApi },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(PhysicalConstraintsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('choirId', 3);
    fixture.componentRef.setInput('concertId', 7);
    fixture.componentRef.setInput('repertoireItemId', 11);
    fixture.componentRef.setInput('formationId', 19);
    fixture.componentRef.setInput('singers', singers);
    fixture.detectChanges();
  });

  it('loads both contracts and renders real singers, region values, and visibility state', () => {
    expect(mobilityApi.list).toHaveBeenCalledWith(3, 7, 11, 19);
    expect(visibilityApi.list).toHaveBeenCalledWith(3, 7, 11, 19);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Ana López');
    expect(text).toContain('X 10–80, Y 20–90');
    expect(text).toContain('Bruno Díaz');
    expect(text).toContain('Coreuta protegido');
  });

  it('creates mobility and only adds the server-confirmed value', () => {
    const created: MobilityConstraint = { ...mobility, id: 5, minX: 15 };
    mobilityApi.create.mockReturnValue(of(created));
    component.createMobilitySingerId.set('10');
    component.createMinX.set('15');
    component.createMaxX.set('80');
    component.createMinY.set('20');
    component.createMaxY.set('90');

    component.createMobility(new Event('submit'));
    fixture.detectChanges();

    expect(mobilityApi.create).toHaveBeenCalledWith(3, 7, 11, 19, {
      singerId: 10,
      minX: 15,
      maxX: 80,
      minY: 20,
      maxY: 90,
    });
    expect(component.mobilityConstraints()).toEqual([mobility, created]);
  });

  it('edits the mobility region while preserving backend-controlled activity', () => {
    const updated: MobilityConstraint = { ...mobility, maxY: 75 };
    mobilityApi.update.mockReturnValue(of(updated));
    component.startEditMobility(mobility);
    component.editMaxY.set('75');
    component.saveMobility(mobility, new Event('submit'));
    fixture.detectChanges();

    expect(mobilityApi.update).toHaveBeenCalledWith(3, 7, 11, 19, 4, {
      minX: 10,
      maxX: 80,
      minY: 20,
      maxY: 75,
      active: true,
    });
    expect(component.mobilityConstraints()).toEqual([updated]);
  });

  it('creates and updates visibility using the protected singer and active flag', () => {
    const created: VisibilityConstraint = { ...visibility, id: 8 };
    visibilityApi.create.mockReturnValue(of(created));
    component.createProtectedSingerId.set('10');
    component.createVisibility(new Event('submit'));
    expect(visibilityApi.create).toHaveBeenCalledWith(3, 7, 11, 19, { protectedSingerId: 10 });
    expect(component.visibilityConstraints()).toContain(created);

    const inactive = { ...created, active: false };
    visibilityApi.update.mockReturnValue(of(inactive));
    component.startEditVisibility(created);
    component.editVisibilityActive.set(false);
    component.saveVisibility(created, new Event('submit'));
    fixture.detectChanges();

    expect(visibilityApi.update).toHaveBeenCalledWith(3, 7, 11, 19, 8, { active: false });
    expect(component.visibilityConstraints()).toEqual([visibility, inactive]);
  });

  it('keeps confirmed values when the backend rejects an action', () => {
    visibilityApi.delete.mockReturnValue(throwError(() => ({ status: 403 })));
    component.deleteVisibility(visibility);
    fixture.detectChanges();

    expect(component.visibilityConstraints()).toEqual([visibility]);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No tenés permisos',
    );
  });

  it.each([
    { status: 400, expectedMessage: 'Revisá los datos de la restricción' },
    { status: 404, expectedMessage: 'ya no está disponible' },
    { status: 409, expectedMessage: 'conflicto con el estado actual' },
  ])('shows a contextual mobility update error for HTTP $status', ({ status, expectedMessage }) => {
    mobilityApi.update.mockReturnValue(throwError(() => ({ status })));
    component.startEditMobility(mobility);
    component.editMaxX.set('75');
    component.saveMobility(mobility, new Event('submit'));
    fixture.detectChanges();

    expect(component.mobilityConstraints()).toEqual([mobility]);
    expect(component.actionError()).toContain(expectedMessage);
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      expectedMessage,
    );
  });

  it('keeps confirmed mobility data and exposes a server failure through an accessible alert', () => {
    mobilityApi.update.mockReturnValue(throwError(() => ({ status: 503 })));
    component.startEditMobility(mobility);
    component.editMaxX.set('75');
    component.saveMobility(mobility, new Event('submit'));
    fixture.detectChanges();

    expect(component.mobilityConstraints()).toEqual([mobility]);
    expect(component.actionError()).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      component.actionError(),
    );
  });

  it('shows the saving state until the visibility update is confirmed', () => {
    const response = new Subject<VisibilityConstraint>();
    visibilityApi.update.mockReturnValue(response);
    component.startEditVisibility(visibility);
    component.editVisibilityActive.set(false);
    component.saveVisibility(visibility, new Event('submit'));
    fixture.detectChanges();

    expect(component.actionBusy()).toBe(true);
    expect(fixture.nativeElement.textContent).toContain('Guardando…');

    response.next({ ...visibility, active: false });
    response.complete();
    fixture.detectChanges();
    expect(component.actionBusy()).toBe(false);
    expect(component.visibilityConstraints()[0].active).toBe(false);
  });

  it('deletes mobility only after backend confirmation', () => {
    mobilityApi.delete.mockReturnValue(of(undefined));
    component.deleteMobility(mobility);
    fixture.detectChanges();

    expect(mobilityApi.delete).toHaveBeenCalledWith(3, 7, 11, 19, 4);
    expect(component.mobilityConstraints()).toEqual([]);
  });

  it('shows an empty state when the backend returns no restrictions', () => {
    mobilityApi.list.mockReturnValueOnce(of([]));
    visibilityApi.list.mockReturnValueOnce(of([]));
    component.retryLoad();
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('no tiene restricciones de movilidad activas');
    expect(text).toContain('no tiene restricciones de visibilidad configuradas');
  });

  it('shows load errors and supports retry', () => {
    mobilityApi.list.mockReturnValueOnce(throwError(() => ({ status: 0 })));
    visibilityApi.list.mockReturnValueOnce(of([visibility]));
    component.retryLoad();
    fixture.detectChanges();
    expect(component.loadError()).toContain('No se pudo conectar');

    mobilityApi.list.mockReturnValueOnce(of([mobility]));
    visibilityApi.list.mockReturnValueOnce(of([visibility]));
    component.retryLoad();
    fixture.detectChanges();
    expect(component.loadError()).toBeNull();
    expect(component.mobilityConstraints()).toEqual([mobility]);
  });

  it('ignores load responses from a previously selected formation', () => {
    const oldMobility = new Subject<MobilityConstraint[]>();
    const oldVisibility = new Subject<VisibilityConstraint[]>();
    mobilityApi.list.mockReturnValueOnce(oldMobility);
    visibilityApi.list.mockReturnValueOnce(oldVisibility);
    component.retryLoad();

    fixture.componentRef.setInput('formationId', 20);
    fixture.detectChanges();
    const current: MobilityConstraint = { ...mobility, id: 9, formationId: 20 };
    mobilityApi.list.mockReturnValue(of([current]));
    visibilityApi.list.mockReturnValue(of([]));
    component.retryLoad();
    oldMobility.next([mobility]);
    oldMobility.complete();
    oldVisibility.next([visibility]);
    oldVisibility.complete();
    fixture.detectChanges();

    expect(component.mobilityConstraints()).toEqual([current]);
    expect(component.visibilityConstraints()).toEqual([]);
  });
});
