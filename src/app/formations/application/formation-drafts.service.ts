import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';

import {
  CreateFormationCommand,
  FormationDraftsPort
} from './ports/formation-drafts.port';
import {
  CreateFormationResult,
  Formation
} from '../domain/formation.model';
import { FormationDraft } from '../domain/formation-draft.model';

@Injectable({ providedIn: 'root' })
export class FormationDraftsService {
  private readonly drafts = inject(FormationDraftsPort);

  listFormations(
    choirId: number,
    concertId: number,
    repertoireItemId: number
  ): Observable<Formation[]> {
    return this.drafts.listFormations(choirId, concertId, repertoireItemId);
  }

  createFormation(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    command: CreateFormationCommand
  ): Observable<CreateFormationResult> {
    return this.drafts.createFormation(
      choirId, concertId, repertoireItemId, command
    );
  }

  getDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number
  ): Observable<FormationDraft> {
    return this.drafts.getDraft(
      choirId, concertId, repertoireItemId, formationId
    );
  }
}
