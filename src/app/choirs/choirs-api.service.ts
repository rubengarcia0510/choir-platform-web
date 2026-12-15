import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, switchMap } from 'rxjs';

import { CsrfTokenPort } from '../core/security/csrf-token.port';
import { Choir } from './domain/choir.model';
import { ChoirsPort, CreateChoirCommand } from './application/ports/choirs.port';

export type ChoirRequest = CreateChoirCommand;

@Injectable({ providedIn: 'root' })
export class ChoirsApiService implements ChoirsPort {
  private readonly http = inject(HttpClient);
  private readonly csrf = inject(CsrfTokenPort);
  private readonly baseUrl = '/api/choirs';

  list(includeArchived = false): Observable<Choir[]> {
    return this.http.get<Choir[]>(this.baseUrl, {
      params: { includeArchived },
      withCredentials: true
    });
  }

  create(request: ChoirRequest): Observable<Choir> {
    return this.csrf.getCsrfToken().pipe(
      switchMap(token => this.http.post<Choir>(this.baseUrl, request, {
        headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
        withCredentials: true
      }))
    );
  }

  update(choirId: number, request: ChoirRequest): Observable<Choir> {
    return this.csrf.getCsrfToken().pipe(
      switchMap(token => this.http.put<Choir>(
        `${this.baseUrl}/${choirId}`,
        request,
        {
          headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
          withCredentials: true
        }
      ))
    );
  }

  archive(choirId: number): Observable<void> {
    return this.csrf.getCsrfToken().pipe(
      switchMap(token => this.http.delete<void>(
        `${this.baseUrl}/${choirId}`,
        {
          headers: new HttpHeaders({ 'X-CSRF-TOKEN': token }),
          withCredentials: true
        }
      ))
    );
  }
}
