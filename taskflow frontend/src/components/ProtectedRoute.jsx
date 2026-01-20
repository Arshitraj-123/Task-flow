import { Navigate } from 'react-router-dom';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  
  if (!token) {
    console.log('❌ No token found, redirecting to login');
    return <Navigate to="/" replace />;
  }
  
  console.log('✅ Token found, rendering protected component');
  return children;
}

export default ProtectedRoute;