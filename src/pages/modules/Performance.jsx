import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

export default function Performance() {
    const execCommand = useRedisStore(s => s.execCommand);
    const [config, setConfig] = useState({ clients: 10, cmdType: 'set', pipeline: false });
    const [running, setRunning] = useState(false);
    const [metrics, setMetrics] = useState([]);
    const [totals, setTotals] = useState({ ops: 0, latency: 0, throughput: 0 });
    const runRef = useRef(false);

    const run = async () => {
        if (running) { runRef.current = false; setRunning(false); return; }
        setRunning(true); runRef.current = true;
        setMetrics([]); setTotals({ ops: 0, latency: 0, throughput: 0 });

        let totalOps = 0;
        for (let tick = 0; tick < 20 && runRef.current; tick++) {
            const start = performance.now();
            const batchSize = config.clients * (config.pipeline ? 10 : 1);

            for (let i = 0; i < batchSize; i++) {
                const k = `perf:key:${i % 100}`;
                if (config.cmdType === 'set') execCommand(`SET ${k} ${Math.random()}`);
                else if (config.cmdType === 'get') execCommand(`GET ${k}`);
                else execCommand(`INCR perf:counter`);
            }

            const elapsed = performance.now() - start;
            const opsPerSec = Math.round((batchSize / elapsed) * 1000);
            const latency = (elapsed / batchSize).toFixed(3);
            totalOps += batchSize;

            setMetrics(prev => [...prev, { t: tick, ops: opsPerSec, latency: parseFloat(latency) }].slice(-20));
            setTotals({ ops: totalOps, latency: parseFloat(latency), throughput: opsPerSec });
            await new Promise(r => setTimeout(r, 200));
        }
        setRunning(false);
    };

    return (
        <ModulePage id={14} title="Performance Playground" level="Advanced" description="Benchmark Redis throughput and latency with different client concurrencies and command types.">
            <div style={{ display: 'grid', gridTemplateColumns: '280px 1fr', gap: 20 }}>
                {/* Controls */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 16 }}>Benchmark Config</div>
                        <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Clients: <strong style={{ color: '#4a9eff' }}>{config.clients}</strong></div>
                            <input type="range" min={1} max={50} value={config.clients} onChange={e => setConfig(c => ({ ...c, clients: Number(e.target.value) }))} style={{ width: '100%', accentColor: '#4a9eff' }} />
                        </div>
                        <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8 }}>Command Type</div>
                            {[{ id: 'set', label: 'SET' }, { id: 'get', label: 'GET' }, { id: 'incr', label: 'INCR' }].map(({ id, label }) => (
                                <button key={id} onClick={() => setConfig(c => ({ ...c, cmdType: id }))} style={{ marginRight: 6, marginBottom: 6, padding: '6px 14px', background: config.cmdType === id ? 'rgba(227,66,52,0.2)' : 'var(--bg-secondary)', border: `1px solid ${config.cmdType === id ? '#e34234' : 'var(--border)'}`, borderRadius: 7, color: config.cmdType === id ? '#e34234' : 'var(--text-secondary)', cursor: 'pointer', fontSize: 13, fontWeight: config.cmdType === id ? 700 : 400 }}>{label}</button>
                            ))}
                        </div>
                        <div style={{ marginBottom: 16 }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', fontSize: 13, color: 'var(--text-secondary)' }}>
                                <input type="checkbox" checked={config.pipeline} onChange={e => setConfig(c => ({ ...c, pipeline: e.target.checked }))} style={{ accentColor: '#22d46a', width: 16, height: 16 }} />
                                Enable Pipelining (10× batch)
                            </label>
                        </div>
                        <button onClick={run} style={{ width: '100%', padding: '12px', background: running ? 'rgba(255,71,87,0.2)' : 'linear-gradient(135deg,#e34234,#ff6b35)', border: running ? '1px solid #ff4757' : 'none', borderRadius: 8, color: running ? '#ff4757' : 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>
                            {running ? '⏹ Stop' : '▶ Start Benchmark'}
                        </button>
                    </div>

                    {/* Totals */}
                    {totals.ops > 0 && (
                        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                            <div style={{ fontWeight: 700, fontSize: 13, marginBottom: 12 }}>Results</div>
                            {[
                                { label: 'Total Ops', value: totals.ops.toLocaleString(), color: '#22d46a' },
                                { label: 'Throughput', value: `${totals.throughput.toLocaleString()} ops/s`, color: '#4a9eff' },
                                { label: 'Avg Latency', value: `${totals.latency} ms`, color: '#ff9f43' },
                            ].map(({ label, value, color }) => (
                                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{label}</span>
                                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, fontWeight: 700, color }}>{value}</span>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Charts */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                    {[
                        { title: 'Throughput (ops/sec)', key: 'ops', color: '#4a9eff', gradient: 'opsg' },
                        { title: 'Latency per Op (ms)', key: 'latency', color: '#ff9f43', gradient: 'latg' },
                    ].map(({ title, key, color, gradient }) => (
                        <div key={key} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>{title}</div>
                            <ResponsiveContainer width="100%" height={120}>
                                <AreaChart data={metrics}>
                                    <defs>
                                        <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor={color} stopOpacity={0.3} />
                                            <stop offset="95%" stopColor={color} stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <XAxis dataKey="t" hide />
                                    <YAxis hide />
                                    <Tooltip contentStyle={{ background: '#13131f', border: '1px solid #1e1e3a', borderRadius: 8, fontSize: 12 }} />
                                    <Area type="monotone" dataKey={key} stroke={color} fill={`url(#${gradient})`} strokeWidth={2} dot={false} isAnimationActive={false} />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>
                    ))}

                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>💡 Pipelining Explained</div>
                        <div style={{ display: 'flex', gap: 20 }}>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 12, color: '#ff9f43', fontWeight: 700, marginBottom: 8 }}>Without Pipeline</div>
                                {['Send SET', '← Get OK', 'Send SET', '← Get OK'].map((step, i) => (
                                    <div key={i} style={{ fontSize: 11, color: 'var(--text-muted)', padding: '4px 10px', background: 'rgba(255,159,67,0.06)', borderRadius: 4, marginBottom: 3, fontFamily: 'JetBrains Mono, monospace' }}>{step}</div>
                                ))}
                            </div>
                            <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 12, color: '#22d46a', fontWeight: 700, marginBottom: 8 }}>With Pipelining</div>
                                {['Send SET', 'Send SET', 'Send SET', '← Get OK×3'].map((step, i) => (
                                    <div key={i} style={{ fontSize: 11, color: 'var(--text-muted)', padding: '4px 10px', background: 'rgba(34,212,106,0.06)', borderRadius: 4, marginBottom: 3, fontFamily: 'JetBrains Mono, monospace' }}>{step}</div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
