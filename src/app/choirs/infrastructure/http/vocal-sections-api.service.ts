import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, switchMap } from 'rxjs';

import { CsrfTokenPort } from '../../../core/security/csrf-token.port';
import { VocalSection } from '../../domain/vocal-section.model';
import {
  UpdateVocalSectionCommand,
  VocalSectionCommand,
  VocalSectionsPort
} from '../../application/ports/vocal-sections.port';

export type VocalSectionRequest = VocalSectionCommand;
export type UpdateVocalSectionRequest = UpdateVocalSectionCommand;

@Injectable({ providedIn: 'root' })
export class ChoirVocalSectionsApiService implements VocalSectionsPort {
  private readonly http = inject(HttpClient);
  private readonly csrf = inject(CsrfTokenPort);

  list(choirId: number, activeOnly = true): Observable<VocalSection[]> {
    return this.http.get<VocalSection[]>(
      `/api/choirs/${choirId}/vocal-sections`,
      { params: { activeOnly }, withCredentials: true }
    );
  }

  create(
    choirId: number,
    command: VocalSectionCommand
  ): Observable<VocalSection> {
    return this.csrf.getCsrfToken().pipe(
      switchMap(token => this.http.post<VocalSection>(
        `/api/choirs/${choirId}/vocal-sections`,
        command,
        {
          headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
          withCredentials: true
        }
      ))
    );
  }

  update(
    choirId: number,
    sectionId: number,
    command: UpdateVocalSectionCommand
  ): Observable<VocalSection> {
    return this.csrf.getCsrfToken().pipe(
      switchMap(token => this.http.put<VocalSection>(
        `/api/choirs/${choirId}/vocal-sections/${sectionId}`,
        command,
        {
          headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
          withCredentials: true
        }
      ))
    );
  }

  deactivate(choirId: number, sectionId: number): Observable<void> {
    return this.csrf.getCsrfToken().pipe(
      switchMap(token => this.http.delete<void>(
        `/api/choirs/${choirId}/vocal-sections/${sectionId}`,
        {
          headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
          withCredentials: true
        }
      ))
    );
  }
}
