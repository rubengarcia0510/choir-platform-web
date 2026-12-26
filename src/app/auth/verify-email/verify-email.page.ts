import { Component, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { take } from 'rxjs';

import { AuthService } from '../auth.service';
import { AuthError } from '../domain/auth.models';

@Component({
  selector: 'app-verify-email-page',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './verify-email.page.html',
  styleUrl: './verify-email.page.scss',
})
export class VerifyEmailPage {
  readonly isLoading = signal(true);
  readonly isVerified = signal(false);
  readonly errorMessage = signal('');

  constructor(route: ActivatedRoute, auth: AuthService) {
    route.queryParamMap.pipe(take(1)).subscribe((params) => {
      const token = params.get('token');

      if (!token) {
        this.isLoading.set(false);
        this.errorMessage.set(
          'El enlace no contiene un token de verificación. Revisá que hayas abierto el enlace completo del correo.',
        );
        return;
      }

      auth.verifyEmail(token).subscribe({
        next: (response) => {
          if (response.message === 'email_verified') {
            this.isVerified.set(true);
          } else {
            this.errorMessage.set(
              'No pudimos confirmar la verificación. El enlace puede haber vencido o ya haber sido utilizado.',
            );
          }
          this.isLoading.set(false);
        },
        error: (error: unknown) => {
          this.isLoading.set(false);

          if (error instanceof AuthError && error.status === 400) {
            this.errorMessage.set(
              'El enlace es inválido, venció o ya fue utilizado. Solicitá un nuevo registro si todavía no verificaste tu cuenta.',
            );
          } else if (error instanceof AuthError && error.status === 0) {
            this.errorMessage.set(
              'No pudimos conectar con el servidor. Revisá tu conexión e intentá nuevamente abriendo el enlace.',
            );
          } else {
            this.errorMessage.set(
              'Ocurrió un error al verificar tu correo. Intentá nuevamente más tarde.',
            );
          }
        },
      });
    });
  }
}
