import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { throwError } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { Login } from './login';

describe('Login', () => {
  function montar(erro: HttpErrorResponse) {
    TestBed.configureTestingModule({
      imports: [Login],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { login: () => throwError(() => erro) } },
      ],
    });
    const f = TestBed.createComponent(Login);
    f.detectChanges();
    const c = f.componentInstance as unknown as {
      form: { setValue: (v: { email: string; senha: string }) => void };
      entrar: () => void;
    };
    c.form.setValue({ email: 'a@b.com', senha: 'x' });
    c.entrar();
    f.detectChanges();
    return f.nativeElement as HTMLElement;
  }

  it('mostra a mensagem da API quando a empresa esta suspensa ou sem sistema', () => {
    const el = montar(
      new HttpErrorResponse({
        status: 403,
        error: {
          codigo: 'EMPRESA_SUSPENSA',
          mensagem: 'O acesso da sua empresa está suspenso.',
          campos: [],
        },
      }),
    );
    expect(el.textContent).toContain('O acesso da sua empresa está suspenso.');
  });

  it('mantem a mensagem de credenciais invalidas no 401', () => {
    const el = montar(new HttpErrorResponse({ status: 401 }));
    expect(el.textContent).toContain('E-mail ou senha inválidos.');
  });
});
