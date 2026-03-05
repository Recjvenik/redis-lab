import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import useRedisStore from '../../state/redisStore';
import ModulePage from '../../components/ModulePage';

const POLICIES = [
    { id: 'noeviction', label: 'noeviction', color: '#ff4757', desc: 'Return error when memory limit reached. Never evict data.' },
    { id: 'allkeys-lru', label: 'allkeys-lru', color: '#4a9eff', desc: 'Evict least recently used keys from all keys.' },
    { id: 'allkeys-lfu', label: 'allkeys-lfu', color: '#22d46a', desc: 'Evict least frequently used keys from all keys.' },
    { id: 'volatile-lru', label: 'volatile-lru', color: '#ff9f43', desc: 'Evict LRU among keys with TTL set.' },
    { id: 'volatile-ttl', label: 'volatile-ttl', color: '#9b59f5', desc: 'Evict keys with shortest remaining TTL first.' },
    { id: 'volatile-random', label: 'volatile-random', color: '#00d2ff', desc: 'Randomly evict keys that have TTL set.' },
    { id: 'allkeys-random', label: 'allkeys-random', color: '#ffd166', desc: 'Randomly evict any key.' },
];

const formatBytes = (b) => {
    if (!b) return '0 B';
    if (b < 1024) return `${b} B`;
    if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
    return `${(b / 1024 / 1024).toFixed(2)} MB`;
};

export default function MemoryManagement() {
    const usedMemory = useRedisStore(s => s.usedMemory);
    const maxMemory = useRedisStore(s => s.maxMemory);
    const evictionPolicy = useRedisStore(s => s.evictionPolicy);
    const stats = useRedisStore(s => s.stats);
    const keys = useRedisStore(s => s.keys);
    const setMaxMemory = useRedisStore(s => s.setMaxMemory);
    const setEvictionPolicy = useRedisStore(s => s.setEvictionPolicy);
    const execCommand = useRedisStore(s => s.execCommand);

    const pct = Math.min(100, (usedMemory / maxMemory) * 100);
    const [fillCount, setFillCount] = useState(0);
    const [filling, setFilling] = useState(false);

    const simulatePressure = async () => {
        setFilling(true);
        for (let i = 0; i < 200; i++) {
            execCommand(`SET pressure:key:${Date.now()}_${i} "${'x'.repeat(50)}"`);
            await new Promise(r => setTimeout(r, 10));
            setFillCount(i + 1);
        }
        setFilling(false);
    };

    return (
        <ModulePage id={6} title="Memory Management" level="Intermediate" description="Redis holds all data in memory. When memory fills up, eviction policies decide what to remove.">
            {/* Memory gauge */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 14 }}>
                    <div>
                        <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 18 }}>Memory Usage</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{keys.length} keys stored</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                        <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 22, fontWeight: 800, color: pct > 80 ? '#ff4757' : pct > 60 ? '#ffd166' : '#22d46a' }}>{formatBytes(usedMemory)}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>of {formatBytes(maxMemory)}</div>
                    </div>
                </div>
                <div style={{ height: 20, background: 'var(--border)', borderRadius: 9999, overflow: 'hidden', marginBottom: 8 }}>
                    <motion.div animate={{ width: `${pct}%` }} transition={{ duration: 0.5 }}
                        style={{ height: '100%', borderRadius: 9999, background: pct > 80 ? 'linear-gradient(90deg,#ff4757,#ff6b35)' : pct > 60 ? 'linear-gradient(90deg,#ffd166,#ff9f43)' : 'linear-gradient(90deg,#22d46a,#00d2ff)' }} />
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-muted)' }}>
                    <span>{pct.toFixed(1)}% used</span>
                    <span>Evictions: {stats.evictions || 0}</span>
                </div>

                {/* Max memory slider */}
                <div style={{ marginTop: 16 }}>
                    <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 6 }}>Max Memory: {formatBytes(maxMemory)}</div>
                    <input type="range" min={50000} max={50 * 1024 * 1024} value={maxMemory} onChange={e => setMaxMemory(Number(e.target.value))}
                        style={{ width: '100%', accentColor: '#e34234' }} />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>
                        <span>50KB</span><span>50MB</span>
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {/* Eviction policy selector */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Eviction Policy</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {POLICIES.map(({ id, label, color, desc }) => (
                            <div key={id} onClick={() => setEvictionPolicy(id)} style={{
                                padding: '12px 14px', borderRadius: 10, border: `1px solid ${evictionPolicy === id ? color : 'var(--border)'}`,
                                background: evictionPolicy === id ? `${color}10` : 'var(--bg-secondary)',
                                cursor: 'pointer', transition: 'all 0.15s',
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: evictionPolicy === id ? color : 'var(--text-primary)', fontWeight: 600 }}>{label}</span>
                                    {evictionPolicy === id && <span style={{ fontSize: 11, background: `${color}20`, color, padding: '1px 8px', borderRadius: 10, fontWeight: 600 }}>Active</span>}
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{desc}</div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Pressure simulation */}
                <div>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, marginBottom: 16 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Simulate Memory Pressure</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 14, lineHeight: 1.6 }}>
                            Add 200 keys to fill memory and trigger eviction. Watch the counter change based on your active policy.
                        </div>
                        <button onClick={simulatePressure} disabled={filling} style={{
                            width: '100%', padding: '12px', background: filling ? 'var(--border)' : 'linear-gradient(135deg,#e34234,#ff6b35)',
                            border: 'none', borderRadius: 8, color: 'white', cursor: filling ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 14,
                        }}>
                            {filling ? `Filling... ${fillCount}/200` : '🔥 Fill Memory'}
                        </button>
                    </div>

                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>How Eviction Works</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                            {[
                                { step: '1', text: 'Client write command received', color: '#4a9eff' },
                                { step: '2', text: 'Memory limit check: used > maxmemory?', color: '#ff9f43' },
                                { step: '3', text: 'Run eviction policy algorithm', color: '#9b59f5' },
                                { step: '4', text: 'Delete candidate key(s)', color: '#ff4757' },
                                { step: '5', text: 'Write new key, update memory', color: '#22d46a' },
                            ].map(({ step, text, color }) => (
                                <div key={step} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                                    <div style={{ width: 24, height: 24, borderRadius: '50%', background: `${color}20`, border: `1px solid ${color}50`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color, flexShrink: 0 }}>{step}</div>
                                    <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{text}</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
