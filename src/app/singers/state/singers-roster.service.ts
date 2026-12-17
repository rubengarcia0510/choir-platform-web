import { effect, inject, Injectable, Injector } from '@angular/core';
import { Observable } from 'rxjs';

import {
  SingersRosterPort,
  SingersRosterState
} from '../application/ports/singers-roster.port';
import { SingersStore } from '../singers.store';

const EMPTY_ROSTER: SingersRosterState = {
  singers: [],
  loading: false,
  error: null
};

@Injectable({ providedIn: 'root' })
export class SingersRosterService extends SingersRosterPort {
  private readonly injector = inject(Injector);
  private readonly store = inject(SingersStore);

  watchRoster(choirId: number): Observable<SingersRosterState> {
    if (!Number.isSafeInteger(choirId) || choirId <= 0) {
      return new Observable(subscriber => {
        subscriber.next(EMPTY_ROSTER);
        subscriber.complete();
      });
    }

    return new Observable(subscriber => {
      const effectRef = effect(() => {
        const key = String(choirId);
        const singers = (this.store.singersByChoir()[key] ?? [])
          .filter(singer => singer.active)
          .map(({ id, displayName, voicePart, voiceSectionId }) => ({
            id,
            displayName,
            voicePart,
            voiceSectionId
          }));

        subscriber.next({
          singers,
          loading: this.store.loadingByChoir()[key] ?? false,
          error: this.store.errorsByChoir()[key] ?? null
        });
      }, {
        injector: this.injector,
        manualCleanup: true
      });

      return () => effectRef.destroy();
    });
  }

  loadRoster(choirId: number): void {
    this.store.loadSingers(choirId);
  }

  refreshRoster(choirId: number): void {
    this.store.refreshSingers(choirId);
  }
}
