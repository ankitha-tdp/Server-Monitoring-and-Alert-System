import React, { useState, useEffect, useRef } from 'react';
import { Activity, Server, Users, Shield, Monitor, Trash2, User, Layers, LogOut, Bell, AlertTriangle } from 'lucide-react';

export default function AdminDashboard({
  currentUser,
  users,
  usersError,
  devices,
  adminTab,
  setAdminTab,
  handleDeleteUser,
  handleLogout
}) {
  const [showNotifications, setShowNotifications] = useState(false);
  const [notificationsRead, setNotificationsRead] = useState(false);
  const notificationRef = useRef(null);

  useEffect(() => {
    if (!showNotifications) return;
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showNotifications]);

  const getOwnerName = (device) =>
    users.find((u) => u.id === device.userId)?.username || 'Unknown';

  const formatDate = (value) => (value ? new Date(value).toLocaleDateString() : '—');

  const confirmDeleteUser = (user) => {
    if (window.confirm(`Delete ${user.username}? This permanently removes their account.`)) {
      handleDeleteUser(user.id);
    }
  };

  const handleMarkAllRead = () => {
    setNotificationsRead(true);
    setShowNotifications(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-slate-950/90 backdrop-blur border-b border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center border bg-amber-500/15 border-amber-500/30 text-amber-400">
              <Activity className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-white tracking-tight">SysPulse</span>
                <span className="text-[11px] font-mono uppercase px-2 py-0.5 rounded border bg-amber-500/15 border-amber-500/30 text-amber-400">
                  Admin Control Plane
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-4">
            {/* Notification Button */}
            <div className="relative" ref={notificationRef}>
              <button 
                type="button"
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 transition-all"
                title="Notifications"
              >
                <Bell className="w-4 h-4" />
                {!notificationsRead && (
                  <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-72 rounded-xl bg-slate-900 border border-slate-800 p-3 shadow-2xl z-50 text-xs space-y-2">
                  <div className="font-semibold text-white border-b border-slate-800 pb-1.5 flex justify-between items-center">
                    <span>Admin Security Log</span>
                    <button
                      type="button"
                      onClick={handleMarkAllRead}
                      className="text-amber-400 hover:underline font-mono text-[11px]"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="text-slate-300 py-1">Supabase auth connected. InfluxDB write proxy healthy.</div>
                  <div className="text-slate-500 text-[10px]">Port 8086 • Port 5000</div>
                </div>
              )}
            </div>

            {/* Alert Button */}
            <button 
              type="button"
              onClick={() => alert(`Admin Fleet Check: ${devices.length} edge node(s) registered across ${users.length} user(s).`)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-medium transition-all"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Alerts (0)</span>
            </button>

            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-slate-400">Logged in as</span>
              <span className="font-mono font-semibold text-white">{currentUser.username}</span>
            </div>

            <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-rose-500/10 text-slate-300 hover:text-rose-400 border border-slate-800 hover:border-rose-500/30 text-xs font-medium transition-all">
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout / Switch Role</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Platform Administration & Central Server</h1>
            <p className="text-sm text-slate-400">System-wide oversight of registered users, deployed edge agents, and InfluxDB telemetry</p>
          </div>

          <div className="inline-flex p-1 rounded-xl bg-slate-900 border border-slate-800">
            {[
              { id: 'users', label: `Users (${users.length})`, icon: Users },
              { id: 'devices', label: `All Devices (${devices.length})`, icon: Server }
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button key={tab.id} type="button" onClick={() => setAdminTab(tab.id)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${adminTab === tab.id ? 'bg-amber-500 text-slate-950 font-semibold shadow' : 'text-slate-400 hover:text-white'}`}>
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>TOTAL REGISTERED USERS</span><Users className="w-4 h-4 text-amber-400" /></div>
            <div className="text-3xl font-bold font-mono text-white">{users.length}</div>
            <div className="text-xs text-slate-400 mt-1">{users.filter((u) => u.role === 'admin').length} Admin • {users.filter((u) => u.role === 'user').length} Standard Users</div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>TOTAL DEVICES</span><Monitor className="w-4 h-4 text-emerald-400" /></div>
            <div className="text-3xl font-bold font-mono text-white">{devices.length}</div>
            <div className="text-xs text-slate-400 mt-1">Registered Telegraf edge nodes</div>
          </div>

          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center justify-between text-slate-400 text-xs font-medium mb-2"><span>CENTRAL SERVER STATUS</span><Activity className="w-4 h-4 text-emerald-400" /></div>
            <div className="text-2xl font-bold font-mono text-emerald-400">HEALTHY</div>
            <div className="text-xs text-slate-400 mt-2">Supabase + Express API OK</div>
          </div>
        </div>

        {(adminTab === 'overview' || adminTab === 'users') && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Registered Users</h2>
                <p className="text-xs text-slate-400">Registered accounts, roles, and associated device counts</p>
              </div>
            </div>

            {usersError && (
              <div className="mx-5 mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs">
                {usersError}
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Devices</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Admin Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {users.map((u) => {
                    const userDevCount = devices.filter((d) => d.userId === u.id).length;
                    const isSelf = u.id === currentUser.id;
                    return (
                      <tr key={u.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-white">{u.username}</div>
                          <div className="text-xs text-slate-400 font-mono">{u.email}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span className={`inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded border ${u.role === 'admin' ? 'bg-amber-500/15 border-amber-500/30 text-amber-400' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
                            {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />}
                            {u.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-300">{userDevCount} node(s)</td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-400">{u.createdAt}</td>
                        <td className="py-3.5 px-4 text-right">
                          {isSelf ? (
                            <span className="text-xs font-mono text-slate-500">Current Session</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => confirmDeleteUser(u)}
                              title="Delete user"
                              className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {users.length === 0 && !usersError && (
                    <tr>
                      <td colSpan={5} className="py-8 px-4 text-center text-xs font-mono text-slate-500">
                        No registered users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {(adminTab === 'overview' || adminTab === 'devices') && (
          <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Global Edge Device Fleet</h2>
                <p className="text-xs text-slate-400">All registered Telegraf agents pushing telemetry to InfluxDB</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-950/60 border-b border-slate-800 text-[11px] font-mono uppercase text-slate-400">
                    <th className="py-3 px-4">Device / ID</th>
                    <th className="py-3 px-4">Owner</th>
                    <th className="py-3 px-4">OS</th>
                    <th className="py-3 px-4">Registered</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/80 text-sm">
                  {devices.map((dev) => (
                    <tr key={dev.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{dev.name}</div>
                        <div className="text-xs font-mono text-slate-500">{dev.id}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300">@{getOwnerName(dev)}</td>
                      <td className="py-3.5 px-4 text-xs text-slate-300">{dev.os || dev.os_name || '—'}</td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-400">{formatDate(dev.created_at)}</td>
                    </tr>
                  ))}
                  {devices.length === 0 && (
                    <tr>
                      <td colSpan={4} className="py-8 px-4 text-center text-xs font-mono text-slate-500">
                        No devices registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
