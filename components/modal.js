import { SUBSCRIPTION_PRESETS } from '../utils/db.js';
import { getPresetIcon, getUIIcon } from './icons.js';
import { formatDateShort } from '../utils/dateUtils.js';

export class AddSubscriptionModal {
    /**
     * @param {HTMLElement} container 
     * @param {object} callbacks 
     * @param {function} callbacks.onSubmit 
     */
    constructor(container, callbacks) {
        this.container = container;
        this.callbacks = callbacks;
        this.currentType = 'subscription'; // 'subscription' or 'trial'
        this.selectedPreset = null;
        this.simulatedTime = Date.now();
        this.members = [];
    }

    show(simulatedTime, members) {
        this.simulatedTime = simulatedTime;
        this.members = members;
        this.container.classList.remove('hidden');
        this.render();
    }

    hide() {
        this.container.classList.add('hidden');
        this.selectedPreset = null;
    }

    selectPreset(presetId) {
        const preset = SUBSCRIPTION_PRESETS.find(p => p.id === presetId);
        if (preset) {
            this.selectedPreset = preset;
            this.currentType = preset.type;
            
            this.render();
            
            // Auto fill inputs
            const nameInput = this.container.querySelector('#form-name');
            const costInput = this.container.querySelector('#form-cost');
            const cancelInput = this.container.querySelector('#form-cancel-url');
            
            if (nameInput) nameInput.value = preset.name;
            if (costInput) costInput.value = preset.defaultCost;
            if (cancelInput) cancelInput.value = preset.cancelUrl;
            
            if (preset.type === 'trial') {
                const durationInput = this.container.querySelector('#form-duration');
                if (durationInput) durationInput.value = 7; // Default 7 days for trial presets
            }
        }
    }

    render() {
        const memberOptions = this.members.map(m => `
            <option value="${m.id}">${m.isMe ? 'You (Owner)' : m.name}</option>
        `).join('');

        const presetChips = SUBSCRIPTION_PRESETS.map(preset => `
            <div class="preset-chip" data-preset-id="${preset.id}">
                ${getPresetIcon(preset.icon)}
                <span class="preset-chip-name">${preset.name}</span>
            </div>
        `).join('');

        const currentDateStr = new Date(this.simulatedTime).toISOString().split('T')[0];

        this.container.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3 class="modal-title">Track Expense / Trial</h3>
                    <button class="btn-icon" id="modal-close-btn">${getUIIcon('cross')}</button>
                </div>

                <!-- Presets selection -->
                <p class="form-label">Quick Add from Popular Presets</p>
                <div class="presets-grid">
                    ${presetChips}
                </div>

                <!-- Form Tabs -->
                <div class="modal-tabs">
                    <button class="modal-tab-btn ${this.currentType === 'subscription' ? 'active' : ''}" id="tab-sub">Active Subscription</button>
                    <button class="modal-tab-btn ${this.currentType === 'trial' ? 'active' : ''}" id="tab-trial">Free Trial</button>
                </div>

                <!-- Form -->
                <form id="add-sub-form">
                    <input type="hidden" name="type" value="${this.currentType}">
                    
                    <div class="form-group">
                        <label class="form-label" for="form-name">Service / App Name</label>
                        <input class="form-input" type="text" id="form-name" required placeholder="e.g. Netflix, Spotify, Gym">
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label class="form-label" for="form-cost">
                                ${this.currentType === 'subscription' ? 'Monthly Cost (₹)' : 'Cost After Trial (₹)'}
                            </label>
                            <input class="form-input" type="number" id="form-cost" step="1" min="0" required placeholder="0">
                        </div>

                        <div class="form-group">
                            <label class="form-label" for="form-owner">Who Pays? (Owner)</label>
                            <select class="form-select" id="form-owner">
                                ${memberOptions}
                            </select>
                        </div>
                    </div>

                    <!-- Dynamic Fields based on Type -->
                    ${this.currentType === 'subscription' ? `
                        <!-- Subscription Fields -->
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label" for="form-billing-day">Billing Day of Month</label>
                                <select class="form-select" id="form-billing-day">
                                    ${Array.from({length: 31}, (_, i) => i + 1).map(day => `
                                        <option value="${day}" ${day === new Date(this.simulatedTime).getDate() ? 'selected' : ''}>${day}${getDaySuffix(day)}</option>
                                    `).join('')}
                                </select>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="form-payment">Payment Method</label>
                                <input class="form-input" type="text" id="form-payment" placeholder="e.g. Visa Card 4242">
                            </div>
                        </div>
                    ` : `
                        <!-- Trial Fields -->
                        <div class="form-row">
                            <div class="form-group">
                                <label class="form-label" for="form-trial-start">Trial Start Date</label>
                                <input class="form-input" type="date" id="form-trial-start" value="${currentDateStr}" required>
                            </div>
                            <div class="form-group">
                                <label class="form-label" for="form-duration">Duration (Days)</label>
                                <select class="form-select" id="form-duration">
                                    <option value="7">7 Days (Weekly)</option>
                                    <option value="14">14 Days (2 Weeks)</option>
                                    <option value="30" selected>30 Days (Month)</option>
                                    <option value="90">90 Days (3 Months)</option>
                                </select>
                            </div>
                        </div>
                        <div class="form-group">
                            <label class="form-label" for="form-payment">Payment Linked Card</label>
                            <input class="form-input" type="text" id="form-payment" placeholder="e.g. Visa Card 4242">
                        </div>
                    `}

                    <div class="form-group">
                        <label class="form-label" for="form-cancel-url">Direct Cancellation URL (Optional)</label>
                        <input class="form-input" type="url" id="form-cancel-url" placeholder="https://company.com/cancel">
                    </div>

                    <div class="form-footer">
                        <button type="button" class="btn btn-secondary" id="modal-cancel-btn">Cancel</button>
                        <button type="submit" class="btn btn-primary">Track Expense</button>
                    </div>
                </form>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        // Close modal
        this.container.querySelector('#modal-close-btn').addEventListener('click', () => this.hide());
        this.container.querySelector('#modal-cancel-btn').addEventListener('click', () => this.hide());
        
        // Tab switching
        this.container.querySelector('#tab-sub').addEventListener('click', (e) => {
            e.preventDefault();
            this.currentType = 'subscription';
            this.render();
        });
        
        this.container.querySelector('#tab-trial').addEventListener('click', (e) => {
            e.preventDefault();
            this.currentType = 'trial';
            this.render();
        });

        // Preset select
        this.container.querySelectorAll('.preset-chip').forEach(chip => {
            chip.addEventListener('click', () => {
                const presetId = chip.getAttribute('data-preset-id');
                this.selectPreset(presetId);
            });
        });

        // Form Submit
        const form = this.container.querySelector('#add-sub-form');
        if (form) {
            form.addEventListener('submit', (e) => {
                e.preventDefault();
                
                const name = this.container.querySelector('#form-name').value.trim();
                const cost = parseFloat(this.container.querySelector('#form-cost').value);
                const ownerId = this.container.querySelector('#form-owner').value;
                const paymentMethod = this.container.querySelector('#form-payment').value.trim() || 'Not specified';
                const cancelUrl = this.container.querySelector('#form-cancel-url').value.trim();
                const icon = this.selectedPreset ? this.selectedPreset.icon : 'generic';

                const item = {
                    name,
                    cost,
                    ownerId,
                    paymentMethod,
                    cancelUrl: cancelUrl || 'https://www.google.com/search?q=how+to+cancel+' + encodeURIComponent(name),
                    icon,
                    type: this.currentType
                };

                if (this.currentType === 'subscription') {
                    item.billingDay = parseInt(this.container.querySelector('#form-billing-day').value, 10);
                } else {
                    const startDateVal = this.container.querySelector('#form-trial-start').value;
                    const durationVal = parseInt(this.container.querySelector('#form-duration').value, 10);
                    
                    const startDate = new Date(startDateVal + 'T00:00:00');
                    const expiryDate = new Date(startDate.getTime());
                    expiryDate.setDate(startDate.getDate() + durationVal);
                    
                    const killDate = new Date(expiryDate.getTime());
                    killDate.setDate(expiryDate.getDate() - 1); // Kill Date is 24h prior

                    item.startDate = startDate.toISOString();
                    item.expiryDate = expiryDate.toISOString();
                    item.killDate = killDate.toISOString();
                    item.durationDays = durationVal;
                }

                this.callbacks.onSubmit(item);
                this.hide();
            });
        }
    }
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
