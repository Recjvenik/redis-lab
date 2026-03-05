import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useRedisStore from '../../state/redisStore';
import ModulePage from '../../components/ModulePage';

export default function TTLExpiration() {
    const execCommand = useRedisStore(s => s.execCommand);
    const keys = useRedisStore(s => s.keys);
    const [newKey, setNewKey] = useState({ key: 'mykey', ttl: '10' });
    const [log, setLog] = useState([]);

    const keysWithTTL = keys.filter(k => k.ttl > 0);

    const addTTLKey = () => {
        if (!newKey.key || !newKey.ttl) return;
        execCommand(`SET ${newKey.key} "test value"`);
        execCommand(`EXPIRE ${newKey.key} ${newKey.ttl}`);
        setLog(l => [`SET ${newKey.key} + EXPIRE ${newKey.key} ${newKey.ttl}`, ...l].slice(0, 20));
    };

    return (
        <ModulePage id={5} title="TTL & Expiration" level="Intermediate" description="Redis keys can have a time-to-live (TTL). Learn how expiration works — lazy deletion vs active sweeps.">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {/* Theory cards */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {[
                        { icon: '😴', title: 'Lazy Deletion', color: '#4a9eff', desc: 'Redis doesn\'t immediately delete expired keys. On every access, it checks TTL — if expired, it deletes and returns nil. Zero background CPU overhead.' },
                        { icon: '🔄', title: 'Active Expiration Sweep', color: '#22d46a', desc: '10 times/second, Redis samples 20 random keys with TTLs. If >25% are expired, it sweeps again. Prevents memory buildup from unaccessed keys.' },
                        { icon: '⏱️', title: 'EXPIRE vs EXPIREAT', color: '#ff9f43', desc: 'EXPIRE sets TTL in seconds. EXPIREAT sets an absolute Unix timestamp. PEXPIRE works in milliseconds.' },
                        { icon: '🔒', title: 'PERSIST', color: '#9b59f5', desc: 'PERSIST removes the TTL from a key, making it permanent again. GETEX can also SET TTL atomically.' },
                    ].map(({ icon, title, color, desc }) => (
                        <div key={title} style={{ padding: '16px 18px', background: 'var(--bg-card)', border: `1px solid ${color}30`, borderRadius: 12 }}>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                                <span style={{ fontSize: 20 }}>{icon}</span>
                                <span style={{ fontWeight: 700, fontSize: 15, color, fontFamily: 'Outfit, sans-serif' }}>{title}</span>
                            </div>
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{desc}</div>
                        </div>
                    ))}
                </div>

                {/* Interactive TTL simulator */}
                <div>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, marginBottom: 16 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Create Key with TTL</div>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
                            <input value={newKey.key} onChange={e => setNewKey(n => ({ ...n, key: e.target.value }))} placeholder="Key name" style={{ flex: 1, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, outline: 'none' }} />
                            <input value={newKey.ttl} onChange={e => setNewKey(n => ({ ...n, ttl: e.target.value }))} type="number" placeholder="TTL (s)" style={{ width: 90, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 12px', color: '#22d46a', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, outline: 'none' }} />
                        </div>
                        <button onClick={addTTLKey} style={{ width: '100%', padding: '10px', background: 'linear-gradient(135deg,#e34234,#ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>
                            SET + EXPIRE
                        </button>
                    </div>

                    {/* TTL countdown display */}
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>🕐 Live Expiration Countdown</div>
                        {keysWithTTL.length === 0 ? (
                            <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: '20px 0' }}>No keys with TTL. Create one above!</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 320, overflowY: 'auto' }}>
                                <AnimatePresence>
                                    {keysWithTTL.map(({ key, ttl }) => {
                                        const pct = Math.min(100, (ttl / 300) * 100);
                                        const color = ttl < 5 ? '#ff4757' : ttl < 30 ? '#ffd166' : '#22d46a';
                                        return (
                                            <motion.div key={key} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 10 }}
                                                style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 10, border: `1px solid ${color}30` }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                                                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: 'var(--text-primary)' }}>{key}</span>
                                                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, color, fontWeight: 700 }}>{ttl}s</span>
                                                </div>
                                                <div style={{ height: 4, background: 'var(--border)', borderRadius: 9999, overflow: 'hidden' }}>
                                                    <motion.div style={{ height: '100%', background: color, borderRadius: 9999, width: `${pct}%`, transition: 'width 1s linear, background 0.3s' }} />
                                                </div>
                                            </motion.div>
                                        );
                                    })}
                                </AnimatePresence>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Command reference */}
            <div style={{ marginTop: 24, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>TTL Commands</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8 }}>
                    {[
                        ['EXPIRE key seconds', 'Set TTL in seconds'],
                        ['PEXPIRE key ms', 'Set TTL in milliseconds'],
                        ['EXPIREAT key unix', 'Set absolute expiry timestamp'],
                        ['TTL key', 'Get remaining TTL in seconds'],
                        ['PTTL key', 'Get remaining TTL in ms'],
                        ['PERSIST key', 'Remove TTL (make permanent)'],
                    ].map(([cmd, desc]) => (
                        <div key={cmd} style={{ padding: '10px 14px', background: '#050510', borderRadius: 8, border: '1px solid var(--border)' }}>
                            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#ffd166', marginBottom: 4 }}>{cmd}</div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{desc}</div>
                        </div>
                    ))}
                </div>
            </div>
        </ModulePage>
    );
}
