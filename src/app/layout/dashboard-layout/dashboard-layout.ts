import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarUser } from '../../partials/navbar-user/navbar-user';
import { SidebarComponent } from '../../partials/sidebar/sidebar';

@Component({
  selector: 'app-dashboard-layout',
  imports: [NavbarUser, SidebarComponent, RouterOutlet],
  templateUrl: './dashboard-layout.html',
  styleUrl: './dashboard-layout.scss',
})
export class DashboardLayout {}
