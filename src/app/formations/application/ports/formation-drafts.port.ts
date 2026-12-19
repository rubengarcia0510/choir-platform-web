import { Observable } from 'rxjs';

import {
  CreateFormationResult,
  Formation
} from '../../domain/formation.model';
import { FormationDraft } from '../../domain/formation-draft.model';

export interface CreateFormationCommand {
  name: string;
  description?: string | null;
}

export abstract class FormationDraftsPort {
  abstract listFormations(
    choirId: number,
    concertId: number,
    repertoireItemId: number
  ): Observable<Formation[]>;

  abstract createFormation(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    command: CreateFormationCommand
  ): Observable<CreateFormationResult>;

  abstract getDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number
  ): Observable<FormationDraft>;
}
