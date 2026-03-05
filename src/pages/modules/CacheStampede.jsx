import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

export default function CacheStampede() {
    const [clients, setClients] = useState(20);
    const [mitigation, setMitigation] = useState('none');
    const [running, setRunning] = useState(false);
    const [requests, setRequests] = useState([]);
    const [stats, setStats] = useState({ dbHits: 0, cacheHits: 0, queued: 0 });
    const execCommand = useRedisStore(s => s.execCommand);

    const simulate = async () => {
        setRunning(true);
        setRequests([]);
        setStats({ dbHits: 0, cacheHits: 0, queued: 0 });

        // Expire the hot key
        execCommand('DEL hot:product:1');

        const reqs = Array.from({ length: clients }, (_, i) => ({
            id: i, status: 'waiting', result: null
        }));
        setRequests(reqs);

        if (mitigation === 'none') {
            // All clients stampede to DB simultaneously
            for (let i = 0; i < clients; i++) {
                await new Promise(r => setTimeout(r, 30));
                setRequests(prev => prev.map(r => r.id === i ? { ...r, status: 'db-miss', result: 'MISS → DB query!' } : r));
                setStats(s => ({ ...s, dbHits: s.dbHits + 1 }));
            }
        } else if (mitigation === 'mutex') {
            // Only first client queries DB, rest wait
            setRequests(prev => prev.map((r, i) => i === 0 ? { ...r, status: 'acquiring-lock' } : { ...r, status: 'waiting-lock' }));
            setStats(s => ({ ...s, queued: clients - 1 }));
            await new Promise(r => setTimeout(r, 800));
            setRequests(prev => prev.map((r, i) => i === 0 ? { ...r, status: 'db-fetch', result: 'Queries DB' } : r));
            setStats(s => ({ ...s, dbHits: 1 }));
            await new Promise(r => setTimeout(r, 800));
            execCommand('SET hot:product:1 \'{"name":"iPhone","price":999}\' EX 60');
            for (let i = 0; i < clients; i++) {
                await new Promise(r => setTimeout(r, 20));
                setRequests(prev => prev.map(r => r.id === i ? { ...r, status: 'cache-hit', result: 'Cache HIT ✓' } : r));
                setStats(s => ({ ...s, cacheHits: s.cacheHits + 1, queued: Math.max(0, s.queued - 1) }));
            }
        } else if (mitigation === 'jitter') {
            // Random TTL jitter so not all expire simultaneously
            for (let i = 0; i < clients; i++) {
                const delay = Math.random() * 200;
                await new Promise(r => setTimeout(r, delay));
                const isFirst = i < 3;
                setRequests(prev => prev.map(r => r.id === i ? { ...r, status: isFirst ? 'db-fetch' : 'cache-hit', result: isFirst ? 'DB query (staggered)' : 'Cache HIT ✓' } : r));
                setStats(s => ({ ...s, dbHits: isFirst ? s.dbHits + 1 : s.dbHits, cacheHits: !isFirst ? s.cacheHits + 1 : s.cacheHits }));
            }
        }
        setRunning(false);
    };

    const statusColor = (status) => ({
        'waiting': 'var(--text-muted)',
        'db-miss': '#ff4757',
        'db-fetch': '#ff9f43',
        'acquiring-lock': '#4a9eff',
        'waiting-lock': '#ffd166',
        'cache-hit': '#22d46a',
    }[status] || 'var(--text-muted)');

    const statusEmoji = (status) => ({
        'waiting': '⏳',
        'db-miss': '💥',
        'db-fetch': '🗄️',
        'acquiring-lock': '🔒',
        'waiting-lock': '⏸️',
        'cache-hit': '⚡',
    }[status] || '⏳');

    return (
        <ModulePage id={8} title="Cache Stampede Simulator" level="Intermediate" description="When a popular key expires, all waiting clients hammer the database simultaneously — the thundering herd problem.">
            <div style={{ display: 'grid', gridTemplateColumns: '320px 1fr', gap: 20 }}>
                {/* Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Simulation Controls</div>
                        <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>Concurrent Clients: <strong style={{ color: '#4a9eff' }}>{clients}</strong></div>
                            <input type="range" min={5} max={50} value={clients} onChange={e => setClients(Number(e.target.value))} style={{ width: '100%', accentColor: '#4a9eff' }} />
                        </div>
                        <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 8 }}>Mitigation Strategy</div>
                            {[
                                { id: 'none', label: '❌ No Mitigation', color: '#ff4757' },
                                { id: 'mutex', label: '🔒 Mutex Lock', color: '#22d46a' },
                                { id: 'jitter', label: '🎲 TTL Jitter', color: '#ff9f43' },
                            ].map(({ id, label, color }) => (
                                <div key={id} onClick={() => setMitigation(id)} style={{
                                    padding: '10px 12px', marginBottom: 6, borderRadius: 8,
                                    border: `1px solid ${mitigation === id ? color : 'var(--border)'}`,
                                    background: mitigation === id ? `${color}10` : 'var(--bg-secondary)',
                                    cursor: 'pointer', fontSize: 13, color: mitigation === id ? color : 'var(--text-secondary)',
                                    fontWeight: mitigation === id ? 700 : 400, transition: 'all 0.15s',
                                }}>{label}</div>
                            ))}
                        </div>
                        <button onClick={simulate} disabled={running} style={{ width: '100%', padding: '12px', background: running ? 'var(--border)' : 'linear-gradient(135deg,#e34234,#ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: running ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14 }}>
                            {running ? '⚡ Simulating...' : '🔥 Trigger Stampede!'}
                        </button>
                    </div>

                    {/* Stats */}
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>Results</div>
                        {[
                            { label: 'DB Queries', value: stats.dbHits, color: '#ff4757' },
                            { label: 'Cache Hits', value: stats.cacheHits, color: '#22d46a' },
                            { label: 'Queued', value: stats.queued, color: '#ffd166' },
                        ].map(({ label, value, color }) => (
                            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                                <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
                                <motion.span key={value} initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 800, color }}>{value}</motion.span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Client grid */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14 }}>Client Requests</div>
                    {requests.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 40 }}>
                            Press "Trigger Stampede!" to start the simulation
                        </div>
                    ) : (
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: 6, maxHeight: 440, overflowY: 'auto' }}>
                            {requests.map(r => (
                                <motion.div key={r.id} animate={{ scale: r.status !== 'waiting' ? [1, 1.05, 1] : 1 }}
                                    style={{ padding: '8px', background: 'var(--bg-secondary)', border: `1px solid ${statusColor(r.status)}30`, borderRadius: 8, textAlign: 'center' }}>
                                    <div style={{ fontSize: 18 }}>{statusEmoji(r.status)}</div>
                                    <div style={{ fontSize: 10, color: statusColor(r.status), fontWeight: 600 }}>Client {r.id + 1}</div>
                                    <div style={{ fontSize: 9, color: 'var(--text-muted)', marginTop: 2, lineHeight: 1.2 }}>{r.result || r.status}</div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </ModulePage>
    );
}
