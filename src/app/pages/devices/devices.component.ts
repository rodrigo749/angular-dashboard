import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatDividerModule } from '@angular/material/divider';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SecurityService } from '../../services/security.service';
import { NetworkDevice, DeviceStatus, DeviceType } from '../../models/security.model';

@Component({
  selector: 'app-devices',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatCardModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatButtonModule,
    MatTooltipModule,
    MatProgressBarModule,
    MatDividerModule,
  ],
  templateUrl: './devices.component.html',
  styleUrls: ['./devices.component.scss'],
})
export class DevicesComponent implements OnInit, OnDestroy {
  allDevices: NetworkDevice[] = [];
  filteredDevices: NetworkDevice[] = [];
  private destroy$ = new Subject<void>();

  searchText = '';
  selectedStatus = '';
  selectedType = '';

  statuses: DeviceStatus[] = ['Online', 'Offline', 'Warning', 'Critical'];
  types: DeviceType[] = ['Firewall', 'Router', 'Server', 'Workstation', 'Switch', 'Access Point'];

  constructor(private securityService: SecurityService) {}

  ngOnInit(): void {
    this.securityService.devices$.pipe(takeUntil(this.destroy$)).subscribe(devices => {
      this.allDevices = devices;
      this.applyFilter();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  applyFilter(): void {
    this.filteredDevices = this.allDevices.filter(d => {
      const searchMatch = !this.searchText ||
        d.name.toLowerCase().includes(this.searchText.toLowerCase()) ||
        d.ip.includes(this.searchText) ||
        d.location.toLowerCase().includes(this.searchText.toLowerCase());
      const statusMatch = !this.selectedStatus || d.status === this.selectedStatus;
      const typeMatch = !this.selectedType || d.type === this.selectedType;
      return searchMatch && statusMatch && typeMatch;
    });
  }

  clearFilters(): void {
    this.searchText = '';
    this.selectedStatus = '';
    this.selectedType = '';
    this.applyFilter();
  }

  getStatusClass(status: string): string { return status.toLowerCase(); }

  getDeviceIcon(type: DeviceType): string {
    const icons: Record<DeviceType, string> = {
      'Firewall': 'local_fire_department',
      'Router': 'router',
      'Server': 'dns',
      'Workstation': 'computer',
      'Switch': 'device_hub',
      'Access Point': 'wifi',
    };
    return icons[type] || 'devices';
  }

  get onlineCount(): number { return this.allDevices.filter(d => d.status === 'Online').length; }
  get offlineCount(): number { return this.allDevices.filter(d => d.status === 'Offline').length; }
  get warningCount(): number { return this.allDevices.filter(d => d.status === 'Warning' || d.status === 'Critical').length; }
}
