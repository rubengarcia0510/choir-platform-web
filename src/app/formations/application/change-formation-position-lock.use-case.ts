import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { FormationDraft } from '../domain/formation-draft.model';
import { FormationDraftMismatchError } from './formation-draft-mismatch.error';
import { FormationPositionLocksPort } from './ports/formation-position-locks.port';

export interface ChangeFormationPositionLockCommand {
  choirId: number;
  concertId: number;
  repertoireItemId: number;
  formationId: number;
  draft: FormationDraft;
  singerId: number;
  positionId: number;
  locked: boolean;
}

@Injectable({ providedIn: 'root' })
export class ChangeFormationPositionLockUseCase {
  private readonly positionLocks = inject(FormationPositionLocksPort);

  execute(command: ChangeFormationPositionLockCommand): Observable<void> | null {
    if (command.draft.formationId !== command.formationId) {
      return throwError(() => new FormationDraftMismatchError());
    }

    const position = command.draft.positions.find(
      (candidate) => candidate.id === command.positionId && candidate.singerId === command.singerId,
    );

    if (!position || position.locked === command.locked) {
      return null;
    }

    return command.locked
      ? this.positionLocks.lockPosition(
          command.choirId,
          command.concertId,
          command.repertoireItemId,
          command.formationId,
          command.draft.draftVersionId,
          command.positionId,
        )
      : this.positionLocks.unlockPosition(
          command.choirId,
          command.concertId,
          command.repertoireItemId,
          command.formationId,
          command.draft.draftVersionId,
          command.positionId,
        );
  }
}
