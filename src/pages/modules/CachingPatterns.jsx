import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

const PATTERNS = {
    'cache-aside': {
        name: 'Cache Aside (Lazy Loading)',
        color: '#4a9eff',
        emoji: '🔍',
        desc: 'App checks cache first. On miss, loads from DB and populates cache. Most common pattern.',
        steps: [
            { label: 'Client → App', detail: 'Request for user:1' },
            { label: 'App → Redis', detail: 'GET user:1 → MISS' },
            { label: 'App → DB', detail: 'SELECT * WHERE id=1' },
            { label: 'DB → App', detail: '{ name: "Alice", ... }' },
            { label: 'App → Redis', detail: 'SET user:1 <data> EX 300' },
            { label: 'App → Client', detail: 'Response: Alice' },
        ],
        pros: ['Simple to implement', 'Cache only what is needed', 'Resilient to cache failures'],
        cons: ['Cache miss on first request', 'Stale data possible', 'Cache stampede risk'],
    },
    'write-through': {
        name: 'Write Through',
        color: '#22d46a',
        emoji: '✍️',
        desc: 'Write to cache AND database synchronously. Cache always has fresh data.',
        steps: [
            { label: 'Client → App', detail: 'Update user:1 name=Bob' },
            { label: 'App → Redis', detail: 'SET user:1 <new data>' },
            { label: 'App → DB', detail: 'UPDATE users SET name=Bob' },
            { label: 'DB → App', detail: 'OK' },
            { label: 'App → Client', detail: 'Success' },
        ],
        pros: ['Always consistent', 'No stale reads', 'Good for read-heavy workloads'],
        cons: ['Higher write latency', 'Writes unused data', 'Requires cache always available'],
    },
    'write-behind': {
        name: 'Write Behind (Write Back)',
        color: '#ff9f43',
        emoji: '📬',
        desc: 'Write to cache immediately but database asynchronously. High performance writes.',
        steps: [
            { label: 'Client → App', detail: 'Update counter++' },
            { label: 'App → Redis', detail: 'INCR counter (instant)' },
            { label: 'App → Client', detail: 'Success (async DB write queued)' },
            { label: 'Worker → DB', detail: 'Flush cache changes to DB (delayed)' },
        ],
        pros: ['Lowest write latency', 'Batch DB writes possible', 'High throughput'],
        cons: ['Data loss risk if cache crashes', 'Complex implementation', 'Eventual consistency'],
    },
    'read-through': {
        name: 'Read Through',
        color: '#9b59f5',
        emoji: '📖',
        desc: 'Cache handles DB lookups automatically. App only talks to cache layer.',
        steps: [
            { label: 'Client → App', detail: 'GET user:1' },
            { label: 'App → Cache', detail: 'Read user:1' },
            { label: 'Cache → DB', detail: 'Cache miss → auto fetch from DB' },
            { label: 'DB → Cache', detail: 'Store in cache + return' },
            { label: 'Cache → App', detail: 'Data returned transparently' },
            { label: 'App → Client', detail: 'Response' },
        ],
        pros: ['Transparent to app', 'Cache control centralized', 'Clean application code'],
        cons: ['More complex cache layer', 'Cache warm-up penalty', 'External dependency'],
    },
};

export default function CachingPatterns() {
    const [selected, setSelected] = useState('cache-aside');
    const [simStep, setSimStep] = useState(-1);
    const [running, setRunning] = useState(false);
    const execCommand = useRedisStore(s => s.execCommand);

    const pattern = PATTERNS[selected];

    const runSim = async () => {
        setRunning(true);
        setSimStep(-1);
        for (let i = 0; i < pattern.steps.length; i++) {
            await new Promise(r => setTimeout(r, 600));
            setSimStep(i);
        }
        if (selected === 'cache-aside') {
            execCommand('SET user:1 \'{"name":"Alice","email":"alice@example.com"}\'');
            execCommand('EXPIRE user:1 300');
        }
        setRunning(false);
    };

    return (
        <ModulePage id={7} title="Caching Patterns" level="Intermediate" description="Real-world strategies for integrating Redis as a cache layer between your application and database.">
            {/* Pattern tabs */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
                {Object.entries(PATTERNS).map(([id, p]) => (
                    <button key={id} onClick={() => { setSelected(id); setSimStep(-1); }} style={{
                        display: 'flex', alignItems: 'center', gap: 6, padding: '9px 16px', borderRadius: 10,
                        border: `1px solid ${selected === id ? p.color : 'var(--border)'}`,
                        background: selected === id ? `${p.color}15` : 'var(--bg-card)',
                        color: selected === id ? p.color : 'var(--text-secondary)',
                        cursor: 'pointer', fontWeight: selected === id ? 700 : 400, fontSize: 13, transition: 'all 0.15s',
                    }}>
                        {p.emoji} {p.name.split(' (')[0]}
                    </button>
                ))}
            </div>

            <AnimatePresence mode="wait">
                <motion.div key={selected} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                        {/* Info */}
                        <div>
                            <div style={{ padding: '20px', background: `${pattern.color}08`, border: `1px solid ${pattern.color}30`, borderRadius: 14, marginBottom: 16 }}>
                                <div style={{ fontSize: 28, marginBottom: 8 }}>{pattern.emoji}</div>
                                <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 20, color: pattern.color, marginBottom: 8 }}>{pattern.name}</div>
                                <div style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6 }}>{pattern.desc}</div>
                            </div>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                                <div style={{ padding: 14, background: 'rgba(34,212,106,0.06)', border: '1px solid rgba(34,212,106,0.2)', borderRadius: 10 }}>
                                    <div style={{ fontSize: 12, color: '#22d46a', fontWeight: 700, marginBottom: 8 }}>✅ Pros</div>
                                    {pattern.pros.map(p => <div key={p} style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>• {p}</div>)}
                                </div>
                                <div style={{ padding: 14, background: 'rgba(255,71,87,0.06)', border: '1px solid rgba(255,71,87,0.2)', borderRadius: 10 }}>
                                    <div style={{ fontSize: 12, color: '#ff4757', fontWeight: 700, marginBottom: 8 }}>⚠️ Cons</div>
                                    {pattern.cons.map(c => <div key={c} style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>• {c}</div>)}
                                </div>
                            </div>
                        </div>

                        {/* Flow simulation */}
                        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 14, padding: 20 }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                                <span style={{ fontWeight: 700, fontSize: 14 }}>Request Flow</span>
                                <button onClick={runSim} disabled={running} style={{ padding: '7px 16px', background: running ? 'var(--border)' : `linear-gradient(135deg,${pattern.color},${pattern.color}aa)`, border: 'none', borderRadius: 8, color: 'white', cursor: running ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: 13 }}>
                                    {running ? '▶ Running...' : '▶ Simulate'}
                                </button>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {pattern.steps.map((step, i) => (
                                    <motion.div key={i} animate={{ opacity: simStep >= i ? 1 : 0.25, x: simStep === i ? [0, 4, 0] : 0 }}
                                        style={{ padding: '10px 14px', background: simStep >= i ? `${pattern.color}10` : 'var(--bg-secondary)', border: `1px solid ${simStep >= i ? pattern.color + '40' : 'var(--border)'}`, borderRadius: 10, display: 'flex', gap: 12, alignItems: 'center', transition: 'all 0.3s' }}>
                                        <div style={{ width: 22, height: 22, borderRadius: '50%', background: simStep >= i ? pattern.color : 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 700, color: 'white', flexShrink: 0 }}>{i + 1}</div>
                                        <div>
                                            <div style={{ fontSize: 12, fontWeight: 600, color: simStep >= i ? pattern.color : 'var(--text-secondary)' }}>{step.label}</div>
                                            <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{step.detail}</div>
                                        </div>
                                    </motion.div>
                                ))}
                            </div>
                        </div>
                    </div>
                </motion.div>
            </AnimatePresence>
        </ModulePage>
    );
}
