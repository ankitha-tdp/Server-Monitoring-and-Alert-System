import React, { useState, useEffect, useRef } from 'react';
import LoginRegister from './pages/LoginRegister';
import UserDashboard from './pages/UserDashboard';
import AdminDashboard from './pages/AdminDashboard';
import { loginUser, registerUser, getCurrentUser } from './api/authApi';
import { getDevices } from './api/deviceApi';
import { getAdminUsers, deleteAdminUser } from './api/adminApi';
import { getAlerts, getAlertRules, acknowledgeAlert } from './api/alertApi';

function formatAlertDateTime(value) {
  if (!value) return 'Just now';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  });
}

function normalizeBackendAlert(item, deviceList = []) {
  const matchedDevice = deviceList.find(
    (d) => d.id === item.device_id || d.id === item.deviceId
  );
  const resolvedDeviceName =
    item.device_name ||
    item.deviceName ||
    matchedDevice?.name ||
    matchedDevice?.device_name ||
    item.device_id ||
    'SERVER-NODE';

  const formattedDateTime = formatAlertDateTime(item.triggered_at);

  return {
    id: item.id,
    deviceName: resolvedDeviceName,
    message:
      item.message ||
      `${(item.metric_type || 'Metric').toUpperCase()} reached ${item.metric_value} (Limit: ${item.threshold_value})`,
    recipient: item.recipient || item.email || 'Registered Email',
    phonePreview: item.phonePreview || 'SMS Log Enabled',
    timestamp: formattedDateTime,
    timeAgo: formattedDateTime,
    unread: item.status === 'active'
  };
}

function normalizeBackendRule(rule) {
  return {
    id: rule.id,
    deviceId: rule.device_id,
    deviceName: rule.device_name || rule.device_id || 'Device',
    metricLabel: rule.metric_type ? rule.metric_type.toUpperCase() : 'Metric',
    metricKey: rule.metric_type || 'cpu',
    threshold: rule.threshold_value ?? rule.threshold ?? 80,
    recipient: rule.recipient || 'Registered Email',
    cooldown: `${rule.cooldown_minutes ?? 15} minutes`,
    enabled: rule.is_enabled !== false
  };
}

function normalizeAdminUser(user) {
  return {
    id: user.id,
    username: user.full_name || user.email,
    email: user.email,
    role: user.role,
    createdAt: user.created_at ? new Date(user.created_at).toLocaleDateString() : '—'
  };
}

export default function App() {
  const [users, setUsers] = useState([]);
  const [usersError, setUsersError] = useState('');
  const [devices, setDevices] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [session, setSession] = useState(null);

  const [authMode, setAuthMode] = useState('login');
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regRole, setRegRole] = useState('user');
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [deviceHistory, setDeviceHistory] = useState({});

  const [alertRules, setAlertRules] = useState([]);
  const [dispatchedAlerts, setDispatchedAlerts] = useState([]);
  const [toastAlert, setToastAlert] = useState(null);
  const seenAlertIdsRef = useRef(new Set());

  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [newDeviceName, setNewDeviceName] = useState('');
  const [newDeviceOs, setNewDeviceOs] = useState('Windows 11 Pro (x64)');
  const [generatedDevice, setGeneratedDevice] = useState(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  const [adminTab, setAdminTab] = useState('overview');

  // Load real devices and alert rules from Supabase backend on login
  useEffect(() => {
    const loadInitialBackendData = async () => {
      if (!session?.access_token) return;

      try {
        const fetchedDevices = await getDevices(session.access_token);
        const deviceList = Array.isArray(fetchedDevices) ? fetchedDevices : fetchedDevices?.data || [];
        setDevices(deviceList);
        if (deviceList.length > 0) {
          setSelectedDeviceId(deviceList[0].id);
        }
      } catch (error) {
        setAuthError(error.message || 'Failed to load devices');
      }

      try {
        const fetchedRules = await getAlertRules(session.access_token);
        const ruleList = Array.isArray(fetchedRules) ? fetchedRules : fetchedRules?.data || fetchedRules?.rules || [];
        setAlertRules(ruleList.map(normalizeBackendRule));
      } catch {
        setAlertRules([]);
      }
    };

    loadInitialBackendData();
  }, [session]);

  // Admins: load every registered user from the backend
  useEffect(() => {
    if (currentUser?.role !== 'admin' || !session?.access_token) return;

    let cancelled = false;

    const loadUsers = async () => {
      try {
        const list = await getAdminUsers(session.access_token);
        if (cancelled) return;
        setUsers((Array.isArray(list) ? list : []).map(normalizeAdminUser));
        setUsersError('');
      } catch (error) {
        if (!cancelled) setUsersError(error.message || 'Failed to load users');
      }
    };

    loadUsers();

    return () => {
      cancelled = true;
    };
  }, [currentUser, session]);

  // Poll real triggered alerts from Supabase backend every 5 seconds
  useEffect(() => {
    if (!session?.access_token) return;

    let cancelled = false;

    const pollAlerts = async () => {
      try {
        const payload = await getAlerts(session.access_token);
        const list = Array.isArray(payload) ? payload : payload?.data || payload?.alerts || [];
        if (cancelled) return;

        const formatted = list.map((item) => normalizeBackendAlert(item, devices));
        const freshAlerts = formatted.filter((item) => !seenAlertIdsRef.current.has(item.id));
        formatted.forEach((item) => seenAlertIdsRef.current.add(item.id));

        setDispatchedAlerts(formatted);

        if (freshAlerts.length > 0) {
          setToastAlert(freshAlerts[0]);
        }
      } catch {
        // Keep current state if polling fails temporarily
      }
    };

    pollAlerts();
    const timer = setInterval(pollAlerts, 5000);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [session, devices]);

  useEffect(() => {
    if (currentUser && currentUser.role === 'user') {
      const userDevs = devices.filter((d) => d.userId === currentUser.id || !d.userId);
      if (userDevs.length > 0 && !userDevs.some((d) => d.id === selectedDeviceId)) {
        setSelectedDeviceId(userDevs[0].id);
      }
    }
  }, [currentUser, devices, selectedDeviceId]);

  const handleAcknowledgeToast = async (alertItem) => {
    if (!alertItem) return;
    setDispatchedAlerts((prev) =>
      prev.map((a) => (a.id === alertItem.id ? { ...a, unread: false } : a))
    );
    if (session?.access_token) {
      try {
        await acknowledgeAlert(alertItem.id, session.access_token);
      } catch {
        // Ignore backend error if already acknowledged
      }
    }
    setToastAlert(null);
  };

  const handleQuickFill = (roleType) => {
    setAuthMode('login');
    setAuthError('');
    setAuthSuccess('');
    if (roleType === 'admin') {
      setLoginIdentifier('admin');
      setLoginPassword('admin123');
    } else {
      setLoginIdentifier('user');
      setLoginPassword('user123');
    }
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    try {
      const result = await loginUser(loginIdentifier.trim(), loginPassword);
      const profile = await getCurrentUser(result.session.access_token);

      setCurrentUser(profile);
      setSession(result.session);
      setLoginPassword('');
    } catch (error) {
      setAuthError(error.message || 'Login failed');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');

    try {
      await registerUser(
        regUsername.trim(),
        regEmail.trim(),
        regPassword
      );

      setAuthSuccess(
        'Registration successful. Check your email to confirm your account before logging in.'
      );

      setAuthMode('login');
      setLoginIdentifier(regEmail.trim());
      setRegUsername('');
      setRegEmail('');
      setRegPassword('');
    } catch (error) {
      setAuthError(error.message || 'Registration failed');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    setSession(null);
    setDevices([]);
    setUsers([]);
    setUsersError('');
    setAlertRules([]);
    setDispatchedAlerts([]);
    seenAlertIdsRef.current.clear();
    setToastAlert(null);
    setAuthError('');
    setAuthSuccess('');
  };

  const getPowerShellCommand = (device) => {
    if (!device || !currentUser) return '';
    return `irm http://localhost:5000/api/install.ps1 | iex; Install-SysPulseTelegraf -UserId "${currentUser.id}" -DeviceId "${device.id}" -InfluxUrl "http://localhost:8086"`;
  };

  const handleCopyCommand = () => {
    if (!generatedDevice) return;
    navigator.clipboard?.writeText(getPowerShellCommand(generatedDevice));
    setCopiedCmd(true);
    setTimeout(() => setCopiedCmd(false), 2500);
  };

  const handleDeleteUser = async (userId) => {
    if (userId === currentUser.id || !session?.access_token) return;

    try {
      await deleteAdminUser(session.access_token, userId);
      setUsers((prev) => prev.filter((u) => u.id !== userId));
      setDevices((prev) => prev.filter((d) => d.userId !== userId));
      setUsersError('');
    } catch (error) {
      setUsersError(error.message || 'Failed to delete user');
    }
  };

  const renderToastPopup = () => {
    if (!toastAlert) return null;

    return (
      <div className="fixed bottom-5 right-5 z-50 w-96 max-w-[92vw] rounded-xl border border-slate-700 bg-slate-900 p-4 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="inline-block rounded bg-amber-500/20 px-2 py-0.5 text-xs font-semibold text-amber-300">
              ALERT TRIGGERED
            </span>
            <h4 className="mt-1 text-sm font-bold text-white">{toastAlert.deviceName}</h4>
            <p className="mt-0.5 text-sm text-slate-300">{toastAlert.message}</p>
          </div>
          <button
            type="button"
            onClick={() => setToastAlert(null)}
            className="text-xs font-medium text-slate-400 hover:text-white"
          >
            Dismiss
          </button>
        </div>

        <div className="mt-3 space-y-1 rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 text-xs text-slate-300">
          <div>
            <span className="font-semibold text-emerald-400">Email dispatch:</span> {currentUser?.email || toastAlert.recipient}
          </div>
          <div>
            <span className="font-semibold text-sky-400">SMS dispatch:</span> {toastAlert.phonePreview}
          </div>
        </div>

        <div className="mt-3 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => handleAcknowledgeToast(toastAlert)}
            className="rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
          >
            Acknowledge
          </button>
        </div>
      </div>
    );
  };

  if (!currentUser) {
    return (
      <>
        <LoginRegister
          authMode={authMode}
          setAuthMode={setAuthMode}
          loginIdentifier={loginIdentifier}
          setLoginIdentifier={setLoginIdentifier}
          loginPassword={loginPassword}
          setLoginPassword={setLoginPassword}
          regUsername={regUsername}
          setRegUsername={setRegUsername}
          regEmail={regEmail}
          setRegEmail={setRegEmail}
          regPassword={regPassword}
          setRegPassword={setRegPassword}
          regRole={regRole}
          setRegRole={setRegRole}
          authError={authError}
          authSuccess={authSuccess}
          handleQuickFill={handleQuickFill}
          handleLoginSubmit={handleLoginSubmit}
          handleRegisterSubmit={handleRegisterSubmit}
        />
        {renderToastPopup()}
      </>
    );
  }

  if (currentUser.role === 'user') {
    return (
      <>
        <UserDashboard
          currentUser={currentUser}
          session={session}
          devices={devices}
          setDevices={setDevices}
          selectedDeviceId={selectedDeviceId}
          setSelectedDeviceId={setSelectedDeviceId}
          deviceHistory={deviceHistory}
          isAddModalOpen={isAddModalOpen}
          setIsAddModalOpen={setIsAddModalOpen}
          newDeviceName={newDeviceName}
          setNewDeviceName={setNewDeviceName}
          newDeviceOs={newDeviceOs}
          setNewDeviceOs={setNewDeviceOs}
          generatedDevice={generatedDevice}
          setGeneratedDevice={setGeneratedDevice}
          copiedCmd={copiedCmd}
          getPowerShellCommand={getPowerShellCommand}
          handleCopyCommand={handleCopyCommand}
          handleLogout={handleLogout}
          alertRules={alertRules}
          setAlertRules={setAlertRules}
          dispatchedAlerts={dispatchedAlerts}
          setDispatchedAlerts={setDispatchedAlerts}
        />
        {renderToastPopup()}
      </>
    );
  }

  return (
    <>
      <AdminDashboard
        currentUser={currentUser}
        users={users}
        usersError={usersError}
        devices={devices}
        adminTab={adminTab}
        setAdminTab={setAdminTab}
        handleDeleteUser={handleDeleteUser}
        handleLogout={handleLogout}
      />
      {renderToastPopup()}
    </>
  );
}
