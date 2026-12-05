import { Component, inject, Input, OnInit } from '@angular/core';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { Location } from '@angular/common';
import { MaestrosService } from '../../services/maestros-service';
//Importar la interfaz de datos del alumno
import {
  DatosEnvioMaestro,
  ErroresFormulario,
  RegistroMaestro,
} from '../../interfaces/usuarios.interfaces';
import { NotificationService } from '../../services/tools/notification-service';
import { DateAdapter, MAT_DATE_LOCALE, provideNativeDateAdapter } from '@angular/material/core';
import { AuthService } from '../../services/auth-service';
import { mensajeError } from '../../shared/mensaje-error';
import { formatearFecha, soloLetras } from '../../shared/utils-formulario';
import { AdaptadorFechaEs, FORMATOS_FECHA_ES } from '../../shared/adaptador-fecha-es';

@Component({
  selector: 'app-registro-maestros',
  imports: [...SHARED_IMPORTS],
  providers: [
    provideNativeDateAdapter(FORMATOS_FECHA_ES),
    { provide: DateAdapter, useClass: AdaptadorFechaEs },
    { provide: MAT_DATE_LOCALE, useValue: 'es-MX' },
  ],
  templateUrl: './registro-maestros.html',
  styleUrl: './registro-maestros.scss',
})
export class RegistroMaestros implements OnInit {
  @Input() rol: string = '';
  @Input() editar: boolean = false;
  @Input() idUser: number = 0;

  //Inyectar el servicio Location para poder regresar a la página anterior
  private location = inject(Location);
  //Inyectar el servicio de alumno para poder registrar y actualizar los datos del administrador
  private maestrosService = inject(MaestrosService);
  private authService = inject(AuthService);

  //Inyectar el servicio de notificaciones para mostrar mensajes al usuario
  private notificationService = inject(NotificationService);

  //Declarar las variables para el formulario de registro
  public maestro: RegistroMaestro = this.maestrosService.esquemaMaestro();
  public errors: ErroresFormulario = {};
  // Evita envíos duplicados y deshabilita el formulario mientras se cargan los datos
  public enviando: boolean = false;
  public cargando: boolean = false;

  //Variables para el campo de contraseña
  public hide_1: boolean = false;
  public hide_2: boolean = false;
  public inputType_1: string = 'password';
  public inputType_2: string = 'password';

  //Variables para el calendario
  public minDate: Date = new Date(1960, 0, 1);
  public maxDate: Date = new Date(
    new Date().getFullYear() - 18,
    new Date().getMonth(),
    new Date().getDate(),
  );

  public areas_investigacion: string[] = [
    'Desarrollo Web',
    'Programación',
    'Bases de datos',
    'Redes',
    'Matemáticas',
  ];

  public materias: string[] = [
    'Aplicaciones Web',
    'Programación 1',
    'Bases de datos',
    'Tecnologías Web',
    'Minería de datos',
    'Desarrollo móvil',
    'Estructuras de datos',
    'Administración de redes',
    'Ingeniería de Software',
    'Administración de S.O.',
  ];

  ngOnInit(): void {
    this.maestro.rol = this.rol || 'maestro';

    if (this.editar) {
      this.cargarMaestro();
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
    this.errors = this.maestrosService.validarMaestro(this.maestro, false);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.maestrosService.registrarMaestro(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        this.notificationService.success('Maestro registrado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al registrar el maestro'));
      },
    });
  }

  public actualizar(): void {
    this.errors = this.maestrosService.validarMaestro(this.maestro, true);

    if (Object.keys(this.errors).length > 0) {
      return;
    }

    this.enviando = true;
    this.maestrosService.actualizarMaestro(this.datosEnvio()).subscribe({
      next: () => {
        this.enviando = false;
        // Si el maestro editó su propio perfil, se refresca el nombre mostrado en la sesión
        if (this.maestro.email === this.authService.getUserEmail()) {
          this.authService.actualizarNombreSesion(this.maestro.first_name, this.maestro.last_name);
        }
        this.notificationService.success('Maestro actualizado correctamente');
        this.regresar();
      },
      error: (error) => {
        this.enviando = false;
        this.notificationService.error(mensajeError(error, 'Error al actualizar el maestro'));
      },
    });
  }

  public checkboxChange(event: { checked: boolean }, materia: string): void {
    if (event.checked) {
      this.maestro.materias_array.push(materia);
    } else {
      this.maestro.materias_array = this.maestro.materias_array.filter(
        (m: string) => m !== materia,
      );
    }
  }
  public revisarSeleccion(materia: string): boolean {
    return this.maestro.materias_array?.includes(materia) ?? false;
  }
  public soloLetras = soloLetras;

  public validarMatricula(event: KeyboardEvent): void {
    if (!/[0-9]/.test(event.key) && event.key.length === 1) {
      event.preventDefault();
    }
  }
  private cargarMaestro(): void {
    this.cargando = true;
    this.maestrosService.obtenerMaestroPorID(this.idUser).subscribe({
      next: (response) => {
        this.cargando = false;

        // Un maestro solo puede editar su propio registro; el backend debe validarlo también
        if (
          this.authService.isTeacher() &&
          response.user.email !== this.authService.getUserEmail()
        ) {
          this.notificationService.error('No tienes permisos para editar este maestro');
          this.regresar();
          return;
        }

        this.maestro = this.maestrosService.maestroAFormulario(response);
      },
      error: (error) => {
        this.cargando = false;
        this.notificationService.error(
          mensajeError(error, 'No se pudieron obtener los datos del maestro'),
        );
        this.regresar();
      },
    });
  }
  // El backend espera la fecha como YYYY-MM-DD; la validación garantiza que no es nula
  private datosEnvio(): DatosEnvioMaestro {
    return {
      ...this.maestro,
      rol: this.rol || 'maestro',
      fecha_nacimiento: formatearFecha(this.maestro.fecha_nacimiento as Date),
    };
  }
}
