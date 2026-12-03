import { MainLayoutComponent } from './main-layout.component';
import { LayoutService } from '../../core/services/layout.service';

describe('MainLayoutComponent skip link', () => {
  it('moves focus to #contenu instead of letting the router navigate', () => {
    const main = document.createElement('main');
    main.id = 'contenu';
    main.tabIndex = -1;
    document.body.appendChild(main);
    const event = new Event('click', { cancelable: true });
    new MainLayoutComponent({} as LayoutService).skipToContent(event);
    expect(event.defaultPrevented).toBeTrue();
    expect(document.activeElement).toBe(main);
    main.remove();
  });
});
