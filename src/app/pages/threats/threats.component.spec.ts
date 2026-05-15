import { TestBed } from '@angular/core/testing';
import { MatTableDataSource } from '@angular/material/table';
import { of } from 'rxjs';
import { ThreatsComponent } from './threats.component';
import { SecurityService } from '../../services/security.service';
import { Threat } from '../../models/security.model';

/**
 * Testes unitários do ThreatsComponent.
 *
 * O foco é a lógica de filtragem e os contadores derivados da lista de ameaças.
 * A lógica de filtro é o coração deste componente: o filterPredicate do
 * MatTableDataSource precisa combinar busca textual, severidade, status e tipo
 * de forma independente.
 *
 * Usamos um helper `makeFilter()` para construir o JSON que o predicate espera,
 * espelhando o que o método applyFilter() faz internamente.
 */

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Cria um objeto Threat completo com overrides opcionais */
const makeThreat = (overrides: Partial<Threat> = {}): Threat => ({
  id: 'THR-0001',
  timestamp: new Date('2026-05-15T10:00:00'),
  type: 'Malware',
  severity: 'Critical',
  sourceIp: '203.0.113.5',
  destinationIp: '192.168.1.10',
  status: 'Blocked',
  description: 'Malicious software detected attempting to infect host',
  protocol: 'TCP',
  port: 443,
  ...overrides,
});

/** Constrói o JSON de filtro que applyFilter() passa para o dataSource */
const makeFilter = (opts: {
  search?: string;
  severity?: string;
  status?: string;
  type?: string;
} = {}): string =>
  JSON.stringify({
    search: opts.search ?? '',
    severity: opts.severity ?? '',
    status: opts.status ?? '',
    type: opts.type ?? '',
  });

// ─── Suite de testes ─────────────────────────────────────────────────────────

describe('ThreatsComponent', () => {
  let component: ThreatsComponent;

  const sampleThreats: Threat[] = [
    makeThreat({ id: 'THR-0001', type: 'Malware', severity: 'Critical', status: 'Blocked', sourceIp: '203.0.113.5' }),
    makeThreat({ id: 'THR-0002', type: 'DDoS', severity: 'High', status: 'Active', sourceIp: '10.10.10.10' }),
    makeThreat({ id: 'THR-0003', type: 'Phishing', severity: 'Medium', status: 'Investigating', sourceIp: '198.51.100.1' }),
    makeThreat({ id: 'THR-0004', type: 'Malware', severity: 'Low', status: 'Resolved', sourceIp: '172.16.0.5' }),
    makeThreat({ id: 'THR-0005', type: 'XSS', severity: 'Critical', status: 'Blocked', sourceIp: '203.0.113.99' }),
  ];

  const mockService = {
    threats$: of(sampleThreats),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [{ provide: SecurityService, useValue: mockService }],
    }).compileComponents();

    const fixture = TestBed.createComponent(ThreatsComponent);
    component = fixture.componentInstance;

    // ngAfterViewInit tenta atribuir MatSort e MatPaginator ao dataSource.
    // Como não estamos renderizando o template real, esses ViewChild seriam
    // undefined e causariam erros. Substituímos por um stub vazio.
    spyOn(component, 'ngAfterViewInit').and.stub();

    component.ngOnInit();
  });

  // ─── Criação ───────────────────────────────────────────────────────────────

  it('deve ser criado', () => {
    expect(component).toBeTruthy();
  });

  // ─── Contadores derivados ──────────────────────────────────────────────────

  describe('contadores derivados de threats$', () => {
    it('deve calcular o total de ameaças corretamente', () => {
      expect(component.totalThreats).toBe(sampleThreats.length);
    });

    it('deve contar apenas ameaças com severity Critical', () => {
      const expected = sampleThreats.filter(t => t.severity === 'Critical').length;
      expect(component.criticalCount).toBe(expected); // THR-0001 e THR-0005 → 2
    });

    it('deve contar apenas ameaças com status Blocked', () => {
      const expected = sampleThreats.filter(t => t.status === 'Blocked').length;
      expect(component.blockedCount).toBe(expected); // THR-0001 e THR-0005 → 2
    });
  });

  // ─── Filter predicate ──────────────────────────────────────────────────────

  describe('filter predicate (lógica de filtragem da tabela)', () => {
    /**
     * O filterPredicate é uma função pura atribuída ao MatTableDataSource.
     * Ela recebe (dado: Threat, filtroJSON: string) e retorna boolean.
     * Testamos ela diretamente para cobrir todos os cenários de combinação.
     */
    let filterFn: (data: Threat, filter: string) => boolean;

    beforeEach(() => {
      filterFn = component.dataSource.filterPredicate;
    });

    describe('busca textual (search)', () => {
      const threat = makeThreat({ id: 'THR-0001', type: 'Malware', sourceIp: '203.0.113.5', description: 'Malicious software' });

      it('deve corresponder pelo id', () => {
        expect(filterFn(threat, makeFilter({ search: 'THR-0001' }))).toBeTrue();
      });

      it('deve corresponder pelo id parcial (case-insensitive)', () => {
        expect(filterFn(threat, makeFilter({ search: 'thr-0001' }))).toBeTrue();
      });

      it('deve corresponder pelo tipo de ameaça', () => {
        expect(filterFn(threat, makeFilter({ search: 'malware' }))).toBeTrue();
      });

      it('deve corresponder pelo IP de origem', () => {
        expect(filterFn(threat, makeFilter({ search: '203.0.113.5' }))).toBeTrue();
      });

      it('deve corresponder por trecho da descrição', () => {
        expect(filterFn(threat, makeFilter({ search: 'Malicious' }))).toBeTrue();
      });

      it('não deve corresponder quando nenhum campo combina', () => {
        expect(filterFn(threat, makeFilter({ search: 'zzz-não-existe' }))).toBeFalse();
      });

      it('deve retornar true quando search está vazio (sem filtro)', () => {
        expect(filterFn(threat, makeFilter({ search: '' }))).toBeTrue();
      });
    });

    describe('filtro por severity', () => {
      const criticalThreat = makeThreat({ severity: 'Critical' });
      const lowThreat = makeThreat({ severity: 'Low' });

      it('deve corresponder quando severity bate exatamente', () => {
        expect(filterFn(criticalThreat, makeFilter({ severity: 'Critical' }))).toBeTrue();
      });

      it('não deve corresponder quando severity é diferente', () => {
        expect(filterFn(criticalThreat, makeFilter({ severity: 'Low' }))).toBeFalse();
      });

      it('deve retornar true quando severity está vazia (sem filtro)', () => {
        expect(filterFn(lowThreat, makeFilter({ severity: '' }))).toBeTrue();
      });
    });

    describe('filtro por status', () => {
      const blockedThreat = makeThreat({ status: 'Blocked' });
      const activeThreat = makeThreat({ status: 'Active' });

      it('deve corresponder quando status bate exatamente', () => {
        expect(filterFn(blockedThreat, makeFilter({ status: 'Blocked' }))).toBeTrue();
      });

      it('não deve corresponder quando status é diferente', () => {
        expect(filterFn(blockedThreat, makeFilter({ status: 'Active' }))).toBeFalse();
      });

      it('deve retornar true quando status está vazio (sem filtro)', () => {
        expect(filterFn(activeThreat, makeFilter({ status: '' }))).toBeTrue();
      });
    });

    describe('filtro por tipo', () => {
      const malwareThreat = makeThreat({ type: 'Malware' });
      const ddosThreat = makeThreat({ type: 'DDoS' });

      it('deve corresponder quando type bate exatamente', () => {
        expect(filterFn(malwareThreat, makeFilter({ type: 'Malware' }))).toBeTrue();
      });

      it('não deve corresponder quando type é diferente', () => {
        expect(filterFn(malwareThreat, makeFilter({ type: 'DDoS' }))).toBeFalse();
      });

      it('deve retornar true quando type está vazio (sem filtro)', () => {
        expect(filterFn(ddosThreat, makeFilter({ type: '' }))).toBeTrue();
      });
    });

    describe('filtros combinados', () => {
      it('deve exigir que TODOS os filtros ativos correspondam (AND lógico)', () => {
        const threat = makeThreat({ type: 'Malware', severity: 'Critical', status: 'Blocked' });

        // Todos batem → true
        expect(filterFn(threat, makeFilter({ type: 'Malware', severity: 'Critical', status: 'Blocked' }))).toBeTrue();

        // Severity errada → false
        expect(filterFn(threat, makeFilter({ type: 'Malware', severity: 'Low', status: 'Blocked' }))).toBeFalse();

        // Status errado → false
        expect(filterFn(threat, makeFilter({ type: 'Malware', severity: 'Critical', status: 'Active' }))).toBeFalse();
      });

      it('sem nenhum filtro ativo deve sempre retornar true', () => {
        const threat = makeThreat();
        expect(filterFn(threat, makeFilter())).toBeTrue();
      });
    });
  });

  // ─── clearFilters() ───────────────────────────────────────────────────────

  describe('clearFilters()', () => {
    it('deve resetar todos os campos de filtro para string vazia', () => {
      component.searchText = 'malware';
      component.selectedSeverity = 'Critical';
      component.selectedStatus = 'Blocked';
      component.selectedType = 'DDoS';

      component.clearFilters();

      expect(component.searchText).toBe('');
      expect(component.selectedSeverity).toBe('');
      expect(component.selectedStatus).toBe('');
      expect(component.selectedType).toBe('');
    });
  });

  // ─── getSeverityClass() / getStatusClass() ────────────────────────────────

  describe('helpers de classe CSS', () => {
    it('getSeverityClass() deve retornar o valor em lowercase', () => {
      expect(component.getSeverityClass('Critical')).toBe('critical');
      expect(component.getSeverityClass('High')).toBe('high');
      expect(component.getSeverityClass('Medium')).toBe('medium');
      expect(component.getSeverityClass('Low')).toBe('low');
    });

    it('getStatusClass() deve retornar o valor em lowercase', () => {
      expect(component.getStatusClass('Blocked')).toBe('blocked');
      expect(component.getStatusClass('Active')).toBe('active');
      expect(component.getStatusClass('Resolved')).toBe('resolved');
      expect(component.getStatusClass('Investigating')).toBe('investigating');
    });
  });

  // ─── Listas de opções ─────────────────────────────────────────────────────

  describe('listas de opções para os filtros', () => {
    it('severities deve conter as 4 opções esperadas', () => {
      expect(component.severities).toEqual(['Critical', 'High', 'Medium', 'Low']);
    });

    it('statuses deve conter as 4 opções esperadas', () => {
      expect(component.statuses).toEqual(['Blocked', 'Investigating', 'Resolved', 'Active']);
    });

    it('types deve conter todos os 10 tipos de ameaça', () => {
      expect(component.types.length).toBe(10);
    });
  });

  // ─── ngOnDestroy ──────────────────────────────────────────────────────────

  describe('ngOnDestroy()', () => {
    it('deve emitir no destroy$ para cancelar subscriptions', () => {
      const spy = spyOn(component['destroy$'], 'next');
      component.ngOnDestroy();
      expect(spy).toHaveBeenCalled();
    });
  });
});
