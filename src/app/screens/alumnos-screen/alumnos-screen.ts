import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { AuthService } from '../../services/auth-service';
import { AlumnosService } from '../../services/alumnos-service';
import { NotificationService } from '../../services/tools/notification-service';
import { AlumnoApi } from '../../interfaces/usuarios.interfaces';
// Sorting y filtering
import { MatSort } from '@angular/material/sort';
import {
  DatosModalEliminar,
  EliminarUsuarioModal,
} from '../../modals/eliminar-usuario-modal/eliminar-usuario-modal';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-alumnos-screen',
  imports: [...SHARED_IMPORTS, PageHeader],
  templateUrl: './alumnos-screen.html',
  styleUrl: './alumnos-screen.scss',
})
export class AlumnosScreen implements OnInit {
  private authService = inject(AuthService);
  private alumnosService = inject(AlumnosService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  public name_user: string = '';
  public rol: string = '';
  public cargando: boolean = false;

  public displayedColumns: string[] = [
    'matricula',
    'nombre',
    'email',
    'fecha_nacimiento',
    'curp',
    'rfc',
    'edad',
    'telefono',
    'ocupacion',
    'editar',
    'eliminar',
  ];

  public dataSource = new MatTableDataSource<AlumnoApi>([]);

  // La tabla está dentro de un @if, por eso el paginador se asigna cuando aparece en la vista
  @ViewChild(MatPaginator) set paginator(paginator: MatPaginator | undefined) {
    if (paginator) {
      this.dataSource.paginator = paginator;
    }
  }
  //  setter de sort
  @ViewChild(MatSort) set sort(sort: MatSort | undefined) {
    if (sort) {
      this.dataSource.sort = sort;
    }
  }

  ngOnInit(): void {
    this.name_user = this.authService.getUserCompleteName();
    this.rol = this.authService.getUserRole();
    // Define por qué valor se ordena cada columna
    this.dataSource.sortingDataAccessor = (item: AlumnoApi, property: string) => {
      switch (property) {
        case 'matricula':
          return Number(item.matricula) || String(item.matricula);
        case 'nombre':
          return (item.user.first_name || '').toLowerCase();
        case 'apellidos':
          return (item.user.last_name || '').toLowerCase();
        default:
          return (item as any)[property];
      }
    };

    // El filtro busca en nombre y apellidos
    this.dataSource.filterPredicate = (item: AlumnoApi, filter: string) => {
      const texto = `${item.user.first_name} ${item.user.last_name}`.toLowerCase();
      return texto.includes(filter);
    };

    this.obtenerAlumnos();
  }

  public obtenerAlumnos(): void {
    this.cargando = true;
    this.alumnosService.obtenerListaAlumnos().subscribe({
      next: (response) => {
        this.dataSource.data = response;
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.notificationService.error('No se pudo obtener la lista de alumnos');
      },
    });
  }
  public aplicarFiltro(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.dataSource.filter = valor.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }

  // idAlumno identifica el registro; idUsuario es la cuenta asociada, que es la que se guarda en la sesión
  public goEditar(idAlumno: number, idUsuario: number): void {
    const userId = Number(this.authService.getUserId());

    if (this.rol === 'administrador' || (this.rol === 'alumno' && userId === idUsuario)) {
      // La ruta de edición se habilitará cuando se implemente la actualización
      this.router.navigate(['registro-usuarios', 'alumno', idAlumno]);
    } else {
      this.notificationService.error('No tienes permisos para editar este alumno');
    }
  }

  // Abre el modal de confirmación; el modal es quien borra al alumno (DELETE)
  public delete(idAlumno: number, nombre: string): void {
    // Solo el administrador puede eliminar alumnos
    if (this.rol !== 'administrador') {
      this.notificationService.error('Solo un administrador puede eliminar alumnos');
      return;
    }

    this.dialog
      .open<EliminarUsuarioModal, DatosModalEliminar, boolean>(EliminarUsuarioModal, {
        data: { id: idAlumno, rol: 'alumno', nombre },
        panelClass: 'modal-eliminar',
        width: '420px',
        maxWidth: '92vw',
        autoFocus: 'dialog',
      })
      .afterClosed()
      .subscribe((eliminado) => {
        if (!eliminado) {
          return;
        }
        this.notificationService.success('Alumno eliminado correctamente');
        this.obtenerAlumnos();
      });
  }
}
