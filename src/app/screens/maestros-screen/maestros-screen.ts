import { Component, inject, OnInit, ViewChild } from '@angular/core';
import { MatPaginator } from '@angular/material/paginator';
import { MatTableDataSource } from '@angular/material/table';
import { Router } from '@angular/router';
import { SHARED_IMPORTS } from '../../shared/shared.imports';
import { PageHeader } from '../../partials/page-header/page-header';
import { AuthService } from '../../services/auth-service';
import { MaestrosService } from '../../services/maestros-service';
import { NotificationService } from '../../services/tools/notification-service';
import { MaestroApi } from '../../interfaces/usuarios.interfaces';
// Sort
import { MatSort } from '@angular/material/sort';
import {
  DatosModalEliminar,
  EliminarUsuarioModal,
} from '../../modals/eliminar-usuario-modal/eliminar-usuario-modal';
import { MatDialog } from '@angular/material/dialog';

@Component({
  selector: 'app-maestros-screen',
  imports: [...SHARED_IMPORTS, PageHeader],
  templateUrl: './maestros-screen.html',
  styleUrl: './maestros-screen.scss',
})
export class MaestrosScreen implements OnInit {
  private authService = inject(AuthService);
  private maestrosService = inject(MaestrosService);
  private notificationService = inject(NotificationService);
  private router = inject(Router);
  private dialog = inject(MatDialog);

  public name_user: string = '';
  public rol: string = '';
  public cargando: boolean = false;

  public displayedColumns: string[] = [
    'id_trabajador',
    'nombre',
    'email',
    'fecha_nacimiento',
    'telefono',
    'rfc',
    'cubiculo',
    'area_investigacion',
    'editar',
    'eliminar',
  ];

  public dataSource = new MatTableDataSource<MaestroApi>([]);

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
    this.dataSource.sortingDataAccessor = (item: MaestroApi, property: string) => {
      switch (property) {
        case 'id_trabajador':
          return Number(item.id_trabajador) || String(item.id_trabajador);
        case 'nombre':
          return (item.user.first_name || '').toLowerCase();
        case 'apellidos':
          return (item.user.last_name || '').toLowerCase();
        default:
          return (item as any)[property];
      }
    };

    // El filtro busca en nombre y apellidos
    this.dataSource.filterPredicate = (item: MaestroApi, filter: string) => {
      const texto = `${item.user.first_name} ${item.user.last_name}`.toLowerCase();
      return texto.includes(filter);
    };

    this.obtenerMaestros();
  }

  public obtenerMaestros(): void {
    this.cargando = true;
    this.maestrosService.obtenerListaMaestros().subscribe({
      next: (response) => {
        this.dataSource.data = response;
        this.cargando = false;
      },
      error: () => {
        this.cargando = false;
        this.notificationService.error('No se pudo obtener la lista de maestros');
      },
    });
  }

  public aplicarFiltro(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.dataSource.filter = valor.trim().toLowerCase();
    this.dataSource.paginator?.firstPage();
  }
  // idMaestro identifica el registro; idUsuario es la cuenta asociada, que es la que se guarda en la sesión
  public goEditar(maestro: MaestroApi): void {
    const esPropio = maestro.user.email === this.authService.getUserEmail();

    if (this.rol === 'administrador' || (this.rol === 'maestro' && esPropio)) {
      this.router.navigate(['registro-usuarios', 'maestro', maestro.id]);
    } else {
      this.notificationService.error('No tienes permisos para editar este maestro');
    }
  }

  // Abre el modal de confirmación; el modal es quien borra al maestro (DELETE)
  public delete(idMaestro: number, idUsuario: number, nombre: string): void {
    const esPropioRegistro = idUsuario === Number(this.authService.getUserId());

    // El administrador puede eliminar a cualquier maestro; un maestro solo su propio registro
    if (this.rol !== 'administrador' && !(this.rol === 'maestro' && esPropioRegistro)) {
      this.notificationService.error('No tienes permisos para eliminar este maestro');
      return;
    }

    this.dialog
      .open<EliminarUsuarioModal, DatosModalEliminar, boolean>(EliminarUsuarioModal, {
        data: { id: idMaestro, rol: 'maestro', nombre },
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

        // Si el maestro eliminó su propia cuenta, su sesión ya no es válida
        if (esPropioRegistro) {
          this.authService.destroyUser();
          this.notificationService.success('Tu cuenta fue eliminada correctamente');
          this.router.navigate(['/login']);
          return;
        }

        this.notificationService.success('Maestro eliminado correctamente');
        this.obtenerMaestros();
      });
  }
}
