import { getPresetIcon, getUIIcon } from './icons.js';
import { formatDateShort, getRemainingDays, isAfterOrEqual } from '../utils/dateUtils.js';

/**
 * Renders HTML for an Active Subscription card
 */
export function renderSubscriptionCard(item, ownerName, callbacks) {
    const nextBilling = getNextBillingDateStr(item.billingDay);
    
    return `
        <div class="glass-card item-card neon-glow-cyan" id="card-${item.id}">
            <div class="card-header-main">
                <div class="card-brand-info">
                    <div class="card-brand-logo">
                        ${getPresetIcon(item.icon)}
                    </div>
                    <div>
                        <h4 class="card-title">${item.name}</h4>
                        <span class="card-subtitle">Paid by ${ownerName}</span>
                    </div>
                </div>
                <span class="badge badge-sub">Active</span>
            </div>

            <div class="card-cost-section">
                <span class="card-cost-value">₹${item.cost.toFixed(0)}</span>
                <span class="card-cost-period">/ month</span>
            </div>

            <div class="card-meta-list">
                <div class="card-meta-item">
                    <span class="meta-label">Next Bill Date</span>
                    <span class="meta-value">${nextBilling}</span>
                </div>
                <div class="card-meta-item">
                    <span class="meta-label">Billing Cycle</span>
                    <span class="meta-value">Every ${item.billingDay}${getDaySuffix(item.billingDay)}</span>
                </div>
                <div class="card-meta-item">
                    <span class="meta-label">Linked Payment</span>
                    <span class="meta-value" style="font-family: monospace;">${item.paymentMethod}</span>
                </div>
            </div>

            <div class="card-actions">
                <button class="btn btn-secondary btn-log-usage" data-id="${item.id}" title="Log usage event for cost audit">
                    ${getUIIcon('activity')} Log Use
                </button>
                <button class="btn btn-danger btn-delete" data-id="${item.id}" title="Cancel subscription">
                    ${getUIIcon('trash')} Cancel
                </button>
            </div>
        </div>
    `;
}

/**
 * Renders HTML for an Active Free Trial card with alert boundaries
 */
export function renderTrialCard(item, ownerName, callbacks, simTime) {
    const now = new Date(simTime);
    const expiry = new Date(item.expiryDate);
    const kill = new Date(item.killDate);

    let borderClass = '';
    let badgeHtml = '<span class="badge badge-trial">Trial Active</span>';
    let statusText = 'Safe';
    let statusColor = 'var(--color-green)';
    
    const remainingDays = getRemainingDays(expiry, now);
    const remainingToKill = getRemainingDays(kill, now);

    if (isAfterOrEqual(now, expiry)) {
        // Expiry date has passed. Billed!
        borderClass = 'neon-glow-red';
        badgeHtml = '<span class="badge badge-danger" style="animation: none; background: rgba(255,77,109,0.3)">Auto-Billed</span>';
        statusText = 'Missed! Billed Recurringly';
        statusColor = 'var(--color-red)';
    } else if (isAfterOrEqual(now, kill)) {
        // Between Kill Date and Expiry Date. Danger!
        borderClass = 'neon-glow-red';
        badgeHtml = '<span class="badge badge-danger">Kill Date Reached</span>';
        statusText = 'Expires Tomorrow!';
        statusColor = 'var(--color-red)';
    } else if (remainingToKill <= 2) {
        // Within 2 days of Kill Date
        statusText = 'Nearing Renewal';
        statusColor = 'var(--color-orange)';
    }

    return `
        <div class="glass-card item-card ${borderClass}" id="card-${item.id}">
            <div class="card-header-main">
                <div class="card-brand-info">
                    <div class="card-brand-logo">
                        ${getPresetIcon(item.icon)}
                    </div>
                    <div>
                        <h4 class="card-title">${item.name}</h4>
                        <span class="card-subtitle">Started by ${ownerName}</span>
                    </div>
                </div>
                ${badgeHtml}
            </div>

            <div class="card-cost-section">
                <span class="card-cost-value" style="color: var(--text-secondary); font-size: 1.1rem; text-decoration: line-through;">₹0.00</span>
                <span class="card-cost-value" style="font-size: 1.6rem; color: var(--color-red); margin-left: 0.5rem;">₹${item.cost.toFixed(0)}</span>
                <span class="card-cost-period">/ month after</span>
            </div>

            <div class="card-meta-list">
                <div class="card-meta-item">
                    <span class="meta-label">Trial Expiry</span>
                    <span class="meta-value">${formatDateShort(expiry)}</span>
                </div>
                <div class="card-meta-item">
                    <span class="meta-label">Kill Date (24h warning)</span>
                    <span class="meta-value kill-date">${formatDateShort(kill)}</span>
                </div>
                <div class="card-meta-item">
                    <span class="meta-label">Days Remaining</span>
                    <span class="meta-value" style="color: ${statusColor}; font-weight: bold;">
                        ${remainingDays > 0 ? remainingDays.toFixed(1) + ' days' : '0.0 days'}
                    </span>
                </div>
                <div class="card-meta-item">
                    <span class="meta-label">Sentinel Status</span>
                    <span class="meta-value" style="color: ${statusColor}; font-weight: bold; text-transform: uppercase;">
                        ${statusText}
                    </span>
                </div>
            </div>

            <div class="card-actions">
                <a href="${item.cancelUrl}" target="_blank" class="btn btn-primary btn-cancel-direct" data-id="${item.id}">
                    ${getUIIcon('externalLink')} Direct Cancel Link
                </a>
                <button class="btn btn-secondary btn-delete" data-id="${item.id}" title="Remove from list">
                    Remove
                </button>
            </div>
        </div>
    `;
}

function getNextBillingDateStr(billingDay) {
    const today = new Date();
    let month = today.getMonth();
    let year = today.getFullYear();
    
    if (today.getDate() >= billingDay) {
        month += 1;
        if (month > 11) {
            month = 0;
            year += 1;
        }
    }
    
    const nextDate = new Date(year, month, billingDay);
    return formatDateShort(nextDate);
}

function getDaySuffix(day) {
    if (day > 3 && day < 21) return 'th';
    switch (day % 10) {
        case 1:  return "st";
        case 2:  return "nd";
        case 3:  return "rd";
        default: return "th";
    }
}
