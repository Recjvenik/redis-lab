import { useState } from 'react';
import { motion } from 'framer-motion';
import useRedisStore from '../../state/redisStore';
import ModulePage from '../../components/ModulePage';

const latencyData = [
    { label: 'Redis (Memory)', ns: 100, color: '#e34234', width: 3 },
    { label: 'SSD (NVMe)', ns: 80000, color: '#ffd166', width: 40 },
    { label: 'HDD (Disk)', ns: 5000000, color: '#ff4757', width: 100 },
    { label: 'Network RTT', ns: 500000, color: '#9b59f5', width: 80 },
];

const features = [
    { icon: '⚡', title: 'Sub-millisecond', desc: 'Reads and writes in microseconds' },
    { icon: '🧠', title: 'In-Memory', desc: 'All data lives in RAM for maximum speed' },
    { icon: '🔑', title: 'Key-Value', desc: 'Simple, flexible data model' },
    { icon: '🏗️', title: 'Data Structures', desc: 'Rich types beyond simple strings' },
    { icon: '💾', title: 'Persistence', desc: 'Optional disk persistence (RDB/AOF)' },
    { icon: '🌐', title: 'Clustering', desc: 'Horizontal scaling with hash slots' },
];

export default function WhatIsRedis() {
    const [memVisible, setMemVisible] = useState(false);
    const completeModule = useRedisStore(s => s.completeModule);

    return (
        <ModulePage
            id={1}
            title="What is Redis?"
            level="Beginner"
            description="Redis is an in-memory data structure store used as a database, cache, and message broker. It's blazingly fast because it stores data in RAM instead of disk."
        >
            {/* Concept cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12, marginBottom: 32 }}>
                {features.map((f, i) => (
                    <motion.div key={f.title} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                        style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: '16px 18px' }}>
                        <div style={{ fontSize: 28, marginBottom: 8 }}>{f.icon}</div>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4, fontFamily: 'Outfit, sans-serif' }}>{f.title}</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{f.desc}</div>
                    </motion.div>
                ))}
            </div>

            {/* Memory vs Disk viz */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, marginBottom: 24 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 18 }}>Why is Redis Fast? — Latency Comparison</h3>
                    <button
                        onClick={() => setMemVisible(v => !v)}
                        style={{ padding: '8px 18px', background: memVisible ? 'rgba(227,66,52,0.2)' : 'linear-gradient(135deg, #e34234, #ff6b35)', border: 'none', borderRadius: 8, color: memVisible ? '#e34234' : 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                        {memVisible ? 'Reset' : '▶ Animate'}
                    </button>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                    {latencyData.map(({ label, ns, color, width }, i) => (
                        <div key={label}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13 }}>
                                <span style={{ color: 'var(--text-primary)', fontWeight: 500 }}>{label}</span>
                                <span style={{ fontFamily: 'JetBrains Mono, monospace', color, fontSize: 12 }}>
                                    {ns < 1000 ? `${ns}ns` : ns < 1000000 ? `${(ns / 1000).toFixed(0)}μs` : `${(ns / 1000000).toFixed(1)}ms`}
                                </span>
                            </div>
                            <div style={{ height: 10, background: 'var(--border)', borderRadius: 9999, overflow: 'hidden' }}>
                                <motion.div
                                    initial={{ width: 0 }}
                                    animate={{ width: memVisible ? `${width}%` : 0 }}
                                    transition={{ duration: 0.8, delay: i * 0.2, ease: 'easeOut' }}
                                    style={{ height: '100%', background: color, borderRadius: 9999 }}
                                />
                            </div>
                        </div>
                    ))}
                </div>
                <p style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>
                    Redis reads from RAM (~100ns) vs HDD (~5ms) — that's a 50,000× speed difference!
                </p>
            </div>

            {/* Memory visualization */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28 }}>
                <h3 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 18, marginBottom: 18 }}>How Redis Stores Data</h3>
                <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
                    <div style={{ flex: 1, minWidth: 220 }}>
                        <div style={{ padding: '20px', background: 'rgba(227,66,52,0.08)', border: '2px solid rgba(227,66,52,0.3)', borderRadius: 12, textAlign: 'center' }}>
                            <div style={{ fontSize: 40, marginBottom: 10 }}>🧠 RAM</div>
                            <div style={{ fontSize: 14, fontWeight: 700, color: '#e34234', marginBottom: 8 }}>Redis Storage</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {[{ k: 'user:1', v: '"Alice"', bg: '#e3423422' }, { k: 'counter', v: '42', bg: '#ff9f4322' }, { k: 'tasks', v: '[task1, task2]', bg: '#22d46a22' }].map(({ k, v, bg }) => (
                                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', background: bg, padding: '6px 10px', borderRadius: 6, fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}>
                                        <span style={{ color: '#ffd166' }}>{k}</span>
                                        <span style={{ color: '#22d46a' }}>{v}</span>
                                    </div>
                                ))}
                            </div>
                            <div style={{ marginTop: 10, fontSize: 11, color: 'var(--text-muted)' }}>Access time: ~100ns</div>
                        </div>
                    </div>
                    <div style={{ flex: 1, minWidth: 220 }}>
                        <div style={{ padding: '20px', background: 'rgba(255,71,87,0.05)', border: '2px solid rgba(255,71,87,0.2)', borderRadius: 12, textAlign: 'center' }}>
                            <div style={{ fontSize: 40, marginBottom: 10 }}>💿 Disk</div>
                            <div style={{ fontSize: 14, fontWeight: 700, color: '#ff4757', marginBottom: 8 }}>Traditional DB</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {['Reading block 0x1A2F...', 'Seek to offset 4096...', 'Deserialize rows...', 'Return data'].map(msg => (
                                    <div key={msg} style={{ background: 'rgba(255,71,87,0.08)', padding: '6px 10px', borderRadius: 6, fontSize: 11, color: 'var(--text-muted)', textAlign: 'left' }}>{msg}</div>
                                ))}
                            </div>
                            <div style={{ marginTop: 10, fontSize: 11, color: 'var(--text-muted)' }}>Access time: ~5ms</div>
                        </div>
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
