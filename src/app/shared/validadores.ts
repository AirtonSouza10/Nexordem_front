import { AbstractControl, ValidationErrors } from '@angular/forms';
import { cpfValido } from './formatos';

/** Valida CPF quando preenchido. */
export function validadorCpf(c: AbstractControl): ValidationErrors | null {
  return !c.value || cpfValido(c.value) ? null : { cpf: true };
}
