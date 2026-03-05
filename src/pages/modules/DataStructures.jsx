import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import useRedisStore from '../../state/redisStore';
import ModulePage from '../../components/ModulePage';

const DATA_TYPES = [
    {
        type: 'string', label: 'String', emoji: '📝', color: '#ffd166',
        desc: 'The most basic type. Binary-safe sequences of bytes. Max 512MB.',
        commands: ['SET key value', 'GET key', 'INCR key', 'APPEND key value'],
        demo: { keys: [{ k: 'name', v: '"Alice"' }, { k: 'counter', v: '42' }, { k: 'key', v: '"Hello World"' }] },
    },
    {
        type: 'list', label: 'List', emoji: '📋', color: '#4a9eff',
        desc: 'Linked list of strings. Duplicates allowed. LPUSH/RPUSH add elements.',
        commands: ['LPUSH list val', 'RPUSH list val', 'LPOP list', 'LRANGE list 0 -1'],
        demo: { items: ['job3', 'job2', 'job1'] },
    },
    {
        type: 'set', label: 'Set', emoji: '🔵', color: '#22d46a',
        desc: 'Unordered collection of unique strings. Union, Intersection, Difference operations.',
        commands: ['SADD set member', 'SISMEMBER set m', 'SMEMBERS set', 'SUNION s1 s2'],
        demo: { members: ['redis', 'cache', 'nosql', 'memory'] },
    },
    {
        type: 'zset', label: 'Sorted Set', emoji: '🏆', color: '#ff9f43',
        desc: 'Like a Set but each member has a score. Members are ordered by score.',
        commands: ['ZADD key score member', 'ZRANGE key 0 -1', 'ZRANK key member', 'ZSCORE key m'],
        demo: { members: [{ m: 'alice', s: 9800 }, { m: 'bob', s: 7600 }, { m: 'charlie', s: 5200 }] },
    },
    {
        type: 'hash', label: 'Hash', emoji: '🗂️', color: '#9b59f5',
        desc: 'Map of field-value pairs. Perfect for representing objects.',
        commands: ['HSET key field value', 'HGET key field', 'HGETALL key', 'HDEL key field'],
        demo: { fields: { name: 'Alice', age: '28', email: 'alice@example.com', role: 'engineer' } },
    },
    {
        type: 'bitmap', label: 'Bitmap', emoji: '🔲', color: '#00d2ff',
        desc: 'Bit array operations on strings. Efficient for storing flags per user.',
        commands: ['SETBIT key offset val', 'GETBIT key offset', 'BITCOUNT key'],
        demo: { bits: [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1] },
    },
    {
        type: 'hll', label: 'HyperLogLog', emoji: '🔮', color: '#ff4757',
        desc: 'Probabilistic data structure for counting unique elements with ~1% error.',
        commands: ['PFADD key element...', 'PFCOUNT key', 'PFMERGE dest src...'],
        demo: { elements: ['user:1', 'user:2', 'user:3', '...'], count: 1000042 },
    },
    {
        type: 'stream', label: 'Stream', emoji: '🌊', color: '#e34234',
        desc: 'Append-only log of messages. Supports consumer groups, similar to Kafka.',
        commands: ['XADD stream * field val', 'XREAD COUNT 10 STREAMS s 0', 'XGROUP CREATE s g $'],
        demo: { entries: [{ id: '1699123456789-0', data: 'event=click user=1' }, { id: '1699123456800-0', data: 'event=view user=2' }] },
    },
    {
        type: 'geo', label: 'Geospatial', emoji: '🌍', color: '#22d46a',
        desc: 'Store lat/lon, query nearby locations. Backed by sorted sets.',
        commands: ['GEOADD key lon lat member', 'GEODIST key m1 m2 km', 'GEORADIUS key lon lat r km'],
        demo: { points: [{ name: 'New York', lat: 40.71, lon: -74.00 }, { name: 'London', lat: 51.50, lon: -0.12 }] },
    },
];

function StringViz({ demo }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {demo.keys.map(({ k, v }) => (
                <motion.div key={k} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'rgba(255,209,102,0.08)', border: '1px solid rgba(255,209,102,0.2)', borderRadius: 8 }}>
                    <div style={{ width: 80, fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#ffd166', fontWeight: 600 }}>{k}</div>
                    <div style={{ color: 'var(--text-muted)' }}>→</div>
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#22d46a' }}>{v}</div>
                </motion.div>
            ))}
        </div>
    );
}

function ListViz({ demo }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ color: '#4a9eff', fontSize: 12, marginRight: 4 }}>HEAD →</span>
            {demo.items.map((item, i) => (
                <motion.div key={i} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.1 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <div style={{ padding: '8px 14px', background: 'rgba(74,158,255,0.1)', border: '1px solid rgba(74,158,255,0.3)', borderRadius: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#4a9eff' }}>{item}</div>
                    {i < demo.items.length - 1 && <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>→</span>}
                </motion.div>
            ))}
            <span style={{ color: '#4a9eff', fontSize: 12, marginLeft: 4 }}>← TAIL</span>
        </div>
    );
}

function SetViz({ demo }) {
    return (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {demo.members.map((m, i) => (
                <motion.div key={m} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.08 }}
                    style={{ padding: '8px 14px', background: 'rgba(34,212,106,0.1)', border: '1px solid rgba(34,212,106,0.3)', borderRadius: 8, fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#22d46a' }}>{m}</motion.div>
            ))}
        </div>
    );
}

function ZSetViz({ demo }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {demo.members.map(({ m, s }, i) => (
                <motion.div key={m} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}
                    style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 14px', background: 'rgba(255,159,67,0.08)', border: '1px solid rgba(255,159,67,0.2)', borderRadius: 8 }}>
                    <span style={{ width: 24, height: 24, borderRadius: '50%', background: '#ff9f43', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700 }}>{i + 1}</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#ff9f43', flex: 1 }}>{m}</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#ffd166', fontWeight: 700 }}>{s.toLocaleString()}</span>
                </motion.div>
            ))}
        </div>
    );
}

function HashViz({ demo }) {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {Object.entries(demo.fields).map(([k, v], i) => (
                <motion.div key={k} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: i * 0.1 }}
                    style={{ display: 'flex', gap: 8, padding: '8px 12px', background: 'rgba(155,89,245,0.08)', border: '1px solid rgba(155,89,245,0.2)', borderRadius: 8 }}>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#9b59f5', fontWeight: 600 }}>{k}:</span>
                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#ffd166' }}>{v}</span>
                </motion.div>
            ))}
        </div>
    );
}

function BitmapViz({ demo }) {
    return (
        <div>
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', marginBottom: 8 }}>
                {demo.bits.map((b, i) => (
                    <div key={i} style={{ width: 32, height: 32, background: b ? 'rgba(0,210,255,0.3)' : 'var(--bg-card)', border: `1px solid ${b ? '#00d2ff' : 'var(--border)'}`, borderRadius: 4, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: b ? '#00d2ff' : 'var(--text-muted)' }}>
                        {b}
                    </div>
                ))}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>BITCOUNT: {demo.bits.filter(b => b === 1).length} set bits</div>
        </div>
    );
}

function StreamViz({ demo }) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {demo.entries.map((e, i) => (
                <motion.div key={e.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    style={{ padding: '10px 14px', background: 'rgba(227,66,52,0.08)', border: '1px solid rgba(227,66,52,0.25)', borderRadius: 8 }}>
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: '#e34234', marginBottom: 4 }}>{e.id}</div>
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#22d46a' }}>{e.data}</div>
                </motion.div>
            ))}
        </div>
    );
}

function GeoViz({ demo }) {
    return (
        <div style={{ display: 'flex', gap: 12 }}>
            {demo.points.map((p, i) => (
                <motion.div key={p.name} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                    style={{ flex: 1, padding: '12px 16px', background: 'rgba(34,212,106,0.08)', border: '1px solid rgba(34,212,106,0.25)', borderRadius: 10, textAlign: 'center' }}>
                    <div style={{ fontSize: 24, marginBottom: 6 }}>📍</div>
                    <div style={{ fontWeight: 600, fontSize: 13, color: '#22d46a' }}>{p.name}</div>
                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{p.lat}°N, {p.lon}°E</div>
                </motion.div>
            ))}
        </div>
    );
}

function HLLViz({ demo }) {
    return (
        <div style={{ textAlign: 'center', padding: 20 }}>
            <div style={{ fontSize: 48, marginBottom: 12 }}>🔮</div>
            <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 28, color: '#ff4757', fontWeight: 800 }}>{demo.count.toLocaleString()}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13, marginTop: 4 }}>estimated unique elements (±1%)</div>
            <div style={{ marginTop: 12, display: 'flex', gap: 6, justifyContent: 'center' }}>
                {demo.elements.map((e, i) => (
                    <span key={i} style={{ padding: '4px 10px', background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.25)', borderRadius: 6, fontSize: 11, color: '#ff4757', fontFamily: 'JetBrains Mono, monospace' }}>{e}</span>
                ))}
            </div>
        </div>
    );
}

const VIZ_MAP = { string: StringViz, list: ListViz, set: SetViz, zset: ZSetViz, hash: HashViz, bitmap: BitmapViz, hll: HLLViz, stream: StreamViz, geo: GeoViz };

export default function DataStructures() {
    const [active, setActive] = useState('string');
    const current = DATA_TYPES.find(d => d.type === active);
    const Viz = VIZ_MAP[active];

    return (
        <ModulePage id={2} title="Redis Data Structures" level="Beginner" description="Redis supports 9 rich data structures. Each is optimized for specific use cases.">
            {/* Type selector tabs */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 24 }}>
                {DATA_TYPES.map(({ type, label, emoji, color }) => (
                    <button key={type} onClick={() => setActive(type)} style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: `1px solid ${active === type ? color : 'var(--border)'}`,
                        background: active === type ? `${color}18` : 'var(--bg-card)', color: active === type ? color : 'var(--text-secondary)',
                        cursor: 'pointer', fontWeight: active === type ? 700 : 400, fontSize: 13, transition: 'all 0.15s',
                    }}>
                        <span>{emoji}</span> {label}
                    </button>
                ))}
            </div>

            {/* Detail panel */}
            <AnimatePresence mode="wait">
                <motion.div key={active} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                        {/* Left: info */}
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                                <div style={{ fontSize: 36 }}>{current.emoji}</div>
                                <div>
                                    <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 22, color: current.color }}>{current.label}</div>
                                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{current.desc}</div>
                                </div>
                            </div>

                            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12 }}>Key Commands</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                    {current.commands.map(cmd => (
                                        <div key={cmd} style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, padding: '8px 12px', background: '#05050F', borderRadius: 6, color: '#ffd166' }}>{cmd}</div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right: visualization */}
                        <div style={{ background: 'var(--bg-card)', border: `1px solid ${current.color}30`, borderRadius: 12, padding: 20 }}>
                            <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 14 }}>
                                Visual Representation
                            </div>
                            <Viz demo={current.demo} />
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        </ModulePage>
    );
}
