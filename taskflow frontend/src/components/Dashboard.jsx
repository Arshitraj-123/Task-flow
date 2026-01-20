import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Dashboard.css';

const API_BASE_URL = 'http://localhost:8000';
function Dashboard() {
  const [tasks, setTasks] = useState([]);
  const [currentFilter, setCurrentFilter] = useState('all');
  const [stats, setStats] = useState({ total: 0, completed: 0, pending: 0, inProgress: 0 });
  const [userData, setUserData] = useState({ username: 'User', email: '', initials: 'US' });
  const [showProfileDropdown, setShowProfileDropdown] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);
  const [theme, setTheme] = useState('light');
  const [notification, setNotification] = useState(null);
  const navigate = useNavigate();
  useEffect(() => {
    initializeTheme();
    loadUserProfile();
    loadTasks();
  }, []);

  useEffect(() => {
    calculateStats();
  }, [tasks]);

  const initializeTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  };

  const loadUserProfile = async () => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      let username = 'User';
      let email = 'user@example.com';
      
      if (response.ok) {
        const userData = await response.json();
        username = userData.username || 'User';
        email = userData.email || 'user@example.com';
        
        localStorage.setItem('username', username);
        localStorage.setItem('email', email);
      } else {
        username = localStorage.getItem('username') || 'User';
        email = localStorage.getItem('email') || 'user@example.com';
      }
      
      let initials = 'US';
      if (username && username.trim().length > 0) {
        initials = username
          .trim()
          .split(' ')
          .filter(name => name.length > 0)
          .map(name => name.charAt(0).toUpperCase())
          .join('')
          .substring(0, 2);
      }
      
      if (initials.length === 1) initials = initials + initials;
      if (initials.length === 0) initials = 'US';
      
      setUserData({ username, email, initials });
      
    } catch (error) {
      console.error('Error loading user profile:', error);
    }
  };

  const loadTasks = async () => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.status === 401) {
        localStorage.removeItem('token');
        window.location.href = '/';
        return;
      }
      
      if (response.ok) {
        const tasksData = await response.json();
        setTasks(tasksData);
      }
    } catch (error) {
      console.error('Error loading tasks:', error);
    }
  };

  const calculateStats = () => {
    const total = tasks.length;
    const completed = tasks.filter(t => t.completed).length;
    const pending = total - completed;
    const inProgress = 0;
    
    setStats({ total, completed, pending, inProgress });
  };

  const toggleTask = async (taskId) => {
    const token = localStorage.getItem('token');
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          completed: !task.completed,
          status: !task.completed ? 'completed' : 'pending'
        })
      });
      
      if (response.ok) {
        loadTasks();
      }
    } catch (error) {
      console.error('Error toggling task:', error);
    }
  };

  const deleteTask = async (taskId) => {
    const token = localStorage.getItem('token');
    const task = tasks.find(t => t.id === taskId);
    
    if (!confirm(`Are you sure you want to delete "${task?.title}"?`)) return;
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        showNotification('Task deleted successfully!', 'success');
        loadTasks();
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      showNotification('Failed to delete task', 'error');
    }
  };

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
  };

  const handleLogout = () => {
    if (confirm('Are you sure you want to logout?')) {
      localStorage.removeItem('token');
      localStorage.removeItem('username');
      localStorage.removeItem('email');
      window.location.href = '/';
    }
  };

  const handleDeleteAccount = async () => {
    const confirmation = confirm(
      '⚠️ PERMANENT ACCOUNT DELETION ⚠️\n\n' +
      'Are you sure you want to delete your account? This will:\n' +
      '- Permanently delete your profile\n' +
      '- Delete all your tasks and data\n' +
      '- Cannot be undone!\n\n' +
      'Click OK to continue...'
    );
    
    if (!confirmation) return;
    
    const userInput = prompt('Please type "DELETE" to confirm account deletion:');
    if (userInput !== 'DELETE') {
      showNotification('Account deletion canceled', 'info');
      return;
    }
    
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me/delete-account`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        localStorage.clear();
        showNotification('Account deleted successfully. Redirecting...', 'success');
        setTimeout(() => {
          window.location.href = '/';
        }, 3000);
      } else {
        const errorData = await response.json();
        showNotification('Failed to delete account: ' + (errorData.message || response.status), 'error');
      }
    } catch (error) {
      showNotification('Failed to delete account: ' + error.message, 'error');
    }
  };

  const getFilteredTasks = () => {
    if (currentFilter === 'active') return tasks.filter(t => !t.completed);
    if (currentFilter === 'completed') return tasks.filter(t => t.completed);
    return tasks;
  };

  const updateChart = () => {
    const { total, completed, pending, inProgress } = stats;
    const radius = 80;
    const circumference = 2 * Math.PI * radius;

    const completedPercent = total > 0 ? (completed / total) : 0;
    const pendingPercent = total > 0 ? (pending / total) : 0;
    const inProgressPercent = total > 0 ? (inProgress / total) : 0;

    return {
      completedPercent,
      pendingPercent,
      inProgressPercent,
      completedStroke: completedPercent * circumference,
      pendingStroke: pendingPercent * circumference,
      inProgressStroke: inProgressPercent * circumference,
      circumference
    };
  };

  const chartData = updateChart();
  const filteredTasks = getFilteredTasks();

  return (
    <div className="app-container">
      {notification && (
        <div className={`notification ${notification.type}`}>
          {notification.message}
        </div>
      )}

      <div className="content-wrapper">
        {/* Sidebar */}
        <aside className={`sidebar ${showSidebar ? 'mobile-open' : ''}`}>
          <div className="sidebar-header">
            <div className="logo">
              <span className="logo-icon">📋</span>
              <span>TaskFlow</span>
            </div>
          </div>
          
          <nav className="nav-menu">
    <button className="nav-item active" onClick={() => navigate('/dashboard')}>
      <span className="nav-icon"><i className="fas fa-home"></i></span>
      <span>Dashboard</span>
    </button>
    <button className="nav-item" onClick={() => navigate('/tasks')}>
      <span className="nav-icon"><i className="fas fa-tasks"></i></span>
      <span>Tasks</span>
    </button>
    <button className="nav-item" onClick={() => navigate('/settings')}>
      <span className="nav-icon"><i className="fas fa-cog"></i></span>
      <span>Settings</span>
    </button>
  </nav>

          <div className="theme-toggle">
            <button className="nav-item" onClick={toggleTheme}>
              <span className="nav-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>
          </div>
          
          <div className="logout">
            <button className="nav-item" onClick={handleLogout}>
              <span className="nav-icon">🚪</span>
              <span>Logout</span>
            </button>
          </div>
        </aside>

        {/* Overlay */}
        <div 
          className={`overlay ${showSidebar ? 'active' : ''}`}
          onClick={() => setShowSidebar(false)}
        ></div>

        {/* Main Content */}
        <main className="main-content">
          <header className="header">
            <div className="header-content">
              <h1 className="header-title">Dashboard</h1>
              <p className="header-subtitle">Welcome to your productivity hub</p>
              <h2 id="welcomeUser">Welcome back, {userData.username}!</h2>
            </div>
            
            {/* User Profile */}
            <div className="user-profile">
              <div 
                className="user-avatar"
                onClick={() => setShowProfileDropdown(!showProfileDropdown)}
              >
                {userData.initials}
              </div>
              
              <div className={`profile-dropdown ${showProfileDropdown ? 'show' : ''}`}>
                <div className="profile-dropdown-header">
                  <div className="profile-dropdown-avatar">{userData.initials}</div>
                  <div className="profile-dropdown-name">{userData.username}</div>
                  <div className="profile-dropdown-email">{userData.email}</div>
                </div>
                <div className="profile-dropdown-menu">
                  <a href="/settings" className="profile-dropdown-item">
                    <i className="fas fa-user"></i>
                    <span>My Profile</span>
                  </a>
                  <a href="/settings" className="profile-dropdown-item">
                    <i className="fas fa-cog"></i>
                    <span>Settings</span>
                  </a>
                  
                  <div style={{ borderTop: '1px solid var(--border-color)', margin: '8px 0' }}></div>
                  
                  <button className="profile-dropdown-item danger" onClick={handleDeleteAccount}>
                    <i className="fas fa-trash-alt"></i>
                    <span>Delete Account</span>
                  </button>
                  
                  <button className="profile-dropdown-item" onClick={handleLogout}>
                    <i className="fas fa-sign-out-alt"></i>
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </div>
            
            <button 
              className={`hamburger ${showSidebar ? 'active' : ''}`}
              onClick={() => setShowSidebar(!showSidebar)}
            >
              <span className="hamburger-line"></span>
              <span className="hamburger-line"></span>
              <span className="hamburger-line"></span>
            </button>
          </header>

          {/* Dashboard Content */}
          <div className="page-content active">
            <div className="dashboard-content">
              <h2 className="section-title">Your Tasks Overview</h2>
              
              {/* Stats Cards */}
              <div className="stats-grid">
                <div className="stat-card total">
                  <div className="stat-label">Total Tasks</div>
                  <div className="stat-value">{stats.total}</div>
                </div>
                <div className="stat-card completed">
                  <div className="stat-label">Completed</div>
                  <div className="stat-value">{stats.completed}</div>
                </div>
                <div className="stat-card pending">
                  <div className="stat-label">Pending</div>
                  <div className="stat-value">{stats.pending}</div>
                </div>
              </div>

              {/* Donut Chart */}
              <div className="chart-section">
                <h3 className="section-title" style={{ fontSize: '1.5rem', marginBottom: '30px' }}>
                  Task Status Distribution
                </h3>
                <div className="chart-container">
                  <div className="donut-chart">
                    <svg className="donut-svg" viewBox="0 0 200 200">
                      <circle
                        cx="100"
                        cy="100"
                        r="80"
                        fill="none"
                        stroke="var(--border-color)"
                        strokeWidth="40"
                        opacity="0.3"
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r="80"
                        className="donut-segment"
                        stroke="#27ae60"
                        strokeWidth="40"
                        fill="none"
                        strokeDasharray={`${chartData.completedStroke} ${chartData.circumference}`}
                        strokeLinecap="round"
                        style={{ transform: 'rotate(0deg)', transformOrigin: '100px 100px' }}
                      />
                      <circle
                        cx="100"
                        cy="100"
                        r="80"
                        className="donut-segment"
                        stroke="#f39c12"
                        strokeWidth="40"
                        fill="none"
                        strokeDasharray={`${chartData.pendingStroke} ${chartData.circumference}`}
                        strokeLinecap="round"
                        style={{ 
                          transform: `rotate(${chartData.completedPercent * 360}deg)`,
                          transformOrigin: '100px 100px'
                        }}
                      />
                    </svg>
                    <div className="donut-center">
                      <div className="donut-total">{stats.total}</div>
                      <div className="donut-label">Total Tasks</div>
                    </div>
                  </div>
                  
                  <div className="chart-legend">
                    <div className="legend-item">
                      <div className="legend-color" style={{ background: '#27ae60' }}></div>
                      <div className="legend-info">
                        <div className="legend-name">Completed</div>
                        <div className="legend-value">{stats.completed} task{stats.completed !== 1 ? 's' : ''}</div>
                      </div>
                      <div className="legend-percentage">{Math.round(chartData.completedPercent * 100)}%</div>
                    </div>
                    
                    <div className="legend-item">
                      <div className="legend-color" style={{ background: '#f39c12' }}></div>
                      <div className="legend-info">
                        <div className="legend-name">Pending</div>
                        <div className="legend-value">{stats.pending} task{stats.pending !== 1 ? 's' : ''}</div>
                      </div>
                      <div className="legend-percentage">{Math.round(chartData.pendingPercent * 100)}%</div>
                    </div>
                    
                    <div className="legend-item">
                      <div className="legend-color" style={{ background: '#3498db' }}></div>
                      <div className="legend-info">
                        <div className="legend-name">In Progress</div>
                        <div className="legend-value">0 tasks</div>
                      </div>
                      <div className="legend-percentage">0%</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Task List */}
              <div className="task-list-section">
                <div className="filter-tabs">
                  <button 
                    className={`filter-tab ${currentFilter === 'all' ? 'active' : ''}`}
                    onClick={() => setCurrentFilter('all')}
                  >
                    All Tasks
                  </button>
                  <button 
                    className={`filter-tab ${currentFilter === 'active' ? 'active' : ''}`}
                    onClick={() => setCurrentFilter('active')}
                  >
                    Active
                  </button>
                  <button 
                    className={`filter-tab ${currentFilter === 'completed' ? 'active' : ''}`}
                    onClick={() => setCurrentFilter('completed')}
                  >
                    Completed
                  </button>
                </div>
                
                <div className="task-list">
                  {filteredTasks.length === 0 ? (
                    <div className="empty-state">
                      <div className="empty-icon">📝</div>
                      <div className="empty-text">No {currentFilter === 'all' ? '' : currentFilter} tasks found</div>
                      <div className="empty-subtext">
                        {currentFilter === 'all' 
                          ? 'Add your first task to get started!' 
                          : 'Try a different filter or add new tasks.'}
                      </div>
                    </div>
                  ) : (
                    filteredTasks.map(task => (
                      <div 
                        key={task.id}
                        className={`task-item ${task.completed ? 'completed' : ''}`}
                      >
                        <div 
                          className={`task-checkbox ${task.completed ? 'checked' : ''}`}
                          onClick={() => toggleTask(task.id)}
                        ></div>
                        <div className="task-content">
                          <span 
                            className="task-text"
                            onClick={() => toggleTask(task.id)}
                          >
                            {task.title}
                          </span>
                          {task.description && (
                            <div className="task-description">{task.description}</div>
                          )}
                        </div>
                        <button 
                          className="delete-btn"
                          onClick={() => deleteTask(task.id)}
                          title="Delete task"
                        >
                          ×
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
          
          {/* Footer */}
          <footer className="footer">
            <div className="footer-bottom">
              <p>&copy; 2025 TaskFlow Dashboard. All rights reserved.</p>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
}


export default Dashboard;