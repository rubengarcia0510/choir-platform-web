import { Observable } from 'rxjs';

import { FormationDraft } from '../../domain/formation-draft.model';

export interface SaveFormationPositionsCommand {
  positions: Array<{
    singerId: number;
    positionLabel?: string | null;
    x: number;
    y: number;
  }>;
}

export abstract class FormationPositionsPort {
  abstract saveDraftPositions(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    command: SaveFormationPositionsCommand
  ): Observable<FormationDraft>;
}
