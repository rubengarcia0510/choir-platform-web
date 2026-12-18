import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import { FormationPositionLocksPort } from './ports/formation-position-locks.port';

@Injectable({ providedIn: 'root' })
export class FormationPositionLocksService {
  private readonly locks = inject(FormationPositionLocksPort);

  lockPosition(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    positionId: number
  ): Observable<void> {
    return this.locks.lockPosition(
      choirId, concertId, repertoireItemId,
      formationId, versionId, positionId
    );
  }

  unlockPosition(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    positionId: number
  ): Observable<void> {
    return this.locks.unlockPosition(
      choirId, concertId, repertoireItemId,
      formationId, versionId, positionId
    );
  }
}
