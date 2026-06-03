import { getUIIcon } from './icons.js';
import { formatDateTime } from '../utils/dateUtils.js';

export class Simulator {
    /**
     * @param {HTMLElement} container 
     * @param {object} initialState 
     * @param {object} callbacks 
     * @param {function} callbacks.onTimeUpdate 
     * @param {function} callbacks.onCronTrigger 
     * @param {function} callbacks.onResetData 
     */
    constructor(container, initialState, callbacks) {
        this.container = container;
        this.simulatedTime = initialState.simulatedTime || Date.now();
        this.speed = initialState.simSpeed || 0; // 0 = paused, 1 = 1x, 3600 = 1 hr/s, 86400 = 1 day/s
        this.callbacks = callbacks;
        this.intervalId = null;
        
        this.startSimulation();
    }

    startSimulation() {
        if (this.intervalId) clearInterval(this.intervalId);
        
        let lastRealTime = Date.now();
        
        this.intervalId = setInterval(() => {
            if (this.speed === 0) {
                lastRealTime = Date.now();
                return;
            }
            
            const now = Date.now();
            const elapsedRealMs = now - lastRealTime;
            lastRealTime = now;
            
            // Advance simulated time
            const elapsedSimMs = elapsedRealMs * this.speed;
            const prevTime = new Date(this.simulatedTime);
            this.simulatedTime += elapsedSimMs;
            const currTime = new Date(this.simulatedTime);
            
            // Save state and notify main app of clock update
            this.callbacks.onTimeUpdate(this.simulatedTime, this.speed);
            
            // Render updating time in place quickly to prevent layout thrashing
            this.updateClockDisplay();
            
            // Simulated Cron: runs every hour of simulated time
            // Check if we crossed a simulated hour boundary
            const prevHour = prevTime.getFullYear() + '-' + prevTime.getMonth() + '-' + prevTime.getDate() + '-' + prevTime.getHours();
            const currHour = currTime.getFullYear() + '-' + currTime.getMonth() + '-' + currTime.getDate() + '-' + currTime.getHours();
            
            if (prevHour !== currHour) {
                this.callbacks.onCronTrigger(this.simulatedTime);
            }
        }, 100); // Ticks every 100ms for smooth clock updating
    }

    setSpeed(newSpeed) {
        this.speed = newSpeed;
        this.callbacks.onTimeUpdate(this.simulatedTime, this.speed);
        this.render();
    }

    updateTime(newTime) {
        this.simulatedTime = newTime;
        this.callbacks.onTimeUpdate(this.simulatedTime, this.speed);
        this.render();
        // Fire cron check immediately after a jump
        this.callbacks.onCronTrigger(this.simulatedTime);
    }

    skipDays(daysCount) {
        const jumpMs = daysCount * 24 * 60 * 60 * 1000;
        this.updateTime(this.simulatedTime + jumpMs);
    }

    updateClockDisplay() {
        const timeStr = formatDateTime(this.simulatedTime);
        const parts = timeStr.split(', ');
        
        const dateEl = this.container.querySelector('.sim-date');
        const timeEl = this.container.querySelector('.sim-time');
        
        if (dateEl && parts[0] && parts[1]) {
            dateEl.textContent = parts[0] + ', ' + parts[1];
        }
        if (timeEl && parts[2]) {
            timeEl.textContent = parts[2];
        }
    }

    render() {
        const isPaused = this.speed === 0;
        const formatted = formatDateTime(this.simulatedTime);
        // e.g., "Jun 2, 2026, 09:12:00 PM" -> Date: "Jun 2, 2026", Time: "09:12:00 PM"
        const parts = formatted.split(', ');
        const dateStr = (parts[0] && parts[1]) ? `${parts[0]}, ${parts[1]}` : formatted;
        const timeStr = parts[2] || '';

        this.container.innerHTML = `
            <!-- Left Side: Ticking Clock -->
            <div class="sim-time-display">
                <div class="sim-clock-card">
                    <span class="clock-icon-pulsing">${getUIIcon('clock')}</span>
                    <div>
                        <div class="sim-date" style="font-size: 0.8rem; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.05em;">Simulated Date</div>
                        <div style="display: flex; align-items: baseline; gap: 0.5rem;">
                            <span class="sim-date">${dateStr}</span>
                            <span class="sim-time" style="font-family: monospace; color: var(--color-cyan); font-weight: bold;">${timeStr}</span>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right Side: Controls -->
            <div class="sim-controls">
                <!-- Multipliers -->
                <span style="font-size: 0.75rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Time Speed:</span>
                <button class="speed-btn ${this.speed === 0 ? 'active' : ''}" data-speed="0">PAUSE</button>
                <button class="speed-btn ${this.speed === 1 ? 'active' : ''}" data-speed="1">1x</button>
                <button class="speed-btn ${this.speed === 3600 ? 'active' : ''}" data-speed="3600">1 Hr/s</button>
                <button class="speed-btn ${this.speed === 86400 ? 'active' : ''}" data-speed="86400">1 Day/s</button>

                <div style="width: 1px; height: 24px; background: var(--border-color); margin: 0 0.5rem;"></div>

                <!-- Shortcuts -->
                <button class="btn btn-secondary btn-sm" id="btn-skip-1d" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">
                    +1 Day
                </button>
                <button class="btn btn-secondary btn-sm" id="btn-force-cron" title="Trigger Hour Sentinel Scan" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">
                    Scan Now
                </button>
                <button class="btn btn-danger btn-sm" id="btn-reset-sim" title="Reset Data" style="padding: 0.4rem 0.8rem; font-size: 0.8rem;">
                    Reset
                </button>
            </div>
        `;

        this.bindEvents();
    }

    bindEvents() {
        // Speed select click listeners
        this.container.querySelectorAll('.speed-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const spd = parseInt(btn.getAttribute('data-speed'), 10);
                this.setSpeed(spd);
            });
        });

        // Skip 1 day listener
        const skipBtn = this.container.querySelector('#btn-skip-1d');
        if (skipBtn) {
            skipBtn.addEventListener('click', () => {
                this.skipDays(1);
            });
        }

        // Force cron scan
        const cronBtn = this.container.querySelector('#btn-force-cron');
        if (cronBtn) {
            cronBtn.addEventListener('click', () => {
                this.callbacks.onCronTrigger(this.simulatedTime);
                // Trigger visual feedback
                cronBtn.textContent = 'Scanning...';
                cronBtn.style.color = 'var(--color-green)';
                setTimeout(() => {
                    cronBtn.textContent = 'Scan Now';
                    cronBtn.style.color = '';
                }, 800);
            });
        }

        // Reset system data
        const resetBtn = this.container.querySelector('#btn-reset-sim');
        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
                if (confirm('Are you sure you want to reset all subscription data, alerts, and simulation time back to initial default settings?')) {
                    this.callbacks.onResetData();
                }
            });
        }
    }
}
