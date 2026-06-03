import * as db from './utils/db.js';
import { Sidebar } from './components/sidebar.js';
import { Simulator } from './components/simulator.js';
import { AddSubscriptionModal } from './components/modal.js';
import { Dashboard } from './components/dashboard.js';
import { HouseholdMap } from './components/household.js';
import { CostPerUseAudit } from './components/audit.js';
import { SentinelAlertsCenter, Toast } from './components/alerts.js';
import { CancellationRegistry } from './components/registry.js';
import { runCronScan } from './utils/cron.js';

class App {
    constructor() {
        // 1. Initialize State
        this.state = db.loadState();
        
        // 2. DOM Mount Points
        this.sidebarContainer = document.getElementById('sidebar-container');
        this.simulatorBarContainer = document.getElementById('simulator-bar-container');
        this.mainContentContainer = document.getElementById('main-content');
        this.modalContainer = document.getElementById('modal-container');
        
        // 3. Instantiate Components
        this.sidebar = new Sidebar(this.sidebarContainer, (view) => this.switchView(view));
        
        this.simulator = new Simulator(this.simulatorBarContainer, this.state, {
            onTimeUpdate: (newTime, speed) => this.handleTimeUpdate(newTime, speed),
            onCronTrigger: (simTime) => this.handleCronTrigger(simTime),
            onResetData: () => this.handleResetData()
        });

        this.modal = new AddSubscriptionModal(this.modalContainer, {
            onSubmit: (item) => this.handleAddExpense(item)
        });

        this.dashboard = new Dashboard(this.mainContentContainer, {
            onOpenAddModal: () => this.modal.show(this.state.simulatedTime, this.state.members),
            onLogUsage: (id) => this.handleLogUsage(id),
            onDelete: (id) => this.handleDeleteExpense(id)
        });

        this.household = new HouseholdMap(this.mainContentContainer, {
            onAddMember: (name) => this.handleAddMember(name),
            onResolveDuplicate: (group) => this.handleResolveDuplicate(group),
            onDeleteMember: (id) => this.handleDeleteMember(id)
        });

        this.audit = new CostPerUseAudit(this.mainContentContainer, {
            onLogUsage: (id) => this.handleLogUsage(id),
            onCancelSub: (id) => this.handleDeleteExpense(id)
        });

        this.alerts = new SentinelAlertsCenter(this.mainContentContainer);

        this.registry = new CancellationRegistry(this.mainContentContainer, {
            onAddLink: (name, url) => this.handleAddCancelLink(name, url)
        });

        // 4. Global Event Listeners
        window.addEventListener('alertRead', (e) => {
            db.markAlertAsRead(e.detail.id);
            this.state = db.getState();
        });

        // 5. Initial Render
        this.renderApp();
    }

    renderApp() {
        // Sidebar & Simulator
        this.sidebar.render(this.state.activeView);
        this.simulator.render();
        
        // Active Main Content View
        this.renderActiveView();
    }

    renderActiveView() {
        const { activeView, items, usageLogs, members, simulatedTime, sentinelAlerts } = this.state;
        
        switch (activeView) {
            case 'dashboard':
                this.dashboard.render(items, usageLogs, members, simulatedTime);
                break;
            case 'household':
                this.household.render(members, items);
                break;
            case 'audit':
                this.audit.render(items, usageLogs, members, simulatedTime);
                break;
            case 'sentinel':
                this.alerts.render(sentinelAlerts);
                break;
            case 'registry':
                this.registry.render(items);
                break;
            default:
                this.dashboard.render(items, usageLogs, members, simulatedTime);
        }
    }

    switchView(view) {
        db.setActiveView(view);
        this.state = db.getState();
        this.sidebar.render(this.state.activeView);
        this.renderActiveView();
    }

    refreshActiveView() {
        this.state = db.getState();
        this.renderActiveView();
    }

    /* --- Event Handlers --- */

    handleTimeUpdate(newTime, speed) {
        db.updateSimulatedTime(newTime);
        db.updateSimSpeed(speed);
        this.state = db.getState();
    }

    handleCronTrigger(simTime) {
        runCronScan(db, simTime, Toast, () => this.refreshActiveView());
    }

    handleResetData() {
        db.resetDatabase();
        this.state = db.getState();
        this.simulator.updateTime(this.state.simulatedTime);
        this.simulator.setSpeed(0);
        Toast.show(
            'System Database Reset',
            'All subscriptions, trials, usage audits, and alerts have been restored to initial defaults.',
            'info'
        );
        this.renderApp();
    }

    handleAddExpense(item) {
        const added = db.addItem(item);
        this.state = db.getState();
        Toast.show(
            item.type === 'trial' ? 'Free Trial Tracked' : 'Subscription Tracked',
            `Started tracking "${item.name}" for ₹${item.cost.toFixed(0)}/mo. Sentinel protection is active.`,
            'success'
        );
        this.renderActiveView();
    }

    handleDeleteExpense(id) {
        const item = this.state.items.find(i => i.id === id);
        db.deleteItem(id);
        this.state = db.getState();
        if (item) {
            Toast.show(
                'Sentinel Stopped',
                `Stopped surveillance for "${item.name}". Removed all usage and billing checks.`,
                'info'
            );
        }
        this.renderActiveView();
    }

    handleLogUsage(id) {
        db.logUsage(id, this.state.simulatedTime);
        this.state = db.getState();
        const item = this.state.items.find(i => i.id === id);
        Toast.show(
            'Usage Logged',
            `Recorded interaction with "${item ? item.name : 'Subscription'}". True utility cost-per-use recalculated.`,
            'success'
        );
        this.renderActiveView();
    }

    handleAddMember(name) {
        db.addMember(name);
        this.state = db.getState();
        Toast.show(
            'Household Member Linked',
            `Linked profile "${name}". Optimization checks extended to their expenses.`,
            'success'
        );
        this.renderActiveView();
    }

    handleDeleteMember(id) {
        const member = this.state.members.find(m => m.id === id);
        db.deleteMember(id);
        this.state = db.getState();
        if (member) {
            Toast.show(
                'Household Member Unlinked',
                `Unlinked profile "${member.name}" and removed all their tracked expenses.`,
                'info'
            );
        }
        this.renderActiveView();
    }

    handleResolveDuplicate(group) {
        db.resolveDuplicate(group);
        this.state = db.getState();
        Toast.show(
            'Expenses Consolidated!',
            `Redundant ${group.name} billing merged. Shared household budget optimized.`,
            'success'
        );
        this.renderActiveView();
    }

    handleAddCancelLink(name, url) {
        // In this implementation, custom registered links get captured in presets.
        // Let's create a custom preset entry or capture it in db presets.
        db.SUBSCRIPTION_PRESETS.push({
            id: name.toLowerCase().replace(/\s+/g, '-'),
            name,
            defaultCost: 299,
            type: 'subscription',
            icon: 'generic',
            cancelUrl: url
        });
        this.state = db.getState();
        this.renderActiveView();
    }
}

// Bootstrap Application
document.addEventListener('DOMContentLoaded', () => {
    window.app = new App();
});
