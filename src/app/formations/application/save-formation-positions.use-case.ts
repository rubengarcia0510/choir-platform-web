import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { FormationDraft } from '../domain/formation-draft.model';
import { FormationDraftMismatchError } from './formation-draft-mismatch.error';
import {
  FormationPositionsPort,
  SaveFormationPositionsCommand
} from './ports/formation-positions.port';

export interface SaveFormationPositionsUseCaseCommand {
  choirId: number;
  concertId: number;
  repertoireItemId: number;
  formationId: number;
  draft: FormationDraft;
  positions: SaveFormationPositionsCommand['positions'];
}

@Injectable({ providedIn: 'root' })
export class SaveFormationPositionsUseCase {
  private readonly formationPositions = inject(FormationPositionsPort);

  execute(command: SaveFormationPositionsUseCaseCommand): Observable<FormationDraft> {
    if (command.draft.formationId !== command.formationId) {
      return throwError(() => new FormationDraftMismatchError());
    }

    return this.formationPositions.saveDraftPositions(
      command.choirId,
      command.concertId,
      command.repertoireItemId,
      command.formationId,
      command.draft.draftVersionId,
      { positions: command.positions }
    );
  }
}
