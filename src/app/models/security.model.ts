export interface Threat {
  id: string;
  timestamp: Date;
  type: ThreatType;
  severity: Severity;
  sourceIp: string;
  destinationIp: string;
  status: ThreatStatus;
  description: string;
  protocol: string;
  port: number;
}

export interface NetworkDevice {
  id: string;
  name: string;
  ip: string;
  mac: string;
  type: DeviceType;
  status: DeviceStatus;
  location: string;
  lastSeen: Date;
  threatsBlocked: number;
  os: string;
}

export interface SecurityStats {
  threatsBlocked: number;
  activeConnections: number;
  devicesMonitored: number;
  bandwidthUsage: number;
  criticalAlerts: number;
  uptimeHours: number;
}

export interface TrafficData {
  hour: string;
  inbound: number;
  outbound: number;
  blocked: number;
}

export type ThreatType =
  | 'Malware'
  | 'DDoS'
  | 'Intrusion'
  | 'Phishing'
  | 'Ransomware'
  | 'SQL Injection'
  | 'XSS'
  | 'Brute Force'
  | 'Port Scan'
  | 'Zero-Day';

export type Severity = 'Critical' | 'High' | 'Medium' | 'Low';

export type ThreatStatus = 'Blocked' | 'Investigating' | 'Resolved' | 'Active';

export type DeviceType =
  | 'Firewall'
  | 'Router'
  | 'Server'
  | 'Workstation'
  | 'Switch'
  | 'Access Point';

export type DeviceStatus = 'Online' | 'Offline' | 'Warning' | 'Critical';
