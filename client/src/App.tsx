import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/Layout/MainLayout';
import ProtectedRoute from './components/Auth/ProtectedRoute';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import PatientList from './pages/Patients';
import PatientDetail from './pages/Patients/Detail';
import Treatments from './pages/Treatments';
import Reminders from './pages/Reminders';
import Statistics from './pages/Statistics';
import Doctors from './pages/Doctors';
import Profile from './pages/Profile';

const App: React.FC = () => {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route path="/" element={
        <ProtectedRoute>
          <MainLayout />
        </ProtectedRoute>
      }>
        <Route index element={<Dashboard />} />
        <Route path="patients" element={<PatientList />} />
        <Route path="patients/:id" element={<PatientDetail />} />
        <Route path="treatments" element={<Treatments />} />
        <Route path="reminders" element={<Reminders />} />
        <Route path="profile" element={<Profile />} />
        
        <Route path="statistics" element={
          <ProtectedRoute requiredRole="admin">
            <Statistics />
          </ProtectedRoute>
        } />
        
        <Route path="doctors" element={
          <ProtectedRoute requiredRole="admin">
            <Doctors />
          </ProtectedRoute>
        } />
      </Route>
      
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};

export default App;
