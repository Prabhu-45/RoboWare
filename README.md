# 🤖 Advanced Warehouse Robot Management System

A comprehensive, real-time warehouse automation system built with Node.js, Express, and Socket.IO. This system provides intelligent robot fleet management, task assignment, and warehouse operations monitoring.

## 🌟 Features

### 🎯 Core Functionality

- **Real-time Robot Tracking** - Live visualization of robot positions and movements
- **Intelligent Task Assignment** - Automated task distribution based on robot capabilities
- **Advanced Pathfinding** - A\* algorithm for optimal route planning
- **Battery Management** - Automatic charging scheduling and monitoring
- **Maintenance Scheduling** - Predictive maintenance based on operating hours and performance

### 📊 Analytics & Monitoring

- **Performance Metrics** - Comprehensive system performance tracking
- **Robot Efficiency Analysis** - Individual robot performance monitoring
- **System Health Dashboard** - Real-time system status and alerts
- **Detailed Reporting** - Daily, weekly, and monthly operational reports

### 🔧 Management Features

- **Multi-Robot Fleet Control** - Manage up to 5 different robot types
- **Priority-based Task Queue** - Urgent, high, normal, and low priority tasks
- **Warehouse Layout Management** - Configurable rooms, obstacles, and charging stations
- **Customer Order Tracking** - Complete order lifecycle management

## 🏗️ System Architecture

### Backend (Node.js/Express)

```
├── server.js              # Main server application
├── Robot Management       # Fleet control and monitoring
├── Task Assignment        # Intelligent task distribution
├── Pathfinding Engine     # A* algorithm implementation
├── Real-time Updates      # Socket.IO integration
└── API Endpoints          # RESTful API services
```

### Frontend (HTML/CSS/JavaScript)

```
├── Dashboard              # Real-time system overview
├── Task Management        # Task creation and monitoring
├── Robot Fleet Control    # Individual robot management
├── Live Simulation        # Visual warehouse representation
├── Analytics Dashboard    # Performance metrics
├── Maintenance Panel      # Maintenance scheduling
└── Admin Controls         # System administration
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v14 or higher)
- npm (Node Package Manager)

### Installation

1. **Clone the repository**

   ```bash
   git clone <repository-url>
   cd warehouse-robot-management
   ```

2. **Install dependencies**

   ```bash
   npm install
   ```

3. **Start the server**

   ```bash
   npm start
   ```

4. **Access the application**
   Open your browser and navigate to `http://localhost:3000`

### 🔐 Authentication System

The system now includes a comprehensive multi-layer authentication system:

#### Layer 1: Website Access Password
- **Password:** `warehouse2024`
- Protects initial access to the website
- Required before reaching the user login page

#### Layer 2: User Authentication
The system supports three user roles with different permissions:

| Username | Password | Role | Permissions |
|----------|----------|------|-------------|
| `admin` | `warehouse123` | Administrator | Full system access, user management, system controls |
| `manager` | `manager123` | Manager | Task management, robot control, analytics viewing |
| `operator` | `operator123` | Operator | Basic task management, view-only access |

#### Security Features
- **JWT Token Authentication** - Secure session management
- **Role-based Access Control** - Different permissions per user role
- **Admin Panel Protection** - Extra security for administrative functions
- **Session Management** - Automatic logout and token expiration
- **Password Encryption** - Bcrypt hashing for stored passwords

### Development Mode

```bash
npm run dev
```

This starts the server with nodemon for automatic restarts during development.

## 🤖 Robot Types & Specifications

| Robot Type   | Max Load | Speed   | Battery | Specialization       |
| ------------ | -------- | ------- | ------- | -------------------- |
| Heavy Lifter | 500kg    | 1.5 m/s | 100%    | Large items          |
| Speed Runner | 200kg    | 3.0 m/s | 80%     | Quick deliveries     |
| Standard     | 300kg    | 2.0 m/s | 90%     | General purpose      |
| Precision    | 150kg    | 1.8 m/s | 85%     | Delicate items       |
| Multi-Task   | 250kg    | 2.2 m/s | 95%     | Versatile operations |

## 📋 API Documentation

### Core Endpoints

#### Dashboard Data

```http
GET /api/dashboard
```

Returns complete system status including robots, tasks, and statistics.

#### Robot Management

```http
GET /api/robots              # Get all robots
GET /api/robots/:id          # Get specific robot
POST /api/robots/:id/command # Send command to robot
```

#### Task Management

```http
GET /api/tasks               # Get all tasks
POST /api/tasks              # Create new task
```

#### Analytics

```http
GET /api/analytics           # Get performance analytics
GET /api/maintenance         # Get maintenance data
GET /api/reports/daily       # Get daily reports
```

### Task Creation Example

```javascript
POST /api/tasks
{
  "item": "Electronics Package",
  "roomId": 1,
  "rackNumber": 15,
  "weight": 75,
  "quantity": 2,
  "customer": "TechCorp Inc",
  "priority": "high"
}
```

## 🎮 User Interface

### 📊 Dashboard

- **Real-time Statistics** - Active robots, completed tasks, system efficiency
- **Live Warehouse Map** - Visual representation with robot positions
- **Robot Status Panel** - Individual robot monitoring
- **Recent Activity Feed** - System events and notifications
- **Quick Actions** - Emergency controls and bulk operations

### 🎯 Task Assignment

- **Intelligent Assignment** - Automatic robot selection based on:
  - Distance to target location
  - Robot load capacity
  - Battery level
  - Current efficiency rating
- **Priority Management** - Four-tier priority system
- **Customer Tracking** - Order association and tracking
- **Progress Monitoring** - Real-time task progress updates

### 🤖 Robot Fleet Management

- **Individual Robot Cards** - Detailed robot information
- **Performance Metrics** - Efficiency, tasks completed, distance traveled
- **Control Commands** - Pause, resume, charge, maintenance
- **Status Monitoring** - Real-time location and activity tracking

### 📈 Analytics Dashboard

- **Performance Trends** - Historical performance data
- **Efficiency Analysis** - Robot-by-robot efficiency comparison
- **System Health Metrics** - Overall system performance indicators
- **Predictive Insights** - Maintenance and optimization recommendations

### 🔧 Maintenance Management

- **Predictive Scheduling** - Based on operating hours and performance
- **Temperature Monitoring** - Overheating detection and alerts
- **Maintenance History** - Complete maintenance records
- **Health Indicators** - Battery health, error counts, efficiency trends

## ⚙️ Configuration

### Warehouse Layout

The warehouse configuration is defined in `server.js`:

```javascript
const WAREHOUSE_CONFIG = {
  width: 1200,
  height: 800,
  rooms: [
    { id: 1, name: "Storage A", x: 100, y: 100, width: 200, height: 150 },
    { id: 2, name: "Storage B", x: 400, y: 100, width: 200, height: 150 },
    // ... more rooms
  ],
  chargingStation: { x: 50, y: 50, width: 80, height: 80 },
  obstacles: [
    { x: 350, y: 300, width: 50, height: 100 },
    // ... more obstacles
  ],
};
```

### Robot Initialization

Robots are automatically initialized with different specifications. Modify the `initializeRobots()` function to customize robot types and capabilities.

## 🔄 Real-time Updates

The system uses Socket.IO for real-time communication:

- **Dashboard Updates** - Live robot positions and status
- **Task Progress** - Real-time task completion updates
- **System Alerts** - Immediate notification of issues
- **Performance Metrics** - Live system statistics

## 🛠️ Advanced Features

### Pathfinding Algorithm

- **A\* Implementation** - Optimal path calculation
- **Obstacle Avoidance** - Dynamic route adjustment
- **Multi-robot Coordination** - Collision prevention
- **Efficiency Optimization** - Shortest path selection

### Battery Management

- **Automatic Charging** - Low battery detection and charging
- **Charging Curves** - Realistic charging simulation
- **Battery Health Monitoring** - Capacity degradation tracking
- **Power Optimization** - Load-based consumption calculation

### Maintenance System

- **Predictive Maintenance** - Based on multiple factors:
  - Operating hours (>200 hours)
  - Temperature monitoring (>40°C)
  - Error frequency
  - Performance degradation
- **Maintenance Scheduling** - Automated maintenance planning
- **Performance Recovery** - Efficiency improvement post-maintenance

## 📱 Responsive Design

The interface is fully responsive and works on:

- **Desktop** - Full feature set with multi-panel layout
- **Tablet** - Optimized layout with touch-friendly controls
- **Mobile** - Essential features with simplified navigation

## 🔒 Security Features

### Multi-Layer Authentication
- **Website Access Control** - Initial password protection
- **User Authentication** - JWT-based login system
- **Role-Based Permissions** - Granular access control
- **Session Management** - Secure token handling

### API Security
- **Token Verification** - All API endpoints protected
- **Permission Checking** - Role-based endpoint access
- **Input Validation** - All API inputs are validated
- **Error Handling** - Comprehensive error management
- **CORS Configuration** - Secure cross-origin requests

### Admin Panel Security
- **Admin-Only Access** - Restricted administrative functions
- **Activity Logging** - Comprehensive audit trail
- **Emergency Controls** - Secure system shutdown capabilities
- **User Management** - Monitor active sessions and user roles

### Password Security
- **Bcrypt Encryption** - Industry-standard password hashing
- **Strong Password Support** - Configurable password policies
- **Session Timeout** - Automatic logout after inactivity
- **Two-Factor Ready** - Framework for 2FA implementation

## 🧪 Testing & Development

### Development Commands

```bash
npm start          # Production mode
npm run dev        # Development with auto-restart
npm test           # Run test suite (if implemented)
```

### Debugging

- Enable debug mode by setting `DEBUG=true` in environment
- Check browser console for client-side debugging
- Server logs provide detailed operation information

## 📊 Performance Metrics

The system tracks comprehensive metrics:

- **Task Completion Rate** - Percentage of successful tasks
- **Average Task Time** - Mean time from assignment to completion
- **Robot Efficiency** - Individual and fleet-wide efficiency
- **System Uptime** - Overall system availability
- **Distance Optimization** - Total distance vs. optimal distance

## 🔮 Future Enhancements

### Planned Features

- **Machine Learning** - Predictive task assignment optimization
- **Advanced Analytics** - Detailed performance insights
- **Mobile App** - Native mobile application
- **Integration APIs** - ERP and WMS system integration
- **Voice Commands** - Voice-controlled robot management
- **AR Visualization** - Augmented reality warehouse view

### Scalability

- **Multi-warehouse Support** - Manage multiple facilities
- **Cloud Deployment** - AWS/Azure deployment options
- **Database Integration** - PostgreSQL/MongoDB support
- **Microservices Architecture** - Service-based scaling

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:

- Create an issue in the repository
- Check the documentation
- Review the API endpoints
- Examine the code comments

## 🙏 Acknowledgments

- **A\* Algorithm** - Pathfinding implementation
- **Socket.IO** - Real-time communication
- **Express.js** - Web framework
- **Font Awesome** - Icons and UI elements
- **Inter Font** - Typography

---

**Built with ❤️ for efficient warehouse automation**
