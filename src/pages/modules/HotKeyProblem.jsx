import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

export default function HotKeyProblem() {
    const execCommand = useRedisStore(s => s.execCommand);
    const [running, setRunning] = useState(false);
    const [hotKeyHits, setHotKeyHits] = useState(0);
    const [normalHits, setNormalHits] = useState(0);
    const [mitigation, setMitigation] = useState('none');
    const [serverLoad, setServerLoad] = useState(0);
    const [latency, setLatency] = useState(0);
    const runRef = useRef(false);

    const run = async () => {
        setRunning(true); runRef.current = true;
        setHotKeyHits(0); setNormalHits(0); setServerLoad(0); setLatency(0);

        for (let i = 0; i < 100 && runRef.current; i++) {
            const isHot = Math.random() < 0.8;
            await new Promise(r => setTimeout(r, 50));

            if (isHot) {
                if (mitigation === 'none') {
                    execCommand('GET hot:viral:product');
                    setHotKeyHits(h => h + 1);
                    setServerLoad(l => Math.min(100, l + 1.2));
                    setLatency(l => Math.min(500, l + 3));
                } else if (mitigation === 'local-cache') {
                    setHotKeyHits(h => h + 1);
                    setServerLoad(l => Math.max(0, l - 0.5));
                    setLatency(l => Math.max(0.1, l - 2));
                } else if (mitigation === 'sharding') {
                    const shard = Math.floor(Math.random() * 3);
                    execCommand(`GET hot:viral:product:shard${shard}`);
                    setHotKeyHits(h => h + 1);
                    setServerLoad(l => Math.max(0, l + 0.2));
                    setLatency(l => Math.max(1, l - 1));
                }
            } else {
                execCommand(`GET product:${Math.floor(Math.random() * 50)}`);
                setNormalHits(h => h + 1);
            }
        }
        runRef.current = false;
        setRunning(false);
    };

    const stop = () => { runRef.current = false; setRunning(false); };

    const loadColor = serverLoad > 75 ? '#ff4757' : serverLoad > 50 ? '#ffd166' : '#22d46a';

    return (
        <ModulePage id={15} title="Hot Key Problem" level="Advanced" description="When one Redis key receives disproportionate traffic (e.g. viral product, trending hashtag), it creates a bottleneck. Learn how to detect and mitigate it.">
            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Mitigation Strategy</div>
                        {[
                            { id: 'none', label: '❌ None', color: '#ff4757', desc: 'All traffic hits single key' },
                            { id: 'local-cache', label: '📦 Local Cache', color: '#22d46a', desc: 'App caches in-process memory' },
                            { id: 'sharding', label: '🔀 Key Sharding', color: '#4a9eff', desc: 'hot:key:shard0, shard1, shard2...' },
                        ].map(({ id, label, color, desc }) => (
                            <div key={id} onClick={() => setMitigation(id)} style={{ padding: '10px 12px', marginBottom: 8, borderRadius: 8, border: `1px solid ${mitigation === id ? color : 'var(--border)'}`, background: mitigation === id ? `${color}10` : 'var(--bg-secondary)', cursor: 'pointer', transition: 'all 0.15s' }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: mitigation === id ? color : 'var(--text-primary)', marginBottom: 2 }}>{label}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{desc}</div>
                            </div>
                        ))}

                        <button onClick={running ? stop : run} style={{ width: '100%', padding: '11px', background: running ? 'rgba(255,71,87,0.15)' : 'linear-gradient(135deg,#e34234,#ff6b35)', border: running ? '1px solid #ff4757' : 'none', borderRadius: 8, color: running ? '#ff4757' : 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14, marginTop: 4 }}>
                            {running ? '⏹ Stop' : '▶ Simulate Traffic'}
                        </button>
                    </div>

                    {/* Metrics */}
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>Live Metrics</div>
                        {[
                            { label: '🔥 Hot Key Hits', value: hotKeyHits, color: '#ff4757' },
                            { label: '🟢 Normal Hits', value: normalHits, color: '#22d46a' },
                        ].map(({ label, value, color }) => (
                            <div key={label} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                                <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</span>
                                <motion.span key={value} initial={{ scale: 1.3 }} animate={{ scale: 1 }} style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 16, fontWeight: 800, color }}>{value}</motion.span>
                            </div>
                        ))}
                        <div style={{ marginBottom: 8 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                                <span style={{ color: 'var(--text-muted)' }}>Server Load</span>
                                <span style={{ color: loadColor, fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>{serverLoad.toFixed(0)}%</span>
                            </div>
                            <div style={{ height: 8, background: 'var(--border)', borderRadius: 20, overflow: 'hidden' }}>
                                <motion.div animate={{ width: `${serverLoad}%` }} style={{ height: '100%', background: loadColor, borderRadius: 20, transition: 'width 0.3s, background 0.3s' }} />
                            </div>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                            <span style={{ color: 'var(--text-muted)' }}>Latency</span>
                            <span style={{ color: latency > 100 ? '#ff4757' : '#22d46a', fontWeight: 700, fontFamily: 'JetBrains Mono, monospace' }}>{latency.toFixed(0)}ms</span>
                        </div>
                    </div>
                </div>

                {/* Visualization */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Traffic Visualization</div>
                        <div style={{ display: 'flex', gap: 16, alignItems: 'center', justifyContent: 'center', padding: '20px 0' }}>
                            {/* Traffic sources */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {Array.from({ length: 5 }).map((_, i) => (
                                    <motion.div key={i} animate={running ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.5, delay: i * 0.1, repeat: Infinity }}
                                        style={{ width: 40, height: 30, background: 'rgba(74,158,255,0.1)', border: '1px solid rgba(74,158,255,0.3)', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>
                                        👤
                                    </motion.div>
                                ))}
                            </div>

                            <div style={{ fontSize: 30, color: '#4a9eff' }}>→</div>

                            {/* Redis node(s) */}
                            {mitigation === 'sharding' ? (
                                <div style={{ display: 'flex', gap: 8 }}>
                                    {[0, 1, 2].map(shard => (
                                        <motion.div key={shard} animate={running ? { scale: [1, 1.05, 1] } : {}} transition={{ duration: 0.8, delay: shard * 0.2, repeat: Infinity }}
                                            style={{ width: 60, height: 60, borderRadius: 12, background: 'rgba(74,158,255,0.1)', border: '2px solid #4a9eff', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>
                                            🗄️
                                            <span style={{ fontSize: 9, color: '#4a9eff', fontWeight: 700 }}>S{shard}</span>
                                        </motion.div>
                                    ))}
                                </div>
                            ) : mitigation === 'local-cache' ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, alignItems: 'center' }}>
                                    <div style={{ padding: '8px 14px', background: 'rgba(34,212,106,0.1)', border: '2px solid #22d46a', borderRadius: 10, fontSize: 12, color: '#22d46a', fontWeight: 700 }}>📦 Local Cache</div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>→ rarely hits Redis</div>
                                    <motion.div animate={running ? { scale: [1, 1.02, 1] } : {}} transition={{ duration: 2, repeat: Infinity }}
                                        style={{ width: 60, height: 60, borderRadius: 12, background: 'rgba(34,212,106,0.05)', border: '2px solid rgba(34,212,106,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26 }}>🗄️</motion.div>
                                </div>
                            ) : (
                                <motion.div animate={running ? { scale: [1, 1.05, 1], boxShadow: ['0 0 10px rgba(255,71,87,0.3)', '0 0 30px rgba(255,71,87,0.6)', '0 0 10px rgba(255,71,87,0.3)'] } : {}} transition={{ duration: 0.5, repeat: Infinity }}
                                    style={{ width: 80, height: 80, borderRadius: 16, background: 'rgba(255,71,87,0.1)', border: '2px solid #ff4757', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>
                                    🗄️
                                </motion.div>
                            )}
                        </div>
                        {mitigation === 'none' && running && (
                            <div style={{ textAlign: 'center', padding: '8px', background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 8, fontSize: 13, color: '#ff4757', fontWeight: 600, marginTop: 8 }}>
                                ⚠️ Server overload! All traffic hitting one key
                            </div>
                        )}
                    </div>

                    {/* Info cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                        {[
                            { title: 'Detect Hot Keys', color: '#ffd166', desc: 'Use redis-cli --hotkeys or monitor command frequency with OBJECT FREQ.' },
                            { title: 'Randomized Keys', color: '#9b59f5', desc: 'hot:key:$(rand 0 9) — pick random shard per request to spread load.' },
                        ].map(({ title, color, desc }) => (
                            <div key={title} style={{ padding: '14px', background: 'var(--bg-card)', border: `1px solid ${color}25`, borderRadius: 10 }}>
                                <div style={{ fontWeight: 700, fontSize: 13, color, marginBottom: 6 }}>{title}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
