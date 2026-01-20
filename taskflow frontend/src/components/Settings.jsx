import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom'; 
import './Settings.css';

const API_BASE_URL = 'http://localhost:8000';

function Settings() {
  const [userData, setUserData] = useState({ username: '', email: '' });
  const [browserNotifications, setBrowserNotifications] = useState(true);
  const [notificationPermission, setNotificationPermission] = useState('default');
  const [showSidebar, setShowSidebar] = useState(false);
  const [theme, setTheme] = useState('light');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: '', text: '' });
  const [connectionStatus, setConnectionStatus] = useState('disconnected');
  const [deleteConfirmation, setDeleteConfirmation] = useState('');
  const navigate = useNavigate(); 

  useEffect(() => {
    initializeTheme();
    initializeBrowserNotifications();
    testServerConnection();
    loadProfile();
  }, []);

  const initializeTheme = () => {
    const savedTheme = localStorage.getItem('theme') || 'light';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
  };

  const initializeBrowserNotifications = async () => {
    if (!('Notification' in window)) {
      console.log('Browser notifications not supported');
      return;
    }

    const permission = Notification.permission;
    setNotificationPermission(permission);
    
    if (permission === 'default') {
      const newPermission = await Notification.requestPermission();
      setNotificationPermission(newPermission);
    }
  };

  const testServerConnection = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/api/health`);
      if (response.ok) {
        setConnectionStatus('connected');
        console.log('✅ Server connected');
      } else {
        setConnectionStatus('disconnected');
      }
    } catch (error) {
      setConnectionStatus('disconnected');
      console.error('❌ Server disconnected:', error);
    }
  };

  const loadProfile = async () => {
    const token = localStorage.getItem('token');
    
    if (!token) {
      console.log('No auth token found');
      showMessage('error', 'Please log in to access settings');
      setTimeout(() => window.location.href = '/', 2000);
      return;
    }
    
    setLoading(true);
    console.log('🔄 Loading user profile...');
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });
      
      console.log('📡 Profile response status:', response.status);
      
      if (!response.ok) {
        if (response.status === 401) {
          localStorage.removeItem('token');
          showMessage('error', 'Session expired. Please log in again.');
          setTimeout(() => window.location.href = '/', 2000);
          return;
        }
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const user = await response.json();
      console.log('✅ User profile loaded:', user);
      
      setUserData({
        username: user.username || '',
        email: user.email || ''
      });
      setBrowserNotifications(user.browser_notifications !== false);
      setLoading(false);
      
      showMessage('success', `Profile loaded successfully!`);
      
    } catch (error) {
      console.error('❌ Error loading profile:', error);
      setLoading(false);
      
      // Fallback to localStorage
      const fallbackUsername = localStorage.getItem('username') || '';
      const fallbackEmail = localStorage.getItem('email') || '';
      
      if (fallbackUsername && fallbackEmail) {
        console.log('📦 Using fallback data from localStorage');
        setUserData({
          username: fallbackUsername,
          email: fallbackEmail
        });
        showMessage('info', 'Loaded cached profile data');
      } else {
        showMessage('error', `Failed to load profile: ${error.message}`);
      }
    }
  };

  const saveProfile = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      showMessage('error', 'Please log in first');
      return;
    }
    
    if (!userData.username.trim() || !userData.email.trim()) {
      showMessage('error', 'Please fill in both username and email');
      return;
    }
    
    setSaving(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          browser_notifications: browserNotifications
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to save: ${response.statusText}`);
      }
      
      const updatedUser = await response.json();
      console.log('✅ Profile updated:', updatedUser);
      
      showMessage('success', 'Profile updated successfully!');
      
    } catch (error) {
      console.error('Error saving profile:', error);
      showMessage('error', `Failed to update profile: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const saveAllSettings = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      showMessage('error', 'Please log in first');
      return;
    }
    
    setSaving(true);
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          browser_notifications: browserNotifications
        })
      });
      
      if (!response.ok) {
        throw new Error(`Failed to save: ${response.statusText}`);
      }
      
      showMessage('success', 'All settings saved successfully!');
      
    } catch (error) {
      console.error('Error saving settings:', error);
      showMessage('error', `Failed to save settings: ${error.message}`);
    } finally {
      setSaving(false);
    }
  };

  const testNotifications = async () => {
    try {
      if (!browserNotifications) {
        showMessage('error', 'Please enable browser notifications first');
        return;
      }
      
      if (notificationPermission !== 'granted') {
        const permission = await Notification.requestPermission();
        setNotificationPermission(permission);
        if (permission !== 'granted') {
          showMessage('error', 'Notification permission required');
          return;
        }
      }
      
      const notification = new Notification('TaskFlow Test Notification', {
        body: 'Browser notifications are working correctly!',
        icon: '/favicon.ico',
        tag: 'test-notification',
        requireInteraction: false
      });
      
      setTimeout(() => notification.close(), 5000);
      
      showMessage('success', 'Test notification sent! Check your browser notifications.');
      
    } catch (error) {
      console.error('Error testing notifications:', error);
      showMessage('error', `Failed to test notifications: ${error.message}`);
    }
  };

  const handleNotificationChange = async (checked) => {
    setBrowserNotifications(checked);
    
    if (checked && notificationPermission !== 'granted') {
      const permission = await Notification.requestPermission();
      setNotificationPermission(permission);
      if (permission !== 'granted') {
        setBrowserNotifications(false);
        return;
      }
    }
    
    const token = localStorage.getItem('token');
    if (token) {
      try {
        await fetch(`${API_BASE_URL}/api/me`, {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({ browser_notifications: checked })
        });
        console.log('Notification preference saved:', checked);
      } catch (error) {
        console.error('Failed to save notification preference:', error);
      }
    }
  };

  const handleDeleteAccount = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      showMessage('error', 'Please log in first');
      return;
    }
    
    if (!confirm('⚠️ ARE YOU ABSOLUTELY SURE? ⚠️\n\nThis will permanently delete your account and all data!')) {
      return;
    }
    
    try {
      const response = await fetch(`${API_BASE_URL}/api/me/delete-account`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      if (!response.ok) {
        throw new Error(`Failed to delete account: ${response.statusText}`);
      }
      
      localStorage.clear();
      showMessage('success', 'Account deleted successfully. Redirecting...');
      
      setTimeout(() => {
        window.location.href = '/';
      }, 3000);
      
    } catch (error) {
      console.error('Account deletion error:', error);
      showMessage('error', `Failed to delete account: ${error.message}`);
    }
  };

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: '', text: '' }), type === 'success' ? 5000 : 10000);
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

  return (
    <div className="app-container">
      <div id="connection-status" className={`connection-status ${connectionStatus}`}>
        {connectionStatus === 'connected' ? 'Server Connected' : 'Loading...'}
      </div>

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
              <h1 className="header-title">Settings</h1>
              <p className="header-subtitle">Manage your preferences and account settings</p>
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

          <div className="page-content active">
            <div className="dashboard-content">
              <h2 className="section-title">Account & Preferences</h2>
              
              {/* Status Messages */}
              {message.type && (
                <div className={`status-message ${message.type}`} style={{ display: 'flex' }}>
                  <i className={`fas fa-${message.type === 'success' ? 'check' : 'exclamation'}-circle`}></i>
                  <span>{message.text}</span>
                </div>
              )}
              
              {/* Profile Settings */}
              <div className="settings-section">
                <h3>
                  <i className="fas fa-user section-icon"></i>
                  Profile Information
                </h3>
                <p>Your account details are displayed below.</p>
                
                <div className="profile-info">
                  <div className="form-group">
                    <label className="form-label">Username</label>
                    <input 
                      type="text" 
                      className={`form-input ${loading ? 'loading' : ''}`}
                      value={userData.username}
                      onChange={(e) => setUserData({ ...userData, username: e.target.value })}
                      placeholder={loading ? "Loading..." : "Enter your username"}
                      disabled={loading}
                      readOnly
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email Address</label>
                    <input 
                      type="email" 
                      className={`form-input ${loading ? 'loading' : ''}`}
                      value={userData.email}
                      onChange={(e) => setUserData({ ...userData, email: e.target.value })}
                      placeholder={loading ? "Loading..." : "Enter your email"}
                      disabled={loading}
                      readOnly
                    />
                  </div>
                </div>
                
                <div className="action-buttons">
                  <button 
                    className="btn btn-primary" 
                    onClick={saveProfile}
                    disabled={loading || saving}
                  >
                    <i className="fas fa-save"></i>
                    <span>{loading ? 'Loading...' : saving ? 'Saving...' : 'Save Profile'}</span>
                  </button>
                </div>
              </div>

              {/* Notification Settings */}
              <div className="settings-section">
                <h3>
                  <i className="fas fa-bell section-icon"></i>
                  Browser Notifications
                </h3>
                <p>Control when and how you receive browser notifications for your tasks.</p>
                
                <div className="toggle-option">
                  <div className="toggle-info">
                    <div className="toggle-title">Enable Browser Notifications</div>
                    <div className="toggle-description">Receive browser notifications for task reminders and updates</div>
                  </div>
                  <label className="toggle-switch">
                    <input 
                      type="checkbox" 
                      checked={browserNotifications}
                      onChange={(e) => handleNotificationChange(e.target.checked)}
                    />
                    <span className="toggle-slider"></span>
                  </label>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="settings-section">
                <h3>
                  <i className="fas fa-cogs section-icon"></i>
                  Actions
                </h3>
                <p>Save your settings and test notifications.</p>
                
                <div className="action-buttons">
                  <button 
                    className="btn btn-success" 
                    onClick={saveAllSettings}
                    disabled={loading || saving}
                  >
                    <i className="fas fa-save"></i>
                    <span>{loading ? 'Loading...' : saving ? 'Saving...' : 'Save All Settings'}</span>
                  </button>
                  <button 
                    className="btn btn-primary" 
                    onClick={testNotifications}
                    disabled={loading}
                  >
                    <i className="fas fa-envelope"></i>
                    <span>{loading ? 'Loading...' : 'Test Notifications'}</span>
                  </button>
                </div>
              </div>

              {/* Delete Account Section */}
              <div className="delete-account-section">
                <div className="warning-header">
                  <i className="fas fa-exclamation-triangle warning-icon"></i>
                  <h3>Delete Account</h3>
                </div>
                
                <div className="warning-content">
                  <p><strong>This action is permanent and cannot be undone.</strong> Deleting your account will:</p>
                  <ul className="warning-list">
                    <li>Permanently delete all your tasks and data</li>
                    <li>Remove your profile information</li>
                    <li>Cancel any scheduled notifications</li>
                    <li>Prevent you from accessing your account again</li>
                  </ul>
                </div>
                
                <p>To confirm account deletion, type <strong>DELETE MY ACCOUNT</strong> in the box below:</p>
                
                <input 
                  type="text" 
                  className="confirmation-input"
                  value={deleteConfirmation}
                  onChange={(e) => setDeleteConfirmation(e.target.value)}
                  placeholder="Type DELETE MY ACCOUNT to confirm"
                />
                
                <div className="action-buttons">
                  <button 
                    className="btn btn-danger"
                    onClick={handleDeleteAccount}
                    disabled={deleteConfirmation.trim() !== 'DELETE MY ACCOUNT'}
                  >
                    <i className="fas fa-trash-alt"></i>
                    <span>Permanently Delete My Account</span>
                  </button>
                </div>
                
                <div className="delete-explanation">
                  <p><strong>Note:</strong> Account deletion is immediate. We do not retain any of your data after deletion. 
                  If you change your mind, you'll need to create a new account.</p>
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

export default Settings;