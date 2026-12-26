import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { AuthService } from '../auth.service';
import { AuthError } from '../domain/auth.models';

@Component({
  selector: 'app-login-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.page.html',
  styleUrl: './login.page.scss',
})
export class LoginPage {
  email = '';
  password = '';
  readonly errorMessage = signal('');

  constructor(
    readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  submit(): void {
    if (!this.email.trim() || !this.password || this.auth.isLoading()) {
      return;
    }

    this.errorMessage.set('');

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        void this.router.navigateByUrl('/app/coro');
      },
      error: (error: unknown) => {
        if (error instanceof AuthError) {
          if (error.status === 401 || error.status === 403) {
            this.errorMessage.set(
              'No se pudo iniciar sesión. Verificá el correo, la contraseña y que el correo esté verificado.',
            );
          } else if (error.status === 0) {
            this.errorMessage.set('No se pudo conectar con el servidor. Intentá nuevamente.');
          } else {
            this.errorMessage.set('Ocurrió un error al ingresar. Intentá nuevamente.');
          }
        } else {
          this.errorMessage.set('Ocurrió un error al ingresar. Intentá nuevamente.');
        }
      },
    });
  }
}
