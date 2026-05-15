import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, interval } from 'rxjs';
import { map } from 'rxjs/operators';
import {
  Threat,
  NetworkDevice,
  SecurityStats,
  TrafficData,
} from '../models/security.model';

@Injectable({ providedIn: 'root' })
export class SecurityService {
  private threatsSubject = new BehaviorSubject<Threat[]>(this.generateThreats());
  private devicesSubject = new BehaviorSubject<NetworkDevice[]>(this.generateDevices());
  private statsSubject = new BehaviorSubject<SecurityStats>(this.generateStats());

  threats$: Observable<Threat[]> = this.threatsSubject.asObservable();
  devices$: Observable<NetworkDevice[]> = this.devicesSubject.asObservable();
  stats$: Observable<SecurityStats> = this.statsSubject.asObservable();

  constructor() {
    interval(5000).subscribe(() => {
      const newThreat = this.randomThreat();
      const current = this.threatsSubject.getValue();
      this.threatsSubject.next([newThreat, ...current].slice(0, 50));

      const stats = this.statsSubject.getValue();
      this.statsSubject.next({
        ...stats,
        threatsBlocked: stats.threatsBlocked + Math.floor(Math.random() * 3),
        activeConnections: stats.activeConnections + Math.floor(Math.random() * 10) - 5,
        criticalAlerts: newThreat.severity === 'Critical' ? stats.criticalAlerts + 1 : stats.criticalAlerts,
      });
    });
  }

  getTrafficData(): TrafficData[] {
    const hours = [];
    for (let i = 23; i >= 0; i--) {
      const d = new Date();
      d.setHours(d.getHours() - i);
      hours.push({
        hour: `${d.getHours().toString().padStart(2, '0')}:00`,
        inbound: Math.floor(Math.random() * 800) + 200,
        outbound: Math.floor(Math.random() * 600) + 100,
        blocked: Math.floor(Math.random() * 150) + 10,
      });
    }
    return hours;
  }

  getThreatsByType(): { type: string; count: number }[] {
    const threats = this.threatsSubject.getValue();
    const map = new Map<string, number>();
    threats.forEach(t => map.set(t.type, (map.get(t.type) || 0) + 1));
    return Array.from(map.entries()).map(([type, count]) => ({ type, count }));
  }

  private generateThreats(): Threat[] {
    return Array.from({ length: 25 }, (_, i) => this.randomThreat(i));
  }

  private randomThreat(index?: number): Threat {
    const types: Threat['type'][] = [
      'Malware', 'DDoS', 'Intrusion', 'Phishing', 'Ransomware',
      'SQL Injection', 'XSS', 'Brute Force', 'Port Scan', 'Zero-Day',
    ];
    const severities: Threat['severity'][] = ['Critical', 'High', 'Medium', 'Low'];
    const statuses: Threat['status'][] = ['Blocked', 'Investigating', 'Resolved', 'Active'];
    const protocols = ['TCP', 'UDP', 'HTTP', 'HTTPS', 'SMTP', 'FTP', 'DNS'];

    const type = types[Math.floor(Math.random() * types.length)];
    const severity = severities[Math.floor(Math.random() * severities.length)];
    const date = new Date();
    date.setMinutes(date.getMinutes() - (index ?? 0) * 12);

    return {
      id: `THR-${String(1000 + (index ?? Math.floor(Math.random() * 9000))).padStart(4, '0')}`,
      timestamp: date,
      type,
      severity,
      sourceIp: this.randomIp(),
      destinationIp: this.randomIp(true),
      status: statuses[Math.floor(Math.random() * statuses.length)],
      description: this.getThreatDescription(type),
      protocol: protocols[Math.floor(Math.random() * protocols.length)],
      port: [80, 443, 22, 3389, 8080, 53, 25, 21][Math.floor(Math.random() * 8)],
    };
  }

  private getThreatDescription(type: Threat['type']): string {
    const map: Record<Threat['type'], string> = {
      'Malware': 'Malicious software detected attempting to infect host',
      'DDoS': 'Distributed denial-of-service attack pattern identified',
      'Intrusion': 'Unauthorized access attempt to internal network',
      'Phishing': 'Phishing campaign targeting corporate credentials',
      'Ransomware': 'Ransomware payload detected in network traffic',
      'SQL Injection': 'SQL injection attempt against database server',
      'XSS': 'Cross-site scripting attack detected in web traffic',
      'Brute Force': 'Multiple failed authentication attempts detected',
      'Port Scan': 'Systematic port scanning from external source',
      'Zero-Day': 'Unknown exploit targeting unpatched vulnerability',
    };
    return map[type];
  }

  private generateDevices(): NetworkDevice[] {
    const devices = [
      { name: 'WG-Firebox-M290', type: 'Firewall' as const, location: 'HQ - Datacenter', os: 'Fireware 12.10' },
      { name: 'Core-Router-01', type: 'Router' as const, location: 'HQ - Datacenter', os: 'IOS 17.3' },
      { name: 'Web-Server-01', type: 'Server' as const, location: 'DMZ Zone', os: 'Ubuntu 22.04' },
      { name: 'DB-Server-01', type: 'Server' as const, location: 'Internal LAN', os: 'RHEL 9.2' },
      { name: 'WG-AP-200', type: 'Access Point' as const, location: 'Floor 2', os: 'AP Firmware 2.1' },
      { name: 'Core-Switch-01', type: 'Switch' as const, location: 'HQ - Datacenter', os: 'NX-OS 10.2' },
      { name: 'WS-Admin-01', type: 'Workstation' as const, location: 'IT Department', os: 'Windows 11' },
      { name: 'WS-Dev-02', type: 'Workstation' as const, location: 'Dev Floor', os: 'macOS 14' },
    ];

    const statuses: NetworkDevice['status'][] = ['Online', 'Online', 'Online', 'Warning', 'Online', 'Online', 'Offline', 'Online'];

    return devices.map((d, i) => ({
      id: `DEV-${String(100 + i).padStart(3, '0')}`,
      name: d.name,
      ip: `192.168.${Math.floor(Math.random() * 5) + 1}.${10 + i}`,
      mac: this.randomMac(),
      type: d.type,
      status: statuses[i],
      location: d.location,
      lastSeen: new Date(),
      threatsBlocked: Math.floor(Math.random() * 500),
      os: d.os,
    }));
  }

  private generateStats(): SecurityStats {
    return {
      threatsBlocked: 14823,
      activeConnections: 1247,
      devicesMonitored: 8,
      bandwidthUsage: 67,
      criticalAlerts: 3,
      uptimeHours: 8760,
    };
  }

  private randomIp(internal = false): string {
    if (internal) return `192.168.${Math.floor(Math.random() * 5) + 1}.${Math.floor(Math.random() * 254) + 1}`;
    return `${Math.floor(Math.random() * 200) + 10}.${Math.floor(Math.random() * 254)}.${Math.floor(Math.random() * 254)}.${Math.floor(Math.random() * 254) + 1}`;
  }

  private randomMac(): string {
    return Array.from({ length: 6 }, () =>
      Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
    ).join(':');
  }
}
