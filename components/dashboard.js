import { getUIIcon, getPresetIcon } from './icons.js';
import { renderSubscriptionCard, renderTrialCard } from './subscriptionCard.js';
import { formatDateShort, getRemainingDays } from '../utils/dateUtils.js';

export class Dashboard {
    /**
     * @param {HTMLElement} container 
     * @param {object} callbacks 
     * @param {function} callbacks.onOpenAddModal 
     * @param {function} callbacks.onLogUsage 
     * @param {function} callbacks.onDelete 
     */
    constructor(container, callbacks) {
        this.container = container;
        this.callbacks = callbacks;
    }

    render(items, usageLogs, members, simTime) {
        const now = new Date(simTime);
        
        // 1. Metric Calculations
        const activeSubs = items.filter(i => i.type === 'subscription');
        const activeTrials = items.filter(i => i.type === 'trial');
        
        const totalMonthlySpend = activeSubs.reduce((sum, item) => sum + item.cost, 0);
        
        // Count trials at risk (Kill Date reached or within 48 hours of expiration)
        const trialsAtRisk = activeTrials.filter(trial => {
            const expiry = new Date(trial.expiryDate);
            const remainingDays = getRemainingDays(expiry, now);
            return remainingDays <= 2; // under 48 hours or already expired
        }).length;

        // Calculate potential savings (Sarah + Owner duplicates)
        // Check Spotify individual vs Family (₹119 * 2 = ₹238, Family is ₹179 -> save ₹59)
        // Check Netflix duplicates (Sarah Standard ₹499, You Premium ₹649 -> save ₹499 if shared)
        let projectedSavings = 0;
        const spotifySubs = activeSubs.filter(i => i.name.toLowerCase().includes('spotify'));
        if (spotifySubs.length > 1) {
            const totalSpotifyCost = spotifySubs.reduce((sum, i) => sum + i.cost, 0);
            projectedSavings += (totalSpotifyCost - 179);
        }
        const netflixSubs = activeSubs.filter(i => i.name.toLowerCase().includes('netflix'));
        if (netflixSubs.length > 1) {
            const standardSub = netflixSubs.find(i => i.name.toLowerCase().includes('standard'));
            if (standardSub) {
                projectedSavings += standardSub.cost;
            }
        }

        // 2. Build Trials at Risk List
        let trialsAtRiskHtml = '';
        const riskTrials = activeTrials.filter(trial => {
            const expiry = new Date(trial.expiryDate);
            return getRemainingDays(expiry, now) <= 3; // show any expiring within 3 days
        });

        if (riskTrials.length === 0) {
            trialsAtRiskHtml = `
                <div class="empty-state" style="padding: 1.5rem;">
                    ${getUIIcon('check')}
                    <h4 style="color: var(--color-green); margin-top:0.25rem;">Sentinel Shield Active</h4>
                    <p style="font-size: 0.75rem; margin-bottom: 0;">No trials are expiring in the next 3 days. Your wallet is safe.</p>
                </div>
            `;
        } else {
            trialsAtRiskHtml = riskTrials.map(trial => {
                const expiry = new Date(trial.expiryDate);
                const daysLeft = getRemainingDays(expiry, now);
                const owner = members.find(m => m.id === trial.ownerId);
                const ownerName = owner ? (owner.isMe ? 'You' : owner.name) : 'Unknown';
                
                let timeBadge = '';
                if (daysLeft <= 0) {
                    timeBadge = `<span style="color: var(--color-red); font-weight: 700;">EXPIRED (Billed!)</span>`;
                } else if (daysLeft <= 1) {
                    timeBadge = `<span style="color: var(--color-red); font-weight: 700; animation: heartbeat 1s infinite;">KILL DATE: Expires Tomorrow</span>`;
                } else {
                    timeBadge = `<span style="color: var(--color-orange); font-weight: 600;">${daysLeft.toFixed(1)} days left</span>`;
                }

                return `
                    <div style="background: rgba(255,255,255,0.02); border: 1px solid var(--border-color); border-radius: var(--radius-sm); padding: 0.85rem; margin-bottom: 0.75rem; display: flex; align-items: center; justify-content: space-between;">
                        <div style="display: flex; align-items: center; gap: 0.75rem;">
                            <div style="width: 32px; height: 32px;">${getPresetIcon(trial.icon)}</div>
                            <div>
                                <div style="font-weight: 600; font-size: 0.9rem; color: #fff;">${trial.name}</div>
                                <div style="font-size: 0.75rem; color: var(--text-secondary);">${timeBadge} &bull; ${ownerName}</div>
                            </div>
                        </div>
                        <a href="${trial.cancelUrl}" target="_blank" class="btn btn-danger btn-sm" style="padding: 0.35rem 0.65rem; font-size: 0.75rem; border-radius: 4px;">
                            Cancel
                        </a>
                    </div>
                `;
            }).join('');
        }

        // 3. Render Card List
        let inventoryHtml = '';
        if (items.length === 0) {
            inventoryHtml = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    ${getUIIcon('inventory')}
                    <h3>No items under sentinel watch</h3>
                    <p>Start logging your active subscriptions or free trials to activate your insurance policy.</p>
                    <button class="btn btn-primary" id="btn-dashboard-add-empty">Track Your First Trial</button>
                </div>
            `;
        } else {
            inventoryHtml = items.map(item => {
                const owner = members.find(m => m.id === item.ownerId);
                const ownerName = owner ? (owner.isMe ? 'You' : owner.name) : 'Unknown';
                
                if (item.type === 'subscription') {
                    return renderSubscriptionCard(item, ownerName, this.callbacks);
                } else {
                    return renderTrialCard(item, ownerName, this.callbacks, simTime);
                }
            }).join('');
        }

        this.container.innerHTML = `
            <div class="flex-between" style="margin-bottom: 2rem;">
                <div>
                    <h2 class="section-title">Subscription Control Center</h2>
                    <p class="section-desc" style="margin-bottom: 0;">Proactive surveillance dashboard monitoring digital trial expirations and recurring renewals.</p>
                </div>
                <button class="btn btn-primary" id="btn-dashboard-add">
                    ${getUIIcon('plus')} Track Expense / Trial
                </button>
            </div>

            <!-- Metrics Grid -->
            <div class="metrics-grid">
                <div class="glass-card metric-card">
                    <span class="metric-label">Total Monthly Outflow</span>
                    <span class="metric-value cyan">₹${totalMonthlySpend.toFixed(0)}</span>
                    <span class="metric-footer">${getUIIcon('creditCard')} Across ${activeSubs.length} Active Services</span>
                </div>
                <div class="glass-card metric-card">
                    <span class="metric-label">Trials Under Sentinel</span>
                    <span class="metric-value violet">${activeTrials.length}</span>
                    <span class="metric-footer">${getUIIcon('clock')} Grace period calculations active</span>
                </div>
                <div class="glass-card metric-card">
                    <span class="metric-label">Looming Risk Events</span>
                    <span class="metric-value red">${trialsAtRisk}</span>
                    <span class="metric-footer">${getUIIcon('alertTriangle')} Reached Kill Date (24h warning)</span>
                </div>
                <div class="glass-card metric-card">
                    <span class="metric-label">Projected Shared Savings</span>
                    <span class="metric-value green">₹${projectedSavings.toFixed(0)}</span>
                    <span class="metric-footer">${getUIIcon('users')} Optimization opportunities found</span>
                </div>
            </div>

            <div class="dashboard-grid">
                <!-- Left: List of all tracking items -->
                <div>
                    <div class="dashboard-panel-header">
                        <h3 style="font-size: 1.25rem; color: #fff;">Surveillance Inventory</h3>
                        <span style="font-size: 0.8rem; color: var(--text-secondary);">${items.length} Trackers Registered</span>
                    </div>
                    <div class="cards-grid">
                        ${inventoryHtml}
                    </div>
                </div>

                <!-- Right: Risk Sentinel Feed & Quick Optimization -->
                <div>
                    <div class="dashboard-panel-header">
                        <h3 style="font-size: 1.25rem; color: #fff;">Sentinel Risk Feed</h3>
                    </div>
                    <div class="glass-card" style="padding: 1.25rem; margin-bottom: 1.5rem;">
                        <h4 style="font-size: 0.9rem; color: var(--text-primary); margin-bottom: 0.75rem;">Expiring Free Trials</h4>
                        ${trialsAtRiskHtml}
                    </div>

                    <div class="glass-card" style="padding: 1.25rem;">
                        <h4 style="font-size: 0.9rem; color: var(--text-primary); margin-bottom: 0.75rem;">Cancellation Registry</h4>
                        <p style="font-size: 0.75rem; color: var(--text-secondary); line-height: 1.4; margin-bottom: 1rem;">
                            Direct links bypass settings traps on external sites, taking you directly to their cancel page.
                        </p>
                        <div style="display: flex; flex-direction: column; gap: 0.5rem;">
                            <a class="menu-item" style="padding: 0.5rem; border: 1px solid var(--border-color); font-size: 0.8rem;" href="https://www.netflix.com/cancelplan" target="_blank">
                                Netflix Cancel Registry Link &rarr;
                            </a>
                            <a class="menu-item" style="padding: 0.5rem; border: 1px solid var(--border-color); font-size: 0.8rem;" href="https://www.spotify.com/account/subscription/cancel/" target="_blank">
                                Spotify Cancel Registry Link &rarr;
                            </a>
                            <a class="menu-item" style="padding: 0.5rem; border: 1px solid var(--border-color); font-size: 0.8rem;" href="https://www.planetfitness.com/about-planet-fitness/customer-service/cancel-membership" target="_blank">
                                Planet Fitness Cancel Link &rarr;
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        // Add expense button
        const addBtn = this.container.querySelector('#btn-dashboard-add');
        if (addBtn) {
            addBtn.addEventListener('click', () => this.callbacks.onOpenAddModal());
        }

        const emptyAddBtn = this.container.querySelector('#btn-dashboard-add-empty');
        if (emptyAddBtn) {
            emptyAddBtn.addEventListener('click', () => this.callbacks.onOpenAddModal());
        }

        // Log usage event buttons inside cards
        this.container.querySelectorAll('.btn-log-usage').forEach(btn => {
            btn.addEventListener('click', () => {
                const itemId = btn.getAttribute('data-id');
                this.callbacks.onLogUsage(itemId);
            });
        });

        // Delete/cancel button inside cards
        this.container.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', () => {
                const itemId = btn.getAttribute('data-id');
                if (confirm('Are you sure you want to stop tracking this subscription?')) {
                    this.callbacks.onDelete(itemId);
                }
            });
        });
    }
}
