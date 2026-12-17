import { TestBed } from '@angular/core/testing';
import { Subject, throwError } from 'rxjs';

import { Singer } from '../domain/singer.model';
import { SingersPort } from '../application/ports/singers.port';
import { SingersRosterState } from '../application/ports/singers-roster.port';
import { SingersRosterService } from './singers-roster.service';
import { SingersStore } from '../singers.store';

describe('SingersRosterService', () => {
  let service: SingersRosterService;
  let list: ReturnType<typeof vi.fn>;
  let response: Subject<Singer[]>;

  const activeSinger: Singer = {
    id: 7,
    choirId: 10,
    displayName: 'Ana Prueba',
    email: 'ana@example.test',
    voicePart: 'Soprano',
    voiceSectionId: 1,
    mobility: 'No aplica',
    restrictions: null,
    active: true
  };
  const inactiveSinger: Singer = { ...activeSinger, id: 8, active: false };

  beforeEach(() => {
    response = new Subject<Singer[]>();
    list = vi.fn().mockReturnValue(response);

    TestBed.configureTestingModule({
      providers: [
        SingersStore,
        SingersRosterService,
        { provide: SingersPort, useValue: { list } }
      ]
    });

    service = TestBed.inject(SingersRosterService);
  });

  it('publishes a per-choir roster projection and load lifecycle', () => {
    const states: SingersRosterState[] = [];
    const subscription = service.watchRoster(10).subscribe(state => states.push(state));
    TestBed.flushEffects();

    expect(states.at(-1)).toEqual({ singers: [], loading: false, error: null });

    service.loadRoster(10);
    expect(list).toHaveBeenCalledWith(10);
    TestBed.flushEffects();
    expect(states.at(-1)?.loading).toBe(true);

    response.next([activeSinger, inactiveSinger]);
    TestBed.flushEffects();

    expect(states.at(-1)).toEqual({
      singers: [{
        id: 7,
        displayName: 'Ana Prueba',
        voicePart: 'Soprano',
        voiceSectionId: 1
      }],
      loading: true,
      error: null
    });

    response.complete();
    TestBed.flushEffects();
    expect(states.at(-1)?.loading).toBe(false);
    subscription.unsubscribe();
  });

  it('publishes load errors and supports retry through the public contract', () => {
    list.mockReturnValueOnce(throwError(() => new Error('Unavailable')))
      .mockReturnValueOnce(response);
    const states: SingersRosterState[] = [];
    const subscription = service.watchRoster(10).subscribe(state => states.push(state));
    TestBed.flushEffects();

    service.loadRoster(10);
    TestBed.flushEffects();
    expect(states.at(-1)?.error).toContain('No se pudo cargar');

    service.refreshRoster(10);
    expect(list).toHaveBeenCalledTimes(2);
    TestBed.flushEffects();
    expect(states.at(-1)?.loading).toBe(true);

    subscription.unsubscribe();
  });
});
