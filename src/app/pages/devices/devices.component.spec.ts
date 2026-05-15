import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { DevicesComponent } from './devices.component';
import { SecurityService } from '../../services/security.service';
import { NetworkDevice } from '../../models/security.model';

/**
 * Testes unitários do DevicesComponent.
 *
 * O componente mantém duas listas: allDevices (fonte original) e
 * filteredDevices (resultado da filtragem atual). O método applyFilter()
 * é chamado sempre que o usuário altera qualquer critério de busca.
 *
 * Testamos:
 *  - Carregamento inicial dos dispositivos
 *  - Filtragem por nome, IP e localização (search textual)
 *  - Filtragem por status e tipo
 *  - Comportamento combinado de filtros
 *  - Limpeza de filtros via clearFilters()
 */

// ─── Fixtures de dados ───────────────────────────────────────────────────────

const makeDevice = (overrides: Partial<NetworkDevice> = {}): NetworkDevice => ({
  id: 'DEV-001',
  name: 'WG-Firebox-M290',
  ip: '192.168.1.10',
  mac: 'aa:bb:cc:dd:ee:ff',
  type: 'Firewall',
  status: 'Online',
  location: 'HQ - Datacenter',
  lastSeen: new Date(),
  threatsBlocked: 120,
  os: 'Fireware 12.10',
  ...overrides,
});

const sampleDevices: NetworkDevice[] = [
  makeDevice({ id: 'DEV-001', name: 'WG-Firebox-M290', type: 'Firewall', status: 'Online', location: 'HQ - Datacenter', ip: '192.168.1.10' }),
  makeDevice({ id: 'DEV-002', name: 'Core-Router-01', type: 'Router', status: 'Online', location: 'HQ - Datacenter', ip: '192.168.1.11' }),
  makeDevice({ id: 'DEV-003', name: 'Web-Server-01', type: 'Server', status: 'Warning', location: 'DMZ Zone', ip: '192.168.2.10' }),
  makeDevice({ id: 'DEV-004', name: 'DB-Server-01', type: 'Server', status: 'Online', location: 'Internal LAN', ip: '192.168.3.10' }),
  makeDevice({ id: 'DEV-005', name: 'WG-AP-200', type: 'Access Point', status: 'Offline', location: 'Floor 2', ip: '192.168.4.10' }),
  makeDevice({ id: 'DEV-006', name: 'WS-Admin-01', type: 'Workstation', status: 'Online', location: 'IT Department', ip: '192.168.1.50' }),
];

// ─── Suite de testes ─────────────────────────────────────────────────────────

describe('DevicesComponent', () => {
  let component: DevicesComponent;

  const mockService = {
    devices$: of(sampleDevices),
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      providers: [{ provide: SecurityService, useValue: mockService }],
    }).compileComponents();

    const fixture = TestBed.createComponent(DevicesComponent);
    component = fixture.componentInstance;
    component.ngOnInit();
  });

  // ─── Criação ───────────────────────────────────────────────────────────────

  it('deve ser criado', () => {
    expect(component).toBeTruthy();
  });

  // ─── Carregamento inicial ──────────────────────────────────────────────────

  describe('carregamento inicial via ngOnInit()', () => {
    it('deve popular allDevices com os dados do serviço', () => {
      expect(component.allDevices.length).toBe(sampleDevices.length);
    });

    it('deve popular filteredDevices com todos os dispositivos quando não há filtros', () => {
      expect(component.filteredDevices.length).toBe(sampleDevices.length);
    });

    it('filteredDevices e allDevices devem ter o mesmo conteúdo inicialmente', () => {
      expect(component.filteredDevices).toEqual(component.allDevices);
    });
  });

  // ─── applyFilter() — busca textual ────────────────────────────────────────

  describe('applyFilter() — busca textual (searchText)', () => {
    it('deve filtrar por nome do dispositivo (case-insensitive)', () => {
      // O nome real do dispositivo é 'WG-Firebox-M290' → 'firebox' bate (case-insensitive)
      component.searchText = 'firebox';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].name).toBe('WG-Firebox-M290');
    });

    it('deve filtrar por IP exato', () => {
      component.searchText = '192.168.2.10';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].id).toBe('DEV-003');
    });

    it('deve filtrar por IP parcial', () => {
      component.searchText = '192.168.1';
      component.applyFilter();

      // DEV-001 (192.168.1.10), DEV-002 (192.168.1.11), DEV-006 (192.168.1.50)
      expect(component.filteredDevices.length).toBe(3);
    });

    it('deve filtrar por localização (case-insensitive)', () => {
      component.searchText = 'dmz';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].location).toBe('DMZ Zone');
    });

    it('deve retornar lista vazia quando nenhum dispositivo combina', () => {
      component.searchText = 'xyz-inexistente';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(0);
    });

    it('deve retornar todos quando searchText está vazio', () => {
      component.searchText = '';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(sampleDevices.length);
    });
  });

  // ─── applyFilter() — filtro por status ────────────────────────────────────

  describe('applyFilter() — filtro por status', () => {
    it('deve retornar apenas dispositivos Online', () => {
      component.selectedStatus = 'Online';
      component.applyFilter();

      expect(component.filteredDevices.every(d => d.status === 'Online')).toBeTrue();
      expect(component.filteredDevices.length).toBe(4); // DEV-001, 002, 004, 006
    });

    it('deve retornar apenas dispositivos Offline', () => {
      component.selectedStatus = 'Offline';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].id).toBe('DEV-005');
    });

    it('deve retornar apenas dispositivos Warning', () => {
      component.selectedStatus = 'Warning';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].id).toBe('DEV-003');
    });

    it('deve retornar todos quando selectedStatus está vazio', () => {
      component.selectedStatus = '';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(sampleDevices.length);
    });
  });

  // ─── applyFilter() — filtro por tipo ──────────────────────────────────────

  describe('applyFilter() — filtro por tipo', () => {
    it('deve retornar apenas dispositivos do tipo Server', () => {
      component.selectedType = 'Server';
      component.applyFilter();

      expect(component.filteredDevices.every(d => d.type === 'Server')).toBeTrue();
      expect(component.filteredDevices.length).toBe(2); // DEV-003, DEV-004
    });

    it('deve retornar apenas o Firewall', () => {
      component.selectedType = 'Firewall';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].name).toBe('WG-Firebox-M290');
    });

    it('deve retornar lista vazia para um tipo sem dispositivos nos dados', () => {
      component.selectedType = 'Switch';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(0);
    });

    it('deve retornar todos quando selectedType está vazio', () => {
      component.selectedType = '';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(sampleDevices.length);
    });
  });

  // ─── applyFilter() — filtros combinados ───────────────────────────────────

  describe('applyFilter() — filtros combinados (AND lógico)', () => {
    it('deve aplicar search + status simultaneamente', () => {
      component.searchText = 'HQ';
      component.selectedStatus = 'Online';
      component.applyFilter();

      // HQ: DEV-001, DEV-002 (Online), DEV-006 (Online)
      expect(component.filteredDevices.every(d =>
        d.location.toLowerCase().includes('hq') && d.status === 'Online'
      )).toBeTrue();
    });

    it('deve aplicar status + tipo simultaneamente', () => {
      component.selectedStatus = 'Online';
      component.selectedType = 'Server';
      component.applyFilter();

      // Server + Online: apenas DEV-004
      expect(component.filteredDevices.length).toBe(1);
      expect(component.filteredDevices[0].id).toBe('DEV-004');
    });

    it('deve retornar lista vazia quando filtros combinados não batem', () => {
      component.selectedStatus = 'Offline';
      component.selectedType = 'Firewall';
      component.applyFilter();

      expect(component.filteredDevices.length).toBe(0);
    });
  });

  // ─── clearFilters() ───────────────────────────────────────────────────────

  describe('clearFilters()', () => {
    it('deve resetar todos os campos de filtro', () => {
      component.searchText = 'server';
      component.selectedStatus = 'Offline';
      component.selectedType = 'Router';

      component.clearFilters();

      expect(component.searchText).toBe('');
      expect(component.selectedStatus).toBe('');
      expect(component.selectedType).toBe('');
    });

    it('deve restaurar a lista completa após limpar filtros', () => {
      component.selectedStatus = 'Offline';
      component.applyFilter();
      expect(component.filteredDevices.length).toBe(1);

      component.clearFilters();
      expect(component.filteredDevices.length).toBe(sampleDevices.length);
    });
  });

  // ─── Listas de opções ─────────────────────────────────────────────────────

  describe('listas de opções para os filtros', () => {
    it('statuses deve conter as 4 opções esperadas', () => {
      expect(component.statuses).toEqual(['Online', 'Offline', 'Warning', 'Critical']);
    });

    it('types deve conter os 6 tipos de dispositivo', () => {
      expect(component.types).toEqual(['Firewall', 'Router', 'Server', 'Workstation', 'Switch', 'Access Point']);
    });
  });

  // ─── ngOnDestroy ──────────────────────────────────────────────────────────

  describe('ngOnDestroy()', () => {
    it('deve emitir no destroy$ para cancelar subscriptions', () => {
      const spy = spyOn(component['destroy$'], 'next');
      component.ngOnDestroy();
      expect(spy).toHaveBeenCalled();
    });

    it('deve completar o destroy$', () => {
      const spy = spyOn(component['destroy$'], 'complete');
      component.ngOnDestroy();
      expect(spy).toHaveBeenCalled();
    });
  });
});
