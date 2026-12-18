import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  FormationPositionsPort,
  SaveFormationPositionsCommand
} from './ports/formation-positions.port';
import { FormationDraft } from '../domain/formation-draft.model';

@Injectable({ providedIn: 'root' })
export class FormationPositionsService {
  private readonly positions = inject(FormationPositionsPort);

  saveDraftPositions(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    command: SaveFormationPositionsCommand
  ): Observable<FormationDraft> {
    return this.positions.saveDraftPositions(
      choirId,
      concertId,
      repertoireItemId,
      formationId,
      versionId,
      command
    );
  }
}
