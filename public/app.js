// Global variables
let socket;
let currentPage = 'dashboard';
let robots = [];
let tasks = [];
let systemStats = {};
let warehouse = {};
let activityLog = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    initializeSocket();
    initializeNavigation();
    initializeCanvas();
    loadInitialData();
    setupEventListeners();
});

// Socket.IO initialization
function initializeSocket() {
    socket = io();
    
    socket.on('connect', function() {
        console.log('Connected to server');
        updateSystemStatus(true);
    });
    
    socket.on('disconnect', function() {
        console.log('Disconnected from server');
        updateSystemStatus(false);
    });
    
    let lastUpdateTime = 0;
    socket.on('dashboard-update', function(data) {
        const now = Date.now();
        
        // Throttle updates to prevent excessive re-rendering
        if (now - lastUpdateTime < 1000) { // Limit to 1 update per second
            return;
        }
        lastUpdateTime = now;
        
        // Check if data actually changed before updating
        const robotsChanged = JSON.stringify(robots) !== JSON.stringify(data.robots);
        const tasksChanged = JSON.stringify(tasks) !== JSON.stringify(data.tasks);
        const statsChanged = JSON.stringify(systemStats) !== JSON.stringify(data.systemStats);
        
        if (robotsChanged || tasksChanged || statsChanged) {
            robots = data.robots;
            tasks = data.tasks;
            systemStats = data.systemStats;
            warehouse = data.warehouse;
            
            // Use requestAnimationFrame for smooth updates
            requestAnimationFrame(() => {
                if (robotsChanged) {
                    updateDashboard();
                    updateRobotPositions();
                }
                if (tasksChanged || robotsChanged) {
                    updateAllPages();
                }
            });
        }
    });
}

// Navigation handling
function initializeNavigation() {
    const navItems = document.querySelectorAll('.nav-item');
    
    navItems.forEach(item => {
        item.addEventListener('click', function() {
            const page = this.dataset.page;
            navigateToPage(page);
        });
    });
}

function navigateToPage(page) {
    // Update active nav item
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    document.querySelector(`[data-page="${page}"]`).classList.add('active');
    
    // Hide all pages
    document.querySelectorAll('.page-content').forEach(pageContent => {
        pageContent.classList.add('hidden');
    });
    
    // Show selected page
    document.getElementById(`${page}-page`).classList.remove('hidden');
    
    // Update page title and breadcrumb
    updatePageHeader(page);
    
    currentPage = page;
    
    // Load page-specific data
    loadPageData(page);
}

function updatePageHeader(page) {
    const pageTitle = document.querySelector('.page-title');
    const currentPageSpan = document.querySelector('.current-page');
    
    const pageTitles = {
        dashboard: 'Dashboard',
        tasks: 'Task Assignment',
        robots: 'Robot Fleet',
        simulation: 'Live Simulation',
        analytics: 'Analytics & Performance',
        maintenance: 'Maintenance Management',
        picklists: 'Pick Lists',
        billing: 'Billing & Orders',
        charging: 'Battery Status',
        admin: 'Admin Panel'
    };
    
    pageTitle.textContent = pageTitles[page];
    currentPageSpan.textContent = pageTitles[page];
}

// Canvas initialization
function initializeCanvas() {
    const canvas = document.getElementById('warehouse-canvas');
    const ctx = canvas.getContext('2d');
    
    // Set canvas size
    canvas.width = 800;
    canvas.height = 500;
    
    // Initial draw
    drawWarehouse(ctx, canvas.width, canvas.height);
}

// Load initial data
async function loadInitialData() {
    try {
        const [dashboardResponse, medicinesResponse] = await Promise.all([
            fetch('/api/dashboard'),
            fetch('/api/medicines')
        ]);
        
        const data = await dashboardResponse.json();
        const medicines = await medicinesResponse.json();
        
        robots = data.robots;
        tasks = data.tasks;
        systemStats = data.systemStats;
        warehouse = data.warehouse;
        
        updateDashboard();
        populateRoomSelect();
        populateMedicineSelect(medicines);
        setupMedicineChangeHandler();
    } catch (error) {
        console.error('Error loading initial data:', error);
        showNotification('Error loading data', 'error');
    }
}

// Update system status indicator
function updateSystemStatus(online) {
    const statusIndicator = document.querySelector('.status-indicator');
    const statusText = document.querySelector('.system-status span');
    
    if (online) {
        statusIndicator.classList.add('online');
        statusIndicator.classList.remove('offline');
        statusText.textContent = 'System Online';
    } else {
        statusIndicator.classList.remove('online');
        statusIndicator.classList.add('offline');
        statusText.textContent = 'System Offline';
    }
}

// Dashboard updates
function updateDashboard() {
    updateStatsCards();
    updateRobotStatusList();
    updateActivityFeed();
    drawWarehouseWithRobots();
}

let lastStatsUpdate = {};

function updateStatsCards() {
    const newStats = {
        activeRobots: systemStats.robotsActive || 0,
        totalRobots: robots.length || 0,
        completedTasks: systemStats.totalTasksCompleted || 0,
        completionRate: tasks.length > 0 ? Math.round((systemStats.totalTasksCompleted / tasks.length) * 100) : 0,
        totalDistance: Math.round(systemStats.totalDistanceTraveled || 0),
        avgEfficiency: Math.round(systemStats.averageEfficiency || 0),
        avgBattery: Math.round(systemStats.averageBatteryLevel || 0),
        robotsCharging: robots.filter(r => r.status === 'charging').length,
        maintenanceNeeded: systemStats.robotsNeedingMaintenance || 0,
        operatingHours: Math.round(systemStats.totalOperatingHours || 0),
        avgTime: Math.round(systemStats.averageTaskTime || 0),
        pendingTasks: tasks.filter(t => t.status !== 'completed').length
    };
    
    // Only update elements that have actually changed
    Object.keys(newStats).forEach(key => {
        if (lastStatsUpdate[key] !== newStats[key]) {
            const element = getStatsElement(key);
            if (element) {
                element.textContent = formatStatsValue(key, newStats[key]);
            }
        }
    });
    
    lastStatsUpdate = newStats;
}

function getStatsElement(key) {
    const elementMap = {
        activeRobots: 'active-robots',
        totalRobots: 'total-robots',
        completedTasks: 'completed-tasks',
        completionRate: 'completion-rate',
        totalDistance: 'total-distance',
        avgEfficiency: 'avg-efficiency',
        avgBattery: 'avg-battery',
        robotsCharging: 'robots-charging',
        maintenanceNeeded: 'maintenance-needed',
        operatingHours: 'operating-hours',
        avgTime: 'avg-time',
        pendingTasks: 'pending-tasks'
    };
    
    return document.getElementById(elementMap[key]);
}

function formatStatsValue(key, value) {
    switch (key) {
        case 'completionRate':
        case 'avgEfficiency':
        case 'avgBattery':
            return `${value}%`;
        case 'totalDistance':
            return `${value}m`;
        case 'operatingHours':
            return `${value}h`;
        case 'avgTime':
            return `${value}s`;
        default:
            return value;
    }
}

let robotStatusUpdateTimeout = null;

function updateRobotStatusList() {
    // Debounce updates to prevent excessive DOM manipulation
    if (robotStatusUpdateTimeout) {
        clearTimeout(robotStatusUpdateTimeout);
    }
    
    robotStatusUpdateTimeout = setTimeout(() => {
        const container = document.getElementById('robot-status-list');
        if (!container) return;
        
        // Check if we need to rebuild or just update
        const existingItems = container.querySelectorAll('.robot-status-item');
        
        if (existingItems.length !== robots.length) {
            // Rebuild if count changed
            container.innerHTML = '';
            robots.forEach(robot => {
                const robotItem = createRobotStatusItem(robot);
                container.appendChild(robotItem);
            });
        } else {
            // Update existing items
            robots.forEach((robot, index) => {
                const existingItem = existingItems[index];
                if (existingItem) {
                    updateRobotStatusItem(existingItem, robot);
                }
            });
        }
    }, 100); // 100ms debounce
}

function updateRobotStatusItem(element, robot) {
    const batteryFill = element.querySelector('.battery-fill');
    const batteryText = element.querySelector('.battery-indicator span');
    const statusBadge = element.querySelector('.status-badge');
    const tempSpan = element.querySelector('.temperature-indicator span');
    const efficiencySpan = element.querySelector('.efficiency-mini span');
    
    if (batteryFill) {
        batteryFill.style.width = `${robot.battery}%`;
        batteryFill.className = `battery-fill ${robot.battery > 60 ? 'high' : robot.battery > 30 ? 'medium' : 'low'}`;
    }
    if (batteryText) batteryText.textContent = `${Math.round(robot.battery)}%`;
    if (statusBadge) {
        statusBadge.textContent = robot.status;
        statusBadge.className = `status-badge ${robot.status.toLowerCase()}`;
    }
    if (tempSpan) tempSpan.textContent = `${Math.round(robot.temperature)}°C`;
    if (efficiencySpan) efficiencySpan.textContent = `${Math.round(robot.efficiency || 0)}% eff`;
}

function createRobotStatusItem(robot) {
    const item = document.createElement('div');
    item.className = `robot-status-item ${robot.status}`;
    
    const batteryClass = robot.battery > 60 ? 'high' : robot.battery > 30 ? 'medium' : 'low';
    const statusClass = robot.status.toLowerCase();
    const tempClass = robot.temperature > 35 ? 'hot' : robot.temperature > 30 ? 'warm' : 'normal';
    
    item.innerHTML = `
        <div class="robot-info">
            <div class="robot-avatar">${robot.id.split('-')[1]}</div>
            <div class="robot-details">
                <h4>${robot.name || robot.id}</h4>
                <p class="robot-type">${robot.type || 'Standard'}</p>
                <p class="robot-location">${robot.location ? robot.location.zone : 'Unknown'}</p>
            </div>
        </div>
        <div class="robot-status">
            <span class="status-badge ${statusClass}">${robot.status}</span>
            <div class="robot-metrics-mini">
                <div class="battery-indicator">
                    <span>${Math.round(robot.battery)}%</span>
                    <div class="battery-bar">
                        <div class="battery-fill ${batteryClass}" style="width: ${robot.battery}%"></div>
                    </div>
                </div>
                <div class="temperature-indicator ${tempClass}">
                    <i class="fas fa-thermometer-half"></i>
                    <span>${Math.round(robot.temperature)}°C</span>
                </div>
                <div class="efficiency-mini">
                    <span>${Math.round(robot.efficiency || 0)}% eff</span>
                </div>
            </div>
        </div>
    `;
    
    return item;
}

function updateActivityFeed() {
    const container = document.getElementById('activity-feed');
    
    // Generate activity based on robot status changes
    const activities = generateActivityFeed();
    
    container.innerHTML = '';
    activities.slice(0, 10).forEach(activity => {
        const activityItem = createActivityItem(activity);
        container.appendChild(activityItem);
    });
}

function generateActivityFeed() {
    const activities = [];
    
    robots.forEach(robot => {
        if (robot.status === 'moving' && robot.currentTask) {
            activities.push({
                type: 'info',
                title: `${robot.id} assigned task`,
                description: `Picking ${robot.currentTask.item}`,
                time: 'Just now'
            });
        }
        
        if (robot.status === 'charging') {
            activities.push({
                type: 'warning',
                title: `${robot.id} charging`,
                description: `Battery at ${robot.battery}%`,
                time: '2 min ago'
            });
        }
        
        if (robot.tasksCompleted > 0) {
            activities.push({
                type: 'success',
                title: `${robot.id} completed task`,
                description: `Total: ${robot.tasksCompleted} tasks`,
                time: '5 min ago'
            });
        }
    });
    
    return activities.slice(0, 10);
}

function createActivityItem(activity) {
    const item = document.createElement('div');
    item.className = 'activity-item';
    
    item.innerHTML = `
        <div class="activity-icon ${activity.type}">
            <i class="fas fa-${activity.type === 'success' ? 'check' : activity.type === 'warning' ? 'exclamation' : 'info'}"></i>
        </div>
        <div class="activity-content">
            <h5>${activity.title}</h5>
            <p>${activity.description}</p>
            <div class="activity-time">${activity.time}</div>
        </div>
    `;
    
    return item;
}

// Warehouse drawing functions
function drawWarehouse(ctx, width, height) {
    // Clear canvas
    ctx.clearRect(0, 0, width, height);
    
    // Scale factor
    const scaleX = width / warehouse.width;
    const scaleY = height / warehouse.height;
    
    // Draw background
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, width, height);
    
    // Draw rooms
    if (warehouse.rooms) {
        warehouse.rooms.forEach(room => {
            drawRoom(ctx, room, scaleX, scaleY);
        });
    }
    
    // Draw charging station
    if (warehouse.chargingStation) {
        drawChargingStation(ctx, warehouse.chargingStation, scaleX, scaleY);
    }
    
    // Draw obstacles
    if (warehouse.obstacles) {
        warehouse.obstacles.forEach(obstacle => {
            drawObstacle(ctx, obstacle, scaleX, scaleY);
        });
    }
}

let lastCanvasUpdate = 0;
let animationFrameId = null;

function drawWarehouseWithRobots() {
    const canvas = document.getElementById('warehouse-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    const now = Date.now();
    
    // Throttle canvas updates to 30 FPS max
    if (now - lastCanvasUpdate < 33) {
        return;
    }
    
    // Cancel previous animation frame if pending
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
    }
    
    animationFrameId = requestAnimationFrame(() => {
        // Clear canvas efficiently
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Redraw warehouse
        drawWarehouse(ctx, canvas.width, canvas.height);
        
        // Draw robots
        const scaleX = canvas.width / warehouse.width;
        const scaleY = canvas.height / warehouse.height;
        
        robots.forEach(robot => {
            drawRobot(ctx, robot, scaleX, scaleY);
        });
        
        lastCanvasUpdate = now;
        animationFrameId = null;
    });
}

function drawRoom(ctx, room, scaleX, scaleY) {
    const x = room.x * scaleX;
    const y = room.y * scaleY;
    const width = room.width * scaleX;
    const height = room.height * scaleY;
    
    // Room background
    ctx.fillStyle = room.name === 'Billing Area' ? '#fef3c7' : '#e0f2fe';
    ctx.fillRect(x, y, width, height);
    
    // Room border
    ctx.strokeStyle = room.name === 'Billing Area' ? '#f59e0b' : '#0891b2';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    
    // Room label
    ctx.fillStyle = '#374151';
    ctx.font = 'bold 12px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(room.name, x + width/2, y + height/2);
}

function drawChargingStation(ctx, station, scaleX, scaleY) {
    const x = station.x * scaleX;
    const y = station.y * scaleY;
    const width = station.width * scaleX;
    const height = station.height * scaleY;
    
    // Charging station background
    ctx.fillStyle = '#dcfce7';
    ctx.fillRect(x, y, width, height);
    
    // Charging station border
    ctx.strokeStyle = '#16a34a';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    
    // Charging icon
    ctx.fillStyle = '#16a34a';
    ctx.font = '20px FontAwesome';
    ctx.textAlign = 'center';
    ctx.fillText('⚡', x + width/2, y + height/2 + 7);
}

function drawObstacle(ctx, obstacle, scaleX, scaleY) {
    const x = obstacle.x * scaleX;
    const y = obstacle.y * scaleY;
    const width = obstacle.width * scaleX;
    const height = obstacle.height * scaleY;
    
    ctx.fillStyle = '#6b7280';
    ctx.fillRect(x, y, width, height);
    
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, y, width, height);
}

function drawRobot(ctx, robot, scaleX, scaleY) {
    const x = robot.x * scaleX;
    const y = robot.y * scaleY;
    const radius = 12;
    
    // Robot body
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 2 * Math.PI);
    
    // Color based on status - only highlight when actively working
    let color = '#6b7280'; // default idle gray
    
    // Only show colored status if robot has an active task
    if (robot.currentTask && robot.status !== 'idle') {
        switch (robot.status) {
            case 'moving':
                color = '#3b82f6'; // blue for moving
                break;
            case 'picking':
                color = '#10b981'; // green for picking
                break;
            case 'delivering':
            case 'moving_to_billing':
                color = '#8b5cf6'; // purple for delivering
                break;
            case 'charging':
                color = '#f59e0b'; // orange for charging
                break;
            case 'maintenance':
                color = '#ef4444'; // red for maintenance
                break;
            default:
                color = '#6b7280'; // gray for idle
        }
    } else if (robot.status === 'charging') {
        color = '#f59e0b'; // orange for charging (even without task)
    } else if (robot.status === 'maintenance') {
        color = '#ef4444'; // red for maintenance
    }
    
    ctx.fillStyle = color;
    ctx.fill();
    
    // Robot border - highlight active robots
    ctx.strokeStyle = robot.currentTask ? '#ffffff' : '#d1d5db';
    ctx.lineWidth = robot.currentTask ? 3 : 2;
    ctx.stroke();
    
    // Robot ID
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px Inter';
    ctx.textAlign = 'center';
    ctx.fillText(robot.id.split('-')[1], x, y + 3);
    
    // Battery indicator
    const batteryWidth = 20;
    const batteryHeight = 4;
    const batteryX = x - batteryWidth/2;
    const batteryY = y + radius + 5;
    
    // Battery background
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(batteryX, batteryY, batteryWidth, batteryHeight);
    
    // Battery fill
    const batteryFillWidth = (robot.battery / 100) * batteryWidth;
    ctx.fillStyle = robot.battery > 30 ? '#10b981' : '#ef4444';
    ctx.fillRect(batteryX, batteryY, batteryFillWidth, batteryHeight);
    
    // Draw path if robot is moving
    if (robot.path && robot.path.length > 0) {
        drawRobotPath(ctx, robot, scaleX, scaleY);
    }
    
    // Draw task indicator for active robots
    if (robot.currentTask) {
        drawTaskIndicator(ctx, robot, x, y, radius);
    }
    
    // Draw waiting indicator for robots at billing area
    if (robot.location && robot.location.zone === 'Billing & Dispatch' && robot.status === 'idle') {
        drawWaitingIndicator(ctx, robot, x, y, radius);
    }
}

function drawTaskIndicator(ctx, robot, x, y, radius) {
    // Small pulsing dot to indicate active task
    const indicatorRadius = 4;
    const indicatorX = x + radius - 2;
    const indicatorY = y - radius + 2;
    
    ctx.beginPath();
    ctx.arc(indicatorX, indicatorY, indicatorRadius, 0, 2 * Math.PI);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
}

function drawWaitingIndicator(ctx, robot, x, y, radius) {
    // Small blue dot to indicate waiting at billing area
    const indicatorRadius = 3;
    const indicatorX = x - radius + 2;
    const indicatorY = y - radius + 2;
    
    ctx.beginPath();
    ctx.arc(indicatorX, indicatorY, indicatorRadius, 0, 2 * Math.PI);
    ctx.fillStyle = '#3b82f6';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Add "READY" text below robot
    ctx.fillStyle = '#3b82f6';
    ctx.font = 'bold 8px Inter';
    ctx.textAlign = 'center';
    ctx.fillText('READY', x, y + radius + 20);
}

function drawRobotPath(ctx, robot, scaleX, scaleY) {
    if (robot.path.length < 2) return;
    
    ctx.beginPath();
    ctx.moveTo(robot.x * scaleX, robot.y * scaleY);
    
    robot.path.forEach(point => {
        ctx.lineTo(point.x * scaleX, point.y * scaleY);
    });
    
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
}

// Task management
function setupEventListeners() {
    // Task form submission
    const taskForm = document.getElementById('task-form');
    if (taskForm) {
        taskForm.addEventListener('submit', handleTaskSubmission);
    }
    
    // Fullscreen map
    const fullscreenBtn = document.getElementById('fullscreen-map');
    if (fullscreenBtn) {
        fullscreenBtn.addEventListener('click', toggleFullscreenMap);
    }
}

async function handleTaskSubmission(e) {
    e.preventDefault();
    
    const taskData = {
        itemId: document.getElementById('medicine-select').value,
        roomId: document.getElementById('room-select').value,
        rackNumber: document.getElementById('rack-number').value,
        quantity: parseInt(document.getElementById('quantity-input').value) || 1,
        customer: document.getElementById('customer-input').value || 'City Pharmacy',
        priority: document.getElementById('priority-select').value
    };
    
    // Show loading state
    const submitBtn = e.target.querySelector('button[type="submit"]');
    const originalText = submitBtn.innerHTML;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Assigning Task...';
    submitBtn.disabled = true;
    
    try {
        const response = await fetch('/api/tasks', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(taskData)
        });
        
        if (response.ok) {
            const result = await response.json();
            showNotification(result.message || `Medicine picking task assigned to ${result.robot.name}`, 'success');
            e.target.reset();
            
            // Reset form
            document.getElementById('quantity-input').value = '1';
            document.getElementById('customer-input').value = 'City Pharmacy';
            document.getElementById('medicine-info').style.display = 'none';
            document.getElementById('total-weight').value = '';
            
            updateActiveTasksList();
            
            // Start task timer display
            startTaskTimer(result.task);
        } else {
            const error = await response.json();
            console.log('Task creation failed:', error);
            
            if (error.robotStatus) {
                console.log('Robot status:', error.robotStatus);
                showNotification(`${error.error}\nRobot Status: ${error.robotStatus.map(r => `${r.id}: ${r.status} (${r.battery}%)`).join(', ')}`, 'error');
            } else {
                showNotification(error.error || 'Failed to create task', 'error');
            }
        }
    } catch (error) {
        console.error('Error creating task:', error);
        showNotification('Network error', 'error');
    } finally {
        // Restore button state
        submitBtn.innerHTML = originalText;
        submitBtn.disabled = false;
    }
}

function populateRoomSelect() {
    const select = document.getElementById('room-select');
    if (!select || !warehouse.rooms) return;
    
    select.innerHTML = '<option value="">Select Storage Room</option>';
    
    // Only show storage rooms (first 10 rooms)
    warehouse.rooms.slice(0, 10).forEach(room => {
        const option = document.createElement('option');
        option.value = room.id;
        option.textContent = room.name;
        select.appendChild(option);
    });
}

function populateMedicineSelect(medicines) {
    const select = document.getElementById('medicine-select');
    if (!select) return;
    
    select.innerHTML = '<option value="">Select Medicine</option>';
    
    // Group medicines by category
    const categories = {};
    medicines.forEach(medicine => {
        if (!categories[medicine.category]) {
            categories[medicine.category] = [];
        }
        categories[medicine.category].push(medicine);
    });
    
    // Create optgroups for each category
    Object.keys(categories).forEach(category => {
        const optgroup = document.createElement('optgroup');
        optgroup.label = category;
        
        categories[category].forEach(medicine => {
            const option = document.createElement('option');
            option.value = medicine.id;
            option.textContent = medicine.name;
            option.dataset.weight = medicine.weight;
            option.dataset.category = medicine.category;
            option.dataset.room = medicine.room;
            optgroup.appendChild(option);
        });
        
        select.appendChild(optgroup);
    });
}

function setupMedicineChangeHandler() {
    const medicineSelect = document.getElementById('medicine-select');
    const medicineInfo = document.getElementById('medicine-info');
    const categorySpan = document.getElementById('medicine-category');
    const weightSpan = document.getElementById('medicine-weight');
    const roomSelect = document.getElementById('room-select');
    const quantityInput = document.getElementById('quantity-input');
    const totalWeightInput = document.getElementById('total-weight');
    
    if (!medicineSelect) return;
    
    medicineSelect.addEventListener('change', function() {
        const selectedOption = this.options[this.selectedIndex];
        
        if (selectedOption.value) {
            const weight = parseFloat(selectedOption.dataset.weight);
            const category = selectedOption.dataset.category;
            const roomId = selectedOption.dataset.room;
            
            // Show medicine info
            medicineInfo.style.display = 'block';
            categorySpan.textContent = category;
            weightSpan.textContent = `${weight}kg per unit`;
            
            // Auto-select the correct room
            roomSelect.value = roomId;
            
            // Update total weight calculation
            updateTotalWeight();
        } else {
            medicineInfo.style.display = 'none';
            totalWeightInput.value = '';
        }
    });
    
    quantityInput.addEventListener('input', updateTotalWeight);
}

function updateTotalWeight() {
    const medicineSelect = document.getElementById('medicine-select');
    const quantityInput = document.getElementById('quantity-input');
    const totalWeightInput = document.getElementById('total-weight');
    
    const selectedOption = medicineSelect.options[medicineSelect.selectedIndex];
    
    if (selectedOption.value && quantityInput.value) {
        const unitWeight = parseFloat(selectedOption.dataset.weight);
        const quantity = parseInt(quantityInput.value);
        const totalWeight = (unitWeight * quantity * 1000).toFixed(0); // Convert to grams
        
        totalWeightInput.value = `${totalWeight}g`;
    } else {
        totalWeightInput.value = '';
    }
}

let taskListUpdateTimeout = null;

function updateActiveTasksList() {
    // Debounce task list updates to prevent flickering
    if (taskListUpdateTimeout) {
        clearTimeout(taskListUpdateTimeout);
    }
    
    taskListUpdateTimeout = setTimeout(() => {
        const container = document.getElementById('active-tasks-list');
        if (!container) return;
        
        // Get current task IDs
        const currentTaskIds = Array.from(container.children).map(item => item.dataset.taskId);
        const newTaskIds = tasks.map(task => task.id);
        
        // Only rebuild if tasks have been added or removed
        const needsRebuild = currentTaskIds.length !== newTaskIds.length || 
                            !currentTaskIds.every(id => newTaskIds.includes(id));
        
        if (needsRebuild) {
            // Clear existing timers
            activeTimers.forEach((timerId, taskId) => {
                clearInterval(timerId);
            });
            activeTimers.clear();
            
            // Rebuild the list
            container.innerHTML = '';
            
            tasks.forEach(task => {
                const taskItem = createTaskItem(task);
                container.appendChild(taskItem);
                
                // Start timer for active tasks
                if (task.status !== 'completed') {
                    // Delay timer start to prevent immediate flickering
                    setTimeout(() => {
                        startTaskTimer(task);
                    }, 100);
                }
            });
        }
    }, 200); // 200ms debounce
}

function createTaskItem(task) {
    const item = document.createElement('div');
    item.className = 'task-item enhanced-task';
    item.dataset.taskId = task.id;
    
    // Calculate progress based on phase
    let progress = 0;
    let phaseText = '';
    
    switch (task.phase || task.status) {
        case 'moving_to_rack':
            progress = Math.min(25, task.phaseProgress || 0);
            phaseText = 'Moving to Rack';
            break;
        case 'picking':
            progress = 25 + Math.min(50, task.phaseProgress || 0);
            phaseText = 'Picking Medicine';
            break;
        case 'moving_to_billing':
            progress = 75 + Math.min(25, task.phaseProgress || 0);
            phaseText = 'Moving to Billing';
            break;
        case 'completed':
            progress = 100;
            phaseText = 'Completed';
            break;
        default:
            progress = 0;
            phaseText = 'Initializing';
    }
    
    const timeElapsed = task.startedAt ? Math.round((Date.now() - new Date(task.startedAt)) / 1000) : 0;
    const timeRemaining = Math.max(0, (task.estimatedTime || 0) - timeElapsed);
    
    item.innerHTML = `
        <div class="task-header">
            <div class="task-main-info">
                <div class="task-title">${task.itemName || task.item}</div>
                <div class="task-meta">
                    ${task.room || `Room ${task.roomId}`} • Rack ${task.rackNumber} • ${task.robotName || task.robotId}
                </div>
                <div class="task-category">${task.category || 'Medicine'}</div>
            </div>
            <div class="task-badges">
                <span class="task-priority ${task.priority}">${task.priority}</span>
                <span class="status-badge ${task.phase || task.status}">${phaseText}</span>
            </div>
        </div>
        
        <div class="task-timer-section">
            <div class="timer-display">
                <div class="timer-item">
                    <span class="timer-label">Elapsed</span>
                    <span class="timer-value" id="elapsed-${task.id}">${formatTime(timeElapsed)}</span>
                </div>
                <div class="timer-item">
                    <span class="timer-label">Remaining</span>
                    <span class="timer-value" id="remaining-${task.id}">${formatTime(timeRemaining)}</span>
                </div>
                <div class="timer-item">
                    <span class="timer-label">Total Est.</span>
                    <span class="timer-value">${formatTime(task.estimatedTime || 0)}</span>
                </div>
            </div>
        </div>
        
        <div class="task-details">
            <div class="task-detail-item">
                <div class="task-detail-label">Weight</div>
                <div class="task-detail-value">${task.weight ? (task.weight >= 1000 ? (task.weight/1000).toFixed(1) + 'kg' : task.weight + 'g') : 'N/A'}</div>
            </div>
            <div class="task-detail-item">
                <div class="task-detail-label">Quantity</div>
                <div class="task-detail-value">${task.quantity || 1} units</div>
            </div>
            <div class="task-detail-item">
                <div class="task-detail-label">Customer</div>
                <div class="task-detail-value">${task.customer || 'N/A'}</div>
            </div>
            <div class="task-detail-item">
                <div class="task-detail-label">Phase</div>
                <div class="task-detail-value">${phaseText}</div>
            </div>
        </div>
        
        <div class="task-progress">
            <div class="progress-bar animated">
                <div class="progress-fill" style="width: ${progress}%"></div>
                <div class="progress-glow" style="left: ${progress}%"></div>
            </div>
            <div class="progress-text">${Math.round(progress)}% Complete</div>
        </div>
        
        <div class="phase-indicators">
            <div class="phase-indicator ${progress >= 25 ? 'completed' : progress > 0 ? 'active' : ''}">
                <i class="fas fa-route"></i>
                <span>Move to Rack</span>
            </div>
            <div class="phase-indicator ${progress >= 75 ? 'completed' : progress > 25 ? 'active' : ''}">
                <i class="fas fa-box"></i>
                <span>Pick Medicine</span>
            </div>
            <div class="phase-indicator ${progress >= 100 ? 'completed' : progress > 75 ? 'active' : ''}">
                <i class="fas fa-shipping-fast"></i>
                <span>To Billing</span>
            </div>
        </div>
    `;
    
    return item;
}

function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
}

// Store animation states to prevent overlapping animations
const animationStates = new Map();

function animatePercentage(element, start, end, duration) {
    const elementId = element.id || element.className;
    
    // Cancel existing animation for this element
    if (animationStates.has(elementId)) {
        cancelAnimationFrame(animationStates.get(elementId));
    }
    
    const startTime = performance.now();
    const difference = end - start;
    
    function updatePercentage(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        
        // Use smoother easing function
        const easeProgress = progress < 0.5 
            ? 2 * progress * progress 
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;
            
        const currentValue = Math.round(start + (difference * easeProgress));
        
        element.textContent = `${currentValue}% Complete`;
        
        if (progress < 1) {
            const animId = requestAnimationFrame(updatePercentage);
            animationStates.set(elementId, animId);
        } else {
            animationStates.delete(elementId);
        }
    }
    
    const animId = requestAnimationFrame(updatePercentage);
    animationStates.set(elementId, animId);
}

// Store active timers to prevent duplicates
const activeTimers = new Map();

function startTaskTimer(task) {
    // Clear existing timer if any
    if (activeTimers.has(task.id)) {
        clearInterval(activeTimers.get(task.id));
    }
    
    let lastProgressUpdate = 0;
    
    const timerId = setInterval(() => {
        const elapsedElement = document.getElementById(`elapsed-${task.id}`);
        const remainingElement = document.getElementById(`remaining-${task.id}`);
        
        if (!elapsedElement || !remainingElement) {
            clearInterval(timerId);
            activeTimers.delete(task.id);
            return;
        }
        
        const timeElapsed = Math.round((Date.now() - new Date(task.startedAt)) / 1000);
        const timeRemaining = Math.max(0, (task.estimatedTime || 0) - timeElapsed);
        
        // Update timer display every second (but smoothly)
        elapsedElement.textContent = formatTime(timeElapsed);
        remainingElement.textContent = formatTime(timeRemaining);
        
        // Update progress every second for smooth progression
        if (timeElapsed - lastProgressUpdate >= 1) { // Update progress every 1 second
            const taskElement = document.querySelector(`[data-task-id="${task.id}"]`);
            if (taskElement) {
                requestAnimationFrame(() => {
                    updateTaskProgress(taskElement, task, timeElapsed);
                });
            }
            lastProgressUpdate = timeElapsed;
        }
        
        // Clear timer when task is completed
        if (timeRemaining <= 0 || task.status === 'completed' || task.phase === 'completed') {
            clearInterval(timerId);
            activeTimers.delete(task.id);
            
            // Final update to ensure 100% completion
            const taskElement = document.querySelector(`[data-task-id="${task.id}"]`);
            if (taskElement) {
                const progressBar = taskElement.querySelector('.progress-fill');
                const progressText = taskElement.querySelector('.progress-text');
                const progressGlow = taskElement.querySelector('.progress-glow');
                
                if (progressBar) {
                    progressBar.style.width = '100%';
                    progressBar.style.background = 'var(--success-color)';
                }
                if (progressText) {
                    progressText.textContent = '100% Complete';
                }
                if (progressGlow) {
                    progressGlow.style.left = '100%';
                }
                
                taskElement.classList.add('task-completed');
                updatePhaseIndicators(taskElement, 'completed', 100);
            }
        }
    }, 1000);
    
    activeTimers.set(task.id, timerId);
}

// Store last known states to prevent unnecessary updates
const taskStates = new Map();

function updateTaskProgress(taskElement, task, timeElapsed) {
    const progressBar = taskElement.querySelector('.progress-fill');
    const progressText = taskElement.querySelector('.progress-text');
    const progressGlow = taskElement.querySelector('.progress-glow');
    
    if (!progressBar) return;
    
    const taskId = task.id;
    const lastState = taskStates.get(taskId) || {};
    
    // Simple time-based progress calculation
    let progress = 0;
    let currentPhase = 'moving_to_rack';
    
    // Check if task is completed first
    if (task.status === 'completed' || task.phase === 'completed') {
        progress = 100;
        currentPhase = 'completed';
    } else {
        // Calculate progress purely based on elapsed time vs estimated time
        const totalEstimatedTime = task.estimatedTime || 60; // Default 60 seconds if no estimate
        progress = Math.min(100, (timeElapsed / totalEstimatedTime) * 100);
        
        // Determine current phase based on progress percentage
        if (progress < 33) {
            currentPhase = 'moving_to_rack';
        } else if (progress < 66) {
            currentPhase = 'picking';
        } else if (progress < 100) {
            currentPhase = 'moving_to_billing';
        } else {
            currentPhase = 'completed';
            progress = 100;
        }
    }
    
    progress = Math.max(0, Math.min(100, progress));
    
    // Update every time for smooth progression
    const progressDiff = Math.abs(progress - (lastState.progress || 0));
    const phaseChanged = currentPhase !== lastState.phase;
    
    if (progressDiff > 0.1 || phaseChanged) { // Update for any small change
        // Update progress bar with smooth transition
        progressBar.style.width = `${progress}%`;
        progressText.textContent = `${Math.round(progress)}% Complete`;
        
        if (progressGlow) {
            progressGlow.style.left = `${progress}%`;
        }
        
        // Update phase indicators when phase changes
        if (phaseChanged) {
            updatePhaseIndicators(taskElement, currentPhase, progress);
        }
        
        // Add completion styling
        if (progress >= 100) {
            taskElement.classList.add('task-completed');
            progressBar.style.background = 'var(--success-color)';
            currentPhase = 'completed';
        }
        
        // Store current state
        taskStates.set(taskId, {
            progress: progress,
            phase: currentPhase,
            lastUpdate: Date.now()
        });
    }
}

function updatePhaseIndicators(taskElement, currentPhase, progress) {
    const phaseIndicators = taskElement.querySelectorAll('.phase-indicator');
    
    // Remove all existing classes first
    phaseIndicators.forEach(indicator => {
        indicator.classList.remove('active', 'completed', 'pulse-animation');
    });
    
    // Handle completed task - all phases should be green
    if (currentPhase === 'completed' || progress >= 100) {
        phaseIndicators.forEach(indicator => {
            indicator.classList.add('completed');
        });
        return;
    }
    
    // Apply new states based on current phase
    phaseIndicators.forEach((indicator, index) => {
        const phaseNames = ['moving_to_rack', 'picking', 'moving_to_billing'];
        const currentPhaseIndex = phaseNames.indexOf(currentPhase);
        
        if (currentPhaseIndex === -1) {
            // Unknown phase, mark all as completed if progress is 100%
            if (progress >= 100) {
                indicator.classList.add('completed');
            }
            return;
        }
        
        if (index < currentPhaseIndex) {
            // Completed phases
            indicator.classList.add('completed');
        } else if (index === currentPhaseIndex) {
            // Current active phase
            if (progress >= 100) {
                // If progress is 100%, mark as completed instead of active
                indicator.classList.add('completed');
            } else {
                indicator.classList.add('active');
                // Add subtle pulse only for active phase
                indicator.classList.add('pulse-animation');
            }
        }
        // Future phases remain without classes (default state)
    });
}

// Robot management functions
async function sendRobotCommand(robotId, command) {
    try {
        const response = await fetch(`/api/robots/${robotId}/command`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ command })
        });
        
        if (response.ok) {
            showNotification(`Command ${command} sent to ${robotId}`, 'success');
        } else {
            const error = await response.json();
            showNotification(error.error || 'Command failed', 'error');
        }
    } catch (error) {
        console.error('Error sending command:', error);
        showNotification('Network error', 'error');
    }
}

// Quick action functions
function pauseAllRobots() {
    robots.forEach(robot => {
        if (robot.status === 'moving') {
            sendRobotCommand(robot.id, 'pause');
        }
    });
}

function resumeAllRobots() {
    robots.forEach(robot => {
        if (robot.status === 'idle' && robot.currentTask) {
            sendRobotCommand(robot.id, 'resume');
        }
    });
}

function chargeAllRobots() {
    robots.forEach(robot => {
        if (robot.battery < 50 && robot.status === 'idle') {
            sendRobotCommand(robot.id, 'charge');
        }
    });
}

// Page-specific data loading
function loadPageData(page) {
    switch (page) {
        case 'robots':
            updateRobotsPage();
            break;
        case 'tasks':
            updateActiveTasksList();
            break;
        case 'simulation':
            initializeSimulationCanvas();
            break;
        case 'analytics':
            updateAnalyticsPage();
            break;
        case 'maintenance':
            updateMaintenancePage();
            break;
        case 'billing':
            updateBillingPage();
            break;
        case 'charging':
            updateChargingPage();
            break;
        case 'admin':
            updateAdminPage();
            break;
        case 'picklists':
            updatePickListsPage();
            break;
    }
}

async function updatePickListsPage() {
    const container = document.getElementById('picklists-container');
    if (!container) return;
    
    try {
        const response = await fetch('/api/picklists');
        const pickLists = await response.json();
        
        container.innerHTML = `
            <div class="picklists-header">
                <div class="debug-controls" style="margin-bottom: 1rem;">
                    <button class="btn info" onclick="testPickListAPI()">
                        <i class="fas fa-bug"></i> Test API
                    </button>
                    <button class="btn secondary" onclick="console.log('Pick Lists:', pickLists)">
                        <i class="fas fa-list"></i> Log Data
                    </button>
                </div>
                <div class="picklists-stats">
                    <div class="stat-item">
                        <span class="stat-number">${pickLists.length}</span>
                        <span class="stat-label">Total Pick Lists</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${pickLists.filter(p => p.status === 'pending').length}</span>
                        <span class="stat-label">Pending</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${pickLists.filter(p => p.status === 'in_progress').length}</span>
                        <span class="stat-label">In Progress</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-number">${pickLists.filter(p => p.status === 'completed').length}</span>
                        <span class="stat-label">Completed</span>
                    </div>
                </div>
            </div>
            
            <div class="picklists-grid">
                ${pickLists.length === 0 ? 
                    '<div class="empty-state"><p>No pick lists created yet. Click "Create Pick List" to get started.</p></div>' :
                    pickLists.map(pickList => createPickListCard(pickList)).join('')
                }
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p>Error loading pick lists</p>';
    }
}

function createPickListCard(pickList) {
    const totalItems = pickList.items.reduce((sum, item) => sum + item.quantity, 0);
    const completedItems = pickList.items.filter(item => item.status === 'picked').reduce((sum, item) => sum + item.quantity, 0);
    const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    
    const statusColors = {
        pending: 'var(--warning-color)',
        in_progress: 'var(--primary-color)',
        completed: 'var(--success-color)',
        cancelled: 'var(--danger-color)'
    };
    
    return `
        <div class="picklist-card" data-picklist-id="${pickList.id}" data-status="${pickList.status}">
            <div class="card-header">
                <div class="picklist-info">
                    <h3>${pickList.name}</h3>
                    <div class="picklist-meta">
                        <span class="priority-badge ${pickList.priority}">${pickList.priority.toUpperCase()}</span>
                        <span class="status-badge ${pickList.status}">${pickList.status.replace('_', ' ').toUpperCase()}</span>
                    </div>
                </div>
                <div class="picklist-actions">
                    <button class="btn-icon" onclick="viewPickListDetails('${pickList.id}')" title="View Details">
                        <i class="fas fa-eye"></i>
                    </button>
                    <button class="btn-icon" onclick="editPickList('${pickList.id}')" title="Edit">
                        <i class="fas fa-edit"></i>
                    </button>
                </div>
            </div>
            
            <div class="card-content">
                <div class="picklist-summary">
                    <div class="summary-item">
                        <i class="fas fa-boxes"></i>
                        <span>${pickList.items.length} Items (${totalItems} units)</span>
                    </div>
                    <div class="summary-item">
                        <i class="fas fa-user"></i>
                        <span>${pickList.customer || 'Multiple Customers'}</span>
                    </div>
                    <div class="summary-item">
                        <i class="fas fa-calendar"></i>
                        <span>Created: ${new Date(pickList.createdAt).toLocaleDateString()}</span>
                    </div>
                    ${pickList.dueDate ? `
                        <div class="summary-item">
                            <i class="fas fa-clock"></i>
                            <span>Due: ${new Date(pickList.dueDate).toLocaleDateString()}</span>
                        </div>
                    ` : ''}
                </div>
                
                <div class="progress-section">
                    <div class="progress-header">
                        <span>Progress</span>
                        <span>${progress}%</span>
                    </div>
                    <div class="progress-bar">
                        <div class="progress-fill" style="width: ${progress}%; background: ${statusColors[pickList.status]}"></div>
                    </div>
                </div>
                
                <div class="picklist-items-preview">
                    <h4>Items Preview:</h4>
                    <div class="items-list">
                        ${pickList.items.slice(0, 3).map(item => `
                            <div class="item-preview">
                                <span class="item-name">${item.medicineName}</span>
                                <span class="item-quantity">${item.quantity} units</span>
                                <span class="item-status ${item.status}">${item.status}</span>
                            </div>
                        `).join('')}
                        ${pickList.items.length > 3 ? `<div class="more-items">+${pickList.items.length - 3} more items</div>` : ''}
                    </div>
                </div>
                
                <div class="picklist-controls">
                    ${pickList.status === 'pending' ? `
                        <button class="btn primary" onclick="startPickList('${pickList.id}')">
                            <i class="fas fa-play"></i> Start Picking
                        </button>
                        <button class="btn info" onclick="assignRobotsToPickList('${pickList.id}')">
                            <i class="fas fa-robot"></i> Assign Robots
                        </button>
                    ` : ''}
                    ${pickList.status === 'in_progress' ? `
                        <button class="btn warning" onclick="pausePickList('${pickList.id}')">
                            <i class="fas fa-pause"></i> Pause
                        </button>
                        <button class="btn success" onclick="completePickList('${pickList.id}')">
                            <i class="fas fa-check"></i> Complete
                        </button>
                    ` : ''}
                    ${pickList.status === 'completed' ? `
                        <button class="btn success" onclick="generatePickListReport('${pickList.id}')">
                            <i class="fas fa-file-pdf"></i> Generate Report
                        </button>
                    ` : ''}
                    <button class="btn secondary" onclick="duplicatePickList('${pickList.id}')">
                        <i class="fas fa-copy"></i> Duplicate
                    </button>
                    ${pickList.status !== 'in_progress' ? `
                        <button class="btn danger" onclick="deletePickList('${pickList.id}')">
                            <i class="fas fa-trash"></i> Delete
                        </button>
                    ` : ''}
                </div>
            </div>
        </div>
    `;
}

async function updateMaintenancePage() {
    const container = document.getElementById('maintenance-container');
    if (!container) return;
    
    try {
        const response = await fetch('/api/maintenance');
        const maintenanceData = await response.json();
        
        const maintenanceGrid = container.querySelector('.maintenance-grid');
        if (maintenanceGrid) {
            maintenanceGrid.innerHTML = maintenanceData.map(robot => `
                <div class="maintenance-card ${robot.maintenanceScheduled ? 'needs-maintenance' : ''}">
                    <div class="card-header">
                        <h3>${robot.name}</h3>
                        <span class="robot-type">${robot.type}</span>
                    </div>
                    <div class="card-content">
                        <div class="maintenance-metrics">
                            <div class="metric">
                                <label>Operating Hours</label>
                                <span>${robot.operatingHours}h</span>
                            </div>
                            <div class="metric">
                                <label>Temperature</label>
                                <span class="${robot.temperature > 35 ? 'warning' : ''}">${robot.temperature}°C</span>
                            </div>
                            <div class="metric">
                                <label>Efficiency</label>
                                <span>${robot.efficiency}%</span>
                            </div>
                            <div class="metric">
                                <label>Error Count</label>
                                <span class="${robot.errorCount > 3 ? 'warning' : ''}">${robot.errorCount}</span>
                            </div>
                        </div>
                        <div class="maintenance-status">
                            <p>Last Maintenance: ${new Date(robot.lastMaintenance).toLocaleDateString()}</p>
                            <p>Recommended: <span class="${robot.maintenanceScheduled ? 'warning' : 'success'}">${robot.recommendedAction}</span></p>
                        </div>
                        ${robot.maintenanceScheduled ? 
                            `<button class="btn warning" onclick="performMaintenance('${robot.id}')">Schedule Maintenance</button>` : 
                            '<span class="status-good">✓ Good Condition</span>'
                        }
                    </div>
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading maintenance data:', error);
        const maintenanceGrid = container.querySelector('.maintenance-grid');
        if (maintenanceGrid) {
            maintenanceGrid.innerHTML = '<p>Error loading maintenance data</p>';
        }
    }
}

async function performMaintenance(robotId) {
    try {
        const response = await fetch(`/api/maintenance/${robotId}`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showNotification('Maintenance scheduled successfully', 'success');
            updateMaintenancePage();
        } else {
            showNotification('Error scheduling maintenance', 'error');
        }
    } catch (error) {
        showNotification('Network error', 'error');
    }
}

async function scheduleAllMaintenance() {
    const robotsNeedingMaintenance = robots.filter(r => r.maintenanceScheduled);
    
    for (const robot of robotsNeedingMaintenance) {
        await performMaintenance(robot.id);
    }
    
    showNotification(`Maintenance scheduled for ${robotsNeedingMaintenance.length} robots`, 'success');
}

async function refreshAnalytics() {
    showNotification('Refreshing analytics data...', 'info');
    await updateAnalyticsPage();
    showNotification('Analytics data refreshed', 'success');
}

async function emergencyStop() {
    try {
        const activeRobots = robots.filter(r => r.status === 'moving');
        for (const robot of activeRobots) {
            await sendRobotCommand(robot.id, 'pause');
        }
        showNotification(`Emergency stop executed for ${activeRobots.length} robots`, 'warning');
    } catch (error) {
        showNotification('Error executing emergency stop', 'error');
    }
}

async function resumeAll() {
    try {
        const pausedRobots = robots.filter(r => r.status === 'idle' && r.currentTask);
        for (const robot of pausedRobots) {
            await sendRobotCommand(robot.id, 'resume');
        }
        showNotification(`Resumed operations for ${pausedRobots.length} robots`, 'success');
    } catch (error) {
        showNotification('Error resuming operations', 'error');
    }
}

async function resetSystem() {
    if (confirm('Are you sure you want to reset the entire system? This will stop all robots and clear current tasks.')) {
        try {
            // This would need a backend endpoint to handle system reset
            showNotification('System reset initiated...', 'warning');
            // For now, just reload the page
            setTimeout(() => location.reload(), 2000);
        } catch (error) {
            showNotification('Error resetting system', 'error');
        }
    }
}

function updateRobotsPage() {
    const container = document.getElementById('robots-grid');
    if (!container) return;
    
    // Only update if robots data has actually changed
    const currentRobotIds = Array.from(container.children).map(card => card.dataset.robotId);
    const newRobotIds = robots.map(robot => robot.id);
    
    // Check if we need to rebuild the entire grid
    const needsRebuild = currentRobotIds.length !== newRobotIds.length || 
                        !currentRobotIds.every(id => newRobotIds.includes(id));
    
    if (needsRebuild) {
        container.innerHTML = '';
        robots.forEach(robot => {
            const robotCard = createRobotCard(robot);
            container.appendChild(robotCard);
        });
    } else {
        // Just update existing cards
        robots.forEach(robot => {
            updateExistingRobotCard(robot);
        });
    }
}

function updateExistingRobotCard(robot) {
    const existingCard = document.querySelector(`[data-robot-id="${robot.id}"]`);
    if (!existingCard) return;
    
    // Update dynamic content without rebuilding the entire card
    const batteryElement = existingCard.querySelector('.metric-value[data-type="battery"]');
    const tasksElement = existingCard.querySelector('.metric-value[data-type="tasks"]');
    const distanceElement = existingCard.querySelector('.metric-value[data-type="distance"]');
    const efficiencyElement = existingCard.querySelector('.metric-value[data-type="efficiency"]');
    const statusElement = existingCard.querySelector('.robot-card-subtitle');
    const batteryFill = existingCard.querySelector('.battery-fill');
    const statusIndicator = existingCard.querySelector('.status-indicator');
    
    // Update current task information
    const taskItemName = existingCard.querySelector('.task-item-name');
    const taskMeta = existingCard.querySelector('.task-meta');
    
    // Update basic metrics
    if (batteryElement) {
        batteryElement.textContent = `${Math.round(robot.battery)}%`;
        const batteryClass = robot.battery > 60 ? 'high' : robot.battery > 30 ? 'medium' : 'low';
        batteryElement.className = `metric-value ${batteryClass}`;
    }
    
    if (batteryFill) {
        const batteryClass = robot.battery > 60 ? 'high' : robot.battery > 30 ? 'medium' : 'low';
        batteryFill.style.width = `${robot.battery}%`;
        batteryFill.className = `battery-fill ${batteryClass}`;
    }
    
    if (tasksElement) tasksElement.textContent = robot.tasksCompleted || 0;
    if (distanceElement) distanceElement.textContent = `${Math.round(robot.totalDistance || 0)}m`;
    if (efficiencyElement) efficiencyElement.textContent = `${Math.round(robot.efficiency || 0)}%`;
    if (statusElement) statusElement.textContent = `Status: ${robot.status.toUpperCase()}`;
    
    // Update status indicator
    if (statusIndicator) {
        statusIndicator.className = `status-indicator ${robot.status}`;
    }
    
    // Update task information
    const currentTask = robot.currentTask;
    if (taskItemName) {
        const taskInfo = currentTask ? 
            `${currentTask.itemName || currentTask.item || 'Unknown Item'} - ${currentTask.quantity || 1} units` : 
            'No active task';
        taskItemName.textContent = taskInfo;
    }
    
    if (taskMeta) {
        const taskCustomer = currentTask ? (currentTask.customer || 'Unknown Customer') : 'N/A';
        const taskProgress = currentTask ? `${Math.round(currentTask.progress || 0)}%` : 'N/A';
        taskMeta.innerHTML = `
            <span>Customer: ${taskCustomer}</span>
            <span>Progress: ${taskProgress}</span>
        `;
    }
    
    // Update all status items
    const statusItems = existingCard.querySelectorAll('.status-item span');
    if (statusItems.length >= 6) {
        statusItems[0].textContent = `Position: (${Math.round(robot.x || 0)}, ${Math.round(robot.y || 0)})`;
        statusItems[1].textContent = `Zone: ${robot.location?.zone || 'Unknown'}`;
        
        const tempClass = robot.temperature > 35 ? 'hot' : robot.temperature > 30 ? 'warm' : 'normal';
        statusItems[2].textContent = `Temp: ${Math.round(robot.temperature || 25)}°C`;
        const tempIcon = statusItems[2].previousElementSibling;
        if (tempIcon) tempIcon.className = `fas fa-thermometer-half ${tempClass}`;
        
        statusItems[3].textContent = `Load: ${Math.round(robot.currentLoad || 0)}g / ${robot.maxLoad || 0}g`;
        statusItems[4].textContent = `Operating: ${Math.round(robot.operatingHours || 0)}h`;
        statusItems[5].textContent = `Maintenance: ${robot.maintenanceScheduled ? 'Needed' : 'OK'}`;
    }
    
    // Update control button states
    const pauseBtn = existingCard.querySelector('.control-btn[onclick*="pause"]');
    const resumeBtn = existingCard.querySelector('.control-btn[onclick*="resume"]');
    const chargeBtn = existingCard.querySelector('.control-btn[onclick*="charge"]');
    
    if (pauseBtn) pauseBtn.disabled = robot.status === 'idle';
    if (resumeBtn) resumeBtn.disabled = robot.status === 'moving';
    if (chargeBtn) chargeBtn.disabled = robot.status === 'charging';
}

function createRobotCard(robot) {
    const card = document.createElement('div');
    card.className = 'robot-card fade-in';
    card.dataset.robotId = robot.id;
    
    const statusColor = robot.status === 'moving' ? '#3b82f6' : 
                       robot.status === 'charging' ? '#f59e0b' : 
                       robot.status === 'picking' ? '#10b981' :
                       robot.status === 'delivering' ? '#8b5cf6' :
                       robot.status === 'maintenance' ? '#ef4444' : '#6b7280';
    
    // Get current task information
    const currentTask = robot.currentTask;
    const taskInfo = currentTask ? 
        `${currentTask.itemName || currentTask.item || 'Unknown Item'} - ${currentTask.quantity || 1} units` : 
        'No active task';
    
    const taskCustomer = currentTask ? (currentTask.customer || 'Unknown Customer') : 'N/A';
    const taskProgress = currentTask ? `${Math.round(currentTask.progress || 0)}%` : 'N/A';
    
    // Battery status styling
    const batteryClass = robot.battery > 60 ? 'high' : robot.battery > 30 ? 'medium' : 'low';
    
    // Temperature status
    const tempClass = robot.temperature > 35 ? 'hot' : robot.temperature > 30 ? 'warm' : 'normal';
    
    card.innerHTML = `
        <div class="robot-card-header" style="background: linear-gradient(135deg, ${statusColor}, ${statusColor}dd)">
            <div class="robot-card-info">
                <div class="robot-card-title">${robot.name || robot.id}</div>
                <div class="robot-card-type">${robot.type || 'Standard Robot'}</div>
                <div class="robot-card-subtitle">Status: ${robot.status.toUpperCase()}</div>
            </div>
            <div class="robot-card-status">
                <div class="status-indicator ${robot.status}"></div>
            </div>
        </div>
        <div class="robot-card-body">
            <!-- Current Task Section -->
            <div class="robot-task-section">
                <div class="section-header">
                    <i class="fas fa-tasks"></i>
                    <span>Current Task</span>
                </div>
                <div class="task-details">
                    <div class="task-item-name">${taskInfo}</div>
                    <div class="task-meta">
                        <span>Customer: ${taskCustomer}</span>
                        <span>Progress: ${taskProgress}</span>
                    </div>
                </div>
            </div>
            
            <!-- Robot Metrics -->
            <div class="robot-metrics">
                <div class="metric">
                    <div class="metric-value ${batteryClass}" data-type="battery">${Math.round(robot.battery)}%</div>
                    <div class="metric-label">Battery</div>
                    <div class="battery-bar">
                        <div class="battery-fill ${batteryClass}" style="width: ${robot.battery}%"></div>
                    </div>
                </div>
                <div class="metric">
                    <div class="metric-value" data-type="tasks">${robot.tasksCompleted || 0}</div>
                    <div class="metric-label">Completed Tasks</div>
                </div>
                <div class="metric">
                    <div class="metric-value" data-type="distance">${Math.round(robot.totalDistance || 0)}m</div>
                    <div class="metric-label">Distance Traveled</div>
                </div>
                <div class="metric">
                    <div class="metric-value" data-type="efficiency">${Math.round(robot.efficiency || 0)}%</div>
                    <div class="metric-label">Efficiency</div>
                </div>
            </div>
            
            <!-- Position and Status -->
            <div class="robot-status-section">
                <div class="status-row">
                    <div class="status-item">
                        <i class="fas fa-map-marker-alt"></i>
                        <span>Position: (${Math.round(robot.x || 0)}, ${Math.round(robot.y || 0)})</span>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-home"></i>
                        <span>Zone: ${robot.location?.zone || 'Unknown'}</span>
                    </div>
                </div>
                <div class="status-row">
                    <div class="status-item">
                        <i class="fas fa-thermometer-half ${tempClass}"></i>
                        <span>Temp: ${Math.round(robot.temperature || 25)}°C</span>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-weight-hanging"></i>
                        <span>Load: ${Math.round(robot.currentLoad || 0)}g / ${robot.maxLoad || 0}g</span>
                    </div>
                </div>
                <div class="status-row">
                    <div class="status-item">
                        <i class="fas fa-clock"></i>
                        <span>Operating: ${Math.round(robot.operatingHours || 0)}h</span>
                    </div>
                    <div class="status-item">
                        <i class="fas fa-tools"></i>
                        <span>Maintenance: ${robot.maintenanceScheduled ? 'Needed' : 'OK'}</span>
                    </div>
                </div>
            </div>
            
            <!-- Robot Controls -->
            <div class="robot-controls">
                <button class="control-btn primary" onclick="sendRobotCommand('${robot.id}', 'pause')" ${robot.status === 'idle' ? 'disabled' : ''}>
                    <i class="fas fa-pause"></i> Pause
                </button>
                <button class="control-btn success" onclick="sendRobotCommand('${robot.id}', 'resume')" ${robot.status === 'moving' ? 'disabled' : ''}>
                    <i class="fas fa-play"></i> Resume
                </button>
                <button class="control-btn warning" onclick="sendRobotCommand('${robot.id}', 'charge')" ${robot.status === 'charging' ? 'disabled' : ''}>
                    <i class="fas fa-battery-half"></i> Charge
                </button>
                <button class="control-btn info" onclick="showRobotDetails('${robot.id}')">
                    <i class="fas fa-info-circle"></i> Details
                </button>
            </div>
        </div>
    `;
    
    return card;
}

function initializeSimulationCanvas() {
    const canvas = document.getElementById('simulation-canvas');
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    canvas.width = 1200;
    canvas.height = 800;
    
    // Draw full-size simulation
    drawFullSimulation(ctx);
}

function drawFullSimulation(ctx) {
    // Clear canvas
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    
    // Draw warehouse at full scale
    drawWarehouse(ctx, ctx.canvas.width, ctx.canvas.height);
    
    // Draw robots at full scale
    const scaleX = ctx.canvas.width / warehouse.width;
    const scaleY = ctx.canvas.height / warehouse.height;
    
    robots.forEach(robot => {
        drawRobot(ctx, robot, scaleX, scaleY);
    });
}

// Utility functions
function updateRobotPositions() {
    if (currentPage === 'dashboard') {
        drawWarehouseWithRobots();
    } else if (currentPage === 'simulation') {
        const canvas = document.getElementById('simulation-canvas');
        if (canvas) {
            const ctx = canvas.getContext('2d');
            drawFullSimulation(ctx);
        }
    }
}

function updateAllPages() {
    if (currentPage === 'robots') {
        updateRobotsPage();
    } else if (currentPage === 'tasks') {
        updateActiveTasksList();
    }
}

function showNotification(message, type = 'info') {
    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification ${type}`;
    notification.innerHTML = `
        <div class="notification-content">
            <i class="fas fa-${type === 'success' ? 'check-circle' : type === 'error' ? 'exclamation-circle' : 'info-circle'}"></i>
            <span>${message}</span>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <i class="fas fa-times"></i>
        </button>
    `;
    
    // Add to page
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function toggleFullscreenMap() {
    const canvas = document.getElementById('warehouse-canvas');
    if (canvas.requestFullscreen) {
        canvas.requestFullscreen();
    }
}

// Modal functions
function showTaskModal() {
    const modal = document.getElementById('task-modal');
    modal.classList.add('show');
}

function closeTaskModal() {
    const modal = document.getElementById('task-modal');
    modal.classList.remove('show');
}

// Additional page functions
async function updateBillingPage() {
    const container = document.getElementById('billing-container');
    if (!container) return;
    
    try {
        const response = await fetch('/api/orders');
        const orders = await response.json();
        
        container.innerHTML = `
            <div class="billing-grid">
                <div class="billing-card">
                    <div class="card-header">
                        <h3>Recent Orders</h3>
                    </div>
                    <div class="card-content">
                        <div class="orders-list">
                            ${orders.map(order => `
                                <div class="order-item">
                                    <div class="order-info">
                                        <h4>${order.item}</h4>
                                        <p>Robot: ${order.robotId}</p>
                                        <p>Time: ${Math.round(order.timeTaken)}s</p>
                                    </div>
                                    <div class="order-status completed">Completed</div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                </div>
                <div class="billing-stats">
                    <div class="stat-item">
                        <h3>${orders.length}</h3>
                        <p>Total Orders</p>
                    </div>
                    <div class="stat-item">
                        <h3>${Math.round(orders.reduce((sum, o) => sum + o.timeTaken, 0) / orders.length || 0)}s</h3>
                        <p>Avg Time</p>
                    </div>
                </div>
            </div>
        `;
    } catch (error) {
        container.innerHTML = '<p>Error loading billing data</p>';
    }
}

async function updateChargingPage() {
    const container = document.getElementById('charging-container');
    if (!container) return;
    
    container.innerHTML = `
        <div class="charging-grid">
            ${robots.map(robot => `
                <div class="charging-card ${robot.status === 'charging' ? 'charging' : ''}">
                    <div class="card-header">
                        <h3>${robot.name}</h3>
                        <span class="status-badge ${robot.status}">${robot.status}</span>
                    </div>
                    <div class="card-content">
                        <div class="battery-display">
                            <div class="battery-level" style="width: ${robot.battery}%"></div>
                            <span class="battery-text">${Math.round(robot.battery)}%</span>
                        </div>
                        <div class="charging-info">
                            <p>Temperature: ${Math.round(robot.temperature)}°C</p>
                            <p>Location: ${robot.location.zone}</p>
                            <p>Efficiency: ${Math.round(robot.efficiency)}%</p>
                        </div>
                        ${robot.battery < 30 ? '<button class="btn warning" onclick="sendRobotCommand(\'' + robot.id + '\', \'charge\')">Send to Charge</button>' : ''}
                    </div>
                </div>
            `).join('')}
        </div>
    `;
}

async function updateAdminPage() {
    const container = document.getElementById('admin-container');
    if (!container) return;
    
    try {
        const response = await fetch('/api/analytics');
        const analytics = await response.json();
        
        const systemInfoContainer = document.getElementById('system-info');
        if (systemInfoContainer) {
            systemInfoContainer.innerHTML = `
                <div class="system-info-grid">
                    <div class="info-item">
                        <label>System Status</label>
                        <span class="status online">Online</span>
                    </div>
                    <div class="info-item">
                        <label>Total Robots</label>
                        <span>${analytics.systemHealth.totalRobots}</span>
                    </div>
                    <div class="info-item">
                        <label>Active Robots</label>
                        <span>${analytics.systemHealth.activeRobots}</span>
                    </div>
                    <div class="info-item">
                        <label>System Uptime</label>
                        <span>99.8%</span>
                    </div>
                    <div class="info-item">
                        <label>Total Distance</label>
                        <span>${analytics.systemHealth.totalDistance}m</span>
                    </div>
                    <div class="info-item">
                        <label>Operating Hours</label>
                        <span>${analytics.systemHealth.operatingHours}h</span>
                    </div>
                </div>
            `;
        }
    } catch (error) {
        console.error('Error loading admin data:', error);
    }
}

function showPickListModal() {
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content large-modal">
            <div class="modal-header">
                <h3>Create New Pick List</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <form id="picklist-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Pick List Name</label>
                            <input type="text" id="picklist-name" placeholder="e.g., Morning Orders - Batch 1" required>
                        </div>
                        <div class="form-group">
                            <label>Customer/Pharmacy</label>
                            <input type="text" id="picklist-customer" placeholder="e.g., City Medical Center">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Priority</label>
                            <select id="picklist-priority">
                                <option value="low">Low Priority</option>
                                <option value="normal" selected>Normal Priority</option>
                                <option value="high">High Priority</option>
                                <option value="urgent">Urgent Priority</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Due Date</label>
                            <input type="date" id="picklist-due-date">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Notes</label>
                        <textarea id="picklist-notes" placeholder="Special instructions or notes..." rows="2"></textarea>
                    </div>
                    
                    <div class="items-section">
                        <div class="section-header">
                            <h4>Items to Pick</h4>
                            <button type="button" class="btn secondary" onclick="addPickListItem()">
                                <i class="fas fa-plus"></i> Add Item
                            </button>
                        </div>
                        <div id="picklist-items" class="picklist-items">
                            <!-- Items will be added here -->
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn secondary" onclick="this.closest('.modal').remove()">Cancel</button>
                        <button type="submit" class="btn primary">Create Pick List</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Add initial item
    addPickListItem();
    
    modal.querySelector('#picklist-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const formData = {
            name: document.getElementById('picklist-name').value,
            customer: document.getElementById('picklist-customer').value,
            priority: document.getElementById('picklist-priority').value,
            dueDate: document.getElementById('picklist-due-date').value,
            notes: document.getElementById('picklist-notes').value,
            items: collectPickListItems()
        };
        
        if (formData.items.length === 0) {
            showNotification('Please add at least one item to the pick list', 'warning');
            return;
        }
        
        try {
            const response = await fetch('/api/picklists', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(formData)
            });
            
            if (response.ok) {
                showNotification('Pick list created successfully', 'success');
                modal.remove();
                if (currentPage === 'picklists') {
                    updatePickListsPage();
                }
            } else {
                const error = await response.json();
                showNotification(error.message || 'Error creating pick list', 'error');
            }
        } catch (error) {
            showNotification('Error creating pick list', 'error');
        }
    });
}

let itemCounter = 0;

function addPickListItem() {
    itemCounter++;
    const container = document.getElementById('picklist-items');
    const itemDiv = document.createElement('div');
    itemDiv.className = 'picklist-item';
    itemDiv.dataset.itemId = itemCounter;
    
    itemDiv.innerHTML = `
        <div class="item-row">
            <div class="form-group">
                <select class="medicine-select" required>
                    <option value="">Select Medicine</option>
                </select>
            </div>
            <div class="form-group">
                <input type="number" class="quantity-input" placeholder="Qty" min="1" value="1" required>
            </div>
            <div class="form-group">
                <select class="room-select">
                    <option value="">Auto-detect Room</option>
                </select>
            </div>
            <div class="form-group">
                <input type="number" class="rack-input" placeholder="Rack #" min="1" max="20">
            </div>
            <button type="button" class="btn-icon danger" onclick="removePickListItem(${itemCounter})">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    container.appendChild(itemDiv);
    
    // Populate medicine options
    populateMedicineOptions(itemDiv.querySelector('.medicine-select'));
    populateRoomOptions(itemDiv.querySelector('.room-select'));
}

function removePickListItem(itemId) {
    const item = document.querySelector(`[data-item-id="${itemId}"]`);
    if (item) {
        item.remove();
    }
}

function collectPickListItems() {
    const items = [];
    const itemElements = document.querySelectorAll('.picklist-item');
    
    itemElements.forEach(element => {
        const medicineSelect = element.querySelector('.medicine-select');
        const quantityInput = element.querySelector('.quantity-input');
        const roomSelect = element.querySelector('.room-select');
        const rackInput = element.querySelector('.rack-input');
        
        if (medicineSelect.value && quantityInput.value) {
            const selectedOption = medicineSelect.options[medicineSelect.selectedIndex];
            items.push({
                medicineId: medicineSelect.value,
                medicineName: selectedOption.textContent,
                quantity: parseInt(quantityInput.value),
                roomId: roomSelect.value || selectedOption.dataset.room,
                rackNumber: rackInput.value ? parseInt(rackInput.value) : null,
                status: 'pending'
            });
        }
    });
    
    return items;
}

async function populateMedicineOptions(selectElement) {
    try {
        const response = await fetch('/api/medicines');
        const medicines = await response.json();
        
        // Group by category
        const categories = {};
        medicines.forEach(medicine => {
            if (!categories[medicine.category]) {
                categories[medicine.category] = [];
            }
            categories[medicine.category].push(medicine);
        });
        
        Object.keys(categories).forEach(category => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = category;
            
            categories[category].forEach(medicine => {
                const option = document.createElement('option');
                option.value = medicine.id;
                option.textContent = medicine.name;
                option.dataset.room = medicine.room;
                optgroup.appendChild(option);
            });
            
            selectElement.appendChild(optgroup);
        });
    } catch (error) {
        console.error('Error loading medicines:', error);
    }
}

function populateRoomOptions(selectElement) {
    if (!warehouse.rooms) return;
    
    warehouse.rooms.slice(0, 10).forEach(room => {
        const option = document.createElement('option');
        option.value = room.id;
        option.textContent = room.name;
        selectElement.appendChild(option);
    });
}

async function viewPickListDetails(pickListId) {
    console.log('Viewing pick list details:', pickListId);
    
    try {
        showNotification('Loading pick list details...', 'info');
        
        const response = await fetch(`/api/picklists/${pickListId}`);
        console.log('View details response:', response.status);
        
        if (!response.ok) {
            const error = await response.json();
            console.error('View details error:', error);
            showNotification(error.message || error.error || 'Error loading pick list details', 'error');
            return;
        }
        
        const pickList = await response.json();
        console.log('Pick list details:', pickList);
        
        const modal = document.createElement('div');
        modal.className = 'modal show';
        modal.innerHTML = `
            <div class="modal-content large-modal">
                <div class="modal-header">
                    <h3>Pick List Details - ${pickList.name}</h3>
                    <button class="modal-close" onclick="this.closest('.modal').remove()">
                        <i class="fas fa-times"></i>
                    </button>
                </div>
                <div class="modal-body">
                    <div class="picklist-details">
                        <div class="details-header">
                            <div class="detail-item">
                                <label>Status:</label>
                                <span class="status-badge ${pickList.status}">${pickList.status.replace('_', ' ').toUpperCase()}</span>
                            </div>
                            <div class="detail-item">
                                <label>Priority:</label>
                                <span class="priority-badge ${pickList.priority}">${pickList.priority.toUpperCase()}</span>
                            </div>
                            <div class="detail-item">
                                <label>Customer:</label>
                                <span>${pickList.customer || 'N/A'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Created:</label>
                                <span>${new Date(pickList.createdAt).toLocaleString()}</span>
                            </div>
                            ${pickList.dueDate ? `
                                <div class="detail-item">
                                    <label>Due Date:</label>
                                    <span>${new Date(pickList.dueDate).toLocaleString()}</span>
                                </div>
                            ` : ''}
                        </div>
                        
                        ${pickList.notes ? `
                            <div class="notes-section">
                                <h4>Notes:</h4>
                                <p>${pickList.notes}</p>
                            </div>
                        ` : ''}
                        
                        <div class="items-section">
                            <h4>Items (${pickList.items.length})</h4>
                            <div class="items-table">
                                <div class="table-header">
                                    <span>Medicine</span>
                                    <span>Quantity</span>
                                    <span>Room</span>
                                    <span>Rack</span>
                                    <span>Status</span>
                                </div>
                                ${pickList.items.map(item => `
                                    <div class="table-row">
                                        <span>${item.medicineName}</span>
                                        <span>${item.quantity} units</span>
                                        <span>Room ${item.roomId}</span>
                                        <span>${item.rackNumber || 'Auto'}</span>
                                        <span class="status-badge ${item.status}">${item.status.toUpperCase()}</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
    } catch (error) {
        showNotification('Error loading pick list details', 'error');
    }
}

async function startPickList(pickListId) {
    console.log('Starting pick list:', pickListId);
    
    // Show confirmation dialog
    const confirmed = confirm('Are you sure you want to start this pick list? This will assign robots to pick the items.');
    if (!confirmed) return;
    
    try {
        showNotification('Starting pick list...', 'info');
        
        const response = await fetch(`/api/picklists/${pickListId}/start`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Start pick list response:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Start pick list result:', result);
            showNotification(`Pick list started successfully! ${result.assignedRobots?.length || 0} robots assigned.`, 'success');
            updatePickListsPage();
            
            // Show progress modal
            setTimeout(() => {
                showPickListProgressModal(pickListId);
            }, 1000);
        } else {
            const error = await response.json();
            console.error('Start pick list error:', error);
            showNotification(error.message || error.error || 'Error starting pick list', 'error');
        }
    } catch (error) {
        console.error('Start pick list exception:', error);
        showNotification('Network error while starting pick list', 'error');
    }
}

async function pausePickList(pickListId) {
    try {
        const response = await fetch(`/api/picklists/${pickListId}/pause`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showNotification('Pick list paused', 'warning');
            updatePickListsPage();
        } else {
            showNotification('Error pausing pick list', 'error');
        }
    } catch (error) {
        showNotification('Error pausing pick list', 'error');
    }
}

async function generatePickListReport(pickListId) {
    try {
        showNotification('Generating pick list report...', 'info');
        
        const response = await fetch(`/api/picklists/${pickListId}`);
        const pickList = await response.json();
        
        // Generate and download report
        const reportContent = generateReportContent(pickList);
        downloadReport(reportContent, `PickList_${pickList.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`);
        
        showNotification('Pick list report generated and downloaded successfully', 'success');
    } catch (error) {
        showNotification('Error generating pick list report', 'error');
    }
}

function generateReportContent(pickList) {
    const totalItems = pickList.items.reduce((sum, item) => sum + item.quantity, 0);
    const completedItems = pickList.items.filter(item => item.status === 'picked').reduce((sum, item) => sum + item.quantity, 0);
    const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
    
    return `
PICK LIST REPORT
================

Pick List Name: ${pickList.name}
Customer: ${pickList.customer || 'N/A'}
Priority: ${pickList.priority.toUpperCase()}
Status: ${pickList.status.replace('_', ' ').toUpperCase()}
Created: ${new Date(pickList.createdAt).toLocaleString()}
${pickList.dueDate ? `Due Date: ${new Date(pickList.dueDate).toLocaleString()}` : ''}

SUMMARY
-------
Total Items: ${pickList.items.length}
Total Quantity: ${totalItems} units
Completed: ${completedItems} units (${progress}%)
Remaining: ${totalItems - completedItems} units

ITEMS DETAIL
------------
${pickList.items.map((item, index) => `
${index + 1}. ${item.medicineName}
   Quantity: ${item.quantity} units
   Room: ${item.roomId}
   Rack: ${item.rackNumber || 'Auto'}
   Status: ${item.status.toUpperCase()}
`).join('')}

${pickList.notes ? `\nNOTES\n-----\n${pickList.notes}` : ''}

Report Generated: ${new Date().toLocaleString()}
Generated by: Warehouse Robot Management System
    `.trim();
}

function downloadReport(content, filename) {
    const blob = new Blob([content], { type: 'text/plain' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
}

async function duplicatePickList(pickListId) {
    console.log('Duplicating pick list:', pickListId);
    
    try {
        showNotification('Duplicating pick list...', 'info');
        
        const response = await fetch(`/api/picklists/${pickListId}/duplicate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Duplicate response:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Duplicate result:', result);
            showNotification('Pick list duplicated successfully', 'success');
            updatePickListsPage();
        } else {
            const error = await response.json();
            console.error('Duplicate error:', error);
            showNotification(error.message || error.error || 'Error duplicating pick list', 'error');
        }
    } catch (error) {
        console.error('Duplicate exception:', error);
        showNotification('Network error while duplicating pick list', 'error');
    }
}

async function editPickList(pickListId) {
    try {
        const response = await fetch(`/api/picklists/${pickListId}`);
        const pickList = await response.json();
        
        if (pickList.status === 'in_progress') {
            showNotification('Cannot edit pick list while in progress. Please pause it first.', 'warning');
            return;
        }
        
        showEditPickListModal(pickList);
    } catch (error) {
        showNotification('Error loading pick list for editing', 'error');
    }
}

function showEditPickListModal(pickList) {
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content large-modal">
            <div class="modal-header">
                <h3>Edit Pick List - ${pickList.name}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <form id="edit-picklist-form">
                    <div class="form-row">
                        <div class="form-group">
                            <label>Pick List Name</label>
                            <input type="text" id="edit-picklist-name" value="${pickList.name}" required>
                        </div>
                        <div class="form-group">
                            <label>Customer/Pharmacy</label>
                            <input type="text" id="edit-picklist-customer" value="${pickList.customer || ''}">
                        </div>
                    </div>
                    
                    <div class="form-row">
                        <div class="form-group">
                            <label>Priority</label>
                            <select id="edit-picklist-priority">
                                <option value="low" ${pickList.priority === 'low' ? 'selected' : ''}>Low Priority</option>
                                <option value="normal" ${pickList.priority === 'normal' ? 'selected' : ''}>Normal Priority</option>
                                <option value="high" ${pickList.priority === 'high' ? 'selected' : ''}>High Priority</option>
                                <option value="urgent" ${pickList.priority === 'urgent' ? 'selected' : ''}>Urgent Priority</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Due Date</label>
                            <input type="date" id="edit-picklist-due-date" value="${pickList.dueDate ? new Date(pickList.dueDate).toISOString().split('T')[0] : ''}">
                        </div>
                    </div>
                    
                    <div class="form-group">
                        <label>Notes</label>
                        <textarea id="edit-picklist-notes" rows="2">${pickList.notes || ''}</textarea>
                    </div>
                    
                    <div class="items-section">
                        <div class="section-header">
                            <h4>Items to Pick</h4>
                            <button type="button" class="btn secondary" onclick="addEditPickListItem()">
                                <i class="fas fa-plus"></i> Add Item
                            </button>
                        </div>
                        <div id="edit-picklist-items" class="picklist-items">
                            ${pickList.items.map((item, index) => `
                                <div class="picklist-item" data-item-id="edit-${index}">
                                    <div class="item-row">
                                        <div class="form-group">
                                            <input type="text" class="medicine-name" value="${item.medicineName}" readonly>
                                            <input type="hidden" class="medicine-id" value="${item.medicineId}">
                                        </div>
                                        <div class="form-group">
                                            <input type="number" class="quantity-input" value="${item.quantity}" min="1" required>
                                        </div>
                                        <div class="form-group">
                                            <input type="number" class="room-input" value="${item.roomId}" min="1" max="10">
                                        </div>
                                        <div class="form-group">
                                            <input type="number" class="rack-input" value="${item.rackNumber || ''}" min="1" max="20">
                                        </div>
                                        <button type="button" class="btn-icon danger" onclick="removePickListItem('edit-${index}')">
                                            <i class="fas fa-trash"></i>
                                        </button>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    </div>
                    
                    <div class="form-actions">
                        <button type="button" class="btn secondary" onclick="this.closest('.modal').remove()">Cancel</button>
                        <button type="submit" class="btn primary">Update Pick List</button>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    modal.querySelector('#edit-picklist-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        await updatePickList(pickList.id, modal);
    });
}

async function updatePickList(pickListId, modal) {
    const formData = {
        name: document.getElementById('edit-picklist-name').value,
        customer: document.getElementById('edit-picklist-customer').value,
        priority: document.getElementById('edit-picklist-priority').value,
        dueDate: document.getElementById('edit-picklist-due-date').value,
        notes: document.getElementById('edit-picklist-notes').value,
        items: collectEditPickListItems()
    };
    
    try {
        const response = await fetch(`/api/picklists/${pickListId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });
        
        if (response.ok) {
            showNotification('Pick list updated successfully', 'success');
            modal.remove();
            updatePickListsPage();
        } else {
            const error = await response.json();
            showNotification(error.message || 'Error updating pick list', 'error');
        }
    } catch (error) {
        showNotification('Error updating pick list', 'error');
    }
}

function collectEditPickListItems() {
    const items = [];
    const itemElements = document.querySelectorAll('#edit-picklist-items .picklist-item');
    
    itemElements.forEach(element => {
        // Handle existing items
        const medicineId = element.querySelector('.medicine-id')?.value;
        const medicineName = element.querySelector('.medicine-name')?.value;
        
        // Handle new items
        const medicineSelect = element.querySelector('.medicine-select');
        let finalMedicineId = medicineId;
        let finalMedicineName = medicineName;
        
        if (medicineSelect && medicineSelect.value) {
            finalMedicineId = medicineSelect.value;
            finalMedicineName = medicineSelect.options[medicineSelect.selectedIndex].textContent;
        }
        
        const quantity = element.querySelector('.quantity-input')?.value;
        const roomId = element.querySelector('.room-input')?.value;
        const rackNumber = element.querySelector('.rack-input')?.value;
        
        if (finalMedicineId && finalMedicineName && quantity) {
            items.push({
                medicineId: finalMedicineId,
                medicineName: finalMedicineName,
                quantity: parseInt(quantity),
                roomId: parseInt(roomId),
                rackNumber: rackNumber ? parseInt(rackNumber) : null,
                status: 'pending'
            });
        }
    });
    
    return items;
}

function showPickListProgressModal(pickListId) {
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Pick List Progress</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div id="progress-content">
                    <div class="loading">Loading progress...</div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
    
    // Load and update progress
    updateProgressModal(pickListId);
    
    // Update every 5 seconds
    const progressInterval = setInterval(() => {
        updateProgressModal(pickListId);
    }, 5000);
    
    // Clear interval when modal is closed
    modal.addEventListener('remove', () => {
        clearInterval(progressInterval);
    });
}

async function updateProgressModal(pickListId) {
    try {
        const response = await fetch(`/api/picklists/${pickListId}`);
        const pickList = await response.json();
        
        const progressContent = document.getElementById('progress-content');
        if (!progressContent) return;
        
        const totalItems = pickList.items.reduce((sum, item) => sum + item.quantity, 0);
        const completedItems = pickList.items.filter(item => item.status === 'picked').reduce((sum, item) => sum + item.quantity, 0);
        const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
        
        progressContent.innerHTML = `
            <div class="progress-overview">
                <h4>${pickList.name}</h4>
                <div class="progress-stats">
                    <div class="stat">
                        <span class="stat-number">${progress}%</span>
                        <span class="stat-label">Complete</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${completedItems}/${totalItems}</span>
                        <span class="stat-label">Items</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${pickList.assignedRobots?.length || 0}</span>
                        <span class="stat-label">Robots</span>
                    </div>
                </div>
                
                <div class="progress-bar large">
                    <div class="progress-fill" style="width: ${progress}%"></div>
                </div>
                
                <div class="items-progress">
                    <h5>Items Status:</h5>
                    ${pickList.items.map(item => `
                        <div class="item-progress">
                            <span class="item-name">${item.medicineName}</span>
                            <span class="item-quantity">${item.quantity} units</span>
                            <span class="item-status ${item.status}">${item.status.toUpperCase()}</span>
                        </div>
                    `).join('')}
                </div>
                
                ${pickList.assignedRobots?.length > 0 ? `
                    <div class="assigned-robots">
                        <h5>Assigned Robots:</h5>
                        <div class="robots-list">
                            ${pickList.assignedRobots.map(robotId => `
                                <span class="robot-tag">${robotId}</span>
                            `).join('')}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
    } catch (error) {
        console.error('Error updating progress modal:', error);
    }
}

async function deletePickList(pickListId) {
    console.log('Deleting pick list:', pickListId);
    
    const confirmed = confirm('Are you sure you want to delete this pick list? This action cannot be undone.');
    if (!confirmed) return;
    
    try {
        showNotification('Deleting pick list...', 'info');
        
        const response = await fetch(`/api/picklists/${pickListId}`, {
            method: 'DELETE',
            headers: {
                'Content-Type': 'application/json'
            }
        });
        
        console.log('Delete response:', response.status);
        
        if (response.ok) {
            const result = await response.json();
            console.log('Delete result:', result);
            showNotification('Pick list deleted successfully', 'success');
            updatePickListsPage();
        } else {
            const error = await response.json();
            console.error('Delete error:', error);
            showNotification(error.message || error.error || 'Error deleting pick list', 'error');
        }
    } catch (error) {
        console.error('Delete exception:', error);
        showNotification('Network error while deleting pick list', 'error');
    }
}

async function completePickList(pickListId) {
    const confirmed = confirm('Mark this pick list as completed? This will finalize all items.');
    if (!confirmed) return;
    
    try {
        const response = await fetch(`/api/picklists/${pickListId}/complete`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showNotification('Pick list marked as completed', 'success');
            updatePickListsPage();
        } else {
            showNotification('Error completing pick list', 'error');
        }
    } catch (error) {
        showNotification('Error completing pick list', 'error');
    }
}

function assignRobotsToPickList(pickListId) {
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content">
            <div class="modal-header">
                <h3>Assign Robots to Pick List</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="robot-selection">
                    <h4>Available Robots:</h4>
                    <div id="available-robots">
                        ${robots.filter(r => r.status === 'idle').map(robot => `
                            <div class="robot-option">
                                <input type="checkbox" id="robot-${robot.id}" value="${robot.id}">
                                <label for="robot-${robot.id}">
                                    ${robot.name} - Battery: ${Math.round(robot.battery)}% - Efficiency: ${Math.round(robot.efficiency)}%
                                </label>
                            </div>
                        `).join('')}
                    </div>
                    <div class="form-actions">
                        <button class="btn secondary" onclick="this.closest('.modal').remove()">Cancel</button>
                        <button class="btn primary" onclick="confirmRobotAssignment('${pickListId}')">Assign Selected Robots</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

async function confirmRobotAssignment(pickListId) {
    const selectedRobots = Array.from(document.querySelectorAll('#available-robots input:checked')).map(cb => cb.value);
    
    if (selectedRobots.length === 0) {
        showNotification('Please select at least one robot', 'warning');
        return;
    }
    
    try {
        const response = await fetch(`/api/picklists/${pickListId}/assign-robots`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ robotIds: selectedRobots })
        });
        
        if (response.ok) {
            showNotification(`${selectedRobots.length} robots assigned successfully`, 'success');
            document.querySelector('.modal').remove();
            updatePickListsPage();
        } else {
            showNotification('Error assigning robots', 'error');
        }
    } catch (error) {
        showNotification('Error assigning robots', 'error');
    }
}

function addEditPickListItem() {
    itemCounter++;
    const container = document.getElementById('edit-picklist-items');
    const itemDiv = document.createElement('div');
    itemDiv.className = 'picklist-item';
    itemDiv.dataset.itemId = `edit-new-${itemCounter}`;
    
    itemDiv.innerHTML = `
        <div class="item-row">
            <div class="form-group">
                <select class="medicine-select" required>
                    <option value="">Select Medicine</option>
                </select>
            </div>
            <div class="form-group">
                <input type="number" class="quantity-input" placeholder="Qty" min="1" value="1" required>
            </div>
            <div class="form-group">
                <input type="number" class="room-input" placeholder="Room" min="1" max="10">
            </div>
            <div class="form-group">
                <input type="number" class="rack-input" placeholder="Rack #" min="1" max="20">
            </div>
            <button type="button" class="btn-icon danger" onclick="removePickListItem('edit-new-${itemCounter}')">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    container.appendChild(itemDiv);
    
    // Populate medicine options
    populateMedicineOptions(itemDiv.querySelector('.medicine-select'));
}

// Export functions for global access
window.sendRobotCommand = sendRobotCommand;
window.pauseAllRobots = pauseAllRobots;
window.resumeAllRobots = resumeAllRobots;
window.chargeAllRobots = chargeAllRobots;
window.showTaskModal = showTaskModal;
window.closeTaskModal = closeTaskModal;
window.showPickListModal = showPickListModal;
window.viewPickListDetails = viewPickListDetails;
window.editPickList = editPickList;
window.startPickList = startPickList;
window.pausePickList = pausePickList;
window.generatePickListReport = generatePickListReport;
window.duplicatePickList = duplicatePickList;
window.addPickListItem = addPickListItem;
window.removePickListItem = removePickListItem;
window.showPickListProgressModal = showPickListProgressModal;
window.addEditPickListItem = addEditPickListItem;
window.deletePickList = deletePickList;
window.completePickList = completePickList;
window.assignRobotsToPickList = assignRobotsToPickList;
window.confirmRobotAssignment = confirmRobotAssignment;
window.testPickListAPI = testPickListAPI;

// Test function to verify API connectivity
async function testPickListAPI() {
    console.log('Testing Pick List API...');
    
    try {
        const response = await fetch('/api/picklists');
        console.log('API Response Status:', response.status);
        
        if (response.ok) {
            const data = await response.json();
            console.log('API Data:', data);
            showNotification(`API Test Successful! Found ${data.length} pick lists.`, 'success');
        } else {
            console.error('API Error:', response.status);
            showNotification('API Test Failed!', 'error');
        }
    } catch (error) {
        console.error('API Exception:', error);
        showNotification('API Connection Failed!', 'error');
    }
}
window.performMaintenance = performMaintenance;
window.scheduleAllMaintenance = scheduleAllMaintenance;
window.refreshAnalytics = refreshAnalytics;
window.emergencyStop = emergencyStop;
window.resumeAll = resumeAll;
window.resetSystem = resetSystem;
window.completeMaintenance = completeMaintenance;
window.scheduleMaintenance = scheduleMaintenance;
window.checkRobotAvailability = checkRobotAvailability;
window.resetRobots = resetRobots;
window.showRobotDetails = showRobotDetails;

async function checkRobotAvailability() {
    try {
        const response = await fetch('/api/robots/debug/availability');
        const data = await response.json();
        
        let message = `Robot Availability Report:\n`;
        message += `Total Robots: ${data.totalRobots}\n`;
        message += `Available Robots: ${data.availableRobots}\n\n`;
        message += `Robot Details:\n`;
        
        data.robotDetails.forEach(robot => {
            message += `${robot.id} (${robot.name}): ${robot.status} - Battery: ${robot.battery}% - Available: ${robot.available ? 'Yes' : 'No'}\n`;
        });
        
        alert(message);
        console.log('Robot availability:', data);
        
    } catch (error) {
        console.error('Error checking robot availability:', error);
        showNotification('Error checking robot availability', 'error');
    }
}

async function resetRobots() {
    if (confirm('Are you sure you want to reset all robots to idle state?')) {
        try {
            const response = await fetch('/api/robots/reset', {
                method: 'POST'
            });
            
            if (response.ok) {
                const result = await response.json();
                showNotification(result.message, 'success');
                console.log('Robots reset:', result.robots);
            } else {
                showNotification('Failed to reset robots', 'error');
            }
        } catch (error) {
            console.error('Error resetting robots:', error);
            showNotification('Error resetting robots', 'error');
        }
    }
}

function showRobotDetails(robotId) {
    const robot = robots.find(r => r.id === robotId);
    if (!robot) {
        showNotification('Robot not found', 'error');
        return;
    }
    
    const modal = document.createElement('div');
    modal.className = 'modal show';
    modal.innerHTML = `
        <div class="modal-content robot-details-modal">
            <div class="modal-header">
                <h3>Robot Details - ${robot.name || robot.id}</h3>
                <button class="modal-close" onclick="this.closest('.modal').remove()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="modal-body">
                <div class="robot-details-grid">
                    <div class="detail-section">
                        <h4>Basic Information</h4>
                        <div class="detail-item">
                            <label>Robot ID:</label>
                            <span>${robot.id}</span>
                        </div>
                        <div class="detail-item">
                            <label>Name:</label>
                            <span>${robot.name || 'N/A'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Type:</label>
                            <span>${robot.type || 'Standard'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Status:</label>
                            <span class="status-badge ${robot.status}">${robot.status}</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Performance Metrics</h4>
                        <div class="detail-item">
                            <label>Battery Level:</label>
                            <span>${Math.round(robot.battery)}% (${robot.batteryCapacity}% capacity)</span>
                        </div>
                        <div class="detail-item">
                            <label>Efficiency:</label>
                            <span>${Math.round(robot.efficiency || 0)}%</span>
                        </div>
                        <div class="detail-item">
                            <label>Tasks Completed:</label>
                            <span>${robot.tasksCompleted || 0}</span>
                        </div>
                        <div class="detail-item">
                            <label>Distance Traveled:</label>
                            <span>${Math.round(robot.totalDistance || 0)}m</span>
                        </div>
                        <div class="detail-item">
                            <label>Operating Hours:</label>
                            <span>${Math.round(robot.operatingHours || 0)}h</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Current Status</h4>
                        <div class="detail-item">
                            <label>Position:</label>
                            <span>(${Math.round(robot.x || 0)}, ${Math.round(robot.y || 0)})</span>
                        </div>
                        <div class="detail-item">
                            <label>Current Zone:</label>
                            <span>${robot.location?.zone || 'Unknown'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Temperature:</label>
                            <span>${Math.round(robot.temperature || 25)}°C</span>
                        </div>
                        <div class="detail-item">
                            <label>Current Load:</label>
                            <span>${Math.round(robot.currentLoad || 0)}g / ${robot.maxLoad || 0}g</span>
                        </div>
                        <div class="detail-item">
                            <label>Speed:</label>
                            <span>${robot.speed || 0} units/sec</span>
                        </div>
                    </div>
                    
                    <div class="detail-section">
                        <h4>Current Task</h4>
                        ${robot.currentTask ? `
                            <div class="detail-item">
                                <label>Task ID:</label>
                                <span>${robot.currentTask.id}</span>
                            </div>
                            <div class="detail-item">
                                <label>Item:</label>
                                <span>${robot.currentTask.itemName || robot.currentTask.item || 'Unknown'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Quantity:</label>
                                <span>${robot.currentTask.quantity || 1} units</span>
                            </div>
                            <div class="detail-item">
                                <label>Customer:</label>
                                <span>${robot.currentTask.customer || 'Unknown'}</span>
                            </div>
                            <div class="detail-item">
                                <label>Progress:</label>
                                <span>${Math.round(robot.currentTask.progress || 0)}%</span>
                            </div>
                            <div class="detail-item">
                                <label>Phase:</label>
                                <span>${robot.currentTask.phase || 'Unknown'}</span>
                            </div>
                        ` : '<p>No active task</p>'}
                    </div>
                    
                    <div class="detail-section">
                        <h4>Maintenance</h4>
                        <div class="detail-item">
                            <label>Maintenance Needed:</label>
                            <span class="${robot.maintenanceScheduled ? 'warning' : 'success'}">${robot.maintenanceScheduled ? 'Yes' : 'No'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Last Maintenance:</label>
                            <span>${robot.lastMaintenance ? new Date(robot.lastMaintenance).toLocaleDateString() : 'Never'}</span>
                        </div>
                        <div class="detail-item">
                            <label>Error Count:</label>
                            <span>${robot.errorCount || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.body.appendChild(modal);
}

// Analytics Page Functions
async function updateAnalyticsPage() {
    try {
        const response = await fetch('/api/analytics');
        const analytics = await response.json();
        
        updatePerformanceMetrics(analytics.performance);
        updateRobotEfficiency(analytics.robotMetrics);
        updateSystemHealth(analytics.systemHealth);
    } catch (error) {
        console.error('Error loading analytics:', error);
        showNotification('Failed to load analytics data', 'error');
    }
}

function updatePerformanceMetrics(performance) {
    const container = document.getElementById('performance-metrics');
    container.innerHTML = `
        <div class="performance-metric">
            <span class="metric-name">Total Tasks</span>
            <span class="metric-value">${performance.totalTasks}</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Completed Tasks</span>
            <span class="metric-value">${performance.completedTasks}</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Average Task Time</span>
            <span class="metric-value">${Math.round(performance.averageTaskTime)}s</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">System Efficiency</span>
            <span class="metric-value">${Math.round(performance.efficiency)}%</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">System Uptime</span>
            <span class="metric-value">${performance.uptime}</span>
        </div>
    `;
}

function updateRobotEfficiency(robotMetrics) {
    const container = document.getElementById('robot-efficiency');
    container.innerHTML = '';
    
    robotMetrics.forEach(robot => {
        const efficiencyItem = document.createElement('div');
        efficiencyItem.className = 'efficiency-item';
        
        efficiencyItem.innerHTML = `
            <div class="efficiency-info">
                <div class="robot-avatar">${robot.id.split('-')[1]}</div>
                <div>
                    <div class="robot-name">${robot.name}</div>
                    <div class="robot-type-badge">${robot.type}</div>
                </div>
            </div>
            <div class="efficiency-metrics">
                <div class="efficiency-bar">
                    <div class="efficiency-fill" style="width: ${robot.efficiency}%"></div>
                </div>
                <span class="efficiency-text">${Math.round(robot.efficiency)}%</span>
            </div>
        `;
        
        container.appendChild(efficiencyItem);
    });
}

function updateSystemHealth(systemHealth) {
    const container = document.getElementById('system-health');
    container.innerHTML = `
        <div class="performance-metric">
            <span class="metric-name">Total Robots</span>
            <span class="metric-value">${systemHealth.totalRobots}</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Active Robots</span>
            <span class="metric-value">${systemHealth.activeRobots}</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Robots Charging</span>
            <span class="metric-value">${systemHealth.robotsCharging}</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Need Maintenance</span>
            <span class="metric-value">${systemHealth.robotsNeedingMaintenance}</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Average Battery</span>
            <span class="metric-value">${systemHealth.averageBattery}%</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Total Distance</span>
            <span class="metric-value">${systemHealth.totalDistance}m</span>
        </div>
        <div class="performance-metric">
            <span class="metric-name">Operating Hours</span>
            <span class="metric-value">${systemHealth.operatingHours}h</span>
        </div>
    `;
}

// Maintenance Page Functions
async function updateMaintenancePage() {
    try {
        const response = await fetch('/api/maintenance');
        const maintenanceData = await response.json();
        
        const container = document.querySelector('.maintenance-grid');
        container.innerHTML = '';
        
        maintenanceData.forEach(robot => {
            const maintenanceCard = createMaintenanceCard(robot);
            container.appendChild(maintenanceCard);
        });
    } catch (error) {
        console.error('Error loading maintenance data:', error);
        showNotification('Failed to load maintenance data', 'error');
    }
}

function createMaintenanceCard(robot) {
    const card = document.createElement('div');
    const statusClass = robot.maintenanceScheduled ? 'critical' : 
                       robot.temperature > 35 ? 'needs-attention' : 'normal';
    
    card.className = `maintenance-card ${statusClass}`;
    
    const maintenanceStatus = robot.maintenanceScheduled ? 'critical' : 
                             robot.temperature > 35 || robot.operatingHours > 150 ? 'warning' : 'normal';
    
    card.innerHTML = `
        <div class="maintenance-header">
            <div>
                <h4>${robot.name}</h4>
                <p>${robot.type}</p>
            </div>
            <span class="maintenance-status ${maintenanceStatus}">
                ${robot.recommendedAction}
            </span>
        </div>
        
        <div class="maintenance-details">
            <div class="maintenance-metric">
                <span>Operating Hours</span>
                <span>${robot.operatingHours}h</span>
            </div>
            <div class="maintenance-metric">
                <span>Last Maintenance</span>
                <span>${new Date(robot.lastMaintenance).toLocaleDateString()}</span>
            </div>
            <div class="maintenance-metric">
                <span>Temperature</span>
                <span class="temperature-indicator ${robot.temperature > 35 ? 'hot' : robot.temperature > 30 ? 'warm' : 'normal'}">
                    ${robot.temperature}°C
                </span>
            </div>
            <div class="maintenance-metric">
                <span>Error Count</span>
                <span>${robot.errorCount}</span>
            </div>
            <div class="maintenance-metric">
                <span>Efficiency</span>
                <span>${Math.round(robot.efficiency)}%</span>
            </div>
            <div class="maintenance-metric">
                <span>Battery Health</span>
                <span>${robot.batteryHealth}%</span>
            </div>
        </div>
        
        <div class="maintenance-actions">
            ${robot.maintenanceScheduled ? 
                `<button class="maintenance-btn complete" onclick="completeMaintenance('${robot.id}')">
                    <i class="fas fa-wrench"></i> Complete Maintenance
                </button>` :
                `<button class="maintenance-btn schedule" onclick="scheduleMaintenance('${robot.id}')">
                    <i class="fas fa-calendar-plus"></i> Schedule Maintenance
                </button>`
            }
        </div>
    `;
    
    return card;
}

async function completeMaintenance(robotId) {
    try {
        const response = await fetch(`/api/maintenance/${robotId}`, {
            method: 'POST'
        });
        
        if (response.ok) {
            showNotification('Maintenance completed successfully', 'success');
            updateMaintenancePage();
        } else {
            const error = await response.json();
            showNotification(error.error || 'Failed to complete maintenance', 'error');
        }
    } catch (error) {
        console.error('Error completing maintenance:', error);
        showNotification('Network error', 'error');
    }
}

function scheduleMaintenance(robotId) {
    showNotification(`Maintenance scheduled for ${robotId}`, 'info');
    // In a real system, this would integrate with a scheduling system
}

function scheduleAllMaintenance() {
    const robotsNeedingMaintenance = robots.filter(r => r.maintenanceScheduled || r.operatingHours > 150);
    showNotification(`Scheduled maintenance for ${robotsNeedingMaintenance.length} robots`, 'info');
}

// Admin Page Functions
function updateAdminPage() {
    const container = document.getElementById('system-info');
    const uptime = Math.floor(Math.random() * 720) + 24; // Random uptime in hours
    
    container.innerHTML = `
        <div class="system-info-item">
            <span class="system-info-label">System Version</span>
            <span class="system-info-value">v2.1.0</span>
        </div>
        <div class="system-info-item">
            <span class="system-info-label">Uptime</span>
            <span class="system-info-value">${uptime}h</span>
        </div>
        <div class="system-info-item">
            <span class="system-info-label">Total Robots</span>
            <span class="system-info-value">${robots.length}</span>
        </div>
        <div class="system-info-item">
            <span class="system-info-label">Active Tasks</span>
            <span class="system-info-value">${tasks.filter(t => t.status !== 'completed').length}</span>
        </div>
        <div class="system-info-item">
            <span class="system-info-label">Database Status</span>
            <span class="system-info-value">Connected</span>
        </div>
        <div class="system-info-item">
            <span class="system-info-label">Network Status</span>
            <span class="system-info-value">Online</span>
        </div>
        <div class="system-info-item">
            <span class="system-info-label">Last Backup</span>
            <span class="system-info-value">${new Date().toLocaleDateString()}</span>
        </div>
    `;
}

function emergencyStop() {
    robots.forEach(robot => {
        if (robot.status === 'moving') {
            sendRobotCommand(robot.id, 'pause');
        }
    });
    showNotification('Emergency stop activated - All robots paused', 'warning');
}

function resumeAll() {
    robots.forEach(robot => {
        if (robot.status === 'idle' && robot.currentTask) {
            sendRobotCommand(robot.id, 'resume');
        }
    });
    showNotification('All operations resumed', 'success');
}

function resetSystem() {
    if (confirm('Are you sure you want to reset the system? This will clear all current tasks.')) {
        // In a real system, this would reset the system state
        showNotification('System reset initiated', 'info');
    }
}

function refreshAnalytics() {
    updateAnalyticsPage();
    showNotification('Analytics data refreshed', 'success');
}


// Enhanced Admin Functions
function rebootSystem() {
    if (confirm('Are you sure you want to reboot the system? This will temporarily stop all operations.')) {
        showNotification('System reboot initiated. Please wait...', 'warning');
        
        // Simulate system reboot
        setTimeout(() => {
            showNotification('System reboot completed successfully', 'success');
            location.reload();
        }, 3000);
    }
}

function updateSecuritySettings() {
    const sessionTimeout = document.getElementById('sessionTimeout').value;
    const maxAttempts = document.getElementById('maxAttempts').value;
    const strongPasswords = document.getElementById('strongPasswords').checked;
    const twoFactor = document.getElementById('twoFactor').checked;
    
    const settings = {
        sessionTimeout: parseInt(sessionTimeout),
        maxAttempts: parseInt(maxAttempts),
        strongPasswords,
        twoFactor
    };
    
    // In a real application, this would send to the server
    console.log('Security settings updated:', settings);
    showNotification('Security settings updated successfully', 'success');
}

function updateSystemUptime() {
    const uptimeElement = document.getElementById('systemUptime');
    if (uptimeElement) {
        const hours = Math.floor(Math.random() * 720) + 24;
        const days = Math.floor(hours / 24);
        const remainingHours = hours % 24;
        uptimeElement.textContent = `${days}d ${remainingHours}h`;
    }
}

function addActivityLogEntry(user, action, status) {
    const activityLog = document.getElementById('activityLog');
    if (!activityLog) return;
    
    const now = new Date();
    const timeString = now.toTimeString().split(' ')[0];
    
    const logEntry = document.createElement('div');
    logEntry.className = 'log-entry';
    logEntry.innerHTML = `
        <span class="log-time">${timeString}</span>
        <span class="log-user">${user}</span>
        <span class="log-action">${action}</span>
        <span class="log-status ${status.toLowerCase()}">${status}</span>
    `;
    
    // Add to top of log
    activityLog.insertBefore(logEntry, activityLog.firstChild);
    
    // Keep only last 10 entries
    while (activityLog.children.length > 10) {
        activityLog.removeChild(activityLog.lastChild);
    }
}

// Enhanced emergency functions with logging
function emergencyStop() {
    if (confirm('EMERGENCY STOP: This will immediately halt all robot operations. Continue?')) {
        fetch('/api/robots/reset', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            showNotification('EMERGENCY STOP ACTIVATED - All robots stopped', 'error');
            addActivityLogEntry(localStorage.getItem('userName') || 'admin', 'Emergency stop activated', 'Success');
        })
        .catch(error => {
            console.error('Emergency stop failed:', error);
            showNotification('Emergency stop failed', 'error');
        });
    }
}

function resumeAll() {
    if (confirm('Resume all robot operations?')) {
        // In a real application, this would call a resume API
        showNotification('All robot operations resumed', 'success');
        addActivityLogEntry(localStorage.getItem('userName') || 'admin', 'Operations resumed', 'Success');
    }
}

function resetSystem() {
    if (confirm('Reset system to default state? This will clear all current tasks.')) {
        fetch('/api/robots/reset', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            showNotification('System reset completed', 'success');
            addActivityLogEntry(localStorage.getItem('userName') || 'admin', 'System reset', 'Success');
            // Refresh the dashboard
            setTimeout(() => {
                location.reload();
            }, 2000);
        })
        .catch(error => {
            console.error('System reset failed:', error);
            showNotification('System reset failed', 'error');
        });
    }
}

// Initialize admin page when it becomes active
function initializeAdminPage() {
    updateSystemUptime();
    
    // Update uptime every minute
    setInterval(updateSystemUptime, 60000);
    
    // Add initial log entry
    addActivityLogEntry(localStorage.getItem('userName') || 'admin', 'Admin panel accessed', 'Info');
}

// Call initialize when admin page is shown
document.addEventListener('DOMContentLoaded', function() {
    const adminNavItem = document.querySelector('[data-page="admin"]');
    if (adminNavItem) {
        adminNavItem.addEventListener('click', function() {
            setTimeout(initializeAdminPage, 100);
        });
    }
});