import { Component, OnInit, OnDestroy, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatTableModule, MatTableDataSource } from '@angular/material/table';
import { MatSortModule, MatSort } from '@angular/material/sort';
import { MatPaginatorModule, MatPaginator } from '@angular/material/paginator';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SecurityService } from '../../services/security.service';
import { Threat, Severity, ThreatStatus, ThreatType } from '../../models/security.model';

@Component({
  selector: 'app-threats',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatTableModule,
    MatSortModule,
    MatPaginatorModule,
    MatInputModule,
    MatFormFieldModule,
    MatSelectModule,
    MatCardModule,
    MatIconModule,
    MatButtonModule,
    MatChipsModule,
    MatTooltipModule,
  ],
  templateUrl: './threats.component.html',
  styleUrls: ['./threats.component.scss'],
})
export class ThreatsComponent implements OnInit, OnDestroy {
  @ViewChild(MatSort) sort!: MatSort;
  @ViewChild(MatPaginator) paginator!: MatPaginator;

  displayedColumns = ['id', 'timestamp', 'type', 'severity', 'sourceIp', 'destinationIp', 'protocol', 'port', 'status', 'description'];
  dataSource = new MatTableDataSource<Threat>();
  private destroy$ = new Subject<void>();

  searchText = '';
  selectedSeverity = '';
  selectedStatus = '';
  selectedType = '';

  severities: Severity[] = ['Critical', 'High', 'Medium', 'Low'];
  statuses: ThreatStatus[] = ['Blocked', 'Investigating', 'Resolved', 'Active'];
  types: ThreatType[] = ['Malware', 'DDoS', 'Intrusion', 'Phishing', 'Ransomware', 'SQL Injection', 'XSS', 'Brute Force', 'Port Scan', 'Zero-Day'];

  totalThreats = 0;
  criticalCount = 0;
  blockedCount = 0;

  constructor(private securityService: SecurityService) {}

  ngOnInit(): void {
    this.securityService.threats$.pipe(takeUntil(this.destroy$)).subscribe(threats => {
      this.dataSource.data = threats;
      this.totalThreats = threats.length;
      this.criticalCount = threats.filter(t => t.severity === 'Critical').length;
      this.blockedCount = threats.filter(t => t.status === 'Blocked').length;
      this.applyFilter();
    });

    this.dataSource.filterPredicate = this.createFilter();
  }

  ngAfterViewInit(): void {
    this.dataSource.sort = this.sort;
    this.dataSource.paginator = this.paginator;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  applyFilter(): void {
    this.dataSource.filter = JSON.stringify({
      search: this.searchText,
      severity: this.selectedSeverity,
      status: this.selectedStatus,
      type: this.selectedType,
    });
  }

  clearFilters(): void {
    this.searchText = '';
    this.selectedSeverity = '';
    this.selectedStatus = '';
    this.selectedType = '';
    this.applyFilter();
  }

  private createFilter(): (data: Threat, filter: string) => boolean {
    return (data: Threat, filter: string): boolean => {
      const f = JSON.parse(filter);
      const searchMatch = !f.search ||
        data.id.toLowerCase().includes(f.search.toLowerCase()) ||
        data.type.toLowerCase().includes(f.search.toLowerCase()) ||
        data.sourceIp.includes(f.search) ||
        data.destinationIp.includes(f.search) ||
        data.description.toLowerCase().includes(f.search.toLowerCase());
      const severityMatch = !f.severity || data.severity === f.severity;
      const statusMatch = !f.status || data.status === f.status;
      const typeMatch = !f.type || data.type === f.type;
      return searchMatch && severityMatch && statusMatch && typeMatch;
    };
  }

  getSeverityClass(severity: string): string { return severity.toLowerCase(); }
  getStatusClass(status: string): string { return status.toLowerCase().replace(' ', '-'); }
}
