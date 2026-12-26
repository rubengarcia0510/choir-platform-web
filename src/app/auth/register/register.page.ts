import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { AuthService } from '../auth.service';
import { AuthError } from '../domain/auth.models';

@Component({
  selector: 'app-register-page',
  standalone: true,
  imports: [FormsModule, RouterLink],
  styleUrl: './register.page.scss',
  templateUrl: './register.page.html',
})
export class RegisterPage {
  displayName = '';
  email = '';
  password = '';

  readonly isSubmitting = signal(false);
  readonly successMessage = signal('');
  readonly errorMessage = signal('');

  constructor(private readonly auth: AuthService) {}

  submit(): void {
    if (
      this.isSubmitting() ||
      !this.displayName.trim() ||
      !this.email.trim() ||
      !this.password ||
      this.password.length < 12 ||
      this.password.length > 200 ||
      this.displayName.trim().length > 160 ||
      this.email.trim().length > 254
    ) {
      return;
    }

    if (Validators.email(new FormControl(this.email.trim()))) {
      this.errorMessage.set('Ingresá un correo electrónico válido.');
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.isSubmitting.set(true);

    this.auth.register(this.displayName.trim(), this.email.trim(), this.password).subscribe({
      next: () => {
        this.successMessage.set(
          'Recibimos tu solicitud. Si los datos permiten crear la cuenta, vas a recibir un correo con los pasos para verificar tu dirección.',
        );
        this.isSubmitting.set(false);
      },
      error: (error: unknown) => {
        this.isSubmitting.set(false);

        if (error instanceof AuthError) {
          if (error.status === 503) {
            this.errorMessage.set(
              'El registro no está disponible por el momento. Intentá nuevamente más tarde.',
            );
          } else if (error.status === 0) {
            this.errorMessage.set(
              'No se pudo conectar con el servidor. Revisá tu conexión e intentá nuevamente.',
            );
          } else if (error.status === 400 || error.status === 422) {
            this.errorMessage.set('Revisá los datos ingresados e intentá nuevamente.');
          } else {
            this.errorMessage.set('Ocurrió un error al procesar el registro. Intentá nuevamente.');
          }
        } else {
          this.errorMessage.set('Ocurrió un error al procesar el registro. Intentá nuevamente.');
        }
      },
    });
  }
}
