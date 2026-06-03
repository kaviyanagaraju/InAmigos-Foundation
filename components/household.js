import { getUIIcon, getPresetIcon } from './icons.js';

export class HouseholdMap {
    /**
     * @param {HTMLElement} container 
     * @param {object} callbacks 
     * @param {function} callbacks.onAddMember 
     * @param {function} callbacks.onResolveDuplicate 
     */
    constructor(container, callbacks) {
        this.container = container;
        this.callbacks = callbacks;
    }

    findDuplicates(items) {
        // Group items by name (lowercased, clean)
        const groups = {};
        items.forEach(item => {
            if (item.type !== 'subscription') return; // only check active monthly subs
            
            // Normalize name: e.g. "Spotify Premium" -> "spotify"
            let key = item.name.toLowerCase();
            if (key.includes('spotify')) key = 'spotify';
            if (key.includes('netflix')) key = 'netflix';
            if (key.includes('prime')) key = 'amazon-prime';
            if (key.includes('disney')) key = 'disney-plus';
            if (key.includes('youtube')) key = 'youtube-premium';

            if (!groups[key]) {
                groups[key] = [];
            }
            groups[key].push(item);
        });

        // Filter groups with > 1 item and multiple owners
        const duplicates = [];
        Object.keys(groups).forEach(key => {
            const groupItems = groups[key];
            if (groupItems.length > 1) {
                // Check if they are owned by different members
                const ownerIds = new Set(groupItems.map(i => i.ownerId));
                if (ownerIds.size > 1) {
                    duplicates.push({
                        type: key,
                        name: key === 'spotify' ? 'Spotify' : key === 'netflix' ? 'Netflix' : groupItems[0].name,
                        items: groupItems
                    });
                }
            }
        });

        return duplicates;
    }

    render(members, items) {
        const duplicates = this.findDuplicates(items);
        
        // Members list HTML
        const membersHtml = members.map(m => `
            <div class="member-card">
                <div class="member-info">
                    <div class="member-avatar" style="background: ${m.isMe ? 'var(--color-cyan)' : 'var(--color-violet)'}; color: var(--bg-primary);">
                        ${m.name.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <span class="member-name">${m.name}</span>
                        <div style="font-size: 0.75rem; color: var(--text-secondary);">
                            ${items.filter(i => i.ownerId === m.id).length} Active Trackers
                        </div>
                    </div>
                </div>
                ${m.isMe ? 
                    '<span style="font-size: 0.75rem; color: var(--color-cyan); font-weight: 600;">Account Owner</span>' : 
                    `<button class="btn-icon btn-delete-member" data-id="${m.id}" title="Remove member" style="color: var(--color-red); padding: 4px; display: flex; align-items: center; justify-content: center; width: 32px; height: 32px;">${getUIIcon('trash')}</button>`
                }
            </div>
        `).join('');

        // Duplicates alert list HTML
        let duplicatesHtml = '';
        if (duplicates.length === 0) {
            duplicatesHtml = `
                <div class="empty-state" style="padding: 2rem;">
                    ${getUIIcon('check')}
                    <h3 style="color: var(--color-green); margin-top:0.5rem;">No Duplicates Found</h3>
                    <p style="font-size: 0.85rem; max-width: 100%;">Household profiles are fully optimized. No redundant subscriptions detected!</p>
                </div>
            `;
        } else {
            duplicatesHtml = duplicates.map(group => {
                let proposalHtml = '';
                let totalCost = group.items.reduce((sum, item) => sum + item.cost, 0);
                
                if (group.type === 'spotify') {
                    const familyCost = 179;
                    const savings = totalCost - familyCost;
                    proposalHtml = `
                        <div class="duplicate-savings-calc">
                            <span>Current Spent: ₹${totalCost.toFixed(0)}/mo</span>
                            <span style="color: var(--color-green);">Spotify Family: ₹179/mo (Save ₹${savings.toFixed(0)}/mo)</span>
                        </div>
                        <button class="btn btn-primary btn-sm btn-resolve-dup" data-group-type="${group.type}" style="margin-top: 1rem; width:100%;">
                            Merge to Spotify Family Plan
                        </button>
                    `;
                } else if (group.type === 'netflix') {
                    // Netflix - suggest sharing Premium (since we have Netflix Premium + Netflix Standard)
                    const premiumCost = 649; // Netflix Premium in INR
                    const standardCost = 499;
                    proposalHtml = `
                        <div class="duplicate-savings-calc">
                            <span>Current Spent: ₹${totalCost.toFixed(0)}/mo</span>
                            <span style="color: var(--color-green);">Share Netflix Premium (₹649/mo) and drop Standard (Save ₹${standardCost.toFixed(0)}/mo)</span>
                        </div>
                        <button class="btn btn-primary btn-sm btn-resolve-dup" data-group-type="${group.type}" style="margin-top: 1rem; width:100%;">
                            Cancel Standard & Keep Premium
                        </button>
                    `;
                } else {
                    proposalHtml = `
                        <div style="font-size: 0.8rem; color: var(--text-secondary); margin-top: 0.5rem;">
                            Multiple people are paying for ${group.name}. We suggest canceling redundant accounts.
                        </div>
                        <button class="btn btn-danger btn-sm btn-resolve-dup" data-group-type="${group.type}" style="margin-top: 1rem; width:100%;">
                            Audit & Cancel Duplicate
                        </button>
                    `;
                }

                return `
                    <div class="glass-card duplicate-alert-item" style="padding: 1.2rem;">
                        <div class="duplicate-alert-header">
                            ${getUIIcon('alertTriangle')}
                            <span>Household Duplicate Detected: ${group.name}</span>
                        </div>
                        <div style="font-size: 0.85rem; color: var(--text-primary); margin-bottom: 0.5rem;">
                            The following members are paying for individual ${group.name} accounts:
                        </div>
                        <ul style="list-style: none; padding-left: 0.5rem; font-size: 0.85rem; color: var(--text-secondary); margin-bottom: 1rem;">
                            ${group.items.map(item => {
                                const owner = members.find(m => m.id === item.ownerId);
                                return `
                                    <li style="margin-bottom:0.25rem;">
                                        &bull; <strong>${owner ? owner.name : 'Unknown'}</strong> is paying ₹${item.cost.toFixed(0)}/mo (${item.paymentMethod})
                                    </li>
                                `;
                            }).join('')}
                        </ul>
                        ${proposalHtml}
                    </div>
                `;
            }).join('');
        }

        this.container.innerHTML = `
            <h2 class="section-title">Household Mapping & Optimization</h2>
            <p class="section-desc">Connect family members to inspect duplicate subscriptions, consolidate plans, and unlock massive shared savings.</p>

            <div class="household-grid">
                <!-- Left: Profiles -->
                <div>
                    <h3 style="font-size: 1.2rem; margin-bottom: 1rem; color: #fff;">Household Members</h3>
                    <div class="member-list">
                        ${membersHtml}
                    </div>
                    
                    <form id="add-member-form" class="glass-card" style="margin-top: 1.5rem; padding: 1rem;">
                        <span class="form-label">Add Member Profile</span>
                        <div style="display: flex; gap: 0.5rem;">
                            <input class="form-input" type="text" id="member-name-input" required placeholder="e.g. John" style="padding: 0.5rem 0.75rem;">
                            <button type="submit" class="btn btn-primary" style="padding: 0.5rem 1rem;">Link</button>
                        </div>
                    </form>
                </div>

                <!-- Right: Duplicates & Optimizations -->
                <div>
                    <h3 style="font-size: 1.2rem; margin-bottom: 1rem; color: #fff;">Optimization Sweeper</h3>
                    <div id="duplicate-alerts-container">
                        ${duplicatesHtml}
                    </div>
                </div>
            </div>
        `;

        this.bindEvents(duplicates, members);
    }

    bindEvents(duplicates, members) {
        // Add member form submit
        const addMemberForm = this.container.querySelector('#add-member-form');
        if (addMemberForm) {
            addMemberForm.addEventListener('submit', (e) => {
                e.preventDefault();
                const nameInput = this.container.querySelector('#member-name-input');
                if (nameInput && nameInput.value.trim()) {
                    this.callbacks.onAddMember(nameInput.value.trim());
                    nameInput.value = '';
                }
            });
        }

        // Optimize / Resolve duplicate click handler
        this.container.querySelectorAll('.btn-resolve-dup').forEach(btn => {
            btn.addEventListener('click', () => {
                const groupType = btn.getAttribute('data-group-type');
                const group = duplicates.find(d => d.type === groupType);
                if (group) {
                    this.callbacks.onResolveDuplicate(group);
                }
            });
        });

        // Delete member click handler
        this.container.querySelectorAll('.btn-delete-member').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                const member = members.find(m => m.id === id);
                if (member && confirm(`Are you sure you want to remove ${member.name} and all their linked subscriptions?`)) {
                    this.callbacks.onDeleteMember(id);
                }
            });
        });
    }
}
