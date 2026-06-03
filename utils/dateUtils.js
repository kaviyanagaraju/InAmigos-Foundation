/**
 * Date and Time Utilities for Sub-Subtract Simulation Engine
 */

/**
 * Calculates trial expiry date from a starting date and duration in days
 * @param {Date|string|number} startDate 
 * @param {number} durationDays 
 * @returns {Date}
 */
export function calculateExpiryDate(startDate, durationDays) {
    const start = new Date(startDate);
    const expiry = new Date(start.getTime());
    expiry.setDate(start.getDate() + parseInt(durationDays, 10));
    return expiry;
}

/**
 * Calculates the "Kill Date" (grace period limit), which is exactly 24 hours before expiration
 * @param {Date|string|number} expiryDate 
 * @returns {Date}
 */
export function calculateKillDate(expiryDate) {
    const expiry = new Date(expiryDate);
    const killDate = new Date(expiry.getTime());
    killDate.setDate(expiry.getDate() - 1); // exactly 1 day (24 hours) earlier
    return killDate;
}

/**
 * Computes difference in milliseconds between two dates
 * @param {Date} date1 
 * @param {Date} date2 
 * @returns {number}
 */
export function getMsDifference(date1, date2) {
    return new Date(date1).getTime() - new Date(date2).getTime();
}

/**
 * Checks if date1 is on or after date2
 * @param {Date} date1 
 * @param {Date} date2 
 * @returns {boolean}
 */
export function isAfterOrEqual(date1, date2) {
    return new Date(date1).getTime() >= new Date(date2).getTime();
}

/**
 * Formats a Date object into a readable date and time string
 * @param {Date|string} date 
 * @returns {string}
 */
export function formatDateTime(date) {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: true
    });
}

/**
 * Formats a Date object into a short date string (e.g., "Jun 10, 2026")
 * @param {Date|string} date 
 * @returns {string}
 */
export function formatDateShort(date) {
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    return d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

/**
 * Gets the next monthly billing date for a subscription based on current simulated time
 * @param {number} billingDay 
 * @param {Date|string} currentSimulatedDate 
 * @returns {Date}
 */
export function getNextBillingDate(billingDay, currentSimulatedDate) {
    const current = new Date(currentSimulatedDate);
    const year = current.getFullYear();
    const month = current.getMonth(); // 0-indexed (Jan = 0)
    
    // Create billing date for current month
    let billingDate = new Date(year, month, billingDay, 0, 0, 0);
    
    // If current simulated date has already passed the billing date in this month, billing is next month
    if (current.getTime() >= billingDate.getTime()) {
        billingDate = new Date(year, month + 1, billingDay, 0, 0, 0);
    }
    
    return billingDate;
}

/**
 * Returns difference in days (as a float) between two dates
 * @param {Date|string} futureDate 
 * @param {Date|string} pastDate 
 * @returns {number}
 */
export function getRemainingDays(futureDate, pastDate) {
    const diffMs = new Date(futureDate).getTime() - new Date(pastDate).getTime();
    return Math.max(0, diffMs / (1000 * 60 * 60 * 24));
}
