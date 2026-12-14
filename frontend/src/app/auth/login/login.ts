import { Component, ElementRef, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { TURNSTILE_SITE_KEY } from '../auth-config';
import { AuthService } from '../auth-service';
import { WorkspaceMode } from '../../workspace/workspace-mode';

interface TurnstileOptions {
  sitekey: string;
  action: 'login';
  callback: (token: string) => void;
  'error-callback': () => void;
  'expired-callback': () => void;
}

interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileOptions): string;
  reset(widgetId: string): void;
  remove(widgetId: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstileApiPromise: Promise<TurnstileApi> | null = null;

function loadTurnstileApi(): Promise<TurnstileApi> {
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }

  if (turnstileApiPromise) {
    return turnstileApiPromise;
  }

  turnstileApiPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      if (window.turnstile) {
        resolve(window.turnstile);
      } else {
        reject(new Error('The Turnstile API did not initialize.'));
      }
    };
    script.onerror = () => reject(new Error('Unable to load login verification.'));
    document.head.append(script);
  });

  return turnstileApiPromise;
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to sign in.';
}

@Component({
  imports: [FormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login implements OnDestroy, OnInit {
  private readonly authService = inject(AuthService);
  private readonly workspaceMode = inject(WorkspaceMode);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  @ViewChild('turnstileHost', { static: true })
  private readonly turnstileHost!: ElementRef<HTMLDivElement>;

  protected username = '';
  protected password = '';
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly turnstileToken = signal<string | null>(null);

  private returnUrl = '/';
  private pendingSubmission = false;
  private turnstileApi: TurnstileApi | null = null;
  private turnstileWidgetId: string | null = null;

  ngOnInit(): void {
    const requestedUrl = this.route.snapshot.queryParamMap.get('returnUrl');
    if (
      requestedUrl !== null &&
      requestedUrl.startsWith('/') &&
      !requestedUrl.startsWith('//') &&
      requestedUrl !== '/login'
    ) {
      this.returnUrl = requestedUrl;
    }

    void this.checkCurrentSession();
  }

  ngOnDestroy(): void {
    if (this.turnstileApi && this.turnstileWidgetId) {
      this.turnstileApi.remove(this.turnstileWidgetId);
    }
  }

  protected onSubmit(): void {
    if (this.isSubmitting()) {
      return;
    }

    this.errorMessage.set(null);
    this.isSubmitting.set(true);
    this.pendingSubmission = true;

    const token = this.turnstileToken();
    if (token !== null) {
      this.onTurnstileSuccess(token);
      return;
    }

    if (this.turnstileApi && this.turnstileWidgetId) {
      try {
        this.turnstileApi.reset(this.turnstileWidgetId);
      } catch (error) {
        this.onTurnstileError(getErrorMessage(error));
      }

      return;
    }

    void this.initializeTurnstile();
  }

  protected async onContinueLocally(): Promise<void> {
    this.workspaceMode.setMode('local');
    await this.router.navigateByUrl('/local');
  }

  private async checkCurrentSession(): Promise<void> {
    try {
      const session = await this.authService.getSession();
      if (session.authenticated) {
        this.workspaceMode.setMode('api');
        await this.router.navigateByUrl(this.returnUrl);
      }
    } catch (error) {
      this.onTurnstileError(getErrorMessage(error));
    }
  }

  private async initializeTurnstile(): Promise<void> {
    try {
      this.turnstileApi = await loadTurnstileApi();
      this.turnstileWidgetId = this.turnstileApi.render(this.turnstileHost.nativeElement, {
        sitekey: TURNSTILE_SITE_KEY,
        action: 'login',
        callback: (token) => this.onTurnstileSuccess(token),
        'error-callback': () =>
          this.onTurnstileError('Login verification failed. Please try again.'),
        'expired-callback': () =>
          this.onTurnstileError('Login verification expired. Please try again.'),
      });
    } catch (error) {
      this.onTurnstileError(getErrorMessage(error));
    }
  }

  private onTurnstileSuccess(token: string): void {
    this.turnstileToken.set(token);

    if (!this.pendingSubmission) {
      return;
    }

    this.pendingSubmission = false;
    this.turnstileToken.set(null);
    void this.submitWithToken(token);
  }

  private async submitWithToken(token: string): Promise<void> {
    if (!this.isSubmitting()) {
      return;
    }

    let loginSucceeded = false;
    try {
      await this.authService.login(this.username, this.password, token);
      loginSucceeded = true;
      this.workspaceMode.setMode('api');
      this.password = '';
      await this.router.navigateByUrl(this.returnUrl);
    } catch (error) {
      this.errorMessage.set(getErrorMessage(error));
    } finally {
      this.isSubmitting.set(false);
      if (!loginSucceeded && this.turnstileWidgetId !== null) {
        try {
          this.turnstileApi?.reset(this.turnstileWidgetId);
        } catch (error) {
          this.errorMessage.set(getErrorMessage(error));
        }
      }
    }
  }

  private onTurnstileError(message: string): void {
    this.turnstileToken.set(null);

    if (!this.pendingSubmission) {
      return;
    }

    this.pendingSubmission = false;
    this.errorMessage.set(message);
    this.isSubmitting.set(false);
  }
}
