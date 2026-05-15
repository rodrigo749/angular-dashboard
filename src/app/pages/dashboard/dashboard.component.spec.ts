import { TestBed, fakeAsync, discardPeriodicTasks } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { DashboardComponent } from './dashboard.component';
import { SecurityService } from '../../services/security.service';
import { SecurityStats, Threat, TrafficData } from '../../models/security.model';

/**
 * Testes unitários do DashboardComponent.
 *
 * A estratégia aqui é mockar completamente o SecurityService com um
 * jasmine.createSpyObj, para que os testes sejam rápidos e isolados:
 * não dependem de timers, HTTP ou qualquer efeito colateral do serviço real.
 *
 * Testamos:
 *  - Inicialização correta do estado do componente via ngOnInit
 *  - Métodos de cálculo: getSeverityClass, getStatusClass, getBarHeight, maxTrafficBar, maxThreatCount
 *  - Cleanup do ciclo de vida (ngOnDestroy)
 */

// ─── Fixtures de dados ───────────────────────────────────────────────────────

const mockStats: SecurityStats = {
  threatsBlocked: 14823,
  activeConnections: 1247,
  devicesMonitored: 8,
  bandwidthUsage: 67,
  criticalAlerts: 3,
  uptimeHours: 8760,
};

const mockThreats: Threat[] = Array.from({ length: 10 }, (_, i) => ({
  id: `THR-${String(1000 + i).padStart(4, '0')}`,
  timestamp: new Date(),
  type: 'Malware' as const,
  severity: 'High' as const,
  sourceIp: `192.168.1.${i + 1}`,
  destinationIp: '10.0.0.1',
  status: 'Blocked' as const,
  description: 'Malicious software detected',
  protocol: 'TCP',
  port: 443,
}));

// 24 horas de tráfego com valores fixos e previsíveis
const mockTrafficData: TrafficData[] = Array.from({ length: 24 }, (_, i) => ({
  hour: `${String(i).padStart(2, '0')}:00`,
  inbound: 300 + i * 20,   // cresce de 300 a 760
  outbound: 150 + i * 10,  // cresce de 150 a 380
  blocked: 20 + i,
}));

// ─── Suite de testes ─────────────────────────────────────────────────────────

describe('DashboardComponent', () => {
  let component: DashboardComponent;
  let mockService: jasmine.SpyObj<SecurityService>;

  beforeEach(async () => {
    // Cria um spy que substitui o SecurityService real.
    // O terceiro argumento define propriedades (observables) que retornam
    // dados fixos, simulando a emissão do BehaviorSubject original.
    mockService = jasmine.createSpyObj(
      'SecurityService',
      ['getTrafficData', 'getThreatsByType'],
      {
        stats$: of(mockStats),
        threats$: of(mockThreats),
        devices$: of([]),
      }
    );
    mockService.getTrafficData.and.returnValue(mockTrafficData);
    mockService.getThreatsByType.and.returnValue([
      { type: 'Malware', count: 8 },
      { type: 'DDoS', count: 5 },
      { type: 'Intrusion', count: 3 },
    ]);

    await TestBed.configureTestingModule({
      providers: [
        { provide: SecurityService, useValue: mockService },
        // DashboardComponent importa RouterModule, que exige um provider de roteamento.
        // provideRouter([]) fornece isso sem definir rotas reais.
        provideRouter([]),
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardComponent);
    component = fixture.componentInstance;

    // Chamamos ngOnInit manualmente em vez de fixture.detectChanges()
    // para evitar a renderização do template (que exigiria configuração
    // extra dos módulos do Angular Material).
    component.ngOnInit();
  });

  // ─── Criação ───────────────────────────────────────────────────────────────

  it('deve ser criado', fakeAsync(() => {
    expect(component).toBeTruthy();
    discardPeriodicTasks();
  }));

  // ─── Inicialização via ngOnInit ────────────────────────────────────────────

  describe('ngOnInit()', () => {
    it('deve carregar as stats do serviço', fakeAsync(() => {
      expect(component.stats).toEqual(mockStats);
      discardPeriodicTasks();
    }));

    it('deve carregar no máximo 6 ameaças recentes', fakeAsync(() => {
      // mockThreats tem 10 itens; o componente faz slice(0,6)
      expect(component.recentThreats.length).toBe(6);
      discardPeriodicTasks();
    }));

    it('deve carregar os dados de tráfego via getTrafficData()', fakeAsync(() => {
      expect(component.trafficData).toEqual(mockTrafficData);
      expect(mockService.getTrafficData).toHaveBeenCalledTimes(1);
      discardPeriodicTasks();
    }));

    it('deve carregar no máximo 5 tipos de ameaça via getThreatsByType()', fakeAsync(() => {
      expect(component.threatsByType.length).toBeLessThanOrEqual(5);
      expect(mockService.getThreatsByType).toHaveBeenCalledTimes(1);
      discardPeriodicTasks();
    }));

    it('currentTime deve ser uma instância de Date', fakeAsync(() => {
      expect(component.currentTime).toBeInstanceOf(Date);
      discardPeriodicTasks();
    }));
  });

  // ─── getSeverityClass() ────────────────────────────────────────────────────

  describe('getSeverityClass()', () => {
    it('deve retornar a severidade em lowercase', () => {
      expect(component.getSeverityClass('Critical')).toBe('critical');
      expect(component.getSeverityClass('High')).toBe('high');
      expect(component.getSeverityClass('Medium')).toBe('medium');
      expect(component.getSeverityClass('Low')).toBe('low');
    });
  });

  // ─── getStatusClass() ─────────────────────────────────────────────────────

  describe('getStatusClass()', () => {
    it('deve retornar o status em lowercase', () => {
      expect(component.getStatusClass('Blocked')).toBe('blocked');
      expect(component.getStatusClass('Active')).toBe('active');
      expect(component.getStatusClass('Resolved')).toBe('resolved');
      expect(component.getStatusClass('Investigating')).toBe('investigating');
    });
  });

  // ─── maxTrafficBar ────────────────────────────────────────────────────────

  describe('maxTrafficBar', () => {
    it('deve ser maior que zero quando há dados de tráfego', fakeAsync(() => {
      expect(component.maxTrafficBar).toBeGreaterThan(0);
      discardPeriodicTasks();
    }));

    it('deve retornar o maior valor de inbound+outbound entre todas as horas', fakeAsync(() => {
      // Com mockTrafficData: máximo ocorre no i=23: 760+380 = 1140
      const expected = Math.max(...mockTrafficData.map(d => d.inbound + d.outbound));
      expect(component.maxTrafficBar).toBe(expected);
      discardPeriodicTasks();
    }));
  });

  // ─── getBarHeight() ───────────────────────────────────────────────────────

  describe('getBarHeight()', () => {
    it('deve retornar 100 quando o valor é igual ao máximo', fakeAsync(() => {
      const max = component.maxTrafficBar;
      expect(component.getBarHeight(max)).toBe(100);
      discardPeriodicTasks();
    }));

    it('deve retornar 50 quando o valor é metade do máximo', fakeAsync(() => {
      const max = component.maxTrafficBar;
      expect(component.getBarHeight(max / 2)).toBe(50);
      discardPeriodicTasks();
    }));

    it('deve retornar 0 quando o valor é 0', fakeAsync(() => {
      expect(component.getBarHeight(0)).toBe(0);
      discardPeriodicTasks();
    }));

    it('deve retornar um valor entre 0 e 100 para qualquer entrada válida', fakeAsync(() => {
      const max = component.maxTrafficBar;
      const result = component.getBarHeight(max * 0.75);
      expect(result).toBeGreaterThanOrEqual(0);
      expect(result).toBeLessThanOrEqual(100);
      discardPeriodicTasks();
    }));
  });

  // ─── maxThreatCount ───────────────────────────────────────────────────────

  describe('maxThreatCount', () => {
    it('deve retornar o maior count entre os tipos de ameaça', fakeAsync(() => {
      // getThreatsByType mock retorna: Malware=8, DDoS=5, Intrusion=3
      expect(component.maxThreatCount).toBe(8);
      discardPeriodicTasks();
    }));

    it('deve ser pelo menos 1 (evita divisão por zero)', fakeAsync(() => {
      expect(component.maxThreatCount).toBeGreaterThanOrEqual(1);
      discardPeriodicTasks();
    }));
  });

  // ─── ngOnDestroy ──────────────────────────────────────────────────────────

  describe('ngOnDestroy()', () => {
    it('deve emitir no subject destroy$ para cancelar subscriptions', fakeAsync(() => {
      const spy = spyOn(component['destroy$'], 'next');
      component.ngOnDestroy();
      expect(spy).toHaveBeenCalled();
      discardPeriodicTasks();
    }));

    it('deve completar o subject destroy$', fakeAsync(() => {
      const spy = spyOn(component['destroy$'], 'complete');
      component.ngOnDestroy();
      expect(spy).toHaveBeenCalled();
      discardPeriodicTasks();
    }));
  });
});
