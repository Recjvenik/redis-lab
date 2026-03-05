import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import useRedisStore from '../state/redisStore';
import {
    Database, Layers, Terminal, Cpu, Clock, Activity, Zap, Flame,
    Radio, Waves, GitBranch, Network, ShieldCheck, TrendingUp,
    Server, BarChart2, CheckCircle2, Lock,
} from 'lucide-react';

const MODULES = [
    { id: 1, path: '/learn/1', label: 'What is Redis', desc: 'Memory-based storage animation, latency comparison', icon: Database, color: '#e34234', level: 'Beginner', emoji: '🗄️' },
    { id: 2, path: '/learn/2', label: 'Data Structures', desc: 'Strings, Lists, Sets, Sorted Sets, Hashes, Streams', icon: Layers, color: '#ff9f43', level: 'Beginner', emoji: '🧱' },
    { id: 3, path: '/learn/3', label: 'Command Playground', desc: 'Interactive Redis CLI simulator with live output', icon: Terminal, color: '#ffd166', level: 'Beginner', emoji: '⌨️' },
    { id: 4, path: '/learn/4', label: 'Keyspace Visualizer', desc: 'Browse all keys, types, TTL, memory usage', icon: Cpu, color: '#22d46a', level: 'Beginner', emoji: '🔭' },
    { id: 5, path: '/learn/5', label: 'TTL & Expiration', desc: 'Watch keys expire, lazy vs active expiration', icon: Clock, color: '#4a9eff', level: 'Intermediate', emoji: '⏰' },
    { id: 6, path: '/learn/6', label: 'Memory Management', desc: 'Eviction policies, memory pressure simulation', icon: Activity, color: '#9b59f5', level: 'Intermediate', emoji: '🧠' },
    { id: 7, path: '/learn/7', label: 'Caching Patterns', desc: 'Cache-Aside, Write-Through, Write-Behind, Read-Through', icon: Zap, color: '#00d2ff', level: 'Intermediate', emoji: '⚡' },
    { id: 8, path: '/learn/8', label: 'Cache Stampede', desc: 'Simulate thundering herd, mutex locks, coalescing', icon: Flame, color: '#ff4757', level: 'Intermediate', emoji: '🔥' },
    { id: 9, path: '/learn/9', label: 'Pub / Sub', desc: 'Publishers, subscribers, real-time message flow', icon: Radio, color: '#e34234', level: 'Intermediate', emoji: '📻' },
    { id: 10, path: '/learn/10', label: 'Streams', desc: 'XADD, XREAD, consumer groups, acknowledgments', icon: Waves, color: '#ff9f43', level: 'Advanced', emoji: '🌊' },
    { id: 11, path: '/learn/11', label: 'Replication', desc: 'Master/replica setup, lag simulation, failover', icon: GitBranch, color: '#22d46a', level: 'Advanced', emoji: '🔄' },
    { id: 12, path: '/learn/12', label: 'Cluster Mode', desc: '16384 hash slots, shard distribution, resharding', icon: Network, color: '#4a9eff', level: 'Advanced', emoji: '🌐' },
    { id: 13, path: '/learn/13', label: 'Sentinel & HA', desc: 'Monitor, failover detection, replica promotion', icon: ShieldCheck, color: '#9b59f5', level: 'Advanced', emoji: '🛡️' },
    { id: 14, path: '/learn/14', label: 'Performance', desc: 'Throughput, latency, pipelining, batch operations', icon: TrendingUp, color: '#00d2ff', level: 'Advanced', emoji: '📈' },
    { id: 15, path: '/learn/15', label: 'Hot Key Problem', desc: 'Traffic bottleneck, sharding mitigation strategies', icon: Flame, color: '#ff4757', level: 'Advanced', emoji: '🌡️' },
    { id: 16, path: '/learn/16', label: 'Redis Internals', desc: 'Single-threaded event loop, I/O multiplexing', icon: Cpu, color: '#ffd166', level: 'Advanced', emoji: '⚙️' },
    { id: 17, path: '/learn/17', label: 'Persistence', desc: 'RDB snapshots, AOF logging, startup recovery', icon: Server, color: '#22d46a', level: 'Advanced', emoji: '💾' },
    { id: 18, path: '/learn/18', label: 'Redis vs Others', desc: 'Memcached, MongoDB, Kafka comparison', icon: BarChart2, color: '#4a9eff', level: 'Reference', emoji: '📊' },
];

const levelColors = { Beginner: '#22d46a', Intermediate: '#ffd166', Advanced: '#ff9f43', Reference: '#4a9eff' };
const levelBg = { Beginner: 'rgba(34,212,106,0.1)', Intermediate: 'rgba(255,209,102,0.1)', Advanced: 'rgba(255,159,67,0.1)', Reference: 'rgba(74,158,255,0.1)' };

const grouped = {
    Beginner: MODULES.filter(m => m.level === 'Beginner'),
    Intermediate: MODULES.filter(m => m.level === 'Intermediate'),
    Advanced: MODULES.filter(m => m.level === 'Advanced'),
    Reference: MODULES.filter(m => m.level === 'Reference'),
};

export default function LearnHub() {
    const completedModules = useRedisStore(s => s.completedModules);
    const progress = Math.round((completedModules.length / 18) * 100);

    return (
        <div style={{ padding: '32px 40px', maxWidth: 1200, margin: '0 auto' }}>
            {/* Hero */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
                <div style={{ marginBottom: 40 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
                        <div style={{ width: 48, height: 48, borderRadius: 12, background: 'linear-gradient(135deg, #e34234, #ff6b35)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800, color: 'white', fontFamily: 'Outfit, sans-serif' }}>R</div>
                        <div>
                            <h1 className="font-display" style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', background: 'linear-gradient(135deg, #e34234, #ff8c42)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                                Redis Interactive Lab
                            </h1>
                            <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Master Redis from beginner to distributed systems expert</p>
                        </div>
                    </div>

                    {/* Stats row */}
                    <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginTop: 24 }}>
                        {[
                            { label: '18 Modules', sub: 'Beginner → Advanced', color: '#e34234' },
                            { label: `${completedModules.length} Complete`, sub: `${progress}% progress`, color: '#22d46a' },
                            { label: '50+ Commands', sub: 'All simulated live', color: '#4a9eff' },
                            { label: 'No Backend', sub: 'Pure browser engine', color: '#9b59f5' },
                        ].map(({ label, sub, color }) => (
                            <div key={label} style={{ flex: '1 1 160px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px' }}>
                                <div style={{ fontSize: 20, fontWeight: 800, color, fontFamily: 'Outfit, sans-serif' }}>{label}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{sub}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </motion.div>

            {/* Module groups */}
            {Object.entries(grouped).map(([level, modules], gi) => (
                <motion.div
                    key={level}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, delay: gi * 0.1 }}
                    style={{ marginBottom: 40 }}
                >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                        <span style={{ padding: '3px 10px', borderRadius: 6, background: levelBg[level], color: levelColors[level], fontSize: 11, fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{level}</span>
                        <div style={{ flex: 1, height: 1, background: 'var(--border)' }} />
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{modules.filter(m => completedModules.includes(m.id)).length}/{modules.length}</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
                        {modules.map((mod, i) => {
                            const done = completedModules.includes(mod.id);
                            return (
                                <motion.div
                                    key={mod.id}
                                    initial={{ opacity: 0, y: 12 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: gi * 0.1 + i * 0.05 }}
                                >
                                    <NavLink to={mod.path} style={{ textDecoration: 'none' }}>
                                        <div className="module-card" style={{
                                            background: 'var(--bg-card)', border: `1px solid ${done ? mod.color + '40' : 'var(--border)'}`,
                                            borderRadius: 12, padding: '18px 20px', cursor: 'pointer',
                                            boxShadow: done ? `0 0 20px ${mod.color}18` : 'none',
                                        }}
                                            onMouseEnter={e => { e.currentTarget.style.borderColor = mod.color + '60'; e.currentTarget.style.background = 'var(--bg-card-hover)'; }}
                                            onMouseLeave={e => { e.currentTarget.style.borderColor = done ? mod.color + '40' : 'var(--border)'; e.currentTarget.style.background = 'var(--bg-card)'; }}
                                        >
                                            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                                    <div style={{ width: 38, height: 38, borderRadius: 10, background: `${mod.color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                                                        {mod.emoji}
                                                    </div>
                                                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>#{mod.id}</div>
                                                </div>
                                                {done && <CheckCircle2 size={18} style={{ color: mod.color, flexShrink: 0 }} />}
                                            </div>
                                            <div style={{ fontWeight: 700, fontSize: 14, color: 'var(--text-primary)', marginBottom: 5, lineHeight: 1.3, fontFamily: 'Outfit, sans-serif' }}>{mod.label}</div>
                                            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{mod.desc}</div>
                                        </div>
                                    </NavLink>
                                </motion.div>
                            );
                        })}
                    </div>
                </motion.div>
            ))}
        </div>
    );
}
