import { inject, Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';

import { CreateFormationCommand, FormationDraftsPort } from './ports/formation-drafts.port';
import { CreateFormationResult } from '../domain/formation.model';

export class FormationNameRequiredError extends Error {
  constructor() {
    super('A formation name is required.');
    this.name = 'FormationNameRequiredError';
  }
}

@Injectable({ providedIn: 'root' })
export class CreateFormationUseCase {
  private readonly formations = inject(FormationDraftsPort);

  execute(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    command: CreateFormationCommand,
  ): Observable<CreateFormationResult> {
    const name = command.name.trim();
    if (!name) {
      return throwError(() => new FormationNameRequiredError());
    }

    return this.formations.createFormation(choirId, concertId, repertoireItemId, {
      name,
      description: command.description?.trim() || null,
    });
  }
}
