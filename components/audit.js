import { getUIIcon } from './icons.js';

export class CostPerUseAudit {
    /**
     * @param {HTMLElement} container 
     * @param {object} callbacks 
     * @param {function} callbacks.onLogUsage 
     * @param {function} callbacks.onCancelSub 
     */
    constructor(container, callbacks) {
        this.container = container;
        this.callbacks = callbacks;
    }

    render(items, usageLogs, members, simTime) {
        const now = new Date(simTime);
        const thirtyDaysAgo = new Date(simTime);
        thirtyDaysAgo.setDate(now.getDate() - 30);
        
        // Audit data structure
        const auditData = items.filter(item => item.type === 'subscription').map(item => {
            // Filter logs for this item in the last 30 days
            const itemLogs = usageLogs.filter(log => 
                log.itemId === item.id && 
                log.timestamp >= thirtyDaysAgo.getTime() &&
                log.timestamp <= now.getTime()
            );
            
            const useCount = itemLogs.length;
            const trueCost = useCount > 0 ? (item.cost / useCount) : Infinity;
            const owner = members.find(m => m.id === item.ownerId);

            return {
                ...item,
                useCount,
                trueCost,
                ownerName: owner ? owner.name : 'Unknown'
            };
        });

        // Identify wasted subscriptions (0 uses in last 30 days)
        const wastedItems = auditData.filter(i => i.useCount === 0);
        const totalWastedCost = wastedItems.reduce((sum, i) => sum + i.cost, 0);

        // Chart calculations
        // We will build a beautiful CSS/SVG visual chart of cost breakdown
        const totalCost = auditData.reduce((sum, i) => sum + i.cost, 0);
        const chartHtml = this.renderChart(auditData);

        // Table Rows HTML
        const tableRowsHtml = auditData.map(item => {
            let usageStatusBadge = '';
            let trueCostText = '';
            
            if (item.useCount === 0) {
                usageStatusBadge = '<span class="table-usage-badge critical">Inactive</span>';
                trueCostText = '<span style="color: var(--color-red); font-weight:700;">Infinite</span>';
            } else if (item.useCount < 3) {
                usageStatusBadge = '<span class="table-usage-badge warn">Low Use</span>';
                trueCostText = `₹${item.trueCost.toFixed(0)} / use`;
            } else {
                usageStatusBadge = '<span class="table-usage-badge good">Active</span>';
                trueCostText = `₹${item.trueCost.toFixed(0)} / use`;
            }

            return `
                <tr>
                    <td>
                        <div style="font-weight: 600; color: #ffffff;">${item.name}</div>
                        <div style="font-size: 0.75rem; color: var(--text-secondary);">Paid by ${item.ownerName}</div>
                    </td>
                    <td><strong style="color: #ffffff;">₹${item.cost.toFixed(0)}/mo</strong></td>
                    <td style="text-align: center;">
                        <div style="font-weight: 600; color: #ffffff;">${item.useCount}</div>
                        <div style="font-size: 0.7rem; color: var(--text-muted);">Last 30d</div>
                    </td>
                    <td><strong>${trueCostText}</strong></td>
                    <td>${usageStatusBadge}</td>
                    <td>
                        <div style="display: flex; gap: 0.25rem;">
                            <button class="btn btn-secondary btn-sm btn-audit-log-use" data-id="${item.id}" style="padding: 0.35rem 0.6rem; font-size: 0.75rem;">
                                Log Use
                            </button>
                            <button class="btn btn-danger btn-sm btn-audit-cancel" data-id="${item.id}" style="padding: 0.35rem 0.6rem; font-size: 0.75rem; background: rgba(255, 77, 109, 0.1); border: 1px solid rgba(255, 77, 109, 0.2); color: var(--color-red);">
                                Pause
                            </button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');

        // Wasted alert banners HTML
        let wastedAlertsHtml = '';
        if (wastedItems.length > 0) {
            wastedAlertsHtml = wastedItems.map(item => `
                <div class="infinite-alert-banner">
                    <span style="font-size: 1.25rem; margin-top: 2px;">${getUIIcon('alertTriangle')}</span>
                    <div>
                        <strong style="color: #ffffff;">Financial Leak: Unused Subscription</strong>
                        <p style="font-size: 0.85rem; margin-top: 0.25rem; color: var(--text-primary);">
                            You paid <strong>₹${item.cost.toFixed(0)}</strong> for <strong>${item.name}</strong> this month, but logged <strong>0 uses</strong> in the last 30 days. 
                            True cost-per-use: <span style="color: var(--color-red); font-weight:700;">Infinite</span>. Consider pausing or canceling this service!
                        </p>
                        <a href="${item.cancelUrl}" target="_blank" class="btn btn-danger btn-sm" style="margin-top:0.75rem; padding: 0.4rem 0.8rem; font-size: 0.8rem;">
                            ${getUIIcon('externalLink')} Open Direct Cancellation Page
                        </a>
                    </div>
                </div>
            `).join('');
        } else {
            wastedAlertsHtml = `
                <div class="glass-card" style="border-color: var(--color-green); background: rgba(0, 245, 160, 0.03); padding: 1.25rem; text-align: center; color: var(--color-green);">
                    <div style="font-weight:700; display:flex; align-items:center; justify-content:center; gap:0.5rem; font-size:0.95rem;">
                        ${getUIIcon('check')} All Active Services Logged Regular Usage!
                    </div>
                </div>
            `;
        }

        this.container.innerHTML = `
            <h2 class="section-title">Cost-Per-Use Audit</h2>
            <p class="section-desc">Analyze subscription usage logs. Flag underutilized or dead subscriptions, and isolate infinite cost leaks.</p>

            ${wastedAlertsHtml}

            <div class="dashboard-grid" style="margin-top: 2rem;">
                <!-- Left: Usage Audit Table -->
                <div class="glass-card" style="padding: 1.5rem 1rem;">
                    <h3 style="font-size: 1.2rem; margin-bottom: 1rem; color: #fff; padding-left: 1rem;">Utility Audit Tracker</h3>
                    <div style="overflow-x: auto;">
                        <table class="usage-table">
                            <thead>
                                <tr>
                                    <th>Service</th>
                                    <th>Monthly Cost</th>
                                    <th style="text-align: center;">Uses Logged</th>
                                    <th>True Cost/Use</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${tableRowsHtml || '<tr><td colspan="6" class="text-center" style="color: var(--text-muted);">No subscriptions to audit. Add some first!</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>

                <!-- Right: Leak Breakdown Chart -->
                <div class="glass-card" style="display: flex; flex-direction: column; justify-content: space-between;">
                    <div>
                        <h3 style="font-size: 1.2rem; margin-bottom: 0.5rem; color: #fff;">Leak Auditor Breakdown</h3>
                        <p style="font-size: 0.8rem; color: var(--text-secondary);">Comparing useful spending vs. dead/wasted spending.</p>
                        
                        ${chartHtml}
                    </div>

                    <div style="border-top: 1px solid var(--border-color); padding-top: 1rem; margin-top: 1.5rem;">
                        <div class="flex-between" style="font-size: 0.85rem; margin-bottom: 0.5rem;">
                            <span style="color: var(--text-secondary);">Total Monthly Sub Spend:</span>
                            <strong style="color: #fff;">₹${totalCost.toFixed(0)}</strong>
                        </div>
                        <div class="flex-between" style="font-size: 0.85rem; margin-bottom: 0.5rem;">
                            <span style="color: var(--color-red);">Leaking (Inactive Spend):</span>
                            <strong style="color: var(--color-red);">₹${totalWastedCost.toFixed(0)}</strong>
                        </div>
                        <div class="flex-between" style="font-size: 0.9rem; font-weight:700; border-top: 1px dashed var(--border-color); padding-top: 0.5rem;">
                            <span style="color: var(--color-green);">Healthy Utility Spend:</span>
                            <strong style="color: var(--color-green);">₹${(totalCost - totalWastedCost).toFixed(0)}</strong>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents();
    }

    renderChart(auditData) {
        if (auditData.length === 0) {
            return `
                <div class="text-center" style="padding: 3rem 0; color: var(--text-muted); font-size: 0.85rem;">
                    No chart data available.
                </div>
            `;
        }

        // Draw CSS styled bar chart showing costs of items, color coded by status
        const maxCost = Math.max(...auditData.map(d => d.cost), 1);
        
        const barsHtml = auditData.map(item => {
            const heightPct = Math.max(10, (item.cost / maxCost) * 100);
            let barColorClass = '';
            
            if (item.useCount === 0) {
                barColorClass = 'danger';
            } else if (item.useCount < 3) {
                barColorClass = 'warning';
            }

            return `
                <div class="chart-bar-col">
                    <span class="chart-bar-value">₹${item.cost.toFixed(0)}</span>
                    <div class="chart-bar-fill ${barColorClass}" style="height: ${heightPct}px;"></div>
                    <span class="chart-bar-label">${item.name}</span>
                </div>
            `;
        }).join('');

        return `
            <div class="chart-container">
                <div class="chart-bars">
                    ${barsHtml}
                </div>
            </div>
        `;
    }

    bindEvents() {
        // Log use click
        this.container.querySelectorAll('.btn-audit-log-use').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                this.callbacks.onLogUsage(id);
            });
        });

        // Cancel click
        this.container.querySelectorAll('.btn-audit-cancel').forEach(btn => {
            btn.addEventListener('click', () => {
                const id = btn.getAttribute('data-id');
                this.callbacks.onCancelSub(id);
            });
        });
    }
}
