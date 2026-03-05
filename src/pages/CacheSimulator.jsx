import { useState } from 'react';
import { motion } from 'framer-motion';
import ModulePage from '../components/ModulePage';
import useRedisStore from '../state/redisStore';

function CacheFlowSim() {
    const execCommand = useRedisStore(s => s.execCommand);
    const [key, setKey] = useState('product:42');
    const [dbValue, setDbValue] = useState('{"name":"MacBook Pro","price":2499}');
    const [ttl, setTtl] = useState(60);
    const [flow, setFlow] = useState([]);
    const [step, setStep] = useState(-1);

    const simulate = async () => {
        setFlow([]);
        setStep(-1);

        const steps = [
            { actor: '🧑 Client', msg: `Request: GET ${key}`, color: '#4a9eff' },
            { actor: '⚡ App', msg: `Redis GET ${key} →`, color: '#ff9f43' },
            { actor: '🗄️ Redis', msg: 'MISS — key not found', color: '#ff4757', isRedis: true },
            { actor: '⚡ App', msg: '→ Query database...', color: '#ff9f43' },
            { actor: '💿 Database', msg: `SELECT * WHERE id=42 → ${dbValue.slice(0, 30)}...`, color: '#9b59f5' },
            { actor: '⚡ App', msg: `Redis SET ${key} <data> EX ${ttl}`, color: '#ff9f43' },
            { actor: '🗄️ Redis', msg: 'Cached ✓ OK', color: '#22d46a', isRedis: true },
            { actor: '🧑 Client', msg: 'Response: data served ✓', color: '#22d46a' },
        ];

        for (let i = 0; i < steps.length; i++) {
            await new Promise(r => setTimeout(r, 500));
            setStep(i);
            setFlow(prev => [...prev, steps[i]]);
        }

        execCommand(`SET ${key} '${dbValue}' EX ${ttl}`);
    };

    const simulateHit = async () => {
        setFlow([]);
        setStep(-1);
        const steps = [
            { actor: '🧑 Client', msg: `Request: GET ${key}`, color: '#4a9eff' },
            { actor: '⚡ App', msg: `Redis GET ${key} →`, color: '#ff9f43' },
            { actor: '🗄️ Redis', msg: 'HIT ⚡ Returning cached data in <1ms', color: '#22d46a', isRedis: true },
            { actor: '🧑 Client', msg: 'Response: data from cache ⚡', color: '#22d46a' },
        ];
        for (let i = 0; i < steps.length; i++) {
            await new Promise(r => setTimeout(r, 500));
            setStep(i);
            setFlow(prev => [...prev, steps[i]]);
        }
    };

    return (
        <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20, marginBottom: 24 }}>
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Scenario Setup</div>
                <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 5 }}>Cache Key</div>
                    <input value={key} onChange={e => setKey(e.target.value)} style={{ width: '100%', background: '#050510', border: '1px solid var(--border)', borderRadius: 7, padding: '8px 12px', color: '#ffd166', fontFamily: 'JetBrains Mono, monospace', fontSize: 12, outline: 'none', boxSizing: 'border-box' }} />
                </div>
                <div style={{ marginBottom: 10 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 5 }}>DB Value (JSON)</div>
                    <textarea value={dbValue} onChange={e => setDbValue(e.target.value)} rows={3} style={{ width: '100%', background: '#050510', border: '1px solid var(--border)', borderRadius: 7, padding: '8px 12px', color: '#22d46a', fontFamily: 'JetBrains Mono, monospace', fontSize: 11, outline: 'none', resize: 'vertical', boxSizing: 'border-box' }} />
                </div>
                <div style={{ marginBottom: 14 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 5 }}>TTL: {ttl}s</div>
                    <input type="range" min={5} max={300} value={ttl} onChange={e => setTtl(Number(e.target.value))} style={{ width: '100%', accentColor: '#e34234' }} />
                </div>
                <button onClick={simulate} style={{ width: '100%', padding: '9px', background: 'rgba(255,71,87,0.12)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 7, color: '#ff4757', cursor: 'pointer', fontWeight: 700, fontSize: 13, marginBottom: 6 }}>💥 Cache MISS flow</button>
                <button onClick={simulateHit} style={{ width: '100%', padding: '9px', background: 'rgba(34,212,106,0.12)', border: '1px solid rgba(34,212,106,0.3)', borderRadius: 7, color: '#22d46a', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>⚡ Cache HIT flow</button>
            </div>

            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Request Flow</div>
                <div style={{ minHeight: 200, display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {flow.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '40px 0', fontSize: 14 }}>
                            🔍 Click a flow button to simulate the cache pattern
                        </div>
                    ) : (
                        flow.map((f, i) => (
                            <motion.div key={i} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }}
                                style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '10px 14px', background: `${f.color}08`, border: `1px solid ${f.color}25`, borderRadius: 9 }}>
                                <span style={{ fontSize: 18, flexShrink: 0 }}>{f.actor.split(' ')[0]}</span>
                                <div>
                                    <div style={{ fontSize: 11, color: f.color, fontWeight: 700, marginBottom: 2 }}>{f.actor.split(' ').slice(1).join(' ')}</div>
                                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'JetBrains Mono, monospace' }}>{f.msg}</div>
                                </div>
                            </motion.div>
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}

export default function CacheSimulator() {
    return (
        <div style={{ padding: '28px 36px', maxWidth: 1100, margin: '0 auto' }}>
            <div style={{ marginBottom: 28 }}>
                <h1 className="font-display" style={{ fontSize: 26, fontWeight: 800, marginBottom: 8 }}>Cache Simulator</h1>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14 }}>Visualize cache miss/hit flows, TTL expiration, and real-world cache patterns hands-on.</p>
            </div>
            <CacheFlowSim />
        </div>
    );
}
