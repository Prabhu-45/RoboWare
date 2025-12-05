const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const cors = require("cors");
const path = require("path");
const { v4: uuidv4 } = require("uuid");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const session = require("express-session");
const cookieParser = require("cookie-parser");

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(cookieParser());
app.use(session({
  secret: process.env.SESSION_SECRET || 'your-session-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: { secure: false, maxAge: 24 * 60 * 60 * 1000 } // 24 hours
}));

// Authentication Configuration
const JWT_SECRET = process.env.JWT_SECRET || "your-super-secret-jwt-key-change-in-production";
const SALT_ROUNDS = 10;

// User database (in production, use a real database)
const users = [
  {
    id: 1,
    username: "admin",
    password: "$2b$10$2GiUJ/IkR7jde8dYMHLUo.vFDfzxtvjIx0BAS4HVPxtY3KR71Nyw.", // warehouse123
    role: "admin",
    name: "System Administrator",
    permissions: ["all"]
  },
  {
    id: 2,
    username: "manager",
    password: "$2b$10$cHuxZ..z6XS6dxhYa9xtauz2xai8xgqg5Qn.WrLZhwp4KIVZMiImq", // manager123
    role: "manager",
    name: "Warehouse Manager",
    permissions: ["view", "manage_tasks", "manage_robots", "view_analytics"]
  },
  {
    id: 3,
    username: "operator",
    password: "$2b$10$RXUMNbJ5dEU44celVOoGK.Op/y4eajcPwVmSbM.Ptfu78DjTV6f/e", // operator123
    role: "operator",
    name: "Warehouse Operator",
    permissions: ["view", "manage_tasks"]
  }
];

// Authentication middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(403).json({ error: 'Invalid or expired token' });
    }
    req.user = user;
    next();
  });
};

// Permission middleware
const requirePermission = (permission) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    
    if (req.user.permissions.includes('all') || req.user.permissions.includes(permission)) {
      next();
    } else {
      res.status(403).json({ error: 'Insufficient permissions' });
    }
  };
};

// Admin-only middleware
const requireAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Admin access required' });
  }
  next();
};

// Website access password
const WEBSITE_PASSWORD = process.env.WEBSITE_PASSWORD || "warehouse2024";

// Website password middleware
const checkWebsitePassword = (req, res, next) => {
  const websiteAccess = req.session?.websiteAccess || req.cookies?.websiteAccess;
  
  if (websiteAccess === 'granted') {
    next();
  } else {
    res.sendFile(path.join(__dirname, 'public', 'website-login.html'));
  }
};

// Website password verification
app.post('/api/website-access', (req, res) => {
  const { password } = req.body;
  
  if (password === WEBSITE_PASSWORD) {
    // Set cookie for 24 hours
    res.cookie('websiteAccess', 'granted', { 
      maxAge: 24 * 60 * 60 * 1000, 
      httpOnly: true 
    });
    res.json({ success: true });
  } else {
    res.status(401).json({ error: 'Invalid website password' });
  }
});

// Serve website login page for password protection
app.get('/', checkWebsitePassword, (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// Serve main app - authentication will be handled by client-side JavaScript
app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Static files - serve public directory
app.use(express.static("public"));

// Medicine Warehouse Configuration
const WAREHOUSE_CONFIG = {
  width: 1400,
  height: 1000,
  rooms: [
    {
      id: 1,
      name: "Antibiotics Storage",
      x: 100,
      y: 100,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 2,
      name: "Pain Relief Storage",
      x: 320,
      y: 100,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 3,
      name: "Vitamins Storage",
      x: 540,
      y: 100,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 4,
      name: "Cardiac Medicine",
      x: 760,
      y: 100,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 5,
      name: "Diabetes Medicine",
      x: 980,
      y: 100,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 6,
      name: "Cold & Flu Storage",
      x: 100,
      y: 280,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 7,
      name: "Surgical Supplies",
      x: 320,
      y: 280,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 8,
      name: "Emergency Medicine",
      x: 540,
      y: 280,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 9,
      name: "Prescription Drugs",
      x: 760,
      y: 280,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 10,
      name: "OTC Medicine",
      x: 980,
      y: 280,
      width: 180,
      height: 120,
      racks: 20,
    },
    {
      id: 11,
      name: "Quality Control",
      x: 100,
      y: 460,
      width: 300,
      height: 150,
    },
    { id: 12, name: "Packaging Area", x: 450, y: 460, width: 300, height: 150 },
    {
      id: 13,
      name: "Billing & Dispatch",
      x: 800,
      y: 460,
      width: 360,
      height: 150,
    },
  ],
  chargingStation: { x: 50, y: 50, width: 80, height: 80 },
  obstacles: [
    { x: 420, y: 420, width: 20, height: 80 },
    { x: 770, y: 420, width: 20, height: 80 },
  ],
};

// Medicine Inventory
const MEDICINE_INVENTORY = [
  // Antibiotics
  {
    id: "AMX500",
    name: "Amoxicillin 500mg",
    category: "Antibiotics",
    room: 1,
    weight: 0.1,
  },
  {
    id: "AZM250",
    name: "Azithromycin 250mg",
    category: "Antibiotics",
    room: 1,
    weight: 0.08,
  },
  {
    id: "CIP500",
    name: "Ciprofloxacin 500mg",
    category: "Antibiotics",
    room: 1,
    weight: 0.12,
  },
  {
    id: "DOX100",
    name: "Doxycycline 100mg",
    category: "Antibiotics",
    room: 1,
    weight: 0.09,
  },

  // Pain Relief
  {
    id: "PCM500",
    name: "Paracetamol 500mg",
    category: "Pain Relief",
    room: 2,
    weight: 0.05,
  },
  {
    id: "IBU400",
    name: "Ibuprofen 400mg",
    category: "Pain Relief",
    room: 2,
    weight: 0.06,
  },
  {
    id: "ASP325",
    name: "Aspirin 325mg",
    category: "Pain Relief",
    room: 2,
    weight: 0.04,
  },
  {
    id: "DIC50",
    name: "Diclofenac 50mg",
    category: "Pain Relief",
    room: 2,
    weight: 0.07,
  },

  // Vitamins
  {
    id: "VITC1000",
    name: "Vitamin C 1000mg",
    category: "Vitamins",
    room: 3,
    weight: 0.03,
  },
  {
    id: "VITD3",
    name: "Vitamin D3 2000IU",
    category: "Vitamins",
    room: 3,
    weight: 0.02,
  },
  {
    id: "VITB12",
    name: "Vitamin B12 Complex",
    category: "Vitamins",
    room: 3,
    weight: 0.025,
  },
  {
    id: "MULTI",
    name: "Multivitamin Tablets",
    category: "Vitamins",
    room: 3,
    weight: 0.04,
  },

  // Cardiac Medicine
  {
    id: "ATN50",
    name: "Atenolol 50mg",
    category: "Cardiac",
    room: 4,
    weight: 0.08,
  },
  {
    id: "AML5",
    name: "Amlodipine 5mg",
    category: "Cardiac",
    room: 4,
    weight: 0.06,
  },
  {
    id: "MET25",
    name: "Metoprolol 25mg",
    category: "Cardiac",
    room: 4,
    weight: 0.07,
  },
  {
    id: "LIS10",
    name: "Lisinopril 10mg",
    category: "Cardiac",
    room: 4,
    weight: 0.05,
  },

  // Diabetes Medicine
  {
    id: "MET500",
    name: "Metformin 500mg",
    category: "Diabetes",
    room: 5,
    weight: 0.1,
  },
  {
    id: "GLI5",
    name: "Glimepiride 5mg",
    category: "Diabetes",
    room: 5,
    weight: 0.08,
  },
  {
    id: "INS",
    name: "Insulin Injection",
    category: "Diabetes",
    room: 5,
    weight: 0.15,
  },
  {
    id: "GLU80",
    name: "Gliclazide 80mg",
    category: "Diabetes",
    room: 5,
    weight: 0.09,
  },

  // Cold & Flu
  {
    id: "CEF500",
    name: "Cetirizine 500mg",
    category: "Cold & Flu",
    room: 6,
    weight: 0.04,
  },
  {
    id: "LOR10",
    name: "Loratadine 10mg",
    category: "Cold & Flu",
    room: 6,
    weight: 0.03,
  },
  {
    id: "PHE10",
    name: "Phenylephrine 10mg",
    category: "Cold & Flu",
    room: 6,
    weight: 0.05,
  },
  {
    id: "DXM15",
    name: "Dextromethorphan 15mg",
    category: "Cold & Flu",
    room: 6,
    weight: 0.06,
  },

  // Surgical Supplies
  {
    id: "SYR10",
    name: "Disposable Syringes 10ml",
    category: "Surgical",
    room: 7,
    weight: 0.02,
  },
  {
    id: "BAND",
    name: "Surgical Bandages",
    category: "Surgical",
    room: 7,
    weight: 0.1,
  },
  {
    id: "GLOVE",
    name: "Surgical Gloves",
    category: "Surgical",
    room: 7,
    weight: 0.05,
  },
  {
    id: "MASK",
    name: "Surgical Masks",
    category: "Surgical",
    room: 7,
    weight: 0.01,
  },

  // Emergency Medicine
  {
    id: "EPI",
    name: "Epinephrine Injection",
    category: "Emergency",
    room: 8,
    weight: 0.2,
  },
  {
    id: "ATRO",
    name: "Atropine Injection",
    category: "Emergency",
    room: 8,
    weight: 0.18,
  },
  {
    id: "DOPA",
    name: "Dopamine Injection",
    category: "Emergency",
    room: 8,
    weight: 0.25,
  },
  {
    id: "NALOX",
    name: "Naloxone Injection",
    category: "Emergency",
    room: 8,
    weight: 0.15,
  },

  // Prescription Drugs
  {
    id: "PRED5",
    name: "Prednisolone 5mg",
    category: "Prescription",
    room: 9,
    weight: 0.06,
  },
  {
    id: "WARFA5",
    name: "Warfarin 5mg",
    category: "Prescription",
    room: 9,
    weight: 0.04,
  },
  {
    id: "DIGOX",
    name: "Digoxin 0.25mg",
    category: "Prescription",
    room: 9,
    weight: 0.03,
  },
  {
    id: "FURO40",
    name: "Furosemide 40mg",
    category: "Prescription",
    room: 9,
    weight: 0.05,
  },

  // OTC Medicine
  {
    id: "ANTAC",
    name: "Antacid Tablets",
    category: "OTC",
    room: 10,
    weight: 0.08,
  },
  {
    id: "LAXAT",
    name: "Laxative Tablets",
    category: "OTC",
    room: 10,
    weight: 0.06,
  },
  {
    id: "PROBIO",
    name: "Probiotic Capsules",
    category: "OTC",
    room: 10,
    weight: 0.04,
  },
  {
    id: "OMEG3",
    name: "Omega-3 Fish Oil",
    category: "OTC",
    room: 10,
    weight: 0.12,
  },
];

// Global state
let robots = [];
let tasks = [];
let pickLists = [];
let orders = [];
let systemStats = {
  totalTasksCompleted: 0,
  totalDistanceTraveled: 0,
  averageTaskTime: 0,
  robotsActive: 0,
};

// Initialize robots with detailed specifications
function initializeRobots() {
  const robotTypes = [
    { type: "Heavy Lifter", maxLoad: 5000, speed: 1.5, batteryCapacity: 100 }, // Increased maxLoad for medicine weights
    { type: "Speed Runner", maxLoad: 2000, speed: 3, batteryCapacity: 80 },
    { type: "Standard", maxLoad: 3000, speed: 2, batteryCapacity: 90 },
    { type: "Precision", maxLoad: 1500, speed: 1.8, batteryCapacity: 85 },
    { type: "Multi-Task", maxLoad: 2500, speed: 2.2, batteryCapacity: 95 },
  ];

  robots.length = 0; // Clear existing robots

  for (let i = 1; i <= 5; i++) {
    const robotSpec = robotTypes[i - 1];
    robots.push({
      id: `Robot-${i}`,
      name: `${robotSpec.type} Unit ${i}`,
      type: robotSpec.type,
      x: 50 + i * 30,
      y: 50,
      targetX: 50 + i * 30,
      targetY: 50,
      battery: Math.floor(Math.random() * 30) + 70, // Start with higher battery (70-100%)
      batteryCapacity: robotSpec.batteryCapacity,
      status: "idle", // Start all robots as idle
      currentTask: null,
      speed: robotSpec.speed,
      maxLoad: robotSpec.maxLoad,
      currentLoad: 0,
      path: [],
      totalDistance: 0,
      tasksCompleted: 0,
      lastActivity: new Date(),
      isCharging: false,
      chargingStartTime: null,
      maintenanceScheduled: false, // Start with no maintenance needed
      operatingHours: Math.floor(Math.random() * 50) + 10, // Lower operating hours
      efficiency: Math.floor(Math.random() * 15) + 85, // 85-100%
      lastMaintenance: new Date(
        Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000
      ), // Recent maintenance
      errorCount: 0,
      temperature: 25 + Math.random() * 5, // 25-30°C (normal range)
      location: {
        zone: "Charging Station",
        coordinates: { x: 50 + i * 30, y: 50 },
      },
    });
  }

  console.log(
    `Initialized ${robots.length} robots:`,
    robots.map((r) => ({
      id: r.id,
      status: r.status,
      battery: r.battery,
      maxLoad: r.maxLoad,
    }))
  );
}

// A* Pathfinding Algorithm
class AStar {
  constructor(warehouse) {
    this.warehouse = warehouse;
    this.gridSize = 20;
    this.cols = Math.ceil(warehouse.width / this.gridSize);
    this.rows = Math.ceil(warehouse.height / this.gridSize);
  }

  isObstacle(x, y) {
    // Check obstacles
    for (let obstacle of this.warehouse.obstacles) {
      if (
        x >= obstacle.x &&
        x <= obstacle.x + obstacle.width &&
        y >= obstacle.y &&
        y <= obstacle.y + obstacle.height
      ) {
        return true;
      }
    }

    // Check room boundaries (can enter rooms)
    for (let room of this.warehouse.rooms) {
      const margin = 10;
      if (
        x >= room.x - margin &&
        x <= room.x + room.width + margin &&
        y >= room.y - margin &&
        y <= room.y + room.height + margin
      ) {
        // Inside room area is accessible
        if (
          x >= room.x &&
          x <= room.x + room.width &&
          y >= room.y &&
          y <= room.y + room.height
        ) {
          return false;
        }
      }
    }

    return false;
  }

  findPath(startX, startY, endX, endY) {
    const start = {
      x: Math.floor(startX / this.gridSize),
      y: Math.floor(startY / this.gridSize),
    };
    const end = {
      x: Math.floor(endX / this.gridSize),
      y: Math.floor(endY / this.gridSize),
    };

    const openSet = [start];
    const closedSet = [];
    const cameFrom = new Map();
    const gScore = new Map();
    const fScore = new Map();

    gScore.set(`${start.x},${start.y}`, 0);
    fScore.set(`${start.x},${start.y}`, this.heuristic(start, end));

    while (openSet.length > 0) {
      let current = openSet.reduce((a, b) =>
        fScore.get(`${a.x},${a.y}`) < fScore.get(`${b.x},${b.y}`) ? a : b
      );

      if (current.x === end.x && current.y === end.y) {
        return this.reconstructPath(cameFrom, current);
      }

      openSet.splice(openSet.indexOf(current), 1);
      closedSet.push(current);

      for (let neighbor of this.getNeighbors(current)) {
        if (closedSet.some((n) => n.x === neighbor.x && n.y === neighbor.y))
          continue;
        if (
          this.isObstacle(
            neighbor.x * this.gridSize,
            neighbor.y * this.gridSize
          )
        )
          continue;

        const tentativeGScore = gScore.get(`${current.x},${current.y}`) + 1;

        if (!openSet.some((n) => n.x === neighbor.x && n.y === neighbor.y)) {
          openSet.push(neighbor);
        } else if (
          tentativeGScore >= gScore.get(`${neighbor.x},${neighbor.y}`)
        ) {
          continue;
        }

        cameFrom.set(`${neighbor.x},${neighbor.y}`, current);
        gScore.set(`${neighbor.x},${neighbor.y}`, tentativeGScore);
        fScore.set(
          `${neighbor.x},${neighbor.y}`,
          tentativeGScore + this.heuristic(neighbor, end)
        );
      }
    }

    return []; // No path found
  }

  getNeighbors(node) {
    const neighbors = [];
    const directions = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
      [-1, -1],
      [-1, 1],
      [1, -1],
      [1, 1],
    ];

    for (let [dx, dy] of directions) {
      const x = node.x + dx;
      const y = node.y + dy;
      if (x >= 0 && x < this.cols && y >= 0 && y < this.rows) {
        neighbors.push({ x, y });
      }
    }
    return neighbors;
  }

  heuristic(a, b) {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  reconstructPath(cameFrom, current) {
    const path = [current];
    while (cameFrom.has(`${current.x},${current.y}`)) {
      current = cameFrom.get(`${current.x},${current.y}`);
      path.unshift(current);
    }
    return path.map((p) => ({
      x: p.x * this.gridSize,
      y: p.y * this.gridSize,
    }));
  }
}

const pathfinder = new AStar(WAREHOUSE_CONFIG);

// Enhanced robot movement simulation with detailed tracking
function updateRobotPositions() {
  robots.forEach((robot) => {
    // Update robot temperature and operating hours
    robot.operatingHours += 0.001; // Increment operating hours
    robot.temperature =
      25 + Math.random() * 10 + (robot.status === "moving" ? 5 : 0);

    // Update location information
    updateRobotLocation(robot);

    // Update task timers and progress
    if (robot.currentTask) {
      updateTaskProgress(robot.currentTask);
    }

    if (robot.status === "charging") {
      // Handle charging with realistic charging curve
      if (robot.chargingStartTime) {
        // If robot just started charging and not at charging station, move there first
        if (robot.location.zone !== "Charging Station") {
          const chargingStation = WAREHOUSE_CONFIG.chargingStation;
          const targetX = chargingStation.x + chargingStation.width / 2;
          const targetY = chargingStation.y + chargingStation.height / 2;

          // Move towards charging station
          const moveProgress = Math.min(
            1,
            (Date.now() - robot.chargingStartTime) / (10 * 1000)
          ); // 10 seconds to reach
          moveRobotTowardsTarget(
            robot,
            { x: targetX, y: targetY },
            moveProgress
          );

          if (moveProgress >= 1) {
            robot.location.zone = "Charging Station";
            robot.x = targetX;
            robot.y = targetY;
            console.log(`Robot ${robot.id} reached charging station`);
          }
        } else {
          // Robot is at charging station, charge the battery
          const chargingTime = (Date.now() - robot.chargingStartTime) / 1000;
          const chargingRate = robot.battery < 80 ? 1.0 : 0.3; // Slower charging when nearly full
          robot.battery = Math.min(
            robot.batteryCapacity,
            robot.battery + chargingTime * chargingRate * 0.01
          );

          if (robot.battery >= robot.batteryCapacity * 0.95) {
            robot.status = "idle";
            robot.isCharging = false;
            robot.chargingStartTime = null;
            console.log(
              `Robot ${robot.id} charging completed, staying at charging station`
            );
          }
        }
      }
    } else if (robot.status === "moving" && robot.path.length > 0) {
      const target = robot.path[0];
      const dx = target.x - robot.x;
      const dy = target.y - robot.y;
      const distance = Math.sqrt(dx * dx + dy * dy);

      if (distance < robot.speed) {
        robot.x = target.x;
        robot.y = target.y;
        robot.path.shift();
        robot.totalDistance += distance;

        if (robot.path.length === 0) {
          // Reached destination
          if (robot.currentTask) {
            const task = robot.currentTask;

            if (task.phase === "moving_to_rack") {
              // Reached the rack, start picking/packing
              task.phase = "picking";
              task.status = "picking";
              task.phaseStartTimes.packing = new Date();
              robot.status = "picking";

              // Set timer for packing process
              setTimeout(() => {
                if (robot.currentTask && robot.currentTask.id === task.id) {
                  // Packing completed, move to billing
                  task.phase = "moving_to_billing";
                  task.status = "moving_to_billing";
                  task.phaseStartTimes.moveToBilling = new Date();
                  robot.status = "delivering";
                  robot.currentLoad = task.weight;

                  // Generate path to billing area
                  robot.path = pathfinder.findPath(
                    robot.x,
                    robot.y,
                    task.billingLocation.x,
                    task.billingLocation.y
                  );
                }
              }, task.phaseEstimates.packing * 1000);
            } else if (task.phase === "moving_to_billing") {
              // Reached billing area, task completed
              task.phase = "completed";
              task.status = "completed";
              task.completedAt = new Date();
              task.actualTime = (task.completedAt - task.createdAt) / 1000;
              task.progress = 100;
              task.phaseProgress = 100;

              robot.status = "idle";
              robot.currentTask = null;
              robot.currentLoad = 0;
              robot.tasksCompleted++;
              robot.efficiency = Math.min(100, robot.efficiency + 0.1);
              systemStats.totalTasksCompleted++;
            }
          } else {
            robot.status = "idle";
          }
        }
      } else {
        robot.x += (dx / distance) * robot.speed;
        robot.y += (dy / distance) * robot.speed;
      }

      // Consume battery based on load and movement
      const batteryConsumption =
        0.01 + (robot.currentLoad / robot.maxLoad) * 0.005;
      robot.battery = Math.max(0, robot.battery - batteryConsumption);

      // Auto return to charge if battery critically low (only for idle robots without tasks)
      if (
        robot.battery < 15 &&
        robot.status !== "charging" &&
        !robot.currentTask &&
        robot.status === "idle"
      ) {
        robot.status = "charging";
        robot.isCharging = true;
        robot.chargingStartTime = Date.now();
        robot.startPosition = { x: robot.x, y: robot.y };
        console.log(
          `Robot ${robot.id} auto-charging due to low battery (${robot.battery}%)`
        );
      }
    }

    // Check for maintenance needs
    checkMaintenanceNeeds(robot);

    // Update last activity
    if (robot.status !== "idle") {
      robot.lastActivity = new Date();
    }
  });

  // Update comprehensive system stats
  updateSystemStats();
}

function updateRobotLocation(robot) {
  const rooms = WAREHOUSE_CONFIG.rooms;
  let currentZone = "Open Area";

  for (let room of rooms) {
    if (
      robot.x >= room.x &&
      robot.x <= room.x + room.width &&
      robot.y >= room.y &&
      robot.y <= room.y + room.height
    ) {
      currentZone = room.name;
      break;
    }
  }

  // Check if in charging station
  const cs = WAREHOUSE_CONFIG.chargingStation;
  if (
    robot.x >= cs.x &&
    robot.x <= cs.x + cs.width &&
    robot.y >= cs.y &&
    robot.y <= cs.y + cs.height
  ) {
    currentZone = "Charging Station";
  }

  // Don't override location if robot is explicitly set to billing area after task completion
  if (
    robot.location &&
    robot.location.zone === "Billing & Dispatch" &&
    robot.status === "idle"
  ) {
    // Keep robot at billing area unless it's moving to charge
    if (robot.status !== "charging") {
      return; // Don't update location, keep it at billing area
    }
  }

  robot.location = {
    zone: currentZone,
    coordinates: { x: Math.round(robot.x), y: Math.round(robot.y) },
  };
}

function checkMaintenanceNeeds(robot) {
  const hoursSinceLastMaintenance =
    (Date.now() - robot.lastMaintenance) / (1000 * 60 * 60);

  if (hoursSinceLastMaintenance > 168 || robot.operatingHours > 200) {
    // 1 week or 200 hours
    robot.maintenanceScheduled = true;
  }

  if (robot.temperature > 40) {
    robot.errorCount++;
    if (robot.errorCount > 5) {
      robot.status = "maintenance";
      robot.maintenanceScheduled = true;
    }
  }
}

function updateTaskProgress(task) {
  if (!task) return;

  const now = new Date();
  const elapsed = (now - task.startedAt) / 1000;

  // Update timer
  task.timer.elapsed = elapsed;
  task.timer.remaining = Math.max(0, task.estimatedTime - elapsed);

  // Handle completed tasks
  if (task.status === "completed" || task.phase === "completed") {
    task.progress = 100;
    task.phaseProgress = 100;
    return;
  }

  // Find the robot assigned to this task
  const robot = robots.find((r) => r.id === task.robotId);
  if (!robot) return;

  // Update progress and robot position based on phase and elapsed time
  switch (task.phase) {
    case "moving_to_rack":
      const moveProgress = Math.min(
        100,
        (elapsed / task.phaseEstimates.moveToRack) * 100
      );
      task.phaseProgress = moveProgress;
      task.progress = Math.min(25, moveProgress * 0.25);

      // Move robot towards target location
      moveRobotTowardsTarget(robot, task.targetLocation, moveProgress / 100);
      robot.status = "moving";

      // Auto-transition to picking phase when time is up
      if (elapsed >= task.phaseEstimates.moveToRack) {
        task.phase = "picking";
        task.status = "picking";
        task.phaseStartTimes.packing = now;
        robot.status = "picking";
        robot.x = task.targetLocation.x;
        robot.y = task.targetLocation.y;
        console.log(
          `Task ${task.id} transitioned to picking phase - Robot at storage room`
        );
      }
      break;

    case "picking":
      const pickingElapsed = task.phaseStartTimes.packing
        ? (now - task.phaseStartTimes.packing) / 1000
        : 0;
      const pickingProgress = Math.min(
        100,
        (pickingElapsed / task.phaseEstimates.packing) * 100
      );
      task.phaseProgress = pickingProgress;
      task.progress = 25 + pickingProgress * 0.5;

      // Keep robot at storage location during picking
      robot.status = "picking";
      robot.x = task.targetLocation.x;
      robot.y = task.targetLocation.y;
      robot.currentLoad = task.weight * (pickingProgress / 100);

      // Auto-transition to moving_to_billing phase when time is up
      if (pickingElapsed >= task.phaseEstimates.packing) {
        task.phase = "moving_to_billing";
        task.status = "moving_to_billing";
        task.phaseStartTimes.moveToBilling = now;
        robot.status = "moving";
        robot.currentLoad = task.weight;
        console.log(
          `Task ${task.id} transitioned to moving_to_billing phase - Robot moving to billing`
        );
      }
      break;

    case "moving_to_billing":
      const billingElapsed = task.phaseStartTimes.moveToBilling
        ? (now - task.phaseStartTimes.moveToBilling) / 1000
        : 0;
      const billingProgress = Math.min(
        100,
        (billingElapsed / task.phaseEstimates.moveToBilling) * 100
      );
      task.phaseProgress = billingProgress;
      task.progress = 75 + billingProgress * 0.25;

      // Move robot towards billing location
      moveRobotTowardsTarget(
        robot,
        task.billingLocation,
        billingProgress / 100
      );
      robot.status = "moving";

      // Auto-complete task when billing phase is done
      if (billingElapsed >= task.phaseEstimates.moveToBilling) {
        task.phase = "completed";
        task.status = "completed";
        task.progress = 100;
        task.phaseProgress = 100;
        task.completedAt = now;
        task.actualTime = elapsed;

        // Update robot status - stay at billing area
        robot.currentTask = null;
        robot.currentLoad = 0;
        robot.x = task.billingLocation.x;
        robot.y = task.billingLocation.y;
        robot.tasksCompleted++;
        robot.efficiency = Math.min(100, robot.efficiency + 0.1);
        robot.location = {
          zone: "Billing & Dispatch",
          coordinates: { x: robot.x, y: robot.y },
        };

        // Check if robot needs charging, otherwise stay idle at billing area
        if (robot.battery < 25) {
          robot.status = "charging";
          robot.isCharging = true;
          robot.chargingStartTime = Date.now();
          robot.startPosition = { x: robot.x, y: robot.y };
          console.log(
            `Task ${task.id} completed - Robot ${robot.id} moving to charging station (battery: ${robot.battery}%)`
          );
        } else {
          robot.status = "idle";
          console.log(
            `Task ${task.id} completed - Robot ${robot.id} waiting at billing area for next command (battery: ${robot.battery}%)`
          );
        }

        systemStats.totalTasksCompleted++;
        
        // Update pick list progress if this task belongs to a pick list
        if (task.pickListId) {
          const pickList = pickLists.find(p => p.id === task.pickListId);
          if (pickList) {
            // Find and update the corresponding item
            const item = pickList.items.find(i => i.medicineId === task.itemId);
            if (item) {
              item.status = 'picked';
              console.log(`Pick list item completed: ${item.medicineName}`);
            }
            
            // Update overall pick list progress
            updatePickListProgress(task.pickListId);
          }
        }
      }
      break;
  }
}

function moveRobotTowardsTarget(robot, targetLocation, progress) {
  if (!robot.startPosition) {
    robot.startPosition = { x: robot.x, y: robot.y };
  }

  // Calculate current position based on progress
  const startX = robot.startPosition.x;
  const startY = robot.startPosition.y;
  const targetX = targetLocation.x;
  const targetY = targetLocation.y;

  // Linear interpolation between start and target
  robot.x = startX + (targetX - startX) * progress;
  robot.y = startY + (targetY - startY) * progress;

  // Update total distance
  if (progress > 0) {
    const distance = Math.sqrt(
      Math.pow(targetX - startX, 2) + Math.pow(targetY - startY, 2)
    );
    robot.totalDistance += distance * 0.01; // Small increment per update
  }

  // Reset start position when reaching target
  if (progress >= 1) {
    robot.startPosition = { x: robot.x, y: robot.y };
  }
}

function updateSystemStats() {
  systemStats.robotsActive = robots.filter(
    (r) => r.status !== "idle" && r.status !== "charging"
  ).length;
  systemStats.totalDistanceTraveled = Math.round(
    robots.reduce((sum, r) => sum + r.totalDistance, 0)
  );
  systemStats.averageTaskTime =
    tasks.length > 0
      ? tasks
          .filter((t) => t.actualTime)
          .reduce((sum, t) => sum + t.actualTime, 0) /
        tasks.filter((t) => t.actualTime).length
      : 0;
  systemStats.averageEfficiency =
    robots.reduce((sum, r) => sum + r.efficiency, 0) / robots.length;
  systemStats.robotsNeedingMaintenance = robots.filter(
    (r) => r.maintenanceScheduled
  ).length;
  systemStats.totalOperatingHours = robots.reduce(
    (sum, r) => sum + r.operatingHours,
    0
  );
  systemStats.averageBatteryLevel =
    robots.reduce((sum, r) => sum + r.battery, 0) / robots.length;
}

// Authentication Routes
app.post('/api/auth/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: 'Username and password required' });
    }

    // Find user
    const user = users.find(u => u.username === username);
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Verify password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Generate JWT token
    const token = jwt.sign(
      { 
        id: user.id, 
        username: user.username, 
        role: user.role,
        permissions: user.permissions 
      },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      success: true,
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        permissions: user.permissions
      },
      // For backward compatibility
      role: user.role,
      name: user.name
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/logout', (req, res) => {
  // In a real application, you might want to blacklist the token
  res.json({ message: 'Logged out successfully' });
});

app.get('/api/auth/verify', authenticateToken, (req, res) => {
  res.json({ 
    valid: true, 
    user: {
      id: req.user.id,
      username: req.user.username,
      role: req.user.role,
      permissions: req.user.permissions
    }
  });
});

// Protected API Routes
app.get("/api/dashboard", authenticateToken, (req, res) => {
  res.json({
    robots: robots,
    tasks: tasks.filter((t) => t.status !== "completed"),
    systemStats: systemStats,
    warehouse: WAREHOUSE_CONFIG,
  });
});

app.get("/api/robots", authenticateToken, (req, res) => {
  res.json(robots);
});

app.get("/api/robots/:id", authenticateToken, (req, res) => {
  const robot = robots.find((r) => r.id === req.params.id);
  if (!robot) return res.status(404).json({ error: "Robot not found" });
  res.json(robot);
});

// Debug endpoint to check robot availability (Admin only)
app.get("/api/robots/debug/availability", authenticateToken, requireAdmin, (req, res) => {
  const robotStatus = robots.map((robot) => ({
    id: robot.id,
    name: robot.name,
    status: robot.status,
    battery: robot.battery,
    maxLoad: robot.maxLoad,
    maintenanceScheduled: robot.maintenanceScheduled,
    currentTask: robot.currentTask ? robot.currentTask.id : null,
    available:
      robot.status === "idle" &&
      robot.battery > 20 &&
      !robot.maintenanceScheduled,
  }));

  const availableCount = robotStatus.filter((r) => r.available).length;

  res.json({
    totalRobots: robots.length,
    availableRobots: availableCount,
    robotDetails: robotStatus,
  });
});

app.post("/api/tasks", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const {
    itemId,
    roomId,
    rackNumber,
    priority = "normal",
    quantity = 1,
    customer = "Default Customer",
  } = req.body;

  if (!itemId || !roomId || !rackNumber) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const medicine = MEDICINE_INVENTORY.find((m) => m.id === itemId);
  if (!medicine) return res.status(400).json({ error: "Invalid medicine ID" });

  const room = WAREHOUSE_CONFIG.rooms.find((r) => r.id === parseInt(roomId));
  if (!room) return res.status(400).json({ error: "Invalid room ID" });

  if (parseInt(rackNumber) < 1 || parseInt(rackNumber) > 20) {
    return res
      .status(400)
      .json({ error: "Rack number must be between 1 and 20" });
  }

  // Calculate total weight (medicine.weight is already in kg, convert to grams for comparison)
  const totalWeight = medicine.weight * quantity * 1000; // Convert to grams

  console.log(
    `Task request: ${medicine.name}, Quantity: ${quantity}, Unit weight: ${medicine.weight}kg, Total weight: ${totalWeight}g`
  );

  // Find best available robot based on multiple criteria
  let availableRobots = robots.filter(
    (r) =>
      r.status === "idle" &&
      r.battery > 20 &&
      r.maxLoad >= totalWeight &&
      !r.maintenanceScheduled
  );

  // If no robots meet strict criteria, relax the requirements
  if (availableRobots.length === 0) {
    availableRobots = robots.filter(
      (r) =>
        (r.status === "idle" || r.status === "charging") &&
        r.battery > 10 &&
        !r.maintenanceScheduled
    );
  }

  // If still no robots, use any available robot
  if (availableRobots.length === 0) {
    availableRobots = robots.filter(
      (r) => r.status !== "maintenance" && r.battery > 5
    );
  }

  if (availableRobots.length === 0) {
    console.log(
      "No robots available. Current robot status:",
      robots.map((r) => ({
        id: r.id,
        status: r.status,
        battery: r.battery,
        maxLoad: r.maxLoad,
        maintenanceScheduled: r.maintenanceScheduled,
        currentTask: r.currentTask ? "Has task" : "No task",
      }))
    );

    return res.status(400).json({
      error:
        "No robots available. All robots are either in maintenance or have critically low battery.",
      robotStatus: robots.map((r) => ({
        id: r.id,
        status: r.status,
        battery: r.battery,
        maxLoad: r.maxLoad,
        maintenanceScheduled: r.maintenanceScheduled,
      })),
      requestedWeight: totalWeight,
    });
  }

  // Calculate rack position within room
  const racksPerRow = 4;
  const rackRow = Math.floor((parseInt(rackNumber) - 1) / racksPerRow);
  const rackCol = (parseInt(rackNumber) - 1) % racksPerRow;
  const rackWidth = room.width / racksPerRow;
  const rackHeight = room.height / 5; // 5 rows of racks

  const targetX = room.x + rackCol * rackWidth + rackWidth / 2;
  const targetY = room.y + rackRow * rackHeight + rackHeight / 2;

  // Select best robot based on distance, efficiency, and load capacity
  const bestRobot = availableRobots.reduce((best, robot) => {
    const distance = Math.sqrt(
      Math.pow(robot.x - targetX, 2) + Math.pow(robot.y - targetY, 2)
    );
    const bestDistance = Math.sqrt(
      Math.pow(best.x - targetX, 2) + Math.pow(best.y - targetY, 2)
    );

    // Score based on distance, efficiency, and battery level
    const robotScore = 1000 - distance + robot.efficiency + robot.battery;
    const bestScore = 1000 - bestDistance + best.efficiency + best.battery;

    return robotScore > bestScore ? robot : best;
  });

  // Calculate estimated times for each phase
  const distanceToRack = Math.sqrt(
    Math.pow(bestRobot.x - targetX, 2) + Math.pow(bestRobot.y - targetY, 2)
  );
  const billingArea = WAREHOUSE_CONFIG.rooms.find(
    (r) => r.name === "Billing & Dispatch"
  );
  const distanceToBilling = Math.sqrt(
    Math.pow(targetX - (billingArea.x + billingArea.width / 2), 2) +
      Math.pow(targetY - (billingArea.y + billingArea.height / 2), 2)
  );

  const moveToRackTime = Math.ceil(distanceToRack / bestRobot.speed);
  const packingTime = Math.ceil(quantity * 2 + totalWeight / 100); // 2 seconds per item + weight factor
  const moveToBillingTime = Math.ceil(distanceToBilling / bestRobot.speed);
  const totalEstimatedTime = moveToRackTime + packingTime + moveToBillingTime;

  const task = {
    id: uuidv4(),
    itemId: medicine.id,
    itemName: medicine.name,
    category: medicine.category,
    roomId,
    rackNumber: parseInt(rackNumber),
    priority,
    weight: totalWeight,
    quantity,
    customer,
    robotId: bestRobot.id,
    robotName: bestRobot.name,
    status: "moving_to_rack",
    phase: "moving_to_rack", // moving_to_rack, picking, moving_to_billing, completed
    createdAt: new Date(),
    startedAt: new Date(),
    targetLocation: { x: targetX, y: targetY },
    billingLocation: {
      x: billingArea.x + billingArea.width / 2,
      y: billingArea.y + billingArea.height / 2,
    },
    estimatedTime: totalEstimatedTime,
    phaseEstimates: {
      moveToRack: moveToRackTime,
      packing: packingTime,
      moveToBilling: moveToBillingTime,
    },
    phaseStartTimes: {
      moveToRack: new Date(),
      packing: null,
      moveToBilling: null,
    },
    actualTime: null,
    room: room.name,
    progress: 0,
    phaseProgress: 0,
    notes: `${medicine.name} - ${quantity} units assigned to ${bestRobot.name}`,
    urgency:
      priority === "urgent" ? "HIGH" : priority === "high" ? "MEDIUM" : "LOW",
    timer: {
      started: new Date(),
      elapsed: 0,
      remaining: totalEstimatedTime,
    },
  };

  tasks.push(task);

  // Assign task to robot
  bestRobot.currentTask = task;
  bestRobot.status = "moving";
  bestRobot.startPosition = { x: bestRobot.x, y: bestRobot.y }; // Store starting position
  bestRobot.path = pathfinder.findPath(
    bestRobot.x,
    bestRobot.y,
    targetX,
    targetY
  );
  bestRobot.lastActivity = new Date();

  res.json({
    task,
    robot: {
      id: bestRobot.id,
      name: bestRobot.name,
      type: bestRobot.type,
      battery: bestRobot.battery,
      efficiency: bestRobot.efficiency,
    },
    message: `Medicine picking task assigned to ${bestRobot.name}`,
    estimatedTime: totalEstimatedTime,
  });
});

// API endpoint to get medicine inventory
app.get("/api/medicines", authenticateToken, (req, res) => {
  res.json(MEDICINE_INVENTORY);
});

app.get("/api/tasks", authenticateToken, (req, res) => {
  res.json(tasks);
});

// Initialize sample pick lists
function initializeSamplePickLists() {
  const samplePickLists = [
    {
      id: uuidv4(),
      name: "Morning Orders - City Medical Center",
      customer: "City Medical Center",
      priority: "high",
      status: "in_progress",
      createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000), // 2 hours ago
      dueDate: new Date(Date.now() + 4 * 60 * 60 * 1000), // 4 hours from now
      notes: "Urgent order for ICU supplies",
      items: [
        {
          id: uuidv4(),
          medicineId: "AMX500",
          medicineName: "Amoxicillin 500mg",
          quantity: 100,
          roomId: 1,
          rackNumber: 5,
          status: "picked",
        },
        {
          id: uuidv4(),
          medicineId: "PCM500",
          medicineName: "Paracetamol 500mg",
          quantity: 200,
          roomId: 2,
          rackNumber: 3,
          status: "picked",
        },
        {
          id: uuidv4(),
          medicineId: "IBU400",
          medicineName: "Ibuprofen 400mg",
          quantity: 150,
          roomId: 2,
          rackNumber: 7,
          status: "pending",
        },
        {
          id: uuidv4(),
          medicineId: "INS",
          medicineName: "Insulin Injection",
          quantity: 50,
          roomId: 5,
          rackNumber: 12,
          status: "pending",
        },
      ],
      assignedRobots: ["Robot-1", "Robot-3"],
    },
    {
      id: uuidv4(),
      name: "Weekly Pharmacy Restock",
      customer: "Green Valley Pharmacy",
      priority: "normal",
      status: "pending",
      createdAt: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours from now
      notes: "Regular weekly restock order",
      items: [
        {
          id: uuidv4(),
          medicineId: "VITC1000",
          medicineName: "Vitamin C 1000mg",
          quantity: 300,
          roomId: 3,
          rackNumber: 8,
          status: "pending",
        },
        {
          id: uuidv4(),
          medicineId: "VITD3",
          medicineName: "Vitamin D3 2000IU",
          quantity: 250,
          roomId: 3,
          rackNumber: 9,
          status: "pending",
        },
        {
          id: uuidv4(),
          medicineId: "ANTAC",
          medicineName: "Antacid Tablets",
          quantity: 400,
          roomId: 10,
          rackNumber: 15,
          status: "pending",
        },
        {
          id: uuidv4(),
          medicineId: "CEF500",
          medicineName: "Cetirizine 500mg",
          quantity: 180,
          roomId: 6,
          rackNumber: 4,
          status: "pending",
        },
      ],
      assignedRobots: [],
    },
    {
      id: uuidv4(),
      name: "Emergency Hospital Order",
      customer: "Metro General Hospital",
      priority: "urgent",
      status: "completed",
      createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000), // 6 hours ago
      completedAt: new Date(Date.now() - 1 * 60 * 60 * 1000), // 1 hour ago
      dueDate: new Date(Date.now() - 2 * 60 * 60 * 1000), // Was due 2 hours ago
      notes: "Emergency cardiac medication order",
      items: [
        {
          id: uuidv4(),
          medicineId: "ATN50",
          medicineName: "Atenolol 50mg",
          quantity: 75,
          roomId: 4,
          rackNumber: 11,
          status: "picked",
        },
        {
          id: uuidv4(),
          medicineId: "AML5",
          medicineName: "Amlodipine 5mg",
          quantity: 60,
          roomId: 4,
          rackNumber: 13,
          status: "picked",
        },
        {
          id: uuidv4(),
          medicineId: "EPI",
          medicineName: "Epinephrine Injection",
          quantity: 25,
          roomId: 8,
          rackNumber: 2,
          status: "picked",
        },
      ],
      assignedRobots: ["Robot-2"],
    },
    {
      id: uuidv4(),
      name: "Diabetes Care Package",
      customer: "Sunshine Clinic",
      priority: "normal",
      status: "pending",
      createdAt: new Date(Date.now() - 15 * 60 * 1000), // 15 minutes ago
      dueDate: new Date(Date.now() + 8 * 60 * 60 * 1000), // 8 hours from now
      notes: "Monthly diabetes care supplies",
      items: [
        {
          id: uuidv4(),
          medicineId: "MET500",
          medicineName: "Metformin 500mg",
          quantity: 120,
          roomId: 5,
          rackNumber: 6,
          status: "pending",
        },
        {
          id: uuidv4(),
          medicineId: "GLI5",
          medicineName: "Glimepiride 5mg",
          quantity: 90,
          roomId: 5,
          rackNumber: 10,
          status: "pending",
        },
        {
          id: uuidv4(),
          medicineId: "SYR10",
          medicineName: "Disposable Syringes 10ml",
          quantity: 200,
          roomId: 7,
          rackNumber: 1,
          status: "pending",
        },
      ],
      assignedRobots: [],
    },
  ];

  pickLists.push(...samplePickLists);
  console.log(`Initialized ${samplePickLists.length} sample pick lists`);
}

app.post("/api/picklists", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const {
    name,
    customer,
    items,
    priority = "normal",
    dueDate,
    notes,
  } = req.body;

  const pickList = {
    id: uuidv4(),
    name,
    customer,
    items: items.map((item) => ({
      ...item,
      id: uuidv4(),
      status: "pending",
    })),
    priority,
    status: "pending",
    createdAt: new Date(),
    dueDate: dueDate ? new Date(dueDate) : null,
    notes,
    assignedRobots: [],
  };

  pickLists.push(pickList);
  res.json(pickList);
});

app.get("/api/picklists", authenticateToken, (req, res) => {
  res.json(pickLists);
});

app.get("/api/picklists/:id", authenticateToken, (req, res) => {
  console.log("Getting pick list:", req.params.id);
  const pickList = pickLists.find((p) => p.id === req.params.id);
  if (!pickList) {
    console.log("Pick list not found:", req.params.id);
    return res.status(404).json({ error: "Pick list not found" });
  }
  console.log("Returning pick list:", pickList.name);
  res.json(pickList);
});

// This endpoint is replaced by the enhanced version below

app.post("/api/picklists/:id/pause", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const pickList = pickLists.find((p) => p.id === req.params.id);
  if (!pickList) return res.status(404).json({ error: "Pick list not found" });

  pickList.status = "pending";
  pickList.pausedAt = new Date();

  res.json({ message: "Pick list paused", pickList });
});

app.post("/api/picklists/:id/duplicate", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const originalPickList = pickLists.find((p) => p.id === req.params.id);
  if (!originalPickList)
    return res.status(404).json({ error: "Pick list not found" });

  const duplicatedPickList = {
    ...originalPickList,
    id: uuidv4(),
    name: `${originalPickList.name} (Copy)`,
    status: "pending",
    createdAt: new Date(),
    startedAt: null,
    completedAt: null,
    pausedAt: null,
    items: originalPickList.items.map((item) => ({
      ...item,
      id: uuidv4(),
      status: "pending",
    })),
    assignedRobots: [],
  };

  pickLists.push(duplicatedPickList);
  res.json(duplicatedPickList);
});

app.put("/api/picklists/:id", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const pickList = pickLists.find((p) => p.id === req.params.id);
  if (!pickList) return res.status(404).json({ error: "Pick list not found" });

  if (pickList.status === "in_progress") {
    return res
      .status(400)
      .json({ error: "Cannot edit pick list while in progress" });
  }

  const { name, customer, priority, dueDate, notes, items } = req.body;

  pickList.name = name;
  pickList.customer = customer;
  pickList.priority = priority;
  pickList.dueDate = dueDate ? new Date(dueDate) : null;
  pickList.notes = notes;
  pickList.items = items.map((item) => ({
    ...item,
    id: item.id || uuidv4(),
  }));
  pickList.updatedAt = new Date();

  res.json({ message: "Pick list updated successfully", pickList });
});

app.delete("/api/picklists/:id", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const pickListIndex = pickLists.findIndex((p) => p.id === req.params.id);
  if (pickListIndex === -1)
    return res.status(404).json({ error: "Pick list not found" });

  const pickList = pickLists[pickListIndex];
  if (pickList.status === "in_progress") {
    return res
      .status(400)
      .json({ error: "Cannot delete pick list while in progress" });
  }

  pickLists.splice(pickListIndex, 1);
  res.json({ message: "Pick list deleted successfully" });
});

app.post("/api/picklists/:id/complete", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  const pickList = pickLists.find((p) => p.id === req.params.id);
  if (!pickList) return res.status(404).json({ error: "Pick list not found" });

  pickList.status = "completed";
  pickList.completedAt = new Date();
  pickList.items.forEach((item) => {
    if (item.status === "pending") {
      item.status = "picked";
    }
  });

  // Free up assigned robots
  pickList.assignedRobots.forEach((robotId) => {
    const robot = robots.find((r) => r.id === robotId);
    if (robot && !robot.currentTask) {
      robot.status = "idle";
    }
  });

  res.json({ message: "Pick list completed successfully", pickList });
});

app.post("/api/picklists/:id/assign-robots", authenticateToken, requirePermission('manage_robots'), (req, res) => {
  const pickList = pickLists.find((p) => p.id === req.params.id);
  if (!pickList) return res.status(404).json({ error: "Pick list not found" });

  const { robotIds } = req.body;

  // Check if robots are available
  const availableRobots = robots.filter(
    (r) => robotIds.includes(r.id) && r.status === "idle"
  );

  if (availableRobots.length !== robotIds.length) {
    return res
      .status(400)
      .json({ error: "Some selected robots are not available" });
  }

  // Assign robots
  pickList.assignedRobots = robotIds;
  availableRobots.forEach((robot) => {
    robot.status = "assigned";
  });

  res.json({
    message: "Robots assigned successfully",
    assignedRobots: robotIds,
  });
});

// Enhanced start pick list with robot assignment
app.post("/api/picklists/:id/start", authenticateToken, requirePermission('manage_tasks'), (req, res) => {
  console.log("Starting pick list:", req.params.id);
  const pickList = pickLists.find((p) => p.id === req.params.id);
  if (!pickList) {
    console.log("Pick list not found for start:", req.params.id);
    return res.status(404).json({ error: "Pick list not found" });
  }

  if (pickList.status === "in_progress") {
    return res.status(400).json({ error: "Pick list is already in progress" });
  }

  // Auto-assign available robots if none assigned
  if (!pickList.assignedRobots || pickList.assignedRobots.length === 0) {
    const availableRobots = robots
      .filter((r) => r.status === "idle" && r.battery > 30)
      .slice(0, 3);
    pickList.assignedRobots = availableRobots.map((r) => r.id);

    console.log("Auto-assigned robots:", pickList.assignedRobots);

    availableRobots.forEach((robot) => {
      robot.status = "assigned";
    });
  }

  pickList.status = "in_progress";
  pickList.startedAt = new Date();

  // Start creating tasks for pick list items immediately
  let tasksCreated = 0;
  pickList.items.forEach((item, index) => {
    if (item.status === "pending") {
      // Create a task for this item immediately
      const taskCreated = createTaskFromPickListItem(pickList, item);
      if (taskCreated) {
        tasksCreated++;
        item.status = "picking"; // Update item status
      }
    }
  });

  console.log(
    "Pick list started successfully:",
    pickList.name,
    "Tasks created:",
    tasksCreated
  );

  res.json({
    message: "Pick list started successfully",
    pickList,
    assignedRobots: pickList.assignedRobots,
    tasksCreated,
  });
});

function createTaskFromPickListItem(pickList, item) {
  console.log(`Creating task for item: ${item.medicineName} from pick list: ${pickList.name}`);
  
  const medicine = MEDICINE_INVENTORY.find((m) => m.id === item.medicineId);
  if (!medicine) {
    console.log(`Medicine not found: ${item.medicineId}`);
    return false;
  }

  const availableRobots = robots.filter(
    (r) =>
      pickList.assignedRobots.includes(r.id) && 
      (r.status === "idle" || r.status === "assigned")
  );

  console.log(`Available robots for task: ${availableRobots.map(r => r.id).join(', ')}`);

  if (availableRobots.length === 0) {
    console.log('No available robots for task creation');
    return false;
  }

  const bestRobot = availableRobots[0]; // Simple assignment
  const room = WAREHOUSE_CONFIG.rooms.find((r) => r.id === item.roomId);
  if (!room) {
    console.log(`Room not found: ${item.roomId}`);
    return false;
  }

  const targetX = room.x + room.width / 2;
  const targetY = room.y + room.height / 2;
  const billingArea = WAREHOUSE_CONFIG.rooms.find(
    (r) => r.name === "Billing & Dispatch"
  );

  const totalWeight = medicine.weight * item.quantity * 1000;
  const estimatedTime = 60 + item.quantity * 2; // Base time + quantity factor

  const task = {
    id: uuidv4(),
    itemId: medicine.id,
    itemName: medicine.name,
    category: medicine.category,
    roomId: item.roomId,
    rackNumber: item.rackNumber,
    priority: pickList.priority,
    weight: totalWeight,
    quantity: item.quantity,
    customer: pickList.customer,
    robotId: bestRobot.id,
    robotName: bestRobot.name,
    status: "moving_to_rack",
    phase: "moving_to_rack",
    createdAt: new Date(),
    startedAt: new Date(),
    targetLocation: { x: targetX, y: targetY },
    billingLocation: {
      x: billingArea.x + billingArea.width / 2,
      y: billingArea.y + billingArea.height / 2,
    },
    estimatedTime,
    phaseEstimates: {
      moveToRack: Math.ceil(estimatedTime * 0.3),
      packing: Math.ceil(estimatedTime * 0.4),
      moveToBilling: Math.ceil(estimatedTime * 0.3),
    },
    phaseStartTimes: {
      moveToRack: new Date(),
      packing: null,
      moveToBilling: null,
    },
    actualTime: null,
    room: room.name,
    progress: 0,
    phaseProgress: 0,
    notes: `Pick list item: ${pickList.name}`,
    urgency:
      pickList.priority === "urgent"
        ? "HIGH"
        : pickList.priority === "high"
        ? "MEDIUM"
        : "LOW",
    timer: {
      started: new Date(),
      elapsed: 0,
      remaining: estimatedTime,
    },
    pickListId: pickList.id,
  };

  tasks.push(task);

  // Assign task to robot
  bestRobot.currentTask = task;
  bestRobot.status = "moving";
  bestRobot.startPosition = { x: bestRobot.x, y: bestRobot.y };
  bestRobot.lastActivity = new Date();

  // Mark item as being picked
  item.status = "picking";

  console.log(
    `Created task for pick list item: ${medicine.name} assigned to ${bestRobot.name}`
  );
  
  return true; // Return success indicator
}

// Function to update pick list progress
function updatePickListProgress(pickListId) {
  const pickList = pickLists.find(p => p.id === pickListId);
  if (!pickList) return;
  
  const totalItems = pickList.items.length;
  const completedItems = pickList.items.filter(item => item.status === 'picked').length;
  const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  
  pickList.progress = progress;
  
  // Auto-complete pick list when all items are picked
  if (progress >= 100 && pickList.status === 'in_progress') {
    pickList.status = 'completed';
    pickList.completedAt = new Date();
    
    // Free up assigned robots
    pickList.assignedRobots.forEach(robotId => {
      const robot = robots.find(r => r.id === robotId);
      if (robot && !robot.currentTask) {
        robot.status = 'idle';
      }
    });
    
    console.log(`Pick list ${pickList.name} completed automatically`);
  }
  
  return progress;
}

// Debug endpoint for pick list status
app.get('/api/picklists/:id/debug', (req, res) => {
  const pickList = pickLists.find(p => p.id === req.params.id);
  if (!pickList) return res.status(404).json({ error: 'Pick list not found' });
  
  const totalItems = pickList.items.length;
  const completedItems = pickList.items.filter(item => item.status === 'picked').length;
  const progress = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;
  
  const assignedRobotDetails = pickList.assignedRobots.map(robotId => {
    const robot = robots.find(r => r.id === robotId);
    return robot ? {
      id: robot.id,
      name: robot.name,
      status: robot.status,
      battery: robot.battery,
      currentTask: robot.currentTask ? robot.currentTask.itemName : null
    } : { id: robotId, status: 'not found' };
  });
  
  const relatedTasks = tasks.filter(t => t.pickListId === pickList.id);
  
  res.json({
    pickList: {
      id: pickList.id,
      name: pickList.name,
      status: pickList.status,
      progress: progress,
      totalItems: totalItems,
      completedItems: completedItems
    },
    assignedRobots: assignedRobotDetails,
    relatedTasks: relatedTasks.map(t => ({
      id: t.id,
      itemName: t.itemName,
      status: t.status,
      progress: t.progress,
      robotId: t.robotId
    })),
    items: pickList.items.map(item => ({
      medicineName: item.medicineName,
      quantity: item.quantity,
      status: item.status,
      roomId: item.roomId,
      rackNumber: item.rackNumber
    }))
  });
});

app.post("/api/robots/:id/command", authenticateToken, requirePermission('manage_robots'), (req, res) => {
  const { command } = req.body;
  const robot = robots.find((r) => r.id === req.params.id);

  if (!robot) return res.status(404).json({ error: "Robot not found" });

  switch (command) {
    case "pause":
      robot.status = "idle";
      robot.path = [];
      break;
    case "resume":
      if (robot.currentTask && robot.status === "idle") {
        robot.status = "moving";
      }
      break;
    case "charge":
      robot.status = "charging";
      robot.isCharging = true;
      robot.chargingStartTime = Date.now();
      robot.path = pathfinder.findPath(
        robot.x,
        robot.y,
        WAREHOUSE_CONFIG.chargingStation.x + 40,
        WAREHOUSE_CONFIG.chargingStation.y + 40
      );
      break;
    default:
      return res.status(400).json({ error: "Invalid command" });
  }

  res.json({ message: `Command ${command} executed`, robot });
});

app.get("/api/orders", authenticateToken, (req, res) => {
  const completedTasks = tasks.filter((t) => t.status === "completed");
  const orderSummary = completedTasks.map((task) => ({
    id: task.id,
    item: task.item,
    robotId: task.robotId,
    completedAt: task.completedAt,
    timeTaken: task.completedAt
      ? (task.completedAt - task.createdAt) / 1000
      : 0,
  }));

  res.json(orderSummary);
});

app.get("/api/warehouse", authenticateToken, (req, res) => {
  res.json(WAREHOUSE_CONFIG);
});

// Enhanced API endpoints
app.get("/api/analytics", authenticateToken, requirePermission('view_analytics'), (req, res) => {
  const analytics = {
    performance: {
      totalTasks: tasks.length,
      completedTasks: tasks.filter((t) => t.status === "completed").length,
      averageTaskTime: systemStats.averageTaskTime,
      efficiency: systemStats.averageEfficiency,
      uptime: "99.8%",
    },
    robotMetrics: robots.map((robot) => ({
      id: robot.id,
      name: robot.name,
      type: robot.type,
      tasksCompleted: robot.tasksCompleted,
      efficiency: robot.efficiency,
      operatingHours: Math.round(robot.operatingHours),
      battery: robot.battery,
      status: robot.status,
      location: robot.location,
    })),
    systemHealth: {
      totalRobots: robots.length,
      activeRobots: systemStats.robotsActive,
      robotsCharging: robots.filter((r) => r.status === "charging").length,
      robotsNeedingMaintenance: systemStats.robotsNeedingMaintenance,
      averageBattery: Math.round(systemStats.averageBatteryLevel),
      totalDistance: systemStats.totalDistanceTraveled,
      operatingHours: Math.round(systemStats.totalOperatingHours),
    },
  };

  res.json(analytics);
});

app.get("/api/maintenance", authenticateToken, requirePermission('manage_robots'), (req, res) => {
  const maintenanceData = robots.map((robot) => ({
    id: robot.id,
    name: robot.name,
    type: robot.type,
    operatingHours: Math.round(robot.operatingHours),
    lastMaintenance: robot.lastMaintenance,
    maintenanceScheduled: robot.maintenanceScheduled,
    temperature: Math.round(robot.temperature),
    errorCount: robot.errorCount,
    efficiency: robot.efficiency,
    batteryHealth: Math.round((robot.batteryCapacity / 100) * 100),
    recommendedAction: robot.maintenanceScheduled
      ? "Schedule Maintenance"
      : robot.temperature > 35
      ? "Monitor Temperature"
      : "Normal Operation",
  }));

  res.json(maintenanceData);
});

app.post("/api/maintenance/:robotId", authenticateToken, requirePermission('manage_robots'), (req, res) => {
  const robot = robots.find((r) => r.id === req.params.robotId);
  if (!robot) return res.status(404).json({ error: "Robot not found" });

  robot.lastMaintenance = new Date();
  robot.maintenanceScheduled = false;
  robot.operatingHours = 0;
  robot.errorCount = 0;
  robot.efficiency = Math.min(100, robot.efficiency + 5);
  robot.status = "idle";

  res.json({ message: "Maintenance completed", robot });
});

app.get("/api/inventory", authenticateToken, (req, res) => {
  const inventory = WAREHOUSE_CONFIG.rooms.map((room) => ({
    id: room.id,
    name: room.name,
    totalItems: Math.floor(Math.random() * 1000) + 500,
    availableSpace: Math.floor(Math.random() * 200) + 50,
    recentActivity: tasks.filter((t) => t.roomId === room.id).length,
    temperature: Math.round(20 + Math.random() * 5),
    humidity: Math.round(40 + Math.random() * 20),
    lastInventoryCheck: new Date(
      Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000
    ),
  }));

  res.json(inventory);
});

app.get("/api/reports/daily", authenticateToken, requirePermission('view_analytics'), (req, res) => {
  const today = new Date();
  const todayTasks = tasks.filter(
    (t) => t.createdAt.toDateString() === today.toDateString()
  );

  const report = {
    date: today.toISOString().split("T")[0],
    summary: {
      totalTasks: todayTasks.length,
      completedTasks: todayTasks.filter((t) => t.status === "completed").length,
      pendingTasks: todayTasks.filter((t) => t.status !== "completed").length,
      averageCompletionTime:
        todayTasks
          .filter((t) => t.actualTime)
          .reduce((sum, t) => sum + t.actualTime, 0) /
          todayTasks.filter((t) => t.actualTime).length || 0,
    },
    robotPerformance: robots.map((robot) => ({
      id: robot.id,
      name: robot.name,
      tasksCompleted: robot.tasksCompleted,
      distanceTraveled: Math.round(robot.totalDistance),
      efficiency: robot.efficiency,
      batteryUsage: Math.round(100 - robot.battery),
    })),
    roomActivity: WAREHOUSE_CONFIG.rooms.map((room) => ({
      name: room.name,
      tasksProcessed: todayTasks.filter((t) => t.roomId === room.id).length,
    })),
  };

  res.json(report);
});

// This route is handled earlier in the file with website password protection

// Socket.IO for real-time updates
io.on("connection", (socket) => {
  console.log("Client connected:", socket.id);

  // Send initial data
  socket.emit("dashboard-update", {
    robots,
    tasks: tasks.filter((t) => t.status !== "completed"),
    systemStats,
    warehouse: WAREHOUSE_CONFIG,
  });

  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Reset robots function
function resetRobotsToIdle() {
  robots.forEach((robot) => {
    if (robot.status !== "maintenance" && !robot.currentTask) {
      robot.status = "idle";
      robot.path = [];
      robot.currentLoad = 0;
      robot.startPosition = null;
    }

    // Fix stuck robots - if robot has been in same status for too long without task
    const timeSinceLastActivity = (Date.now() - robot.lastActivity) / 1000;
    if (
      timeSinceLastActivity > 60 &&
      !robot.currentTask &&
      robot.status !== "idle" &&
      robot.status !== "charging"
    ) {
      console.log(
        `Resetting stuck robot ${robot.id} from status ${robot.status}`
      );
      robot.status = "idle";
      robot.path = [];
      robot.currentLoad = 0;
      robot.startPosition = null;
    }
  });
  console.log("Reset robots to idle state");
}

// API endpoint to reset robots (Admin only)
app.post("/api/robots/reset", authenticateToken, requireAdmin, (req, res) => {
  resetRobotsToIdle();
  res.json({
    message: "Robots reset to idle state",
    robots: robots.map((r) => ({ id: r.id, status: r.status })),
  });
});

// Initialize system
initializeRobots();
initializeSamplePickLists();

// Reset robots every 30 seconds to prevent getting stuck
setInterval(() => {
  resetRobotsToIdle();
}, 30000);

// Start simulation loop with smooth updates
setInterval(() => {
  updateRobotPositions();

  // Update all active tasks
  tasks.forEach((task) => {
    if (task.status !== "completed") {
      updateTaskProgress(task);
    }
  });
}, 100); // Update positions at 10 FPS

// Broadcast updates less frequently to reduce blinking
setInterval(() => {
  io.emit("dashboard-update", {
    robots,
    tasks: tasks, // Include all tasks, including completed ones
    systemStats,
    warehouse: WAREHOUSE_CONFIG,
  });
}, 500); // Broadcast at 2 FPS for smoother UI

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`🚀 Warehouse Robot Management System running on port ${PORT}`);
  console.log(`📊 Dashboard: http://localhost:${PORT}`);
});
