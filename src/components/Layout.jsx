import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

export default function Layout() {
    const [sidebarOpen, setSidebarOpen] = useState(true);

    return (
        <div style={{ display: 'flex', height: '100vh', overflow: 'hidden', background: 'var(--bg-primary)' }}>
            <Sidebar open={sidebarOpen} onToggle={() => setSidebarOpen(o => !o)} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
                <TopBar onMenuClick={() => setSidebarOpen(o => !o)} />
                <main style={{ flex: 1, overflowY: 'auto', padding: '0' }}>
                    <Outlet />
                </main>
            </div>
        </div>
    );
}
