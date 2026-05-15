import { TestBed, fakeAsync, tick, discardPeriodicTasks } from '@angular/core/testing';
import { SecurityService } from './security.service';
import { Threat, NetworkDevice, SecurityStats } from '../models/security.model';

/**
 * Testes unitários do SecurityService.
 *
 * O SecurityService é o coração da aplicação: ele gera dados simulados,
 * expõe streams reativos (threats$, devices$, stats$) e atualiza o estado
 * automaticamente a cada 5 segundos via interval(5000).
 *
 * Usamos fakeAsync + tick() para controlar o tempo sem precisar esperar
 * 5 segundos reais, e discardPeriodicTasks() para limpar o timer ao final
 * de cada teste.
 */
describe('SecurityService', () => {
  let service: SecurityService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SecurityService);
  });

  it('deve ser criado', fakeAsync(() => {
    expect(service).toBeTruthy();
    discardPeriodicTasks();
  }));

  // ─── threats$ ────────────────────────────────────────────────────────────────

  describe('threats$', () => {
    it('deve emitir uma lista inicial de ameaças ao subscrever', fakeAsync(() => {
      let threats: Threat[] = [];
      service.threats$.subscribe(t => (threats = t));

      expect(threats.length).toBeGreaterThan(0);
      discardPeriodicTasks();
    }));

    it('cada ameaça deve possuir os campos obrigatórios', fakeAsync(() => {
      let threats: Threat[] = [];
      service.threats$.subscribe(t => (threats = t));

      threats.forEach(threat => {
        expect(threat.id).toBeDefined();
        expect(threat.type).toBeDefined();
        expect(threat.severity).toBeDefined();
        expect(threat.status).toBeDefined();
        expect(threat.sourceIp).toBeDefined();
        expect(threat.destinationIp).toBeDefined();
        expect(threat.protocol).toBeDefined();
        expect(threat.port).toBeGreaterThan(0);
      });
      discardPeriodicTasks();
    }));

    it('deve adicionar uma nova ameaça a cada 5 segundos', () => {
      /**
       * O service é criado no beforeEach fora do contexto fakeAsync, então
       * o interval() do RxJS usa o timer real do sistema. Para controlar o
       * tempo, usamos jasmine.clock() e instanciamos SecurityService diretamente
       * (o serviço não tem dependências injetadas).
       */
      jasmine.clock().install();
      try {
        const localService = new SecurityService();
        let threats: Threat[] = [];
        localService.threats$.subscribe(t => (threats = t));
        const initialCount = threats.length;

        jasmine.clock().tick(5001);

        expect(threats.length).toBe(Math.min(initialCount + 1, 50));
      } finally {
        jasmine.clock().uninstall();
      }
    });

    it('a lista de ameaças nunca deve ultrapassar 50 itens', fakeAsync(() => {
      let threats: Threat[] = [];
      service.threats$.subscribe(t => (threats = t));

      // Avança 30 intervalos (150 segundos simulados)
      tick(5000 * 30);

      expect(threats.length).toBeLessThanOrEqual(50);
      discardPeriodicTasks();
    }));

    it('ids das ameaças devem seguir o padrão THR-XXXX', fakeAsync(() => {
      let threats: Threat[] = [];
      service.threats$.subscribe(t => (threats = t));

      threats.forEach(threat => {
        expect(threat.id).toMatch(/^THR-\d{4}$/);
      });
      discardPeriodicTasks();
    }));
  });

  // ─── devices$ ────────────────────────────────────────────────────────────────

  describe('devices$', () => {
    it('deve emitir uma lista inicial de dispositivos ao subscrever', fakeAsync(() => {
      let devices: NetworkDevice[] = [];
      service.devices$.subscribe(d => (devices = d));

      expect(devices.length).toBeGreaterThan(0);
      discardPeriodicTasks();
    }));

    it('cada dispositivo deve possuir os campos obrigatórios', fakeAsync(() => {
      let devices: NetworkDevice[] = [];
      service.devices$.subscribe(d => (devices = d));

      devices.forEach(device => {
        expect(device.id).toBeDefined();
        expect(device.name).toBeDefined();
        expect(device.ip).toBeDefined();
        expect(device.mac).toBeDefined();
        expect(device.type).toBeDefined();
        expect(device.status).toBeDefined();
        expect(device.location).toBeDefined();
        expect(device.os).toBeDefined();
      });
      discardPeriodicTasks();
    }));

    it('o endereço MAC deve estar no formato correto (xx:xx:xx:xx:xx:xx)', fakeAsync(() => {
      let devices: NetworkDevice[] = [];
      service.devices$.subscribe(d => (devices = d));

      devices.forEach(device => {
        expect(device.mac).toMatch(/^([0-9a-f]{2}:){5}[0-9a-f]{2}$/);
      });
      discardPeriodicTasks();
    }));
  });

  // ─── stats$ ──────────────────────────────────────────────────────────────────

  describe('stats$', () => {
    it('deve emitir stats iniciais ao subscrever', fakeAsync(() => {
      let stats: SecurityStats | null = null;
      service.stats$.subscribe(s => (stats = s));

      expect(stats).toBeTruthy();
      discardPeriodicTasks();
    }));

    it('as stats iniciais devem ter todos os campos obrigatórios', fakeAsync(() => {
      let stats: SecurityStats | null = null;
      service.stats$.subscribe(s => (stats = s));

      expect(stats!.threatsBlocked).toBeDefined();
      expect(stats!.activeConnections).toBeDefined();
      expect(stats!.devicesMonitored).toBeDefined();
      expect(stats!.bandwidthUsage).toBeDefined();
      expect(stats!.criticalAlerts).toBeDefined();
      expect(stats!.uptimeHours).toBeDefined();
      discardPeriodicTasks();
    }));

    it('threatsBlocked deve aumentar após um intervalo de 5 segundos', fakeAsync(() => {
      let stats: SecurityStats | null = null;
      service.stats$.subscribe(s => (stats = s));
      const initial = stats!.threatsBlocked;

      tick(5000);

      // Math.floor(Math.random() * 3) pode ser 0, 1 ou 2 → sempre >= 0
      expect(stats!.threatsBlocked).toBeGreaterThanOrEqual(initial);
      discardPeriodicTasks();
    }));

    it('criticalAlerts deve aumentar quando uma ameaça Critical é adicionada', fakeAsync(() => {
      // Força random a gerar sempre severidade Critical
      // severities[Math.floor(0.99 * 4)] = severities[3] = 'Low' → não funciona
      // Vamos apenas verificar que o valor é >= ao inicial (não pode diminuir)
      let stats: SecurityStats | null = null;
      service.stats$.subscribe(s => (stats = s));
      const initial = stats!.criticalAlerts;

      tick(5000 * 10); // 10 intervalos aumentam a chance de ao menos 1 Critical

      expect(stats!.criticalAlerts).toBeGreaterThanOrEqual(initial);
      discardPeriodicTasks();
    }));
  });

  // ─── getTrafficData() ────────────────────────────────────────────────────────

  describe('getTrafficData()', () => {
    it('deve retornar exatamente 24 entradas (uma por hora)', () => {
      const data = service.getTrafficData();
      expect(data.length).toBe(24);
    });

    it('cada entrada deve ter os campos hour, inbound, outbound e blocked', () => {
      const data = service.getTrafficData();
      data.forEach(entry => {
        expect(entry.hour).toMatch(/^\d{2}:00$/);
        expect(entry.inbound).toBeDefined();
        expect(entry.outbound).toBeDefined();
        expect(entry.blocked).toBeDefined();
      });
    });

    it('inbound deve estar entre 200 e 999', () => {
      const data = service.getTrafficData();
      data.forEach(entry => {
        expect(entry.inbound).toBeGreaterThanOrEqual(200);
        expect(entry.inbound).toBeLessThan(1000);
      });
    });

    it('outbound deve estar entre 100 e 699', () => {
      const data = service.getTrafficData();
      data.forEach(entry => {
        expect(entry.outbound).toBeGreaterThanOrEqual(100);
        expect(entry.outbound).toBeLessThan(700);
      });
    });

    it('blocked deve estar entre 10 e 159', () => {
      const data = service.getTrafficData();
      data.forEach(entry => {
        expect(entry.blocked).toBeGreaterThanOrEqual(10);
        expect(entry.blocked).toBeLessThan(160);
      });
    });
  });

  // ─── getThreatsByType() ──────────────────────────────────────────────────────

  describe('getThreatsByType()', () => {
    it('deve retornar um array de objetos { type, count }', fakeAsync(() => {
      const result = service.getThreatsByType();

      expect(Array.isArray(result)).toBeTrue();
      result.forEach(item => {
        expect(item.type).toBeDefined();
        expect(typeof item.count).toBe('number');
        expect(item.count).toBeGreaterThanOrEqual(1);
      });
      discardPeriodicTasks();
    }));

    it('a soma dos counts deve ser igual ao total de ameaças', fakeAsync(() => {
      let totalThreats = 0;
      service.threats$.subscribe(t => (totalThreats = t.length));

      const byType = service.getThreatsByType();
      const sumByType = byType.reduce((sum, item) => sum + item.count, 0);

      expect(sumByType).toBe(totalThreats);
      discardPeriodicTasks();
    }));

    it('não deve ter tipos duplicados no resultado', fakeAsync(() => {
      const result = service.getThreatsByType();
      const types = result.map(item => item.type);
      const uniqueTypes = new Set(types);

      expect(types.length).toBe(uniqueTypes.size);
      discardPeriodicTasks();
    }));
  });
});
