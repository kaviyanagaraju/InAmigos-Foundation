import { getUIIcon } from './icons.js';

export class Sidebar {
    /**
     * @param {HTMLElement} container 
     * @param {function} onViewChange 
     */
    constructor(container, onViewChange) {
        this.container = container;
        this.onViewChange = onViewChange;
        
        this.menuItems = [
            { id: 'dashboard', label: 'Dashboard', icon: 'dashboard' },
            { id: 'inventory', label: 'Subscriptions', icon: 'inventory' },
            { id: 'household', label: 'Household Map', icon: 'household' },
            { id: 'audit', label: 'Cost-Per-Use Audit', icon: 'audit' },
            { id: 'sentinel', label: 'Sentinel Alerts', icon: 'sentinel' },
            { id: 'registry', label: 'Direct Cancel links', icon: 'registry' }
        ];
    }

    render(activeView) {
        let menuHtml = this.menuItems.map(item => `
            <li>
                <a class="menu-item ${item.id === activeView ? 'active' : ''}" data-view="${item.id}">
                    ${getUIIcon(item.icon)}
                    <span>${item.label}</span>
                </a>
            </li>
        `).join('');

        this.container.innerHTML = `
            <div class="brand-section">
                <div class="brand-logo-glow">S</div>
                <div class="brand-name">Sub-Subtract</div>
            </div>
            
            <nav style="flex: 1;">
                <ul class="sidebar-menu">
                    ${menuHtml}
                </ul>
            </nav>
            
            <div class="sidebar-footer">
                <p>Sub-Subtract Sentinel v1.0.0</p>
                <p style="margin-top: 0.25rem;">Active Insurance Policy</p>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        this.container.querySelectorAll('.menu-item').forEach(el => {
            el.addEventListener('click', (e) => {
                e.preventDefault();
                const view = el.getAttribute('data-view');
                if (view) {
                    this.onViewChange(view);
                }
            });
        });
    }
}
