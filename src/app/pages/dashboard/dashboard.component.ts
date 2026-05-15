import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatButtonModule } from '@angular/material/button';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { SecurityService } from '../../services/security.service';
import { SecurityStats, Threat, TrafficData } from '../../models/security.model';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatCardModule,
    MatIconModule,
    MatProgressBarModule,
    MatChipsModule,
    MatDividerModule,
    MatButtonModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
})
export class DashboardComponent implements OnInit, OnDestroy {
  stats: SecurityStats | null = null;
  recentThreats: Threat[] = [];
  trafficData: TrafficData[] = [];
  threatsByType: { type: string; count: number }[] = [];
  private destroy$ = new Subject<void>();
  currentTime = new Date();

  constructor(private securityService: SecurityService) {}

  ngOnInit(): void {
    this.securityService.stats$.pipe(takeUntil(this.destroy$)).subscribe(s => (this.stats = s));
    this.securityService.threats$.pipe(takeUntil(this.destroy$)).subscribe(t => (this.recentThreats = t.slice(0, 6)));
    this.trafficData = this.securityService.getTrafficData();
    this.threatsByType = this.securityService.getThreatsByType().slice(0, 5);
    setInterval(() => (this.currentTime = new Date()), 1000);
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  getSeverityClass(severity: string): string {
    return severity.toLowerCase();
  }

  getStatusClass(status: string): string {
    return status.toLowerCase().replace(' ', '-');
  }

  get maxTrafficBar(): number {
    return Math.max(...this.trafficData.map(d => d.inbound + d.outbound), 1);
  }

  getBarHeight(value: number): number {
    return (value / this.maxTrafficBar) * 100;
  }

  get maxThreatCount(): number {
    return Math.max(...this.threatsByType.map(t => t.count), 1);
  }
}
