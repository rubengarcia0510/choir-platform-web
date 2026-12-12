import { Observable } from 'rxjs';

export abstract class CsrfTokenPort {
  abstract getCsrfToken(): Observable<string>;
}
