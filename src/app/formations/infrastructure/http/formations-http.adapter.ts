import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';

import {
  CreateFormationCommand,
  FormationDraftsPort
} from '../../application/ports/formation-drafts.port';
import { FormationPositionsPort } from '../../application/ports/formation-positions.port';
import { FormationPositionLocksPort } from '../../application/ports/formation-position-locks.port';
import {
  CreateFormationResult,
  Formation
} from '../../domain/formation.model';
import { FormationDraft } from '../../domain/formation-draft.model';
import {
  SaveFormationPositionsCommand
} from '../../application/ports/formation-positions.port';
import {
  CreateFormationResultDto,
  FormationDraftDto,
  FormationDto,
  SaveFormationPositionsDto
} from './formations.dto';
import {
  toCreateFormationResult,
  toFormation,
  toFormationDraft
} from './formations.mapper';

@Injectable({ providedIn: 'root' })
export class FormationsHttpAdapter implements
  FormationDraftsPort,
  FormationPositionsPort,
  FormationPositionLocksPort {
  private readonly http = inject(HttpClient);

  listFormations(
    choirId: number,
    concertId: number,
    repertoireItemId: number
  ): Observable<Formation[]> {
    return this.http.get<FormationDto[]>(
      this.repertoireFormationsUrl(choirId, concertId, repertoireItemId),
      { withCredentials: true }
    ).pipe(map(formations => formations.map(toFormation)));
  }

  createFormation(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    command: CreateFormationCommand
  ): Observable<CreateFormationResult> {
    return this.http.post<CreateFormationResultDto>(
      this.repertoireFormationsUrl(choirId, concertId, repertoireItemId),
      command,
      { withCredentials: true }
    ).pipe(map(toCreateFormationResult));
  }

  getDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number
  ): Observable<FormationDraft> {
    return this.http.get<FormationDraftDto>(
      `${this.repertoireFormationsUrl(choirId, concertId, repertoireItemId)}/${formationId}/draft`,
      { withCredentials: true }
    ).pipe(map(toFormationDraft));
  }

  saveDraftPositions(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    command: SaveFormationPositionsCommand
  ): Observable<FormationDraft> {
    const body: SaveFormationPositionsDto = command;
    return this.http.put<FormationDraftDto>(
      `${this.repertoireFormationsUrl(choirId, concertId, repertoireItemId)}/${formationId}/versions/${versionId}/positions`,
      body,
      { withCredentials: true }
    ).pipe(map(toFormationDraft));
  }

  lockPosition(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number,
    positionId: number
  ): Observable<void> {
    return this.http.put<void>(
      `${this.repertoireFormationsUrl(choirId, concertId, repertoireItemId)}/${formationId}/versions/${versionId}/positions/${positionId}/lock`,
      null,
      { withCredentials: true }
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
    return this.http.delete<void>(
      `${this.repertoireFormationsUrl(choirId, concertId, repertoireItemId)}/${formationId}/versions/${versionId}/positions/${positionId}/lock`,
      { withCredentials: true }
    );
  }

  private repertoireFormationsUrl(
    choirId: number,
    concertId: number,
    repertoireItemId: number
  ): string {
    return `/api/choirs/${choirId}/concerts/${concertId}/repertoire/${repertoireItemId}/formations`;
  }
}
