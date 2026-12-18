import { Observable } from 'rxjs';

export abstract class FormationPositionLocksPort {
  abstract lockPosition(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    positionId: number
  ): Observable<void>;

  abstract unlockPosition(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    positionId: number
  ): Observable<void>;
}
