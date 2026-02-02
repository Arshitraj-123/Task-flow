# 🚀 TaskFlow

A modern, full-stack task management application built with **React** and **Express.js**. Features secure authentication, real-time task management, browser notifications, and a beautiful responsive UI.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![React](https://img.shields.io/badge/react-19.2.0-61dafb)

---

## ✨ Features

- **🔐 Secure Authentication** - JWT-based login/register with bcrypt password hashing
- **🔑 Password Reset** - Token-based password recovery system
- **📋 Task Management** - Create, update, delete, and track tasks with priorities
- **🔔 Browser Notifications** - Get notified about upcoming task deadlines
- **📱 Responsive Design** - Works beautifully on desktop and mobile
- **⚡ Real-time Updates** - Instant task status updates
- **🎨 Modern UI** - Clean, intuitive interface with smooth animations

---

## 🏗️ Project Structure

```
taskflow-app/
├── taskflow-frontend/          # React + Vite frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard.jsx   # Main dashboard view
│   │   │   ├── Login.jsx       # Auth (login/register/forgot password)
│   │   │   ├── Tasks.jsx       # Task management
│   │   │   ├── Settings.jsx    # User settings
│   │   │   └── ProtectedRoute.jsx
│   │   ├── App.jsx             # Main app with routing
│   │   └── main.jsx            # Entry point
│   ├── public/
│   ├── .env.example            # Environment template
│   └── package.json
│
├── taskflow-backend/           # Express.js backend
│   ├── server.js               # Main server with all routes
│   ├── taskflow.db             # SQLite database
│   ├── .env.example            # Environment template
│   └── package.json
│
└── README.md
```

---

## 🛠️ Tech Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| React 19 | UI framework |
| Vite 7 | Build tool & dev server |
| React Router DOM | Client-side routing |
| Vanilla CSS | Styling |

### Backend
| Technology | Purpose |
|------------|---------|
| Express.js 5 | Web framework |
| SQLite3 | Database |
| Knex.js | SQL query builder |
| JWT | Authentication tokens |
| bcryptjs | Password hashing |
| express-validator | Input validation |

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** >= 18.0.0
- **npm** or **yarn**

### Installation

#### 1. Clone the repository
```bash
git clone https://github.com/your-username/taskflow-app.git
cd taskflow-app
```

#### 2. Setup Backend
```bash
cd "taskflow backend"

# Install dependencies
npm install

# Create environment file
cp .env.example .env

# Edit .env with your settings
# JWT_SECRET=your-strong-secret-key
# FRONTEND_URL=http://localhost:5173
# PORT=8000

# Start the server
npm run dev
```

#### 3. Setup Frontend
```bash
cd "taskflow frontend"

# Install dependencies
npm install

# Create environment file
cp .env.example .env.development

# Edit .env.development
# VITE_API_URL=http://localhost:8000

# Start development server
npm run dev
```

### Access the Application
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:8000

---

## 📡 API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | User login |
| POST | `/api/auth/forgot-password` | Request password reset |
| POST | `/api/auth/reset-password` | Reset password with token |
| POST | `/api/auth/verify-reset-token` | Verify reset token validity |

### Tasks (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | Get all user tasks |
| GET | `/api/tasks/due-soon` | Get tasks due today/tomorrow |
| POST | `/api/tasks` | Create new task |
| PUT | `/api/tasks/:id` | Update task |
| DELETE | `/api/tasks/:id` | Delete task |

### User (Protected)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/me` | Get user profile |
| PUT | `/api/me` | Update user settings |
| DELETE | `/api/me/delete-account` | Delete account & all data |

### System
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/` | API info |
| GET | `/api/health` | Health check |

---

## 🔧 Environment Variables

### Backend (`.env`)
```env
JWT_SECRET=your-strong-secret-key-change-in-production
FRONTEND_URL=https://your-frontend-url.vercel.app
PORT=8000
```

### Frontend (`.env.development`)
```env
VITE_API_URL=http://localhost:8000
```

---

## 🚢 Deployment

### Frontend (Vercel)
1. Push to GitHub
2. Import project on [Vercel](https://vercel.com)
3. Set environment variable: `VITE_API_URL` = your backend URL
4. Deploy

### Backend (Render/Railway)
1. Push to GitHub
2. Create new web service
3. Set environment variables:
   - `JWT_SECRET` - Strong secret key
   - `FRONTEND_URL` - Your Vercel frontend URL
4. Deploy

---

## 📱 Screenshots

| Dashboard | Tasks | Settings |
|-----------|-------|----------|
| Modern dashboard with task overview | Full task management with filters | User preferences & notifications |

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## 📄 License

This project is licensed under the MIT License.

---

## 👤 Author

**Arshit Raj**

- GitHub: [@Arshitraj-123](https://github.com/Arshitraj-123)
- LinkedIn: [Arshit Raj](https://www.linkedin.com/in/arshit-raj-9b2587258/)

---

<p align="center">
  Made with ❤️ using React & Express.js
</p>
