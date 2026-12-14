import { isPlatformBrowser } from '@angular/common';
import { Component, PLATFORM_ID, signal, inject } from '@angular/core';
import {
  NavigationEnd,
  NavigationError,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { finalize } from 'rxjs';

import { AuthService } from './auth/auth.service';
import { SESSION_RESTORE_RETRY_NAVIGATION_INFO } from './auth/director.guard';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html'
})
export class App {
  readonly isWorkspace = signal(false);
  readonly isLoggingOut = signal(false);
  readonly logoutError = signal('');

  private readonly platformId = inject(PLATFORM_ID);
  private pendingProtectedUrl: string | null = null;

  constructor(
    private readonly router: Router,
    readonly auth: AuthService
  ) {
    this.updateLayout(this.router.url);

    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        if (this.pendingProtectedUrl
          && this.pendingProtectedUrl !== event.urlAfterRedirects) {
          this.pendingProtectedUrl = null;
        }
        this.updateLayout(event.urlAfterRedirects);
      } else if (
        event instanceof NavigationError
        && this.auth.sessionError()
        && this.isProtectedUrl(event.url)
      ) {
        this.pendingProtectedUrl = event.url;
      }
    });

    if (isPlatformBrowser(this.platformId)) {
      this.auth.loadSession().subscribe({
        next: () => this.updateLayout(this.router.url),
        error: () => this.updateLayout(this.router.url)
      });
    }
  }

  retrySessionRestore(): void {
    this.auth.loadSession().subscribe({
      next: () => {
        this.updateLayout(this.router.url);
        this.resumePendingProtectedNavigation();
      },
      error: () => this.updateLayout(this.router.url)
    });
  }

  logout(): void {
    if (this.isLoggingOut()) {
      return;
    }

    this.isLoggingOut.set(true);
    this.logoutError.set('');

    this.auth.logout().pipe(
      finalize(() => this.isLoggingOut.set(false))
    ).subscribe({
      next: () => {
        void this.router.navigateByUrl('/');
      },
      error: () => {
        this.logoutError.set(
          'No se pudo confirmar el cierre de sesión con el servidor. Volvé a ingresar.'
        );
        void this.router.navigateByUrl('/');
      }
    });
  }

  private updateLayout(url: string): void {
    this.isWorkspace.set(
      url.startsWith('/app/') && this.auth.isAuthenticated()
    );
  }

  private isProtectedUrl(url: string): boolean {
    const path = url.split(/[?#]/, 1)[0];
    return path === '/app' || path.startsWith('/app/');
  }

  private resumePendingProtectedNavigation(): void {
    const attemptedUrl = this.pendingProtectedUrl;
    if (!attemptedUrl) {
      return;
    }

    this.pendingProtectedUrl = null;
    const destination = this.auth.isAuthenticated()
      ? attemptedUrl
      : '/ingresar';
    if (this.router.url !== destination) {
      void this.router.navigateByUrl(destination, {
        info: SESSION_RESTORE_RETRY_NAVIGATION_INFO
      });
    }
  }
}
