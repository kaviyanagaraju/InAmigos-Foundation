/**
 * Database and State Management using LocalStorage
 */

// Popular presets with details, brand icon key, and direct cancellation URL
export const SUBSCRIPTION_PRESETS = [
    { id: 'netflix', name: 'Netflix', defaultCost: 649, type: 'subscription', icon: 'netflix', cancelUrl: 'https://www.netflix.com/cancelplan' },
    { id: 'spotify', name: 'Spotify', defaultCost: 119, type: 'subscription', icon: 'spotify', cancelUrl: 'https://www.spotify.com/account/subscription/cancel/' },
    { id: 'amazon-prime', name: 'Amazon Prime', defaultCost: 179, type: 'subscription', icon: 'amazon', cancelUrl: 'https://www.amazon.com/gp/primecentral' },
    { id: 'youtube-premium', name: 'YouTube Premium', defaultCost: 189, type: 'subscription', icon: 'youtube', cancelUrl: 'https://www.youtube.com/paid_memberships' },
    { id: 'adobe-cc', name: 'Adobe Creative Cloud', defaultCost: 4230, type: 'subscription', icon: 'adobe', cancelUrl: 'https://adminconsole.adobe.com/' },
    { id: 'disney-plus', name: 'Disney+', defaultCost: 299, type: 'subscription', icon: 'disney', cancelUrl: 'https://www.disneyplus.com/account/cancel-subscription' },
    { id: 'apple-tv', name: 'Apple TV+', defaultCost: 99, type: 'subscription', icon: 'apple', cancelUrl: 'https://support.apple.com/HT202039' },
    { id: 'chatgpt-plus', name: 'ChatGPT Plus', defaultCost: 1699, type: 'subscription', icon: 'chatgpt', cancelUrl: 'https://chatgpt.com/#settings/Billing' },
    { id: 'canva', name: 'Canva Pro', defaultCost: 999, type: 'trial', icon: 'canva', cancelUrl: 'https://www.canva.com/settings/billing-and-membership' },
    { id: 'gym', name: 'Gym Membership', defaultCost: 1500, type: 'subscription', icon: 'gym', cancelUrl: 'https://www.planetfitness.com/about-planet-fitness/customer-service/cancel-membership' }
];

const LOCAL_STORAGE_KEY = 'sub_subtract_db_v1';

// Initial default state loaded on first launch to make the application immediately interactive
const DEFAULT_STATE = {
    simulatedTime: new Date('2026-06-02T21:12:00').getTime(), // Fixed initial simulated time based on user session
    simSpeed: 0, // 0 = Paused, 1 = 1x (1 second = 1 second), 60 = 1 hour/min, etc.
    activeView: 'dashboard',
    
    // Household members
    members: [
        { id: 'member-1', name: 'You (Owner)', isMe: true },
        { id: 'member-2', name: 'Sarah', isMe: false }
    ],

    // Subscriptions inventory (mix of active monthly and trials) — costs in INR
    items: [
        {
            id: 'item-1',
            name: 'Netflix Premium',
            icon: 'netflix',
            cost: 649,
            billingDay: 15,
            paymentMethod: 'Visa Card (4242)',
            ownerId: 'member-1',
            type: 'subscription',
            cancelUrl: 'https://www.netflix.com/cancelplan',
            createdAt: new Date('2026-05-01T10:00:00').getTime()
        },
        {
            id: 'item-2',
            name: 'Netflix Standard',
            icon: 'netflix',
            cost: 499,
            billingDay: 12,
            paymentMethod: 'Sarah\'s Mastercard',
            ownerId: 'member-2',
            type: 'subscription',
            cancelUrl: 'https://www.netflix.com/cancelplan',
            createdAt: new Date('2026-05-05T12:00:00').getTime()
        },
        {
            id: 'item-3',
            name: 'Spotify Premium',
            icon: 'spotify',
            cost: 119,
            billingDay: 20,
            paymentMethod: 'Visa Card (4242)',
            ownerId: 'member-1',
            type: 'subscription',
            cancelUrl: 'https://www.spotify.com/account/subscription/cancel/',
            createdAt: new Date('2026-04-15T09:00:00').getTime()
        },
        {
            id: 'item-4',
            name: 'Spotify Premium',
            icon: 'spotify',
            cost: 119,
            billingDay: 18,
            paymentMethod: 'Sarah\'s Mastercard',
            ownerId: 'member-2',
            type: 'subscription',
            cancelUrl: 'https://www.spotify.com/account/subscription/cancel/',
            createdAt: new Date('2026-05-02T14:00:00').getTime()
        },
        {
            id: 'item-5',
            name: 'Adobe Creative Cloud',
            icon: 'adobe',
            cost: 4230,
            billingDay: 5,
            paymentMethod: 'Visa Card (4242)',
            ownerId: 'member-1',
            type: 'subscription',
            cancelUrl: 'https://adminconsole.adobe.com/',
            createdAt: new Date('2026-03-01T08:00:00').getTime()
        },
        {
            id: 'item-6',
            name: 'Gym Membership Trial',
            icon: 'gym',
            cost: 1500,
            type: 'trial',
            durationDays: 7,
            startDate: '2026-06-01T00:00:00', // Started yesterday relative to June 2
            expiryDate: '2026-06-08T00:00:00',
            killDate: '2026-06-07T00:00:00', // Kill date is 24h warning
            paymentMethod: 'Visa Card (4242)',
            ownerId: 'member-1',
            cancelUrl: 'https://www.planetfitness.com/about-planet-fitness/customer-service/cancel-membership',
            createdAt: new Date('2026-06-01T08:00:00').getTime()
        }
    ],

    // Usage logs to demonstrate audit cost per use (Netflix & Spotify have logs, Adobe has 0)
    usageLogs: [
        // Spotify uses (You)
        { itemId: 'item-3', timestamp: new Date('2026-05-10T08:00:00').getTime() },
        { itemId: 'item-3', timestamp: new Date('2026-05-15T19:00:00').getTime() },
        { itemId: 'item-3', timestamp: new Date('2026-05-20T09:30:00').getTime() },
        { itemId: 'item-3', timestamp: new Date('2026-05-25T14:20:00').getTime() },
        { itemId: 'item-3', timestamp: new Date('2026-05-30T18:00:00').getTime() },
        
        // Netflix Premium uses (You)
        { itemId: 'item-1', timestamp: new Date('2026-05-12T20:00:00').getTime() },
        { itemId: 'item-1', timestamp: new Date('2026-05-18T21:15:00').getTime() },
        { itemId: 'item-1', timestamp: new Date('2026-05-28T22:30:00').getTime() }
        // Adobe Premium uses: NONE (This forces infinite audit alert)
    ],

    // Simulated communications inbox / sentinel logs
    sentinelAlerts: [
        {
            id: 'alert-1',
            type: 'email',
            itemId: 'item-2',
            itemName: 'Netflix Standard',
            subject: 'Sentinel Warning: Subscription Renewal in 24 Hours',
            body: `Hi Sarah,\n\nThis is your Sub-Subtract Sentinel Alert. Your subscription for Netflix Standard will auto-renew tomorrow, June 12th. You will be charged ₹499.\n\nIf you no longer use this service, you can cancel it directly here: https://www.netflix.com/cancelplan\n\nThanks,\nSub-Subtract Sentinel`,
            timestamp: new Date('2026-05-11T12:00:00').getTime(),
            read: true
        }
    ],

    // Track when alerts were last processed to avoid firing duplicate alerts for the same event
    processedAlerts: {}
};

// Initialize or get db state
let state = { ...DEFAULT_STATE };

export function loadState() {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
        try {
            const parsed = JSON.parse(raw);
            state = { ...DEFAULT_STATE, ...parsed };
        } catch (e) {
            console.error('Failed to parse localStorage db, resetting to default', e);
            state = { ...DEFAULT_STATE };
        }
    } else {
        saveState();
    }
    return state;
}

export function saveState() {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
}

export function getState() {
    return state;
}

/**
 * Reset database to default mock data
 */
export function resetDatabase() {
    state = { 
        ...DEFAULT_STATE,
        // Make fresh timestamps based on current local time
        simulatedTime: new Date('2026-06-02T21:12:00').getTime()
    };
    saveState();
    return state;
}

// State manipulation operations
export function updateSimulatedTime(newTime) {
    state.simulatedTime = newTime;
    saveState();
}

export function updateSimSpeed(newSpeed) {
    state.simSpeed = newSpeed;
    saveState();
}

export function setActiveView(view) {
    state.activeView = view;
    saveState();
}

export function addItem(item) {
    const newItem = {
        id: 'item-' + Math.random().toString(36).substr(2, 9),
        createdAt: Date.now(),
        ...item
    };
    state.items.push(newItem);
    saveState();
    return newItem;
}

export function deleteItem(id) {
    state.items = state.items.filter(item => item.id !== id);
    // clean usage logs and processed alerts for this item
    state.usageLogs = state.usageLogs.filter(log => log.itemId !== id);
    saveState();
}

export function addMember(name) {
    const newMember = {
        id: 'member-' + Math.random().toString(36).substr(2, 9),
        name,
        isMe: false
    };
    state.members.push(newMember);
    saveState();
    return newMember;
}

export function logUsage(itemId, timestamp) {
    state.usageLogs.push({
        itemId,
        timestamp: timestamp || state.simulatedTime
    });
    saveState();
}

export function addSentinelAlert(alert) {
    const newAlert = {
        id: 'alert-' + Math.random().toString(36).substr(2, 9),
        read: false,
        ...alert
    };
    state.sentinelAlerts.unshift(newAlert); // Add to beginning of inbox
    saveState();
    return newAlert;
}

export function markAlertAsRead(alertId) {
    const alert = state.sentinelAlerts.find(a => a.id === alertId);
    if (alert) {
        alert.read = true;
        saveState();
    }
}

export function markAllAlertsAsRead() {
    state.sentinelAlerts.forEach(a => a.read = true);
    saveState();
}

export function addProcessedAlert(key, simulatedTime) {
    state.processedAlerts[key] = simulatedTime;
    saveState();
}

/**
 * Resolves a household duplicate by removing the Sarah/duplicate subscription 
 * or suggesting family bundle updates.
 */
export function resolveDuplicate(duplicateGroup) {
    if (duplicateGroup.type === 'spotify') {
        // Resolve Spotify duplicate by deleting the two individual subscriptions
        // and adding a Family subscription for Owner (You)
        const spotifyIds = duplicateGroup.items.map(i => i.id);
        state.items = state.items.filter(item => !spotifyIds.includes(item.id));
        
        addItem({
            name: 'Spotify Family Plan',
            icon: 'spotify',
            cost: 179,
            billingDay: 20,
            paymentMethod: 'Shared Visa Card (4242)',
            ownerId: 'member-1', // Owned by main user, shared with household
            type: 'subscription',
            cancelUrl: 'https://www.spotify.com/account/subscription/cancel/',
            createdAt: state.simulatedTime
        });
    } else if (duplicateGroup.type === 'netflix') {
        // Netflix duplicate - keep Netflix Premium, remove Sarah's Netflix Standard
        const standardItem = duplicateGroup.items.find(i => i.name.includes('Standard'));
        if (standardItem) {
            deleteItem(standardItem.id);
        } else {
            // fallback delete one of them
            deleteItem(duplicateGroup.items[1].id);
        }
    }
    saveState();
}
