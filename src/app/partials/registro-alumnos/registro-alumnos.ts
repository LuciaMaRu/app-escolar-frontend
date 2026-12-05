import { Component, inject, Input, OnInit } from '@angular/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { Location } from '@angular/common';
import { AlumnosService } from '../../services/alumnos-service';
//Importar la interfaz de datos del alumno
import {
  DatosAlumno,
  DatosEnvioAlumno,
  ErroresFormulario,
  RegistroAlumno,
} from '../../interfaces/usuarios.interfaces';
import { NotificationService } from '../../services/tools/notification-service';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';
import { mensajeError } from '../../shared/mensaje-error';
import { MatDatepickerInputEvent } from '@angular/material/datepicker';
import { formatearFecha } from '../../shared/utils-formulario';
import { AuthService } from '../../services/auth-service';

@Component({
  selector: 'app-registro-alumnos',
  imports: [...SHARED_IMPORTS],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-alumnos.html',
  styleUrl: './registro-alumnos.scss',
})
export class RegistroAlumnos implements OnInit {
  @Input() rol: string = '';
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;

  //Inyectar el servicio Location para poder regresar a la página anterior
  private location = inject(Location);
  //Inyectar el servicio de alumno para poder registrar y actualizar los datos del alumno
  private alumnosService = inject(AlumnosService);
  private authService = inject(AuthService);

  //Inyectar el servicio de notificaciones para mostrar mensajes al usuario
  private notificationService = inject(NotificationService);

  //Declarar las variables para el formulario de registro
  public alumno: RegistroAlumno = this.alumnosService.esquemaAlumno();
  public errors: ErroresFormulario = {};
  public cargando: boolean = false;
  public enviando: boolean = false;

  //Variables para el campo de contraseña
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  public fechaVisual: Date | null = null;

  //Variables para el calendario
  public minDate: Date = new Date(1960, 0, 1);
  public maxDate: Date = new Date(
    new Date().getFullYear() - 18,
    new Date().getMonth(),
    new Date().getDate(),
  );

  ngOnInit(): void {
    this.alumno.rol = this.rol || 'alumno';

    if (this.editar) {
      this.cargarAlumno();
    }
  }

  public regresar(): void {
    this.location.back();
  }

  public showPassword(): void {
    this.inputType_1 = this.hide_1 ? 'password' : 'text';
    this.hide_1 = !this.hide_1;
  }

  public showPwdConfirmar(): void {
    this.inputType_2 = this.hide_2 ? 'password' : 'text';
    this.hide_2 = !this.hide_2;
  }

  public registrar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, this.editar);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    // El backend espera la fecha como YYYY-MM-DD; la validación garantiza que no es nula
    const data = {
      ...this.alumno,
      rol: this.rol || 'alumno',
      fecha_nacimiento: this.formatearFecha(this.alumno.fecha_nacimiento as Date),
    };

    this.enviando = true;
    this.alumnosService.registrarAlumno(data).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Alumno registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el alumno'));
      },
    });
  }

  // Se ejecuta al elegir una fecha en el calendario o al escribirla en el campo
  public changeFecha(event: MatDatepickerInputEvent<Date>): void {
    this.alumno.fecha_nacimiento = event.value;
  }

  public soloLetras(event: KeyboardEvent): void {
    // Permite letras, incluidas las acentuadas y la ñ, y espacios
    if (!/^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ ]$/.test(event.key)) {
      event.preventDefault();
    }
  }

  public validarMatricula(event: KeyboardEvent): void {
    if (!/[0-9]/.test(event.key) && event.key.length === 1) {
      event.preventDefault();
    }
  }
  private formatearFecha(fecha: Date): string {
    const mes = String(fecha.getMonth() + 1).padStart(2, '0');
    const dia = String(fecha.getDate()).padStart(2, '0');
    return `${fecha.getFullYear()}-${mes}-${dia}`;
  }

  public actualizar(): void {
    this.errors = this.alumnosService.validarAlumno(this.alumno, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.alumnosService.actualizarAlumno(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        // Si el maestro editó su propio perfil, se refresca el nombre mostrado en la sesión
        if (this.alumno.email === this.authService.getUserEmail()) {
          this.authService.actualizarNombreSesion(this.alumno.first_name, this.alumno.last_name);
        }
        this.notificationService.success('Alumno actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al actualizar el maestro'));
      },
    });
  }
  // Obtiene los datos del alumno por su id y los muestra en el formulario
  private cargarAlumno(): void {
    this.cargando = true;
    this.alumnosService.obtenerAlumnoPorID(this.idUser).subscribe({
      next: (response) => {
        this.cargando = false;

        // Un alumno solo puede editar su propio registro; el backend debe validarlo también
        if (
          this.authService.isStudent() &&
          response.user.id !== Number(this.authService.getUserId())
        ) {
          this.notificationService.error('No tienes permisos para editar este alumno');
          this.regresar();
          return;
        }

        this.alumno = this.alumnosService.alumnoAFormulario(response);
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(
          mensajeError(error, 'No se pudieron obtener los datos del alumno'),
        );
        this.regresar();
      },
    });
  }

  // El backend espera la fecha como YYYY-MM-DD; la validación garantiza que no es nula
  private datosEnvio(): DatosEnvioAlumno {
    return {
      ...this.alumno,
      rol: this.rol || 'alumno',
      fecha_nacimiento: formatearFecha(this.alumno.fecha_nacimiento as Date),
    };
  }
}
