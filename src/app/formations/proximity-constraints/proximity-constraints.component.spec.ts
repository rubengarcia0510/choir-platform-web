import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, Subject, throwError } from 'rxjs';

import { ProximityConstraintsPort } from '../application/ports/proximity-constraints.port';
import { ProximityConstraint } from '../domain/proximity-constraint.model';
import { ProximityConstraintsComponent } from './proximity-constraints.component';

describe('ProximityConstraintsComponent', () => {
  let fixture: ComponentFixture<ProximityConstraintsComponent>;
  let component: ProximityConstraintsComponent;
  let api: {
    list: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
    delete: ReturnType<typeof vi.fn>;
  };

  const singers = [
    { id: 10, displayName: 'Ana López', voicePart: 'Soprano' },
    { id: 14, displayName: 'Bruno Díaz', voicePart: 'Tenor' },
    { id: 22, displayName: 'Clara Ruiz', voicePart: 'Alto' },
  ];

  const baseConstraint: ProximityConstraint = {
    id: 1,
    formationId: 19,
    singerOneId: 10,
    singerTwoId: 14,
    maxDistance: 12,
    active: true,
    createdAt: '2026-12-26T10:00:00',
  };

  beforeEach(async () => {
    api = {
      list: vi.fn().mockReturnValue(of([baseConstraint])),
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
    };

    await TestBed.configureTestingModule({
      imports: [ProximityConstraintsComponent],
      providers: [{ provide: ProximityConstraintsPort, useValue: api }],
    }).compileComponents();

    fixture = TestBed.createComponent(ProximityConstraintsComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('choirId', 3);
    fixture.componentRef.setInput('concertId', 7);
    fixture.componentRef.setInput('repertoireItemId', 11);
    fixture.componentRef.setInput('formationId', 19);
    fixture.componentRef.setInput('singers', singers);
    fixture.detectChanges();
  });

  it('loads and renders proximity constraints with singer names and normalized stage units', () => {
    expect(api.list).toHaveBeenCalledWith(3, 7, 11, 19);
    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Ana López');
    expect(text).toContain('Bruno Díaz');
    expect(text).toContain('12 unidades');
    expect(text).not.toContain('metros');
  });

  it('prevents selecting the same singer in both dropdowns', () => {
    component.singerOneId.set(10);
    fixture.detectChanges();

    const secondSelect = fixture.nativeElement.querySelector(
      'select[aria-label="Segundo coreuta"]',
    ) as HTMLSelectElement;
    const optionValues = Array.from(secondSelect.options).map((opt) => opt.value);

    expect(optionValues).not.toContain('10');
    expect(optionValues).toContain('14');
  });

  it('creates a constraint and appends it after server confirmation', () => {
    const created: ProximityConstraint = {
      id: 2,
      formationId: 19,
      singerOneId: 10,
      singerTwoId: 22,
      maxDistance: 8.5,
      active: true,
      createdAt: '2026-12-26T10:10:00',
    };
    api.create.mockReturnValue(of(created));

    component.singerOneId.set(10);
    component.singerTwoId.set(22);
    component.maxDistance.set('8.5');
    component.createConstraint(new Event('submit'));
    fixture.detectChanges();

    expect(api.create).toHaveBeenCalledWith(3, 7, 11, 19, {
      singerOneId: 10,
      singerTwoId: 22,
      maxDistance: 8.5,
    });
    expect(component.constraints()).toEqual([baseConstraint, created]);
  });

  it('updates maxDistance and active status via PUT', () => {
    const updated: ProximityConstraint = {
      ...baseConstraint,
      maxDistance: 18,
      active: false,
    };
    api.update.mockReturnValue(of(updated));

    component.startEdit(baseConstraint);
    component.editMaxDistance.set('18');
    component.editActive.set(false);
    component.saveEdit(baseConstraint, new Event('submit'));
    fixture.detectChanges();

    expect(api.update).toHaveBeenCalledWith(3, 7, 11, 19, 1, {
      maxDistance: 18,
      active: false,
    });
    expect(component.constraints()[0]).toEqual(updated);
  });

  it('deletes a constraint after server confirmation and clears selection', () => {
    api.delete.mockReturnValue(of(undefined));
    const selectedSpy = vi.fn();
    component.selectedConstraintChange.subscribe(selectedSpy);

    component.toggleSelection(baseConstraint);
    component.deleteConstraint(baseConstraint);
    fixture.detectChanges();

    expect(api.delete).toHaveBeenCalledWith(3, 7, 11, 19, 1);
    expect(component.constraints()).toEqual([]);
    expect(selectedSpy).toHaveBeenLastCalledWith(null);
  });

  it('shows a comprehensible authorization error on 403 without removing the constraint', () => {
    api.delete.mockReturnValue(throwError(() => ({ status: 403 })));

    component.deleteConstraint(baseConstraint);
    fixture.detectChanges();

    expect(component.constraints()).toEqual([baseConstraint]);
    expect(component.actionError()).toContain('No tenés permisos');
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'No tenés permisos',
    );
  });

  it('shows load error and allows retrying', () => {
    api.list.mockReturnValueOnce(throwError(() => ({ status: 0 })));
    component.retryLoad();
    fixture.detectChanges();

    expect(component.loadError()).toContain('No se pudo conectar');

    api.list.mockReturnValueOnce(of([baseConstraint]));
    component.retryLoad();
    fixture.detectChanges();

    expect(component.loadError()).toBeNull();
    expect(component.constraints()).toEqual([baseConstraint]);
  });

  it('keeps displaying existing constraints when a singer is no longer in the formation', () => {
    fixture.componentRef.setInput('rosterSingers', singers);
    fixture.componentRef.setInput('singers', [singers[0], singers[2]]);
    fixture.detectChanges();

    const text = fixture.nativeElement.textContent as string;
    expect(text).toContain('Ana López');
    expect(text).toContain('Bruno Díaz');

    const firstSelectOptions = Array.from(
      (
        fixture.nativeElement.querySelector(
          'select[aria-label="Primer coreuta"]',
        ) as HTMLSelectElement
      ).options,
    ).map((opt) => opt.value);
    expect(firstSelectOptions).not.toContain('14');

    fixture.componentRef.setInput('rosterSingers', []);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Coreuta #14');
  });

  it('clears selected singer inputs if that singer leaves the formation', () => {
    component.singerOneId.set(10);
    component.singerTwoId.set(14);
    fixture.detectChanges();

    fixture.componentRef.setInput('singers', [singers[0], singers[2]]);
    fixture.detectChanges();

    expect(component.singerOneId()).toBe(10);
    expect(component.singerTwoId()).toBeNull();
  });

  it('handles HTTP 400 invalid data on create and resets creating state', () => {
    api.create.mockReturnValue(throwError(() => ({ status: 400 })));

    component.singerOneId.set(10);
    component.singerTwoId.set(22);
    component.maxDistance.set('8.5');
    component.createConstraint(new Event('submit'));
    fixture.detectChanges();

    expect(component.creating()).toBe(false);
    expect(component.actionError()).toBe(
      'Revisá los datos de la restricción e intentá nuevamente.',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Revisá los datos de la restricción',
    );
  });

  it('handles HTTP 404 on delete and resets pending state without removing constraint', () => {
    api.delete.mockReturnValue(throwError(() => ({ status: 404 })));

    component.deleteConstraint(baseConstraint);
    fixture.detectChanges();

    expect(component.isPendingConstraint(baseConstraint.id)).toBe(false);
    expect(component.pendingConstraintIds()).toEqual([]);
    expect(component.constraints()).toEqual([baseConstraint]);
    expect(component.actionError()).toBe(
      'La formación o la restricción indicada ya no está disponible.',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'ya no está disponible',
    );
  });

  it('handles HTTP 409 conflict on update and resets pending state', () => {
    api.update.mockReturnValue(throwError(() => ({ status: 409 })));

    component.startEdit(baseConstraint);
    component.editMaxDistance.set('20');
    component.saveEdit(baseConstraint, new Event('submit'));
    fixture.detectChanges();

    expect(component.isPendingConstraint(baseConstraint.id)).toBe(false);
    expect(component.pendingConstraintIds()).toEqual([]);
    expect(component.constraints()[0]).toEqual(baseConstraint);
    expect(component.actionError()).toBe(
      'La restricción entró en conflicto con el estado actual. Actualizá e intentá nuevamente.',
    );
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'entró en conflicto con el estado actual',
    );
  });

  it('ignores a late list response from the previously selected formation', () => {
    const previousFormationResponse = new Subject<ProximityConstraint[]>();
    const currentFormationConstraint: ProximityConstraint = {
      ...baseConstraint,
      id: 2,
      formationId: 21,
      maxDistance: 18,
    };
    api.list
      .mockReturnValueOnce(previousFormationResponse)
      .mockReturnValueOnce(of([currentFormationConstraint]));

    fixture.componentRef.setInput('formationId', 20);
    fixture.detectChanges();
    fixture.componentRef.setInput('formationId', 21);
    fixture.detectChanges();

    expect(api.list).toHaveBeenNthCalledWith(2, 3, 7, 11, 20);
    expect(api.list).toHaveBeenNthCalledWith(3, 3, 7, 11, 21);
    expect(component.constraints()).toEqual([currentFormationConstraint]);

    previousFormationResponse.next([baseConstraint]);
    previousFormationResponse.complete();
    fixture.detectChanges();

    expect(component.constraints()).toEqual([currentFormationConstraint]);
  });

  it('keeps confirmed constraints and exposes a server failure through an accessible alert', () => {
    api.update.mockReturnValue(throwError(() => ({ status: 503 })));

    component.startEdit(baseConstraint);
    component.editMaxDistance.set('20');
    component.saveEdit(baseConstraint, new Event('submit'));
    fixture.detectChanges();

    expect(component.constraints()).toEqual([baseConstraint]);
    expect(component.actionError()).toBeTruthy();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      component.actionError(),
    );
  });

  it('handles HTTP 404 on list and resets loading state', () => {
    api.list.mockReturnValueOnce(throwError(() => ({ status: 404 })));

    component.retryLoad();
    fixture.detectChanges();

    expect(component.loading()).toBe(false);
    expect(component.constraints()).toEqual([]);
    expect(component.loadError()).toBe(
      'La formación o la restricción indicada ya no está disponible.',
    );
  });
});
