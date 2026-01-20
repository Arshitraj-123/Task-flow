import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './Tasks.css';

const API_BASE_URL = 'http://localhost:8000';
function Tasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState([]);
  const [filters, setFilters] = useState({
    status: 'all',
    priority: 'all',
    search: ''
  });
  const [showSidebar, setShowSidebar] = useState(false);
  const [theme, setTheme] = useState('light');
  const [notification, setNotification] = useState(null);
  const [notificationSettings, setNotificationSettings] = useState({
    enabled: true,
    permission: 'default'
  });

  useEffect(() => {
    initializeTheme();
    initializeNotifications();
    loadTasks();
    loadUserSettings();
  }, []);


  const initializeTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  };

  const initializeNotifications = async () => {
    if ('Notification' in window) {
      const permission = Notification.permission;
      setNotificationSettings(prev => ({ ...prev, permission }));
      
      if (permission === 'default') {
        const newPermission = await Notification.requestPermission();
        setNotificationSettings(prev => ({ ...prev, permission: newPermission }));
      }
    }
  };

  const loadUserSettings = async () => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        const user = await response.json();
        setNotificationSettings(prev => ({
          ...prev,
          enabled: user.browser_notifications !== false
        }));
      }
    } catch (error) {
      console.error('Error loading user settings:', error);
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

  const handleCreateTask = async (e) => {
    e.preventDefault();
    
    const formData = new FormData(e.target);
    const taskData = {
      title: formData.get('title'),
      description: formData.get('description'),
      priority: formData.get('priority'),
      status: formData.get('status'),
      dueDate: formData.get('dueDate')
    };

    if (!taskData.title.trim()) {
      showNotification('Please enter a task title', 'error');
      return;
    }

    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(taskData)
      });
      
      if (response.ok) {
        const newTask = await response.json();
        setTasks([...tasks, newTask]);
        showNotification('Task created successfully!', 'success');
        e.target.reset();
        
        const dueDateInput = e.target.querySelector('#taskDueDate');
        if (dueDateInput) {
          dueDateInput.value = new Date().toISOString().split('T')[0];
        }
      } else {
        showNotification('Failed to create task', 'error');
      }
    } catch (error) {
      console.error('Error creating task:', error);
      showNotification('Failed to create task', 'error');
    }
  };

  const toggleTaskStatus = async (taskId) => {
    const token = localStorage.getItem('token');
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const newStatus = task.status === 'completed' ? 'pending' : 'completed';
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (response.ok) {
        loadTasks();
        if (newStatus === 'completed') {
          showNotification('Task completed! 🎉', 'success');
        }
      }
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  const deleteTask = async (taskId) => {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/tasks/${taskId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      if (response.ok) {
        setTasks(tasks.filter(t => t.id !== taskId));
        showNotification('Task deleted successfully!', 'success');
      } else {
        showNotification('Failed to delete task', 'error');
      }
    } catch (error) {
      console.error('Error deleting task:', error);
      showNotification('Failed to delete task', 'error');
    }
  };

  const updateNotificationSettings = async (enabled) => {
    const token = localStorage.getItem('token');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ browser_notifications: enabled })
      });
      
      if (response.ok) {
        setNotificationSettings(prev => ({ ...prev, enabled }));
        showNotification(
          enabled ? 'Notifications enabled!' : 'Notifications disabled!',
          'success'
        );
      }
    } catch (error) {
      console.error('Error updating notification settings:', error);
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

  const getFilteredTasks = () => {
    let filtered = [...tasks];
    
    if (filters.status !== 'all') {
      filtered = filtered.filter(task => task.status === filters.status);
    }
    
    if (filters.priority !== 'all') {
      filtered = filtered.filter(task => task.priority === filters.priority);
    }
    
    if (filters.search.trim()) {
      const searchLower = filters.search.toLowerCase();
      filtered = filtered.filter(task =>
        task.title.toLowerCase().includes(searchLower) ||
        (task.description && task.description.toLowerCase().includes(searchLower))
      );
    }
    
    return filtered;
  };

  const isTaskOverdue = (task) => {
    if (!task.dueDate || task.status === 'completed') return false;
    const today = new Date();
    const dueDate = new Date(task.dueDate);
    return dueDate < today;
  };

  const isTaskDueSoon = (task) => {
    if (!task.dueDate || task.status === 'completed') return false;
    const today = new Date();
    const dueDate = new Date(task.dueDate);
    const diffTime = dueDate - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 1;
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'No date set';
    const d = new Date(dateString);
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  };

  const filteredTasks = getFilteredTasks();
  const todayDate = new Date().toISOString().split('T')[0];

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
              <h1 className="header-title">Tasks</h1>
              <p className="header-subtitle">Manage and organize your tasks efficiently</p>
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

          <div className="tasks-content">
            <h2 className="section-title">Task Management</h2>
            
            {/* Notification Settings */}
            <div className="notification-settings">
              <div className="settings-card">
                <div className="settings-header">
                  <h3><i className="fas fa-bell"></i> Notification Settings</h3>
                </div>
                <div className="settings-body">
                  <div className="setting-item">
                    <label className="toggle-switch">
                      <input 
                        type="checkbox" 
                        checked={notificationSettings.enabled}
                        onChange={(e) => updateNotificationSettings(e.target.checked)}
                      />
                      <span className="toggle-slider"></span>
                    </label>
                    <div className="setting-info">
                      <span className="setting-label">Browser Notifications</span>
                      <span className="setting-description">Get notified about tasks due today or tomorrow</span>
                    </div>
                  </div>
                  <div className="permission-status">
                    <span className={`status-indicator ${notificationSettings.permission === 'granted' ? 'granted' : 'denied'}`}>
                      {notificationSettings.permission === 'granted' 
                        ? '✓ Notifications Enabled' 
                        : notificationSettings.permission === 'denied' 
                        ? '✗ Notifications Blocked' 
                        : '? Permission Needed'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Task Creation Form */}
            <div className="task-creation-section">
              <h3 style={{ color: '#2c3e50', marginBottom: '20px', fontSize: '1.3rem', fontWeight: 600 }}>
                Create New Task
              </h3>
              <form className="task-form" onSubmit={handleCreateTask}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Task Title</label>
                    <input 
                      type="text" 
                      className="form-input" 
                      name="title"
                      placeholder="Enter task title" 
                      required 
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-select" name="priority" defaultValue="medium">
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Due Date</label>
                    <input 
                      type="date" 
                      className="form-input" 
                      name="dueDate"
                      id="taskDueDate"
                      defaultValue={todayDate}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-select" name="status" defaultValue="pending">
                      <option value="pending">Pending</option>
                      <option value="in-progress">In Progress</option>
                      <option value="completed">Completed</option>
                    </select>
                  </div>
                </div>
                <div className="form-group full-width">
                  <label className="form-label">Description</label>
                  <textarea 
                    className="form-textarea" 
                    name="description"
                    placeholder="Enter task description..."
                  ></textarea>
                </div>
                <button type="submit" className="create-task-btn">
                  <i className="fas fa-plus"></i> Create Task
                </button>
              </form>
            </div>

            {/* Task Filters */}
            <div className="task-filters">
              <div className="filter-group">
                <label style={{ fontWeight: 600, color: '#2c3e50' }}>Filter by:</label>
                <select 
                  className="filter-select"
                  value={filters.status}
                  onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                >
                  <option value="all">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="in-progress">In Progress</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
              <div className="filter-group">
                <select 
                  className="filter-select"
                  value={filters.priority}
                  onChange={(e) => setFilters({ ...filters, priority: e.target.value })}
                >
                  <option value="all">All Priority</option>
                  <option value="high">High Priority</option>
                  <option value="medium">Medium Priority</option>
                  <option value="low">Low Priority</option>
                </select>
              </div>
              <div className="filter-group">
                <input 
                  type="text" 
                  className="search-input"
                  placeholder="Search tasks..."
                  value={filters.search}
                  onChange={(e) => setFilters({ ...filters, search: e.target.value })}
                />
              </div>
            </div>

            {/* Task List */}
            <div className="task-list-section">
              <div className="task-list-header">
                <h3 className="task-list-title">Your Tasks</h3>
                <span className="task-count">{filteredTasks.length} task{filteredTasks.length !== 1 ? 's' : ''}</span>
              </div>
              <div className="task-list">
                {filteredTasks.length === 0 ? (
                  <div className="empty-state">
                    <i className="fas fa-tasks empty-icon"></i>
                    <p className="empty-text">No tasks found</p>
                    <p className="empty-subtext">Create your first task to get started</p>
                  </div>
                ) : (
                  filteredTasks.map(task => {
                    const isOverdue = isTaskOverdue(task);
                    const isDueSoon = isTaskDueSoon(task);
                    
                    return (
                      <div 
                        key={task.id}
                        className={`task-item ${isOverdue ? 'overdue' : ''} ${isDueSoon ? 'due-soon' : ''}`}
                        data-task-id={task.id}
                      >
                        <div className="task-header">
                          <div 
                            className={`task-checkbox ${task.status === 'completed' ? 'checked' : ''}`}
                            onClick={() => toggleTaskStatus(task.id)}
                          ></div>
                          <div className="task-main-info">
                            <h4 className={`task-title ${task.status === 'completed' ? 'completed' : ''}`}>
                              {task.title}
                            </h4>
                            <div className="task-meta">
                              <span className={`task-priority ${task.priority}`}>{task.priority}</span>
                              <span className={`task-status ${task.status}`}>
                                {task.status.replace('-', ' ')}
                              </span>
                              <span className={`task-due-date ${isOverdue ? 'overdue' : isDueSoon ? 'due-soon' : ''}`}>
                                <i className="fas fa-calendar"></i> {formatDate(task.dueDate)}
                                {isOverdue && <> <i className="fas fa-exclamation-triangle"></i></>}
                                {isDueSoon && <> <i className="fas fa-clock"></i></>}
                              </span>
                            </div>
                          </div>
                          <div className="task-actions">
                            <button 
                              className="task-btn delete-btn"
                              onClick={() => deleteTask(task.id)}
                            >
                              <i className="fas fa-trash"></i> Delete
                            </button>
                          </div>
                        </div>
                        <div className="task-details">
                          <div className="task-description">
                            <h4>Description</h4>
                            <p>{task.description || 'No description provided'}</p>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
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

export default Tasks;