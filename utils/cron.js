import { getNextBillingDate } from './dateUtils.js';

/**
 * Simulates a backend hourly Cron job scanner that checks for upcoming renewals
 * @param {object} db - Database operations module
 * @param {number} simTime - Current simulated time in ms
 * @param {object} Toast - In-app Toast notifier class
 * @param {function} onAlertTriggered - Callback to refresh active view if alerts fired
 */
export function runCronScan(db, simTime, Toast, onAlertTriggered) {
    const state = db.getState();
    const items = state.items;
    let alertFired = false;
    
    items.forEach(item => {
        if (item.type === 'trial') {
            const expiry = new Date(item.expiryDate);
            const kill = new Date(item.killDate);
            
            // Scenario 1: Reached Kill Date (24h before trial expiry)
            const alertKey = `trial-kill-${item.id}`;
            if (simTime >= kill.getTime() && simTime < expiry.getTime() && !state.processedAlerts[alertKey]) {
                // Add Email
                db.addSentinelAlert({
                    type: 'email',
                    itemId: item.id,
                    itemName: item.name,
                    subject: `Warning: Your free trial for ${item.name} expires tomorrow`,
                    body: `Hi,\n\nWarning: Your free trial for ${item.name} is set to expire tomorrow. You will be automatically charged ₹${item.cost.toFixed(0)} on your payment method (${item.paymentMethod}).\n\nTo save you from digging through complex settings menus, click this direct cancellation link to terminate the trial safely now:\n${item.cancelUrl}\n\nSincerely,\nSub-Subtract Sentinel Engine`,
                    timestamp: simTime
                });

                // Add SMS
                db.addSentinelAlert({
                    type: 'sms',
                    itemId: item.id,
                    itemName: item.name,
                    body: `Warning: Your free trial for ${item.name} expires tomorrow. You will be charged ₹${item.cost.toFixed(0)}. Direct cancellation link: ${item.cancelUrl}`,
                    timestamp: simTime
                });
                
                db.addProcessedAlert(alertKey, simTime);
                alertFired = true;
                
                Toast.show(
                    `Sentinel Alert: Free Trial Expiry!`,
                    `Your free trial for ${item.name} expires tomorrow. A ₹${item.cost.toFixed(0)} recurring charge is imminent. Direct link sent to inbox/phone.`,
                    'danger',
                    8000
                );
            }
            
            // Scenario 2: Expiration date crossed (Billed!)
            const renewKey = `trial-expired-${item.id}`;
            if (simTime >= expiry.getTime() && !state.processedAlerts[renewKey]) {
                db.addSentinelAlert({
                    type: 'push',
                    itemId: item.id,
                    itemName: item.name,
                    body: `Alert: Free trial for ${item.name} expired. Recurring cost of ₹${item.cost.toFixed(0)}/mo has commenced.`,
                    timestamp: simTime
                });
                
                db.addProcessedAlert(renewKey, simTime);
                alertFired = true;
                
                Toast.show(
                    `Financial Leak Warning!`,
                    `Your free trial for ${item.name} expired. Monthly billing of ₹${item.cost.toFixed(0)} has officially started.`,
                    'warning',
                    8000
                );
            }
            
        } else if (item.type === 'subscription') {
            // Scenario 3: Monthly subscription renewal warning (24h before billing day)
            const billingDate = getNextBillingDate(item.billingDay, simTime);
            const diffMs = billingDate.getTime() - simTime;
            const diffHours = diffMs / (1000 * 60 * 60);
            
            // Billing year/month label to isolate monthly processed triggers
            const monthKey = `${billingDate.getFullYear()}-${billingDate.getMonth() + 1}`;
            const alertKey = `sub-warn-${item.id}-${monthKey}`;
            
            if (diffHours > 0 && diffHours <= 24 && !state.processedAlerts[alertKey]) {
                // Add Email
                db.addSentinelAlert({
                    type: 'email',
                    itemId: item.id,
                    itemName: item.name,
                    subject: `Sentinel Warning: Subscription renewal for ${item.name} in 24 hours`,
                    body: `Hi,\n\nThis is a notification that your subscription for ${item.name} is scheduled to auto-renew in 24 hours on ${billingDate.toLocaleDateString()}.\n\nYou will be billed ₹${item.cost.toFixed(0)} on your payment method: ${item.paymentMethod}.\n\nIf you no longer wish to maintain this service, pause or cancel it directly here:\n${item.cancelUrl}\n\nSincerely,\nSub-Subtract Sentinel Engine`,
                    timestamp: simTime
                });

                // Add Push
                db.addSentinelAlert({
                    type: 'push',
                    itemId: item.id,
                    itemName: item.name,
                    body: `Sentinel Warning: ${item.name} auto-renews tomorrow. You will be charged ₹${item.cost.toFixed(0)}.`,
                    timestamp: simTime
                });
                
                db.addProcessedAlert(alertKey, simTime);
                alertFired = true;
                
                Toast.show(
                    `Upcoming Renewal Warning`,
                    `${item.name} will renew tomorrow for ₹${item.cost.toFixed(0)}. Direct cancel link sent to inbox.`,
                    'warning',
                    7000
                );
            }
        }
    });

    if (alertFired && onAlertTriggered) {
        onAlertTriggered();
    }
}
