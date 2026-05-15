import { TestBed } from '@angular/core/testing';
import { RouterModule } from '@angular/router';
import { SidebarComponent } from './sidebar.component';

/**
 * Testes unitários do SidebarComponent.
 *
 * O Sidebar é um componente puramente declarativo: não injeta serviços,
 * não tem lógica assíncrona. Testamos os dados que ele expõe para o template
 * e a validade das rotas configuradas.
 */
describe('SidebarComponent', () => {
  let component: SidebarComponent;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      // RouterModule.forRoot([]) fornece o Router necessário para RouterLink
      // sem configurar rotas reais — mantendo o teste isolado.
      imports: [RouterModule.forRoot([])],
    }).compileComponents();

    const fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
  });

  // ─── Criação ───────────────────────────────────────────────────────────────

  it('deve ser criado', () => {
    expect(component).toBeTruthy();
  });

  // ─── navItems ──────────────────────────────────────────────────────────────

  describe('navItems', () => {
    it('deve conter exatamente 3 itens de navegação', () => {
      expect(component.navItems.length).toBe(3);
    });

    it('deve conter a rota do Dashboard', () => {
      const item = component.navItems.find(n => n.route === '/dashboard');
      expect(item).toBeDefined();
      expect(item!.label).toBe('Dashboard');
      expect(item!.icon).toBe('dashboard');
    });

    it('deve conter a rota de Threats', () => {
      const item = component.navItems.find(n => n.route === '/threats');
      expect(item).toBeDefined();
      expect(item!.label).toBe('Threats');
      expect(item!.icon).toBe('security');
    });

    it('deve conter a rota de Devices', () => {
      const item = component.navItems.find(n => n.route === '/devices');
      expect(item).toBeDefined();
      expect(item!.label).toBe('Devices');
      expect(item!.icon).toBe('devices');
    });

    it('todos os itens devem ter label, icon e route definidos', () => {
      component.navItems.forEach(item => {
        expect(item.label).toBeTruthy();
        expect(item.icon).toBeTruthy();
        expect(item.route).toBeTruthy();
      });
    });

    it('todas as rotas devem começar com /', () => {
      component.navItems.forEach(item => {
        expect(item.route.startsWith('/')).toBeTrue();
      });
    });
  });

  // ─── currentYear ──────────────────────────────────────────────────────────

  describe('currentYear', () => {
    it('deve ser o ano atual', () => {
      const expectedYear = new Date().getFullYear();
      expect(component.currentYear).toBe(expectedYear);
    });

    it('deve ser um número de 4 dígitos', () => {
      expect(component.currentYear).toBeGreaterThanOrEqual(2024);
      expect(component.currentYear).toBeLessThanOrEqual(2100);
    });
  });
});
