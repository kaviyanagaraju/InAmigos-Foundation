import { getUIIcon } from './icons.js';
import { formatDateTime } from '../utils/dateUtils.js';

export class SentinelAlertsCenter {
    /**
     * @param {HTMLElement} container 
     */
    constructor(container) {
        this.container = container;
        this.selectedEmailId = null;
    }

    render(sentinelAlerts) {
        // Find selected email
        let activeEmail = null;
        if (this.selectedEmailId) {
            activeEmail = sentinelAlerts.find(a => a.id === this.selectedEmailId);
        }
        // Fallback to first email if none selected
        if (!activeEmail && sentinelAlerts.length > 0) {
            activeEmail = sentinelAlerts[0];
            this.selectedEmailId = activeEmail.id;
        }

        // Email Items List HTML
        const emailItemsHtml = sentinelAlerts.filter(a => a.type === 'email').map(email => `
            <div class="email-item ${email.id === this.selectedEmailId ? 'active' : ''}" data-email-id="${email.id}">
                <div class="email-item-subject" style="${!email.read ? 'font-weight: 700;' : ''}">${email.subject}</div>
                <div class="email-item-snippet">${email.body.substring(0, 45)}...</div>
                <div class="email-item-date">${formatDateTime(email.timestamp).split(', ')[1]}</div>
            </div>
        `).join('');

        // Email Viewer Content HTML
        let emailViewerHtml = '';
        if (activeEmail) {
            // Replace newlines with breaks, make links clickable
            const formattedBody = activeEmail.body
                .replace(/\n/g, '<br>')
                .replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" class="phone-notification-link">$1</a>');

            emailViewerHtml = `
                <div class="email-detail-header">
                    <h4 class="email-detail-subject">${activeEmail.subject}</h4>
                    <div class="email-detail-meta">
                        <span>From: <strong>Sub-Subtract Sentinel</strong> &lt;sentinel@subsubtract.com&gt;</span>
                        <span>${formatDateTime(activeEmail.timestamp)}</span>
                    </div>
                </div>
                <div class="email-body-container">
                    ${formattedBody}
                </div>
            `;
        } else {
            emailViewerHtml = `
                <div class="email-viewer-empty">
                    ${getUIIcon('sentinel')}
                    <p>Inbox is empty. No sentinel alerts have been triggered yet.</p>
                </div>
            `;
        }

        // Phone Notifications List HTML (filters for both push/sms warnings)
        const phoneAlerts = sentinelAlerts.filter(a => a.type === 'push' || a.type === 'sms');
        const phoneNotificationsHtml = phoneAlerts.map(alert => `
            <div class="phone-notification-card">
                <div class="phone-notification-header">
                    <div class="phone-notification-app">
                        <span class="phone-notification-app-dot"></span>
                        <span>${alert.type.toUpperCase() === 'SMS' ? 'MESSAGES' : 'SUB-SUBTRACT'}</span>
                    </div>
                    <span class="phone-notification-time">Now</span>
                </div>
                <div class="phone-notification-body">
                    ${alert.body.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" class="phone-notification-link" style="color: var(--color-cyan); font-weight:700;">Cancel Subscription Direct Link</a>')}
                </div>
            </div>
        `).join('');

        this.container.innerHTML = `
            <h2 class="section-title">Proactive Sentinel Alerts</h2>
            <p class="section-desc">Inspect multi-channel alerts (simulated email, push notifications, and SMS) dispatched 24 hours prior to subscription billing dates.</p>

            <div class="sentinel-grid">
                <!-- Left: Mock Email Client -->
                <div>
                    <h3 style="font-size: 1.2rem; margin-bottom: 1rem; color: #fff;">Sentinel Email Client</h3>
                    <div class="email-client">
                        <div class="email-header">
                            <span class="email-dot red"></span>
                            <span class="email-dot yellow"></span>
                            <span class="email-dot green"></span>
                            <span class="email-title">sentinel@subsubtract.com - Mail Inbox</span>
                        </div>
                        <div class="email-pane">
                            <!-- Email list sidebar -->
                            <div class="email-list">
                                ${emailItemsHtml || '<div style="padding:2rem; text-align:center; color:var(--text-muted); font-size:0.85rem;">No emails.</div>'}
                            </div>
                            <!-- Email content viewer -->
                            <div class="email-viewer">
                                ${emailViewerHtml}
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Right: Mock Smartphone Display -->
                <div>
                    <h3 style="font-size: 1.2rem; margin-bottom: 1rem; color: #fff; text-align: center;">User Device</h3>
                    <div class="phone-mockup">
                        <div class="phone-speaker"></div>
                        <div class="phone-screen">
                            <div style="text-align: center; margin-bottom: 1.5rem; color: var(--text-muted); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.1em;">
                                LOCK SCREEN
                            </div>
                            <div class="phone-notification-stack">
                                ${phoneNotificationsHtml || `
                                    <div style="text-align: center; color: var(--text-muted); padding: 5rem 1rem; font-size: 0.8rem;">
                                        No active notifications on lockscreen.
                                    </div>
                                `}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;

        this.bindEvents(sentinelAlerts);
    }

    bindEvents(sentinelAlerts) {
        // Email item selection click listener
        this.container.querySelectorAll('.email-item').forEach(el => {
            el.addEventListener('click', () => {
                const id = el.getAttribute('data-email-id');
                this.selectedEmailId = id;
                
                // Mark as read in local variable quickly to prevent re-fetch delay
                const alert = sentinelAlerts.find(a => a.id === id);
                if (alert) alert.read = true;

                // Fire custom event to update database read-status
                const event = new CustomEvent('alertRead', { detail: { id } });
                window.dispatchEvent(event);

                // Rerender alert center
                this.render(sentinelAlerts);
            });
        });
    }
}

/**
 * Global In-App Toast Alert System
 */
export class Toast {
    /**
     * Show a custom Toast on the screen
     * @param {string} title 
     * @param {string} body 
     * @param {'info'|'success'|'warning'|'danger'} type 
     * @param {number} duration 
     */
    static show(title, body, type = 'info', duration = 6000) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let icon = getUIIcon('info');
        if (type === 'success') icon = getUIIcon('check');
        if (type === 'danger') icon = getUIIcon('alertTriangle');
        if (type === 'warning') icon = getUIIcon('clock');

        toast.innerHTML = `
            <div class="toast-icon">${icon}</div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-body">${body}</div>
            </div>
            <button class="toast-close">&times;</button>
        `;

        container.appendChild(toast);

        // Bind close button
        const closeBtn = toast.querySelector('.toast-close');
        closeBtn.addEventListener('click', () => {
            toast.style.animation = 'slideInRight 0.3s reverse forwards';
            setTimeout(() => toast.remove(), 300);
        });

        // Auto close after duration
        setTimeout(() => {
            if (toast.parentNode) {
                toast.style.animation = 'slideInRight 0.3s reverse forwards';
                setTimeout(() => toast.remove(), 300);
            }
        }, duration);
    }
}
