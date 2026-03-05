import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useRedisStore from '../../state/redisStore';
import ModulePage from '../../components/ModulePage';

export default function KeyspaceVisualizer() {
    const keys = useRedisStore(s => s.keys);
    const execCommand = useRedisStore(s => s.execCommand);
    const [filter, setFilter] = useState('');
    const [typeFilter, setTypeFilter] = useState('all');
    const [newKey, setNewKey] = useState({ key: '', value: '', ttl: '' });

    const typeColors = { string: '#ffd166', list: '#4a9eff', set: '#22d46a', zset: '#ff9f43', hash: '#9b59f5', hyperloglog: '#00d2ff', stream: '#e34234' };

    const filtered = keys.filter(k => {
        const matchName = k.key.toLowerCase().includes(filter.toLowerCase());
        const matchType = typeFilter === 'all' || k.type === typeFilter;
        return matchName && matchType;
    });

    const addKey = () => {
        if (!newKey.key || !newKey.value) return;
        execCommand(`SET ${newKey.key} "${newKey.value}"`);
        if (newKey.ttl) execCommand(`EXPIRE ${newKey.key} ${newKey.ttl}`);
        setNewKey({ key: '', value: '', ttl: '' });
    };

    const deleteKey = (key) => execCommand(`DEL ${key}`);

    return (
        <ModulePage id={4} title="Keyspace Visualizer" level="Beginner" description="Browse all keys in your Redis keyspace. See their types, TTL, and memory usage.">
            {/* Add key form */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20, marginBottom: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: 'var(--text-secondary)' }}>Add New Key</div>
                <div style={{ display: 'flex', gap: 10 }}>
                    {[
                        { placeholder: 'Key name', key: 'key' },
                        { placeholder: 'Value', key: 'value' },
                        { placeholder: 'TTL (secs, optional)', key: 'ttl' },
                    ].map(({ placeholder, key }) => (
                        <input key={key} value={newKey[key]} onChange={e => setNewKey(n => ({ ...n, [key]: e.target.value }))} placeholder={placeholder}
                            style={{ flex: 1, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '9px 14px', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, outline: 'none' }} />
                    ))}
                    <button onClick={addKey} style={{ padding: '9px 20px', background: 'linear-gradient(135deg,#e34234,#ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>+ Add</button>
                </div>
            </div>

            {/* Filters */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
                <input value={filter} onChange={e => setFilter(e.target.value)} placeholder="🔍 Search keys..." style={{ flex: 1, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 14px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }} />
                <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 14px', color: 'var(--text-primary)', fontSize: 13, cursor: 'pointer', outline: 'none' }}>
                    <option value="all">All Types</option>
                    {['string', 'list', 'set', 'zset', 'hash', 'stream'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
            </div>

            {/* Type summary pills */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
                {Object.entries(keys.reduce((acc, k) => { acc[k.type] = (acc[k.type] || 0) + 1; return acc; }, {})).map(([type, count]) => (
                    <div key={type} style={{ padding: '4px 12px', borderRadius: 20, background: `${typeColors[type]}18`, border: `1px solid ${typeColors[type]}40`, fontSize: 12, color: typeColors[type], fontWeight: 600 }}>
                        {type}: {count}
                    </div>
                ))}
            </div>

            {/* Keys grid */}
            {filtered.length === 0 ? (
                <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)', fontSize: 14 }}>
                    <div style={{ fontSize: 40, marginBottom: 12 }}>🔭</div>
                    No keys found. Add some keys above or run commands in the Command Lab.
                </div>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                    <AnimatePresence>
                        {filtered.map(({ key, type, ttl, memoryBytes, accessCount }) => (
                            <motion.div key={key} initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
                                style={{ background: 'var(--bg-card)', border: `1px solid ${typeColors[type]}40`, borderRadius: 12, padding: 16, position: 'relative' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 }}>
                                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, color: 'var(--text-primary)', fontWeight: 600, maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis' }}>{key}</div>
                                    <button onClick={() => deleteKey(key)} style={{ background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 6, padding: '3px 8px', color: '#ff4757', cursor: 'pointer', fontSize: 12 }}>DEL</button>
                                </div>
                                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                    <InfoChip label="Type" value={type} color={typeColors[type]} />
                                    <InfoChip label="TTL" value={ttl > 0 ? `${ttl}s` : ttl === -1 ? '∞' : '—'} color={ttl > 0 ? '#22d46a' : 'var(--text-muted)'} />
                                    <InfoChip label="Size" value={`${memoryBytes}B`} color="#4a9eff" />
                                    <InfoChip label="Access" value={accessCount} color="#9b59f5" />
                                </div>
                                {ttl > 0 && (
                                    <div style={{ marginTop: 10 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: 'var(--text-muted)', marginBottom: 3 }}>
                                            <span>Expires in</span><span>{ttl}s</span>
                                        </div>
                                        <div style={{ height: 3, background: 'var(--border)', borderRadius: 9999, overflow: 'hidden' }}>
                                            <motion.div animate={{ width: `${Math.min(100, (ttl / 300) * 100)}%` }} style={{ height: '100%', background: ttl < 30 ? '#ff4757' : '#22d46a', borderRadius: 9999, transition: 'width 1s linear, background 0.3s' }} />
                                        </div>
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </ModulePage>
    );
}

function InfoChip({ label, value, color }) {
    return (
        <div style={{ display: 'flex', gap: 4, padding: '3px 8px', background: 'var(--bg-secondary)', borderRadius: 6 }}>
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}:</span>
            <span style={{ fontSize: 11, color, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>{value}</span>
        </div>
    );
}
