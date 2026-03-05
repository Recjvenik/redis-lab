import { NavLink, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useRedisStore from '../state/redisStore';
import {
    BookOpen, Terminal, Layers, Cpu, GitBranch, Network, Zap,
    BarChart2, Database, Clock, Flame, Server, Radio, Waves,
    ShieldCheck, TrendingUp, HelpCircle, Activity, Home, ChevronRight, X,
} from 'lucide-react';

const MODULES = [
    { id: 1, path: '/learn/1', label: 'What is Redis', icon: Database, color: '#e34234', level: 'Beginner' },
    { id: 2, path: '/learn/2', label: 'Data Structures', icon: Layers, color: '#ff9f43', level: 'Beginner' },
    { id: 3, path: '/learn/3', label: 'Command Lab', icon: Terminal, color: '#ffd166', level: 'Beginner' },
    { id: 4, path: '/learn/4', label: 'Keyspace Visualizer', icon: Cpu, color: '#22d46a', level: 'Beginner' },
    { id: 5, path: '/learn/5', label: 'TTL & Expiration', icon: Clock, color: '#4a9eff', level: 'Intermediate' },
    { id: 6, path: '/learn/6', label: 'Memory Management', icon: Activity, color: '#9b59f5', level: 'Intermediate' },
    { id: 7, path: '/learn/7', label: 'Caching Patterns', icon: Zap, color: '#00d2ff', level: 'Intermediate' },
    { id: 8, path: '/learn/8', label: 'Cache Stampede', icon: Flame, color: '#ff4757', level: 'Intermediate' },
    { id: 9, path: '/learn/9', label: 'Pub / Sub', icon: Radio, color: '#e34234', level: 'Intermediate' },
    { id: 10, path: '/learn/10', label: 'Streams', icon: Waves, color: '#ff9f43', level: 'Advanced' },
    { id: 11, path: '/learn/11', label: 'Replication', icon: GitBranch, color: '#22d46a', level: 'Advanced' },
    { id: 12, path: '/learn/12', label: 'Cluster Mode', icon: Network, color: '#4a9eff', level: 'Advanced' },
    { id: 13, path: '/learn/13', label: 'Sentinel & HA', icon: ShieldCheck, color: '#9b59f5', level: 'Advanced' },
    { id: 14, path: '/learn/14', label: 'Performance', icon: TrendingUp, color: '#00d2ff', level: 'Advanced' },
    { id: 15, path: '/learn/15', label: 'Hot Key Problem', icon: Flame, color: '#ff4757', level: 'Advanced' },
    { id: 16, path: '/learn/16', label: 'Internals', icon: Cpu, color: '#ffd166', level: 'Advanced' },
    { id: 17, path: '/learn/17', label: 'Persistence', icon: Server, color: '#22d46a', level: 'Advanced' },
    { id: 18, path: '/learn/18', label: 'Redis vs Others', icon: BarChart2, color: '#4a9eff', level: 'Reference' },
];

const MAIN_NAV = [
    { path: '/learn', label: 'Learn', icon: BookOpen, exact: true },
    { path: '/playground', label: 'Playground', icon: Layers },
    { path: '/command-lab', label: 'Command Lab', icon: Terminal },
    { path: '/cache-simulator', label: 'Cache Simulator', icon: Zap },
    { path: '/scenarios', label: 'Scenarios', icon: HelpCircle },
];

const levelColors = {
    Beginner: '#22d46a',
    Intermediate: '#ffd166',
    Advanced: '#ff9f43',
    Reference: '#4a9eff',
};

export default function Sidebar({ open, onToggle }) {
    const completedModules = useRedisStore(s => s.completedModules);
    const location = useLocation();
    const progress = Math.round((completedModules.length / 18) * 100);

    return (
        <AnimatePresence>
            {open && (
                <motion.aside
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 260, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: 'easeInOut' }}
                    style={{
                        width: 260, minWidth: 260, height: '100vh', overflowY: 'auto', overflowX: 'hidden',
                        background: 'var(--bg-secondary)', borderRight: '1px solid var(--border)',
                        display: 'flex', flexDirection: 'column', flexShrink: 0,
                    }}
                >
                    {/* Logo */}
                    <div style={{ padding: '20px 20px 12px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #e34234, #ff6b35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800, color: 'white', fontFamily: 'Outfit, sans-serif' }}>R</div>
                            <div>
                                <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 15, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>Redis Lab</div>
                                <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 500 }}>Interactive Playground</div>
                            </div>
                        </div>
                    </div>

                    {/* Progress */}
                    <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 11, color: 'var(--text-secondary)', fontWeight: 500 }}>
                            <span>Your Progress</span>
                            <span style={{ color: '#22d46a', fontWeight: 700 }}>{progress}%</span>
                        </div>
                        <div className="progress-bar">
                            <motion.div className="progress-fill" animate={{ width: `${progress}%` }} />
                        </div>
                        <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4 }}>{completedModules.length} of 18 modules completed</div>
                    </div>

                    {/* Main Nav */}
                    <div style={{ padding: '10px 8px', borderBottom: '1px solid var(--border)' }}>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-muted)', textTransform: 'uppercase', padding: '2px 8px 6px' }}>Navigation</div>
                        {MAIN_NAV.map(({ path, label, icon: Icon }) => {
                            const active = path === '/learn' ? location.pathname === '/learn' : location.pathname.startsWith(path);
                            return (
                                <NavLink key={path} to={path} style={{ textDecoration: 'none' }}>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 8, marginBottom: 2,
                                        background: active ? 'rgba(227, 66, 52, 0.12)' : 'transparent',
                                        color: active ? '#e34234' : 'var(--text-secondary)',
                                        fontWeight: active ? 600 : 400,
                                        fontSize: 13, transition: 'all 0.15s',
                                    }}
                                        onMouseEnter={e => !active && (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                                        onMouseLeave={e => !active && (e.currentTarget.style.background = 'transparent')}
                                    >
                                        <Icon size={15} />
                                        {label}
                                    </div>
                                </NavLink>
                            );
                        })}
                    </div>

                    {/* Modules */}
                    <div style={{ flex: 1, padding: '10px 8px', overflowY: 'auto' }}>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.08em', color: 'var(--text-muted)', textTransform: 'uppercase', padding: '2px 8px 6px' }}>Modules</div>
                        {MODULES.map(({ id, path, label, icon: Icon, color, level }) => {
                            const active = location.pathname === path;
                            const done = completedModules.includes(id);
                            return (
                                <NavLink key={path} to={path} style={{ textDecoration: 'none' }}>
                                    <div style={{
                                        display: 'flex', alignItems: 'center', gap: 10, padding: '7px 12px', borderRadius: 8, marginBottom: 2,
                                        background: active ? `rgba(${color === '#e34234' ? '227,66,52' : color === '#22d46a' ? '34,212,106' : '74,158,255'}, 0.1)` : 'transparent',
                                        color: active ? color : done ? 'var(--text-secondary)' : 'var(--text-muted)',
                                        fontWeight: active ? 600 : 400,
                                        fontSize: 12.5, transition: 'all 0.15s', position: 'relative',
                                        borderLeft: active ? `2px solid ${color}` : '2px solid transparent',
                                    }}
                                        onMouseEnter={e => !active && (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
                                        onMouseLeave={e => !active && (e.currentTarget.style.background = 'transparent')}
                                    >
                                        <div style={{ width: 20, height: 20, borderRadius: 5, background: done ? color : `${color}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                            {done
                                                ? <span style={{ fontSize: 10, color: 'white', fontWeight: 700 }}>✓</span>
                                                : <span style={{ fontSize: 9, color, fontWeight: 700 }}>{id}</span>
                                            }
                                        </div>
                                        <span style={{ flex: 1, lineHeight: 1.3 }}>{label}</span>
                                        {active && <ChevronRight size={12} style={{ color, flexShrink: 0 }} />}
                                    </div>
                                </NavLink>
                            );
                        })}
                    </div>

                    {/* Footer */}
                    <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
                        Redis v7.0 Simulator · Browser Only
                    </div>
                </motion.aside>
            )}
        </AnimatePresence>
    );
}
