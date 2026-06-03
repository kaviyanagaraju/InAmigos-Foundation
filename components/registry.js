import { SUBSCRIPTION_PRESETS } from '../utils/db.js';
import { getUIIcon, getPresetIcon } from './icons.js';

export class CancellationRegistry {
    /**
     * @param {HTMLElement} container 
     * @param {object} callbacks 
     * @param {function} callbacks.onAddLink 
     */
    constructor(container, callbacks) {
        this.container = container;
        this.callbacks = callbacks;
        this.searchQuery = '';
    }

    render(items) {
        // Collect registry: merge default presets cancellation links and any item-specific cancellation links in the tracking list!
        const registryMap = {};
        
        // Load default presets cancellation database
        SUBSCRIPTION_PRESETS.forEach(p => {
            registryMap[p.name.toLowerCase()] = {
                name: p.name,
                url: p.cancelUrl,
                icon: p.icon
            };
        });

        // Add any custom ones the user logged
        items.forEach(item => {
            const key = item.name.toLowerCase();
            if (!registryMap[key]) {
                registryMap[key] = {
                    name: item.name,
                    url: item.cancelUrl,
                    icon: item.icon
                };
            }
        });

        // Filter by search query
        const registryList = Object.values(registryMap).filter(entry => 
            entry.name.toLowerCase().includes(this.searchQuery.toLowerCase())
        );

        // Registry cards HTML
        const registryHtml = registryList.map(entry => `
            <div class="registry-item">
                <div class="registry-item-info">
                    <div style="width: 32px; height: 32px;">${getPresetIcon(entry.icon)}</div>
                    <div>
                        <div class="registry-item-name">${entry.name}</div>
                        <div class="registry-item-url" title="${entry.url}">${entry.url}</div>
                    </div>
                </div>
                <a href="${entry.url}" target="_blank" class="btn btn-secondary btn-sm" style="display:flex; align-items:center; gap:0.25rem; font-size:0.75rem; padding:0.4rem 0.8rem;">
                    ${getUIIcon('externalLink')} Visit Cancel Page
                </a>
            </div>
        `).join('');

        this.container.innerHTML = `
            <h2 class="section-title">Direct Cancellation Registry</h2>
            <p class="section-desc">A pre-loaded crowdsourced registry of precise URLs leading directly to cancellation forms, bypassing dark pattern settings mazes.</p>

            <div class="glass-card" style="margin-bottom: 2rem;">
                <div style="display: flex; gap: 1rem; flex-wrap: wrap;">
                    <div style="flex: 1; min-width: 250px;">
                        <span class="form-label">Search Registry Database</span>
                        <div style="position: relative;">
                            <input class="form-input" type="text" id="registry-search" value="${this.searchQuery}" placeholder="Search company... e.g. Netflix, Adobe">
                        </div>
                    </div>
                    
                    <form id="add-registry-form" style="display: flex; align-items: flex-end; gap: 0.5rem; flex: 1.5; min-width: 350px;">
                        <div style="flex: 1;">
                            <span class="form-label">Add Custom Link Name</span>
                            <input class="form-input" type="text" id="custom-link-name" required placeholder="e.g. Figma">
                        </div>
                        <div style="flex: 2;">
                            <span class="form-label">Direct Cancel URL</span>
                            <input class="form-input" type="url" id="custom-link-url" required placeholder="https://figma.com/settings/cancel">
                        </div>
                        <button type="submit" class="btn btn-primary" style="height: 42px;">Save Link</button>
                    </form>
                </div>
            </div>

            <div class="glass-card">
                <h3 style="font-size:1.2rem; margin-bottom:1rem; color:#fff;">Cancellation Directory (${registryList.length} sites mapped)</h3>
                <div class="registry-list">
                    ${registryHtml || '<div class="text-center" style="padding:2rem; color:var(--text-muted);">No cancellation links match your search.</div>'}
                </div>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        // Search query keyup
        const searchInput = this.container.querySelector('#registry-search');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.searchQuery = e.target.value;
                // Rerender database view in-place quickly
                const listContainer = this.container.querySelector('.registry-list');
                if (listContainer) {
                    this.renderListInPlace(listContainer);
                }
            });
        }

        // Add custom link submit
        const addForm = this.container.querySelector('#add-registry-form');
        if (addForm) {
            addForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const nameInput = this.container.querySelector('#custom-link-name');
                const urlInput = this.container.querySelector('#custom-link-url');
                
                if (nameInput && urlInput && nameInput.value.trim() && urlInput.value.trim()) {
                    this.callbacks.onAddLink(nameInput.value.trim(), urlInput.value.trim());
                    
                    // Clear inputs
                    nameInput.value = '';
                    urlInput.value = '';
                    
                    // Show confirmation Toast
                    alert('Custom cancellation link successfully added to the Sub-Subtract Sentinel Registry!');
                }
            });
        }
    }

    renderListInPlace(listContainer) {
        const registryMap = {};
        SUBSCRIPTION_PRESETS.forEach(p => {
            registryMap[p.name.toLowerCase()] = {
                name: p.name,
                url: p.cancelUrl,
                icon: p.icon
            };
        });

        // Add dummy mock custom link database values if needed
        const registryList = Object.values(registryMap).filter(entry => 
            entry.name.toLowerCase().includes(this.searchQuery.toLowerCase())
        );

        listContainer.innerHTML = registryList.map(entry => `
            <div class="registry-item">
                <div class="registry-item-info">
                    <div style="width: 32px; height: 32px;">${getPresetIcon(entry.icon)}</div>
                    <div>
                        <div class="registry-item-name">${entry.name}</div>
                        <div class="registry-item-url" title="${entry.url}">${entry.url}</div>
                    </div>
                </div>
                <a href="${entry.url}" target="_blank" class="btn btn-secondary btn-sm" style="display:flex; align-items:center; gap:0.25rem; font-size:0.75rem; padding:0.4rem 0.8rem;">
                    ${getUIIcon('externalLink')} Visit Cancel Page
                </a>
            </div>
        `).join('') || '<div class="text-center" style="padding:2rem; color:var(--text-muted);">No cancellation links match your search.</div>';
    }
}
