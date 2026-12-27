import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { of } from 'rxjs';
import { vi } from 'vitest';

import { AuthService } from '../../../auth/auth.service';
import { ChoirsPort } from '../../../choirs/application/ports/choirs.port';
import { ConcertsPort } from '../../../concerts/public';
import { FormationDraftsPort } from '../../../formations/application/ports/formation-drafts.port';
import { FormationPositionsPort } from '../../../formations/application/ports/formation-positions.port';
import { FormationPositionLocksPort } from '../../../formations/application/ports/formation-position-locks.port';
import { OptimizationPreferencesPort } from '../../../formations/application/ports/optimization-preferences.port';
import { ProximityConstraintsPort } from '../../../formations/application/ports/proximity-constraints.port';
import { FormationsPage } from '../../../pages/formations/formations.page';
import { SingersRosterPort } from '../../../singers/public';
import { TransitionsPort } from '../../application/ports/transitions.port';
import { TransitionSummary } from '../../domain/transition.model';
import { TransitionSelectionComponent } from './transition-selection.component';

describe('FormationsPage - public Transitions integration', () => {
  let fixture: ComponentFixture<FormationsPage>;
  let page: FormationsPage;

  const listTransitions = vi.fn();
  const transition: TransitionSummary = {
    id: 5,
    name: 'Entrada',
    description: null
  };

  beforeEach(async () => {
    listTransitions.mockReset().mockReturnValue(of([transition]));

    await TestBed.configureTestingModule({
      imports: [FormationsPage],
      providers: [
        { provide: AuthService, useValue: { currentDirector: signal(null) } },
        {
          provide: ChoirsPort,
          useValue: {
            list: () => of([{
              id: 10,
              name: 'Coro de prueba',
              description: null,
              archived: false
            }])
          }
        },
        {
          provide: ConcertsPort,
          useValue: {
            listConcerts: () => of([]),
            listConcertRepertoire: () => of([])
          }
        },
        {
          provide: FormationDraftsPort,
          useValue: {
            listFormations: () => of([]),
            createFormation: vi.fn(),
            getDraft: () => of(null)
          }
        },
        { provide: FormationPositionsPort, useValue: { saveDraftPositions: vi.fn() } },
        {
          provide: FormationPositionLocksPort,
          useValue: { lockPosition: vi.fn(), unlockPosition: vi.fn() }
        },
        {
          provide: TransitionsPort,
          useValue: {
            listTransitions,
            listVersions: () => of([]),
            listAlternatives: () => of([])
          }
        },
        {
          provide: OptimizationPreferencesPort,
          useValue: {
            get: () => of({
              distance: 25,
              crossings: 25,
              compactness: 25,
              sectionContinuity: 25
            }),
            update: vi.fn()
          }
        },
        {
          provide: ProximityConstraintsPort,
          useValue: {
            list: () => of([]),
            create: vi.fn(),
            update: vi.fn(),
            delete: vi.fn()
          }
        },
        {
          provide: SingersRosterPort,
          useValue: {
            watchRoster: () => of({ singers: [], loading: false, error: null }),
            loadRoster: vi.fn(),
            refreshRoster: vi.fn()
          }
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(FormationsPage);
    page = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('encapsula la selección en el componente público de Transitions', () => {
    const selection = fixture.debugElement
      .query(By.directive(TransitionSelectionComponent))
      .componentInstance as TransitionSelectionComponent;

    expect(fixture.nativeElement.querySelector('app-transition-selection')).not.toBeNull();

    page.selectChoir({ target: { value: '10' } } as unknown as Event);
    fixture.detectChanges();

    expect(listTransitions).toHaveBeenCalledWith(10);
    expect(selection.choirId).toBe(10);
    expect(selection.transitions()).toEqual([transition]);
    expect(fixture.nativeElement.querySelector('app-transition-ranking')).not.toBeNull();
  });
});
