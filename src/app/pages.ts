import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from './auth/auth.service';
import { Choir } from './choirs/choir.model';
import { ChoirsApiService } from './choirs/choirs-api.service';
import { ChoirSingersComponent } from './singers/choir-singers.component';
import { SingersStore } from './singers/singers.store';
import { FormationDraftsApiService } from './formations/formation-drafts-api.service';
import { FormationStageComponent } from './formations/formation-stage.component';
import { OptimizationPreferencesComponent } from './optimization/optimization-preferences.component';
import { FormationStageSinger } from './formations/formation-stage.model';
import { mapFormationStageSingers } from './formations/formation-stage.mapper';
import {
  Concert,
  ConcertRepertoireEntry,
  FormationDraft,
  FormationSummary
} from './formations/formation-draft.model';
import { TransitionsApiService } from './transitions/transitions-api.service';
import { TransitionSummary, TransitionVersion, TransitionAlternativeRankingResult } from './transitions/transition.model';


@Component({
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="hero">
      <div class="hero-copy">
        <span class="eyebrow"><span class="status-dot"></span> PARA DIRECTORES DE CORO</span>
        <h1>Cada voz importa.<br><span>Cada detalle también.</span></h1>
        <p class="hero-description">
          Organizá tu coro, planificá conciertos y prepará formaciones
          con una herramienta pensada para las decisiones reales de dirección.
        </p>
        <div class="hero-actions">
          <a class="button button-primary" routerLink="/registro">Comenzar <span>↗</span></a>
          <a class="button button-secondary" routerLink="/app/coro">Explorar la plataforma</a>
        </div>
        <p class="hero-note">Un espacio de trabajo para organizar tu próximo ensayo.</p>
      </div>

      <div class="hero-art" aria-hidden="true">
        <div class="art-orbit orbit-one"></div>
        <div class="art-orbit orbit-two"></div>
        <div class="art-center">
          <span class="art-symbol">♫</span>
          <span class="art-caption">ARMONÍA<br>EN MOVIMIENTO</span>
        </div>
        <span class="voice voice-one">S</span>
        <span class="voice voice-two">A</span>
        <span class="voice voice-three">T</span>
        <span class="voice voice-four">B</span>
        <div class="art-label"><span class="status-dot"></span> Tu música, mejor organizada</div>
      </div>
    </section>

    <section class="section-block">
      <div class="section-heading">
        <div>
          <span class="eyebrow">TU ESPACIO DE TRABAJO</span>
          <h2>Todo conectado.<br>Vos tomás las decisiones.</h2>
        </div>
        <p>La planificación acompaña tu criterio musical, no lo reemplaza.</p>
      </div>

      <div class="feature-grid">
        <a class="feature-card" routerLink="/app/coro">
          <span class="feature-number">01 / CORO</span>
          <span class="feature-icon">♬</span>
          <h3>Tu coro</h3>
          <p>Consultá y organizá la información de tu agrupación.</p>
          <span class="feature-link">Ver espacio <span>↗</span></span>
        </a>
        <a class="feature-card" routerLink="/app/conciertos">
          <span class="feature-number">02 / PLANIFICACIÓN</span>
          <span class="feature-icon">◷</span>
          <h3>Conciertos</h3>
          <p>Prepará las actividades y reuní la información de cada presentación.</p>
          <span class="feature-link">Ver conciertos <span>↗</span></span>
        </a>
        <a class="feature-card" routerLink="/app/formaciones">
          <span class="feature-number">03 / ESCENA</span>
          <span class="feature-icon">⌘</span>
          <h3>Formaciones</h3>
          <p>Prepará la distribución de cantantes y dejá espacio para diseñar la escena.</p>
          <span class="feature-link">Ver formaciones <span>↗</span></span>
        </a>
      </div>
    </section>
  `,
})
export class HomePage {}

@Component({
  standalone: true,
  template: `
    <section class="page-wrap narrow-page">
      <a class="back-link" href="/" aria-label="Volver al inicio">← Volver al inicio</a>
      <span class="eyebrow">ACCESO DE DIRECTORES</span>
      <h1>Bienvenido de nuevo.</h1>
      <p class="page-lead">Ingresá a tu espacio de dirección.</p>
      <div class="notice-card">
        <span class="notice-icon">↗</span>
        <div>
          <h2>Acceso en preparación</h2>
          <p>La pantalla está preparada como punto de entrada. La autenticación y la verificación de credenciales deben integrarse con el backend antes de habilitar el acceso real.</p>
        </div>
      </div>
      <a class="button button-primary full-button" href="/">Volver al inicio</a>
    </section>
  `
})
export class LoginPage {}




@Component({
  standalone: true,
  imports: [ChoirSingersComponent],
  template: `
    <section class="page-wrap">
      <span class="eyebrow">ESPACIO DE DIRECCIÓN / 01</span>
      <div class="page-heading">
        <div>
          <h1>Mi coro</h1>
          <p class="page-lead">Administrá los datos de tus agrupaciones.</p>
        </div>
        <span class="pill-status">GESTIÓN DE COROS</span>
      </div>

      <p class="choir-success-announcement" role="status" aria-live="polite" aria-atomic="true">
        {{ successMessage() }}
      </p>

      @if (loading()) {
        <div class="panel" role="status"><h2>Cargando tus coros…</h2></div>
              } @else {
        @if (error()) {
          <div class="choir-message" role="alert">
            {{ error() }}
            <button class="button button-secondary" type="button" (click)="loadChoirs()">Reintentar</button>
          </div>
        }

        <div class="choir-management-grid">
          <section class="panel">
            <span class="panel-kicker">{{ editingId() === null ? 'NUEVA AGRUPACIÓN' : 'EDITAR AGRUPACIÓN' }}</span>
            <h2>{{ editingId() === null ? 'Crear un coro' : 'Editar coro' }}</h2>

            <form (submit)="save($event)">
              <label class="choir-field">
                Nombre del coro
                <input name="name" required maxlength="160"
                  [value]="name()" (input)="setName($event)">
              </label>

              <label class="choir-field">
                Descripción
                <textarea name="description" rows="4" maxlength="1000"
                  [value]="description()" (input)="setDescription($event)"></textarea>
              </label>

              @if (formError()) {
                <p class="choir-error" role="alert">{{ formError() }}</p>
              }

              <div class="choir-actions">
                <button class="button button-primary" type="submit"
                  [disabled]="saving() || !name().trim()">
                  {{ saving() ? 'Guardando…' : (editingId() === null ? 'Crear coro' : 'Guardar cambios') }}
                </button>
                @if (editingId() !== null) {
                  <button class="button button-secondary" type="button"
                    [disabled]="saving()" (click)="cancelEdit()">Cancelar</button>
                }
              </div>
            </form>
          </section>

          <section class="panel">
            <div class="choir-list-heading">
              <div><span class="panel-kicker">TUS AGRUPACIONES</span><h2>Coros</h2></div>
              <span class="choir-count">{{ choirs().length }}</span>
            </div>

            @if (choirs().length === 0) {
              <div class="choir-empty">
                <span class="empty-illustration">♫</span>
                <h3>Todavía no hay coros</h3>
                <p>Creá tu primera agrupación con el formulario.</p>
              </div>
            } @else {
              <ul class="choir-list">
                @for (choir of choirs(); track choir.id) {
                  <li class="choir-item" [class.choir-item-archived]="choir.archived">
                    <div>
                      <div class="choir-list-heading">
                        <h3>{{ choir.name }}</h3>
                        @if (choir.archived) {
                          <span class="choir-archived-label">Archivado</span>
                        }
                      </div>
                      <p>{{ choir.description || 'Sin descripción.' }}</p>
                    </div>

                    @if (!choir.archived) {
                      <div class="choir-actions">
                        <button class="button button-secondary" type="button"
                          (click)="beginEdit(choir)">Editar</button>

                        @if (archiveConfirmationId() === choir.id) {
                          <span>¿Archivar este coro?</span>
                          <button class="button button-danger" type="button"
                            [disabled]="archivingId() === choir.id"
                            (click)="confirmArchive(choir)">
                            {{ archivingId() === choir.id ? 'Archivando…' : 'Confirmar' }}
                          </button>
                          <button class="button button-secondary" type="button"
                            (click)="cancelArchive()">Cancelar</button>
                        } @else {
                          <button class="button button-secondary" type="button"
                            (click)="requestArchive(choir.id)">Archivar</button>
                        }
                      </div>

                      <button class="button button-secondary" type="button"
                        [attr.aria-expanded]="managingChoirId() === choir.id"
                        (click)="toggleMembers(choir.id)">
                        {{ managingChoirId() === choir.id ? 'Ocultar integrantes' : 'Gestionar integrantes' }}
                      </button>

                      @if (managingChoirId() === choir.id) {
                        <app-choir-singers
                          [choirId]="choir.id"
                          [choirName]="choir.name" />
                      }
                    }
                  </li>
                }
              </ul>
            }
          </section>
        </div>
      }
    </section>
  `,
  styles: [':host { display: block; }']
})
export class ChoirPage {
  private readonly api = inject(ChoirsApiService);

  readonly choirs = signal<Choir[]>([]);
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal<string | null>(null);
  readonly formError = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);
  readonly name = signal('');
  readonly description = signal('');
  readonly editingId = signal<number | null>(null);
  readonly archiveConfirmationId = signal<number | null>(null);
  readonly archivingId = signal<number | null>(null);
  readonly managingChoirId = signal<number | null>(null);

  constructor() {
    this.loadChoirs();
  }

  setName(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
    this.formError.set(null);
    this.successMessage.set(null);
  }

  setDescription(event: Event): void {
    this.description.set((event.target as HTMLTextAreaElement).value);
    this.formError.set(null);
    this.successMessage.set(null);
  }

  toggleMembers(choirId: number): void {
    this.managingChoirId.update(current =>
      current === choirId ? null : choirId
    );
  }

  loadChoirs(): void {
    this.loading.set(true);
    this.error.set(null);

    this.api.list(true).subscribe({
      next: items => {
        this.choirs.set([...items].sort((a, b) =>
          Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)
        ));
        this.loading.set(false);
      },
      error: () => {
        this.error.set('No pudimos cargar los coros. Revisá la conexión e intentá nuevamente.');
        this.loading.set(false);
      }
    });
  }

  beginEdit(choir: Choir): void {
    if (choir.archived) return;
    this.editingId.set(choir.id);
    this.successMessage.set(null);
    this.name.set(choir.name);
    this.description.set(choir.description ?? '');
    this.formError.set(null);
  }

  cancelEdit(): void {
    this.editingId.set(null);
    this.name.set('');
    this.description.set('');
    this.formError.set(null);
    this.successMessage.set(null);
  }

  save(event?: Event): void {
    event?.preventDefault();

    const name = this.name().trim();
    const description = this.description().trim();

    if (!name) {
      this.formError.set('El nombre del coro es obligatorio.');
      return;
    }
    if (name.length > 160 || description.length > 1000) {
      this.formError.set('El nombre admite hasta 160 caracteres y la descripción hasta 1000.');
      return;
    }

    this.saving.set(true);
    this.formError.set(null);
    this.successMessage.set(null);

    const request = { name, description: description || null };
    const id = this.editingId();
    const operation = id === null
      ? this.api.create(request)
      : this.api.update(id, request);

    operation.subscribe({
      next: saved => {
        this.choirs.update(items => [...items.filter(item => item.id !== saved.id), saved]
          .sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)));
        this.saving.set(false);
        this.cancelEdit();
        this.successMessage.set(id === null
          ? 'Coro creado correctamente.' : 'Coro actualizado correctamente.');
      },
      error: () => {
        this.saving.set(false);
        this.successMessage.set(null);
        this.formError.set('No pudimos guardar los datos. Intentá nuevamente.');
      }
    });
  }

  requestArchive(id: number): void {
    this.archiveConfirmationId.set(id);
  }

  cancelArchive(): void {
    this.archiveConfirmationId.set(null);
  }

  confirmArchive(choir: Choir): void {
    if (choir.archived || this.archiveConfirmationId() !== choir.id) return;

    this.archivingId.set(choir.id);
    this.error.set(null);

    this.api.archive(choir.id).subscribe({
      next: () => {
        this.choirs.update(items => items.map(item =>
          item.id === choir.id ? { ...item, archived: true } : item
        ).sort((a, b) => Number(a.archived) - Number(b.archived) || a.name.localeCompare(b.name)));
        this.archivingId.set(null);
        this.archiveConfirmationId.set(null);
        if (this.editingId() === choir.id) this.cancelEdit();
      },
      error: () => {
        this.archivingId.set(null);
        this.archiveConfirmationId.set(null);
        this.error.set('No pudimos archivar el coro. Intentá nuevamente.');
      }
    });
  }
}


@Component({
  standalone: true,
  template: `
    <section class="page-wrap">
      <span class="eyebrow">ESPACIO DE DIRECCIÓN / 02</span>
      <div class="page-heading">
        <div>
          <h1>Conciertos</h1>
          <p class="page-lead">Prepará tus presentaciones con la información que necesitás.</p>
        </div>
        <span class="pill-status">MÓDULO EN PREPARACIÓN</span>
      </div>
      <div class="panel empty-state">
        <span class="empty-illustration">◷</span>
        <h2>Tu próxima presentación</h2>
        <p>Acá vas a poder consultar y organizar los conciertos de tu coro. La lista, los detalles y las acciones estarán conectados al backend.</p>
        <span class="muted-label">Todavía no hay datos conectados.</span>
      </div>
    </section>
  `
})
export class ConcertsPage {}

@Component({
  standalone: true,
  imports: [FormationStageComponent, OptimizationPreferencesComponent],
  template: `
    <section class="page-wrap">
      <span class="eyebrow">ESPACIO DE DIRECCIÓN / 03</span>
      <div class="page-heading">
        <div>
          <h1>Formaciones</h1>
          <p class="page-lead">
            Elegí el coro para consultar su elenco y preparar la distribución escénica.
          </p>
        </div>
        <span class="pill-status">EDITOR EN DESARROLLO</span>
      </div>

      @if (choirsLoading()) {
        <div class="panel" role="status">
          <h2>Cargando tus coros…</h2>
        </div>
      } @else if (choirsError()) {
        <div class="panel" role="alert">
          <h2>No pudimos cargar tus coros.</h2>
          <p>Revisá la conexión e intentá nuevamente.</p>
          <button class="button button-primary" type="button" (click)="loadChoirs()">
            Reintentar
          </button>
        </div>
      } @else if (choirs().length === 0) {
        <div class="panel empty-state">
          <span class="empty-illustration">♫</span>
          <h2>Todavía no tenés coros disponibles.</h2>
          <p>Cuando tengas un coro asociado a tu cuenta, vas a poder consultar su elenco acá.</p>
        </div>
      } @else {
        <section class="panel choir-selector">
          <label for="choir-selector">Coro</label>
          <select
            id="choir-selector"
            [value]="selectedChoirId() ?? ''"
            (change)="selectChoir($event)">
            <option value="" disabled>Elegí un coro</option>
            @for (choir of choirs(); track choir.id) {
              <option [value]="choir.id">{{ choir.name }}</option>
            }
          </select>
        </section>
      }

      @if (selectedChoirId() !== null && !choirsLoading() && !choirsError()) {
        <section class="panel formation-workflow">
          <span class="panel-kicker">PLANIFICACIÓN ESCÉNICA</span>
          <h2>Elegir qué formación editar</h2>

          <div class="formation-selectors">
            <label>
              Concierto
              <select
                aria-label="Concierto"
                [value]="selectedConcertId() ?? ''"
                [disabled]="concertsLoading() || concerts().length === 0"
                (change)="selectConcert($event)">
                <option value="">Elegí un concierto</option>
                @for (concert of concerts(); track concert.id) {
                  <option [value]="concert.id">
                    {{ concert.title }} · {{ concert.concertDate }}
                  </option>
                }
              </select>
            </label>

            <label>
              Obra del repertorio
              <select
                aria-label="Obra del repertorio"
                [value]="selectedRepertoireItemId() ?? ''"
                [disabled]="!selectedConcertId() || repertoireLoading() || repertoire().length === 0"
                (change)="selectRepertoireItem($event)">
                <option value="">Elegí una obra</option>
                @for (entry of repertoire(); track entry.repertoireItemId) {
                  <option [value]="entry.repertoireItemId">
                    {{ entry.title }}
                  </option>
                }
              </select>
            </label>

            <label>
              Formación
              <select
                aria-label="Formación"
                [value]="selectedFormationId() ?? ''"
                [disabled]="!selectedRepertoireItemId() || formationsLoading() || formations().length === 0"
                (change)="selectFormation($event)">
                <option value="">Elegí una formación</option>
                @for (formation of formations(); track formation.id) {
                  <option [value]="formation.id">{{ formation.name }}</option>
                }
              </select>
            </label>
          </div>

          @if (selectedChoirId() !== null && selectedConcertId() !== null) {
            <app-optimization-preferences
              [choirId]="selectedChoirId()!"
              [concertId]="selectedConcertId()!" />
          }

          <section class="panel transition-workflow">
            <span class="panel-kicker">TRANSICIONES ESCÉNICAS</span>
            <h2>Evaluar alternativas de transición</h2>
            @if (transitionsLoading()) {
              <p role="status">Cargando transiciones…</p>
            } @else {
              <label>
                Transición
                <select aria-label="Transición" [value]="selectedTransitionId() ?? ''" [disabled]="transitions().length === 0" (change)="selectTransition($event)">
                  <option value="">Elegí una transición</option>
                  @for (transition of transitions(); track transition.id) {
                    <option [value]="transition.id">{{ transition.name }}</option>
                  }
                </select>
              </label>
              @if (transitions().length === 0 && !transitionsError()) {
                <p>Este coro no tiene transiciones disponibles.</p>
              }
            }
            @if (selectedTransitionId() !== null) {
              <label>
                Versión
                <select aria-label="Versión de transición" [value]="selectedTransitionVersionId() ?? ''" [disabled]="transitionVersionsLoading() || transitionVersions().length === 0" (change)="selectTransitionVersion($event)">
                  <option value="">Elegí una versión</option>
                  @for (version of transitionVersions(); track version.id) {
                    <option [value]="version.id">v{{ version.versionNumber }} · {{ version.status }}</option>
                  }
                </select>
              </label>
            }
              @if (selectedTransitionId() !== null && !transitionVersionsLoading() && transitionVersions().length === 0 && !transitionsError()) {
                <p>Esta transición no tiene versiones disponibles.</p>
              }
            @if (transitionVersionsLoading() || transitionAlternativesLoading()) {
              <p role="status">Cargando versiones o alternativas…</p>
            }
            @if (transitionsError()) {
              <p role="alert" class="formation-workflow-error">{{ transitionsError() }}</p>
            }
            @if (selectedTransitionVersionId() !== null && selectedConcertId() === null) {
              <p>Elegí un concierto para consultar las alternativas de esta versión.</p>
            }
              @if (selectedTransitionVersionId() !== null && selectedConcertId() !== null && !transitionAlternativesLoading() && transitionAlternatives().length === 0 && !transitionsError()) {
                <p>No hay alternativas disponibles para esta versión y este concierto.</p>
              }
            @for (result of transitionAlternatives(); track $index) {
              <article class="transition-alternative">
                <h3>Alternativa {{ $index + 1 }} · {{ result.candidate.alternative.pattern }}</h3>
                <p>{{ result.rankingExplanation.summary }}</p>
                <p>Modo de evaluación: {{ result.rankingExplanation.mode }} · Evaluabilidad: {{ result.candidate.alternative.evaluability }}</p>
                @if (result.rankingExplanation.fallbackReason) {
                  <p>Motivo de fallback: {{ result.rankingExplanation.fallbackReason }}</p>
                }
                <h4>Geometría</h4>
                <p>Grupos: {{ result.candidate.geometryAssessment.metrics.groupCount }} · Movimientos: {{ result.candidate.geometryAssessment.metrics.movementCount }}</p>
                <p>Evaluabilidad: {{ result.candidate.geometryAssessment.evaluability }}</p>
                @if (result.candidate.geometryAssessment.preliminaryCrossings.length > 0) {
                  <p>Cruces preliminares: {{ result.candidate.geometryAssessment.preliminaryCrossings.length }}</p>
                }
                @for (issue of result.candidate.geometryAssessment.geometryIssues; track $index) {
                  <p>Incidencia geométrica: {{ issue.code }} · Etapa: {{ issue.stage }} · Cantante: {{ issue.singerId ?? 'No especificado' }}</p>
                }
                <h4>Evaluación artística</h4>
                @for (criterion of result.candidate.artisticAssessment.criteria; track criterion.criterion) {
                  <p>{{ criterion.criterion }}: {{ criterion.evaluability }} · {{ criterion.value ?? 'Sin valor' }} {{ criterion.unit ?? '' }} · {{ criterion.reason ?? 'Sin explicación adicional' }}</p>
                }
                <h4>Explicación del ranking</h4>
                @for (criterion of result.rankingExplanation.criteria; track criterion.criterion) {
                  <p>{{ criterion.criterion }} · Peso: {{ criterion.configuredWeight }} · {{ criterion.evaluability }} · {{ criterion.explanation }}</p>
                }
              </article>
            }
          </section>

          @if (concertsLoading() || repertoireLoading() || formationsLoading() || draftLoading()) {
            <p role="status">Cargando datos de planificación…</p>
          }

          @if (workflowError()) {
            <div role="alert" class="formation-workflow-error">
              <p>{{ workflowError() }}</p>
              <button
                class="button button-secondary"
                type="button"
                (click)="retryWorkflow()">Reintentar</button>
            </div>
          }

          @if (selectedChoirId() !== null && !concertsLoading() && !workflowError() && concerts().length === 0) {
            <p>No hay conciertos disponibles para este coro.</p>
          }

          @if (selectedConcertId() !== null && !repertoireLoading() && repertoire().length === 0) {
            <p>Este concierto no tiene obras de repertorio disponibles.</p>
          }

          @if (selectedRepertoireItemId() !== null && !formationsLoading() && formations().length === 0) {
            <p>Esta obra todavía no tiene formaciones guardadas.</p>
          }

          @if (selectedRepertoireItemId() !== null && !formationsLoading()) {
            @if (!createFormationFormOpen()) {
              <div>
                <p class="panel-kicker">NUEVA FORMACIÓN</p>
                <button
                  class="button button-secondary"
                  type="button"
                  [disabled]="creatingFormation() || draftLoading()"
                  (click)="openCreateFormationForm()">
                  {{ creatingFormation() ? 'Creando formación…' : 'Crear formación' }}
                </button>
              </div>
            } @else {
              <form (submit)="createFormation($event)">
                <div class="formation-create-form">
                  <p class="panel-kicker">NUEVA FORMACIÓN</p>
                  <p class="page-lead">Se creará dentro de la obra actual y quedará lista para editarla en el escenario.</p>

                  <label>
                    Nombre de la formación
                    <input
                      name="formation-name"
                      [value]="createFormationName()"
                      (input)="updateCreateFormationName($event)"
                      maxlength="160"
                      required
                      placeholder="Ej.: Ensayo de apertura" />
                  </label>

                  <label>
                    Descripción
                    <textarea
                      name="formation-description"
                      rows="3"
                      maxlength="1000"
                      [value]="createFormationDescription()"
                      (input)="updateCreateFormationDescription($event)"
                      placeholder="Descripción opcional"></textarea>
                  </label>

                  @if (createFormationError()) {
                    <p class="formation-workflow-error" role="alert" aria-live="polite">{{ createFormationError() }}</p>
                  }

                  <div class="formation-create-actions">
                    <button
                      class="button button-primary"
                      type="submit"
                      [disabled]="creatingFormation() || draftLoading() || !createFormationName().trim()">
                      {{ creatingFormation() ? 'Creando…' : 'Confirmar creación' }}
                    </button>
                    <button
                      class="button button-secondary"
                      type="button"
                      [disabled]="creatingFormation()"
                      (click)="cancelCreateFormation()">
                      Cancelar
                    </button>
                  </div>
                </div>
              </form>
            }
          }

          @if (selectedDraft(); as draft) {
            <p>
              Editando <strong>{{ draft.name }}</strong>
              · versión {{ draft.versionNumber }}
              · estado {{ draft.status }}
            </p>
          }

          @if (saveError()) {
            <p role="alert">{{ saveError() }}</p>
          }

          @if (positionLockError()) {
            <p role="alert">{{ positionLockError() }}</p>
          }

          @if (saveSuccess()) {
            <p role="status">Las posiciones se guardaron correctamente.</p>
          }

          <button
            class="button button-primary"
            type="button"
            [disabled]="!canSaveDraft() || savingDraft() || draftLoading() || hasPendingPositionLocks()"
            (click)="savePositions()">
            {{ savingDraft() ? 'Guardando posiciones…' : 'Guardar posiciones' }}
          </button>
        </section>
      }

      <div class="formation-layout">
        <article class="panel formation-panel">
          <div class="formation-toolbar">
            <div>
              <span class="panel-kicker">VISTA PREVIA DEL ESCENARIO</span>
              <h2>{{ selectedChoirName() || 'Escenario' }}</h2>
            </div>
            <span class="stage-tag">ESCENARIO</span>
          </div>

          <app-formation-stage
            [singers]="stageSingers()"
            [directorName]="auth.currentDirector()?.displayName ?? null"
            [loading]="choirsLoading()"
            [singersLoading]="selectedChoirId() !== null && singersStore.loadingByChoir()[choirKey()]"
            [error]="selectedChoirId() !== null ? singersStore.errorsByChoir()[choirKey()] ?? null : null"
            [draftLoading]="draftLoading()"
            [hasDraft]="selectedFormationId() === null || selectedDraft() !== null"
            [canEdit]="canSaveDraft()"
            [saving]="savingDraft()"
            [pendingPositionIds]="pendingPositionIds()"
            (positionChanged)="updateStagePosition($event)"
            (removeSinger)="toggleSingerInFormation($event)"
            (toggleLock)="togglePositionLock($event)"
            (retry)="retrySingers()">
          </app-formation-stage>

        </article>
        <aside class="panel formation-details">
          <span class="panel-kicker">ELENCO DEL CORO</span>
          <h2>Integrantes</h2>
          @if (selectedChoirId() === null) {
            <p>Elegí un coro para consultar su elenco.</p>
          } @else if (singersStore.loadingByChoir()[choirKey()]) {
            <div
              class="singer-list-skeleton"
              role="status"
              aria-label="Cargando elenco"
              aria-busy="true">
              <span class="singer-skeleton-row" aria-hidden="true">
                <span class="singer-skeleton-avatar"></span>
                <span class="singer-skeleton-copy">
                  <span class="skeleton-line skeleton-line-primary"></span>
                  <span class="skeleton-line skeleton-line-secondary"></span>
                </span>
              </span>
              <span class="singer-skeleton-row" aria-hidden="true">
                <span class="singer-skeleton-avatar"></span>
                <span class="singer-skeleton-copy">
                  <span class="skeleton-line skeleton-line-primary"></span>
                  <span class="skeleton-line skeleton-line-secondary"></span>
                </span>
              </span>
              <span class="singer-skeleton-row" aria-hidden="true">
                <span class="singer-skeleton-avatar"></span>
                <span class="singer-skeleton-copy">
                  <span class="skeleton-line skeleton-line-primary"></span>
                  <span class="skeleton-line skeleton-line-secondary"></span>
                </span>
              </span>
              <span class="singer-skeleton-row" aria-hidden="true">
                <span class="singer-skeleton-avatar"></span>
                <span class="singer-skeleton-copy">
                  <span class="skeleton-line skeleton-line-primary"></span>
                  <span class="skeleton-line skeleton-line-secondary"></span>
                </span>
              </span>
              <span class="singer-skeleton-row" aria-hidden="true">
                <span class="singer-skeleton-avatar"></span>
                <span class="singer-skeleton-copy">
                  <span class="skeleton-line skeleton-line-primary"></span>
                  <span class="skeleton-line skeleton-line-secondary"></span>
                </span>
              </span>
            </div>
          } @else if (singersStore.errorsByChoir()[choirKey()]) {
            <p role="alert">{{ singersStore.errorsByChoir()[choirKey()] }}</p>
            <button
              class="button button-primary"
              type="button"
              (click)="retrySingers()">Reintentar</button>
          } @else {
            <p>
              {{ selectedSingers().length }}
              {{ selectedSingers().length === 1 ? 'integrante cargado' : 'integrantes cargados' }}.
            </p>
            @if (selectedSingers().length === 0) {
              <p class="muted-label">Este coro no tiene integrantes activos para mostrar.</p>
            } @else {
              <ul class="singer-list">
                @for (singer of selectedSingers(); track singer.id) {
                  <li>
                    <div class="singer-list-copy">
                      <strong>{{ singer.displayName }}</strong>
                      <span>{{ singer.voicePart || 'Voz sin especificar' }}</span>
                    </div>
                    @if (selectedDraft()) {
                      <button
                        type="button"
                        class="singer-list-action"
                        [disabled]="savingDraft() || draftLoading()"
                        [attr.aria-label]="(isSingerInFormation(singer.id) ? 'Quitar ' : 'Agregar ') + singer.displayName + (isSingerInFormation(singer.id) ? ' de' : ' a') + ' la formación'"
                        (click)="toggleSingerInFormation(singer.id)">
                        {{ isSingerInFormation(singer.id) ? 'Quitar' : 'Agregar' }}
                      </button>
                    }
                  </li>
                }
              </ul>
            }
          }
          <p class="muted-label">
            Las voces se muestran según los datos del backend; no se presupone un catálogo fijo.
          </p>
        </aside>
      </div>
    </section>
  `,
})
export class FormationsPage {
  readonly auth = inject(AuthService);
  private readonly choirsApi = inject(ChoirsApiService);
  private readonly formationDraftsApi = inject(FormationDraftsApiService);
  private readonly transitionsApi = inject(TransitionsApiService);
  readonly singersStore = inject(SingersStore);

  readonly concerts = signal<Concert[]>([]);
  readonly repertoire = signal<ConcertRepertoireEntry[]>([]);
  readonly formations = signal<FormationSummary[]>([]);
  readonly selectedConcertId = signal<number | null>(null);
  readonly selectedRepertoireItemId = signal<number | null>(null);
  readonly selectedFormationId = signal<number | null>(null);
  readonly selectedDraft = signal<FormationDraft | null>(null);

  readonly concertsLoading = signal(false);
  readonly repertoireLoading = signal(false);
  readonly formationsLoading = signal(false);
  readonly draftLoading = signal(false);
  readonly savingDraft = signal(false);
  readonly workflowError = signal<string | null>(null);
  readonly saveError = signal<string | null>(null);
  readonly positionLockError = signal<string | null>(null);
  readonly saveSuccess = signal(false);
  readonly creatingFormation = signal(false);
  readonly createFormationFormOpen = signal(false);
  readonly createFormationName = signal('');
  readonly createFormationDescription = signal('');
  readonly createFormationError = signal<string | null>(null);
  readonly pendingPositionLocks = signal<Record<number, number>>({});
  readonly pendingPositionIds = computed(
    () => Object.keys(this.pendingPositionLocks()).map(Number)
  );
  readonly hasPendingPositionLocks = computed(
    () => Object.keys(this.pendingPositionLocks()).length > 0
  );
  private positionLockOperationSequence = 0;

  readonly formationSingerIds = signal<number[] | null>(null);

  readonly canSaveDraft = computed(
    () => this.selectedDraft() !== null
      && this.selectedFormationId() !== null
      && this.selectedConcertId() !== null
      && this.selectedRepertoireItemId() !== null
      && this.selectedChoirId() !== null
  );

  readonly choirs = signal<Choir[]>([]);
  readonly choirsLoading = signal(true);
  readonly choirsError = signal(false);
  readonly selectedChoirId = signal<number | null>(null);
  readonly transitions = signal<TransitionSummary[]>([]);
  readonly selectedTransitionId = signal<number | null>(null);
  readonly transitionVersions = signal<TransitionVersion[]>([]);
  readonly selectedTransitionVersionId = signal<number | null>(null);
  readonly transitionAlternatives = signal<TransitionAlternativeRankingResult[]>([]);
  readonly transitionsLoading = signal(false);
  readonly transitionVersionsLoading = signal(false);
  readonly transitionAlternativesLoading = signal(false);
  readonly transitionsError = signal<string | null>(null);

  readonly choirKey = computed(() => String(this.selectedChoirId() ?? ''));
  readonly selectedChoirName = computed(
    () => this.choirs().find(choir => choir.id === this.selectedChoirId())?.name ?? ''
  );
  readonly selectedSingers = computed(
    () => this.singersStore.singersByChoir()[this.choirKey()] ?? []
  );

  readonly singerPositions = signal<Record<number, { x: number; y: number }>>({});

  private readonly rosterStageSingers = computed(() =>
    mapFormationStageSingers(
      this.selectedSingers(),
      this.selectedDraft()?.positions ?? [],
      this.singerPositions()
    )
  );

  isLockMutationPending(positionId: number | null): boolean {
    return positionId !== null
      && this.pendingPositionLocks()[positionId] !== undefined;
  }

  togglePositionLock(person: FormationStageSinger): void {
    if (person.positionId === null
      || this.isLockMutationPending(person.positionId)) {
      return;
    }

    this.setPositionLocked(person, !person.locked);
  }

  private setPositionLocked(
    person: FormationStageSinger,
    locked: boolean
  ): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();
    const formationId = this.selectedFormationId();
    const draft = this.selectedDraft();
    const positionId = person.positionId;

    if (choirId === null || concertId === null
      || repertoireItemId === null || formationId === null || draft === null
      || positionId === null || this.draftLoading() || this.savingDraft()) {
      return;
    }

    const position = draft.positions.find(candidate =>
      candidate.id === positionId && candidate.singerId === person.id);
    if (!position || position.locked === locked) {
      return;
    }

    const operationId = ++this.positionLockOperationSequence;
    this.pendingPositionLocks.update(pending => ({
      ...pending,
      [positionId]: operationId
    }));
    this.positionLockError.set(null);

    const operation = locked
      ? this.formationDraftsApi.lockPosition(
        choirId, concertId, repertoireItemId,
        formationId, draft.draftVersionId, positionId
      )
      : this.formationDraftsApi.unlockPosition(
        choirId, concertId, repertoireItemId,
        formationId, draft.draftVersionId, positionId
      );

    operation.pipe(
      finalize(() => this.clearPendingPositionLock(positionId, operationId))
    ).subscribe({
      next: () => {
        if (!this.isSelectedDraft(
          choirId, concertId, repertoireItemId,
          formationId, draft.draftVersionId
        )) {
          return;
        }

        this.selectedDraft.update(current => current === null
          ? null
          : {
            ...current,
            positions: current.positions.map(candidate =>
              candidate.id === positionId
                ? { ...candidate, locked }
                : candidate
            )
          });
      },
      error: error => {
        if (!this.isSelectedDraft(
          choirId, concertId, repertoireItemId,
          formationId, draft.draftVersionId
        )) {
          return;
        }

        this.positionLockError.set(this.positionLockErrorMessage(error));
      }
    });
  }

  private isSelectedDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    versionId: number
  ): boolean {
    return this.selectedChoirId() === choirId
      && this.selectedConcertId() === concertId
      && this.selectedRepertoireItemId() === repertoireItemId
      && this.selectedFormationId() === formationId
      && this.selectedDraft()?.draftVersionId === versionId;
  }

  private clearPendingPositionLock(
    positionId: number,
    operationId: number
  ): void {
    this.pendingPositionLocks.update(pending => {
      if (pending[positionId] !== operationId) {
        return pending;
      }

      const { [positionId]: _pending, ...remaining } = pending;
      return remaining;
    });
  }

  private positionLockErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 403) {
      return 'No estás autorizado para cambiar el bloqueo de esta posición.';
    }
    if (error instanceof HttpErrorResponse && error.status === 409) {
      return 'La versión ya no permite cambiar el bloqueo. Recargá el borrador e intentá nuevamente.';
    }
    return 'No se pudo cambiar el bloqueo de la posición. El estado no fue modificado; podés reintentar.';
  }

  readonly stageSingers = computed(() => {
    const formationId = this.selectedFormationId();
    const draft = this.selectedDraft();

    if (formationId !== null && draft === null) {
      return [];
    }

    const singerIds = this.formationSingerIds()
      ?? draft?.positions.map(position => position.singerId)
      ?? null;
    const singers = this.rosterStageSingers();

    return singerIds === null
      ? singers
      : singers.filter(singer => singerIds.includes(singer.id));
  });

  isSingerInFormation(singerId: number): boolean {
    const singerIds = this.formationSingerIds()
      ?? this.selectedDraft()?.positions.map(position => position.singerId)
      ?? [];
    return singerIds.includes(singerId);
  }

  toggleSingerInFormation(singerId: number): void {
    const draft = this.selectedDraft();
    if (!draft || this.savingDraft() || this.draftLoading()) {
      return;
    }

    const singerIds = this.formationSingerIds()
      ?? draft.positions.map(position => position.singerId);
    this.formationSingerIds.set(
      singerIds.includes(singerId)
        ? singerIds.filter(id => id !== singerId)
        : [...singerIds, singerId]
    );
    this.saveError.set(null);
    this.saveSuccess.set(false);
  }

  constructor() {
    this.loadChoirs();
  }

  loadChoirs(): void {
    this.choirsLoading.set(true);
    this.choirsError.set(false);

    this.choirsApi.list().subscribe({
      next: choirs => {
        this.choirs.set(choirs);
        this.choirsLoading.set(false);

        const currentId = this.selectedChoirId();
        if (currentId !== null && choirs.some(choir => choir.id === currentId)) {
          this.chooseChoir(currentId);
        } else if (choirs.length === 1) {
          this.chooseChoir(choirs[0].id);
        } else {
          this.selectedChoirId.set(null);
        }
      },
      error: () => {
        this.choirsError.set(true);
        this.choirsLoading.set(false);
      }
    });
  }

  selectChoir(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    const choirId = Number(value);

    if (!Number.isSafeInteger(choirId) || choirId <= 0) {
      this.selectedChoirId.set(null);
      this.resetWorkflow();
      return;
    }

    this.chooseChoir(choirId);
  }

  selectConcert(event: Event): void {
    const concertId = this.parseSelection(event);
    this.selectedConcertId.set(concertId);
    this.transitionAlternatives.set([]);
    this.transitionAlternativesLoading.set(false);
    this.transitionsError.set(null);
    this.selectedRepertoireItemId.set(null);
    this.selectedFormationId.set(null);
    this.selectedDraft.set(null);
    this.repertoireLoading.set(false);
    this.formationsLoading.set(false);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.repertoire.set([]);
    this.formations.set([]);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.clearWorkflowMessages();

    const choirId = this.selectedChoirId();
    if (choirId === null || concertId === null) {
      return;
    }

    this.loadTransitionAlternatives();
    this.repertoireLoading.set(true);
    this.formationDraftsApi.listConcertRepertoire(choirId, concertId)
      .subscribe({
        next: entries => {
          if (this.selectedChoirId() !== choirId
            || this.selectedConcertId() !== concertId) {
            return;
          }
          this.repertoire.set(entries);
          this.repertoireLoading.set(false);
        },
        error: () => {
          if (this.selectedChoirId() !== choirId
            || this.selectedConcertId() !== concertId) {
            return;
          }
          this.repertoireLoading.set(false);
          this.workflowError.set('No se pudo cargar el repertorio del concierto.');
        }
      });
  }

  selectRepertoireItem(event: Event): void {
    const repertoireItemId = this.parseSelection(event);
    this.selectedRepertoireItemId.set(repertoireItemId);
    this.selectedFormationId.set(null);
    this.selectedDraft.set(null);
    this.formationsLoading.set(false);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.formations.set([]);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.clearWorkflowMessages();

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();

    if (choirId === null || concertId === null || repertoireItemId === null) {
      return;
    }

    this.formationsLoading.set(true);
    this.formationDraftsApi.listFormations(
      choirId, concertId, repertoireItemId
    ).subscribe({
      next: formations => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId) {
          return;
        }
        this.formations.set(formations);
        this.formationsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId) {
          return;
        }
        this.formationsLoading.set(false);
        this.workflowError.set('No se pudieron cargar las formaciones de esta obra.');
      }
    });
  }

  selectFormation(event: Event): void {
    const formationId = this.parseSelection(event);
    this.selectedFormationId.set(formationId);
    this.selectedDraft.set(null);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.clearWorkflowMessages();

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();

    if (choirId === null || concertId === null
      || repertoireItemId === null || formationId === null) {
      return;
    }

    this.loadSelectedDraft(
      choirId, concertId, repertoireItemId, formationId
    );
  }

  openCreateFormationForm(): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();

    if (choirId === null || concertId === null || repertoireItemId === null) {
      return;
    }

    this.createFormationError.set(null);
    this.createFormationFormOpen.set(true);
    this.createFormationName.set('');
    this.createFormationDescription.set('');
  }

  cancelCreateFormation(): void {
    this.createFormationFormOpen.set(false);
    this.createFormationError.set(null);
    this.createFormationName.set('');
    this.createFormationDescription.set('');
  }

  updateCreateFormationName(event: Event): void {
    this.createFormationName.set((event.target as HTMLInputElement).value);
    this.createFormationError.set(null);
  }

  updateCreateFormationDescription(event: Event): void {
    this.createFormationDescription.set((event.target as HTMLTextAreaElement).value);
  }

  createFormation(event: Event): void {
    event.preventDefault();

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();

    if (choirId === null || concertId === null || repertoireItemId === null) {
      return;
    }

    const name = this.createFormationName().trim();
    if (!name) {
      this.createFormationError.set('El nombre de la formación no puede estar vacío.');
      return;
    }

    const description = this.createFormationDescription().trim() || null;

    this.creatingFormation.set(true);
    this.createFormationError.set(null);
    this.workflowError.set(null);

    this.formationDraftsApi.createFormation(
      choirId,
      concertId,
      repertoireItemId,
      { name, description }
    ).subscribe({
      next: createdFormation => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId) {
          return;
        }

        this.formations.update(current => {
          const existing = current.some(item => item.id === createdFormation.id);
          return existing ? current : [createdFormation, ...current];
        });
        this.createFormationFormOpen.set(false);
        this.createFormationName.set('');
        this.createFormationDescription.set('');
        this.selectedFormationId.set(createdFormation.id);
        this.selectedDraft.set(null);
        this.singerPositions.set({});
        this.formationSingerIds.set(null);
        this.saveError.set(null);
        this.saveSuccess.set(false);

        this.loadSelectedDraft(
          choirId,
          concertId,
          repertoireItemId,
          createdFormation.id,
          true
        );
      },
      error: error => {
        const activeContextMatches = this.selectedChoirId() === choirId
          && this.selectedConcertId() === concertId
          && this.selectedRepertoireItemId() === repertoireItemId;

        if (!activeContextMatches) {
          return;
        }

        this.creatingFormation.set(false);
        const message = error instanceof HttpErrorResponse && error.status === 400
          ? 'No se pudo crear la formación. Revisá el nombre y el contenido del borrador.'
          : 'No se pudo crear la formación. Intentá nuevamente.';
        this.createFormationError.set(message);
      }
    });
  }

  savePositions(): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();
    const formationId = this.selectedFormationId();
    const draft = this.selectedDraft();

    if (choirId === null || concertId === null
      || repertoireItemId === null || formationId === null || draft === null
      || this.savingDraft() || this.hasPendingPositionLocks()) {
      return;
    }

    const request = {
      positions: this.stageSingers().map(person => ({
        singerId: person.id,
        x: person.x,
        y: person.y
      }))
    };

    this.savingDraft.set(true);
    this.saveError.set(null);
    this.saveSuccess.set(false);

    this.formationDraftsApi.saveDraftPositions(
      choirId,
      concertId,
      repertoireItemId,
      formationId,
      draft.draftVersionId,
      request
    ).subscribe({
      next: savedDraft => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }

        this.selectedDraft.set(savedDraft);
        this.applyDraftPositions(savedDraft);
        this.savingDraft.set(false);
        this.saveSuccess.set(true);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }

        this.savingDraft.set(false);
        this.saveError.set(
          'No se pudieron guardar las posiciones. Tus cambios siguen en pantalla; podés reintentar.'
        );
      }
    });
  }

  retryWorkflow(): void {
    this.workflowError.set(null);

    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const repertoireItemId = this.selectedRepertoireItemId();
    const formationId = this.selectedFormationId();

    if (choirId === null) {
      return;
    }

    if (concertId === null) {
      this.loadConcerts(choirId);
    } else if (repertoireItemId === null) {
      this.selectConcert({
        target: { value: String(concertId) }
      } as unknown as Event);
    } else if (formationId === null) {
      this.selectRepertoireItem({
        target: { value: String(repertoireItemId) }
      } as unknown as Event);
    } else {
      this.loadSelectedDraft(
        choirId, concertId, repertoireItemId, formationId
      );
    }
  }

  updateStagePosition(change: { singerId: number; x: number; y: number }): void {
    this.singerPositions.update(current => ({
      ...current,
      [change.singerId]: { x: change.x, y: change.y }
    }));
    this.saveError.set(null);
    this.saveSuccess.set(false);
  }

  retrySingers(): void {
    const choirId = this.selectedChoirId();
    if (choirId !== null) {
      this.singersStore.loadSingers(choirId, true);
    }
  }

  private chooseChoir(choirId: number): void {
    this.selectedChoirId.set(choirId);
    this.resetWorkflow();
    this.singersStore.loadSingers(choirId);
    this.loadTransitions(choirId);
    this.loadConcerts(choirId);
  }

  private loadConcerts(choirId: number): void {
    this.concertsLoading.set(true);
    this.workflowError.set(null);

    this.formationDraftsApi.listConcerts(choirId).subscribe({
      next: concerts => {
        if (this.selectedChoirId() !== choirId) {
          return;
        }
        this.concerts.set(concerts);
        this.concertsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId) {
          return;
        }
        this.concertsLoading.set(false);
        this.workflowError.set('No se pudieron cargar los conciertos del coro.');
      }
    });
  }

  selectTransition(event: Event): void {
    const transitionId = this.parseSelection(event);
    this.selectedTransitionId.set(transitionId);
    this.selectedTransitionVersionId.set(null);
    this.transitionVersionsLoading.set(false);
    this.transitionAlternativesLoading.set(false);
    this.transitionVersions.set([]);
    this.transitionAlternatives.set([]);
    this.transitionsError.set(null);
    const choirId = this.selectedChoirId();
    if (choirId === null || transitionId === null) return;
    this.transitionVersionsLoading.set(true);
    this.transitionsApi.listVersions(choirId, transitionId).subscribe({
      next: versions => {
        if (this.selectedChoirId() !== choirId || this.selectedTransitionId() !== transitionId) return;
        this.transitionVersions.set(versions);
        this.transitionVersionsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId || this.selectedTransitionId() !== transitionId) return;
        this.transitionVersionsLoading.set(false);
        this.transitionsError.set("No se pudieron cargar las versiones de la transición.");
      }
    });
  }

  selectTransitionVersion(event: Event): void {
    const versionId = this.parseSelection(event);
    this.selectedTransitionVersionId.set(versionId);
    this.transitionAlternativesLoading.set(false);
    this.transitionAlternatives.set([]);
    this.transitionsError.set(null);
    if (versionId !== null) this.loadTransitionAlternatives();
  }

  private loadTransitions(choirId: number): void {
    this.transitionsLoading.set(true);
    this.transitionsError.set(null);
    this.transitionsApi.listTransitions(choirId).subscribe({
      next: transitions => {
        if (this.selectedChoirId() !== choirId) return;
        this.transitions.set(transitions);
        this.transitionsLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId) return;
        this.transitionsLoading.set(false);
        this.transitionsError.set("No se pudieron cargar las transiciones del coro.");
      }
    });
  }

  private loadTransitionAlternatives(): void {
    const choirId = this.selectedChoirId();
    const concertId = this.selectedConcertId();
    const transitionId = this.selectedTransitionId();
    const versionId = this.selectedTransitionVersionId();
    if (choirId === null || concertId === null || transitionId === null || versionId === null) return;
    this.transitionAlternativesLoading.set(true);
    this.transitionsError.set(null);
    this.transitionsApi.listAlternatives(choirId, transitionId, versionId, concertId).subscribe({
      next: alternatives => {
        if (this.selectedChoirId() !== choirId || this.selectedConcertId() !== concertId || this.selectedTransitionId() !== transitionId || this.selectedTransitionVersionId() !== versionId) return;
        this.transitionAlternatives.set(alternatives);
        this.transitionAlternativesLoading.set(false);
      },
      error: () => {
        if (this.selectedChoirId() !== choirId || this.selectedConcertId() !== concertId || this.selectedTransitionId() !== transitionId || this.selectedTransitionVersionId() !== versionId) return;
        this.transitionAlternativesLoading.set(false);
        this.transitionsError.set("No se pudieron cargar las alternativas de la transición.");
      }
    });
  }

  private loadSelectedDraft(
    choirId: number,
    concertId: number,
    repertoireItemId: number,
    formationId: number,
    isCreationFlow = false
  ): void {
    this.draftLoading.set(true);

    this.formationDraftsApi.getDraft(
      choirId, concertId, repertoireItemId, formationId
    ).subscribe({
      next: draft => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }
        this.selectedDraft.set(draft);
        this.applyDraftPositions(draft);
        this.draftLoading.set(false);
        if (isCreationFlow) {
          this.creatingFormation.set(false);
        }
      },
      error: () => {
        if (this.selectedChoirId() !== choirId
          || this.selectedConcertId() !== concertId
          || this.selectedRepertoireItemId() !== repertoireItemId
          || this.selectedFormationId() !== formationId) {
          return;
        }
        this.draftLoading.set(false);
        if (isCreationFlow) {
          this.creatingFormation.set(false);
          this.workflowError.set(
            'La formación fue creada, pero no se pudieron cargar sus posiciones. Podés reintentar la carga.'
          );
          return;
        }
        this.workflowError.set('No se pudo cargar el borrador de la formación.');
      }
    });
  }

  private applyDraftPositions(draft: FormationDraft): void {
    const positions: Record<number, { x: number; y: number }> = {};

    for (const position of draft.positions) {
      positions[position.singerId] = {
        x: position.x,
        y: position.y
      };
    }

    this.singerPositions.set(positions);
    this.formationSingerIds.set(
      draft.positions.map(position => position.singerId)
    );
  }

  private parseSelection(event: Event): number | null {
    const value = (event.target as HTMLSelectElement).value;
    const id = Number(value);
    return value !== '' && Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private clearWorkflowMessages(): void {
    this.workflowError.set(null);
    this.saveError.set(null);
    this.positionLockError.set(null);
    this.createFormationError.set(null);
    this.createFormationFormOpen.set(false);
    this.createFormationName.set('');
    this.createFormationDescription.set('');
    this.creatingFormation.set(false);
    this.pendingPositionLocks.set({});
    this.saveSuccess.set(false);
  }

  private resetWorkflow(): void {
    this.concerts.set([]);
    this.repertoire.set([]);
    this.formations.set([]);
    this.transitions.set([]);
    this.selectedTransitionId.set(null);
    this.transitionVersions.set([]);
    this.selectedTransitionVersionId.set(null);
    this.transitionAlternatives.set([]);
    this.transitionsLoading.set(false);
    this.transitionVersionsLoading.set(false);
    this.transitionAlternativesLoading.set(false);
    this.transitionsError.set(null);
    this.selectedConcertId.set(null);
    this.selectedRepertoireItemId.set(null);
    this.selectedFormationId.set(null);
    this.selectedDraft.set(null);
    this.singerPositions.set({});
    this.formationSingerIds.set(null);
    this.concertsLoading.set(false);
    this.repertoireLoading.set(false);
    this.formationsLoading.set(false);
    this.draftLoading.set(false);
    this.savingDraft.set(false);
    this.clearWorkflowMessages();
    this.workflowError.set(null);
  }
}

@Component({
  standalone: true,
  template: `
    <section class="page-wrap not-found">
      <span class="eyebrow">ERROR 404</span>
      <h1>Esta página no existe.</h1>
      <p class="page-lead">Volvé al inicio para seguir explorando CHOIR.</p>
      <a class="button button-primary" href="/">Ir al inicio ↗</a>
    </section>
  `
})
export class NotFoundPage {}
