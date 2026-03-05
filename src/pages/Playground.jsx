import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import useRedisStore from '../state/redisStore';
import { Terminal, Database, Activity, Zap, Target, ArrowRight } from 'lucide-react';

const formatMem = (bytes) => {
    if (!bytes) return '0B';
    if (bytes < 1024) return `${bytes}B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
};

export default function Playground() {
    const keys = useRedisStore(s => s.keys);
    const usedMemory = useRedisStore(s => s.usedMemory);
    const stats = useRedisStore(s => s.stats);
    const metricsHistory = useRedisStore(s => s.metricsHistory);
    const maxMemory = useRedisStore(s => s.maxMemory);
    const execCommand = useRedisStore(s => s.execCommand);
    const [cmd, setCmd] = useState('');
    const [lastResult, setLastResult] = useState(null);

    const run = () => {
        if (!cmd.trim()) return;
        const r = execCommand(cmd.trim());
        setLastResult(r);
        setCmd('');
    };

    const total = stats.hits + stats.misses || 1;
    const hitRate = Math.round((stats.hits / total) * 100);
    const memPct = Math.round((usedMemory / maxMemory) * 100);
    const ops = stats.opsHistory?.length || 0;
    const avgLatency = stats.latencyHistory?.length
        ? (stats.latencyHistory.reduce((a, b) => a + b, 0) / stats.latencyHistory.length).toFixed(2)
        : '0.00';

    const chartData = metricsHistory.slice(-30).map((m, i) => ({
        t: i,
        ops: m.ops,
        mem: Math.round(m.memory / 1024),
        hit: m.hitRate,
        lat: m.latency,
    }));

    const typeBreakdown = keys.reduce((acc, k) => {
        acc[k.type] = (acc[k.type] || 0) + 1;
        return acc;
    }, {});

    return (
        <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div>
                <h1 className="font-display" style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 4 }}>Playground</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Full Redis sandbox — run commands and watch the state change in real time</p>
            </div>

            {/* Quick metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 12 }}>
                {[
                    { label: 'Keys', value: keys.length, color: '#22d46a', icon: <Database size={16} /> },
                    { label: 'Ops/sec', value: ops, color: '#4a9eff', icon: <Zap size={16} /> },
                    { label: 'Memory', value: formatMem(usedMemory), color: '#ff9f43', icon: <Activity size={16} /> },
                    { label: 'Hit Rate', value: `${hitRate}%`, color: '#9b59f5', icon: <Target size={16} /> },
                    { label: 'Evictions', value: stats.evictions || 0, color: '#ff4757', icon: <Activity size={16} /> },
                    { label: 'Avg Latency', value: `${avgLatency}ms`, color: '#00d2ff', icon: <Zap size={16} /> },
                ].map(({ label, value, color, icon }) => (
                    <div key={label} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 20px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-muted)', marginBottom: 8, fontSize: 12 }}>
                            <span style={{ color }}>{icon}</span> {label}
                        </div>
                        <motion.div key={String(value)} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} style={{ fontSize: 24, fontWeight: 800, color, fontFamily: 'JetBrains Mono, monospace' }}>{value}</motion.div>
                    </div>
                ))}
            </div>

            {/* Quick command */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                    <Terminal size={16} style={{ color: '#e34234' }} />
                    <span style={{ fontWeight: 600, fontSize: 14 }}>Quick Command</span>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 14px' }}>
                        <span style={{ color: '#e34234', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace', fontSize: 13 }}>{'>'}</span>
                        <input value={cmd} onChange={e => setCmd(e.target.value)} onKeyDown={e => e.key === 'Enter' && run()} placeholder="e.g. SET foo bar" style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#ffd166', fontFamily: 'JetBrains Mono, monospace', fontSize: 14 }} />
                    </div>
                    <button onClick={run} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 18px', background: 'linear-gradient(135deg, #e34234, #ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>
                        Run <ArrowRight size={14} />
                    </button>
                </div>
                {lastResult && (
                    <div style={{ marginTop: 10, padding: '8px 14px', background: lastResult.ok ? 'rgba(34,212,106,0.08)' : 'rgba(255,71,87,0.08)', border: `1px solid ${lastResult.ok ? 'rgba(34,212,106,0.2)' : 'rgba(255,71,87,0.2)'}`, borderRadius: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: lastResult.ok ? '#22d46a' : '#ff4757' }}>
                        {lastResult.ok ? JSON.stringify(lastResult.result) : lastResult.error}
                    </div>
                )}
            </div>

            {/* Charts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                <ChartCard title="Ops / sec">
                    <ResponsiveContainer width="100%" height={120}>
                        <AreaChart data={chartData}>
                            <defs><linearGradient id="opsg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#4a9eff" stopOpacity={0.3} /><stop offset="95%" stopColor="#4a9eff" stopOpacity={0} /></linearGradient></defs>
                            <Tooltip contentStyle={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 8, color: '#f0f0f8', fontSize: 12 }} />
                            <XAxis dataKey="t" hide /><YAxis hide />
                            <Area type="monotone" dataKey="ops" stroke="#4a9eff" fill="url(#opsg)" strokeWidth={2} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Memory Usage (KB)">
                    <ResponsiveContainer width="100%" height={120}>
                        <AreaChart data={chartData}>
                            <defs><linearGradient id="memg" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#ff9f43" stopOpacity={0.3} /><stop offset="95%" stopColor="#ff9f43" stopOpacity={0} /></linearGradient></defs>
                            <Tooltip contentStyle={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 8, fontSize: 12 }} />
                            <XAxis dataKey="t" hide /><YAxis hide />
                            <Area type="monotone" dataKey="mem" stroke="#ff9f43" fill="url(#memg)" strokeWidth={2} dot={false} />
                        </AreaChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Hit Rate %">
                    <ResponsiveContainer width="100%" height={120}>
                        <LineChart data={chartData}>
                            <Tooltip contentStyle={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 8, fontSize: 12 }} />
                            <XAxis dataKey="t" hide /><YAxis domain={[0, 100]} hide />
                            <Line type="monotone" dataKey="hit" stroke="#9b59f5" strokeWidth={2} dot={false} />
                        </LineChart>
                    </ResponsiveContainer>
                </ChartCard>

                <ChartCard title="Key Type Distribution">
                    <ResponsiveContainer width="100%" height={120}>
                        <BarChart data={Object.entries(typeBreakdown).map(([k, v]) => ({ type: k, count: v }))}>
                            <Tooltip contentStyle={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 8, fontSize: 12 }} />
                            <XAxis dataKey="type" tick={{ fill: '#8888aa', fontSize: 10 }} />
                            <YAxis hide />
                            <Bar dataKey="count" fill="#e34234" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </ChartCard>
            </div>

            {/* Keyspace table */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12 }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontWeight: 700, fontSize: 14 }}>Live Keyspace</span>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{keys.length} keys</span>
                </div>
                <div style={{ overflowX: 'auto' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                        <thead>
                            <tr style={{ background: 'var(--bg-secondary)' }}>
                                {['Key', 'Type', 'TTL', 'Size', 'Accesses'].map(h => (
                                    <th key={h} style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {keys.slice(0, 20).map(({ key, type, ttl, memoryBytes, accessCount }) => {
                                const typeColors = { string: '#ffd166', list: '#4a9eff', set: '#22d46a', zset: '#ff9f43', hash: '#9b59f5', hyperloglog: '#00d2ff', stream: '#e34234' };
                                return (
                                    <tr key={key} style={{ borderTop: '1px solid var(--border)', transition: 'background 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                        <td style={{ padding: '10px 20px', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: 'var(--text-primary)' }}>{key}</td>
                                        <td style={{ padding: '10px 20px' }}><span style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: `${typeColors[type]}18`, color: typeColors[type], fontWeight: 700, textTransform: 'uppercase' }}>{type}</span></td>
                                        <td style={{ padding: '10px 20px', fontSize: 13, color: ttl > 0 ? '#22d46a' : ttl === -1 ? 'var(--text-muted)' : '#ff4757', fontFamily: 'JetBrains Mono, monospace' }}>{ttl > 0 ? `${ttl}s` : ttl === -1 ? '∞' : 'expired'}</td>
                                        <td style={{ padding: '10px 20px', fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>{memoryBytes}B</td>
                                        <td style={{ padding: '10px 20px', fontSize: 13, color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>{accessCount || 0}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}

function ChartCard({ title, children }) {
    return (
        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
            <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>{title}</div>
            {children}
        </div>
    );
}
