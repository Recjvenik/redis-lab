import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';

export default function Persistence() {
    const [mode, setMode] = useState('rdb');
    const [writes, setWrites] = useState([]);
    const [snapshots, setSnapshots] = useState([]);
    const [aofLog, setAofLog] = useState([]);
    const [simRunning, setSimRunning] = useState(false);
    const runRef = useRef(false);

    const commands = ['SET user:1 alice', 'INCR views', 'LPUSH queue job3', 'HSET user:2 name bob', 'ZADD scores 100 alice'];

    const runSim = async () => {
        setSimRunning(true); runRef.current = true;
        setWrites([]); setSnapshots([]); setAofLog([]);

        for (let i = 0; i < 10 && runRef.current; i++) {
            const cmd = commands[i % commands.length];
            const write = { id: i, cmd, time: Date.now() };
            setWrites(prev => [...prev, write].slice(-8));
            if (mode === 'aof') {
                setAofLog(prev => [...prev, { cmd, id: i, synced: false }].slice(-10));
                await new Promise(r => setTimeout(r, 100));
                setAofLog(prev => prev.map(e => e.id === i ? { ...e, synced: true } : e));
            }
            await new Promise(r => setTimeout(r, 400));
            if (mode === 'rdb' && i > 0 && i % 4 === 0) {
                setSnapshots(prev => [...prev, { id: prev.length, time: new Date().toLocaleTimeString(), size: `${(Math.random() * 5 + 1).toFixed(1)}MB`, keys: 1000 + i * 200 }]);
            }
        }
        runRef.current = false;
        setSimRunning(false);
    };

    return (
        <ModulePage id={17} title="Persistence — RDB & AOF" level="Advanced" description="Redis has two persistence mechanisms: RDB snapshots and AOF logging. They can be used together for durability.">
            {/* Mode selector */}
            <div style={{ display: 'flex', gap: 10, marginBottom: 20 }}>
                {[
                    { id: 'rdb', label: '📸 RDB Snapshots', color: '#ff9f43', desc: 'Point-in-time snapshots saved to disk periodically' },
                    { id: 'aof', label: '📝 AOF Logging', color: '#4a9eff', desc: 'Every write command appended to file' },
                    { id: 'both', label: '🔐 RDB + AOF', color: '#22d46a', desc: 'Best durability — use both together' },
                ].map(({ id, label, color, desc }) => (
                    <div key={id} onClick={() => setMode(id)} style={{ flex: 1, padding: '14px 16px', background: mode === id ? `${color}12` : 'var(--bg-card)', border: `1px solid ${mode === id ? color : 'var(--border)'}`, borderRadius: 12, cursor: 'pointer', transition: 'all 0.15s' }}>
                        <div style={{ fontWeight: 700, fontSize: 14, color: mode === id ? color : 'var(--text-primary)', marginBottom: 4 }}>{label}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{desc}</div>
                    </div>
                ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                {/* Simulation */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                        <div style={{ fontWeight: 700, fontSize: 14 }}>Write Simulation</div>
                        <button onClick={simRunning ? () => { runRef.current = false; setSimRunning(false); } : runSim} style={{ padding: '8px 16px', background: simRunning ? 'rgba(255,71,87,0.15)' : 'linear-gradient(135deg,#e34234,#ff6b35)', border: simRunning ? '1px solid #ff4757' : 'none', borderRadius: 8, color: simRunning ? '#ff4757' : 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                            {simRunning ? '⏹ Stop' : '▶ Run'}
                        </button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 200, overflowY: 'auto' }}>
                        <AnimatePresence>
                            {writes.map(w => (
                                <motion.div key={w.id} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                                    style={{ padding: '7px 12px', background: 'rgba(34,212,106,0.06)', border: '1px solid rgba(34,212,106,0.2)', borderRadius: 7, fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#22d46a' }}>
                                    {w.cmd}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    </div>
                </div>

                {/* Persistence output */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                    {(mode === 'rdb' || mode === 'both') && (
                        <>
                            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#ff9f43' }}>📸 RDB Snapshots (dump.rdb)</div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minHeight: 80, marginBottom: mode === 'both' ? 16 : 0 }}>
                                <AnimatePresence>
                                    {snapshots.map(s => (
                                        <motion.div key={s.id} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                                            style={{ padding: '8px 12px', background: 'rgba(255,159,67,0.08)', border: '1px solid rgba(255,159,67,0.25)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                                            <span style={{ color: '#ff9f43', fontWeight: 600 }}>SNAPSHOT</span>
                                            <span style={{ color: 'var(--text-muted)' }}>{s.time}</span>
                                            <span style={{ color: '#22d46a', fontFamily: 'JetBrains Mono, monospace' }}>{s.size}</span>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                                {snapshots.length === 0 && <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', padding: 12 }}>Run simulation to generate snapshots</div>}
                            </div>
                        </>
                    )}
                    {(mode === 'aof' || mode === 'both') && (
                        <>
                            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: '#4a9eff' }}>📝 AOF Log (appendonly.aof)</div>
                            <div style={{ maxHeight: 180, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {aofLog.length === 0 ? <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', padding: 12 }}>Run simulation to see AOF entries</div> :
                                    [...aofLog].reverse().map(e => (
                                        <motion.div key={e.id} initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
                                            style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 10px', background: e.synced ? 'rgba(74,158,255,0.06)' : 'rgba(255,209,102,0.06)', border: `1px solid ${e.synced ? 'rgba(74,158,255,0.2)' : 'rgba(255,209,102,0.2)'}`, borderRadius: 6, fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>
                                            <span style={{ color: e.synced ? '#4a9eff' : '#ffd166' }}>{e.cmd}</span>
                                            <span style={{ color: e.synced ? '#22d46a' : '#ffd166', fontWeight: 700 }}>{e.synced ? 'fsync ✓' : 'pending'}</span>
                                        </motion.div>
                                    ))
                                }
                            </div>
                        </>
                    )}
                </div>
            </div>

            {/* Comparison */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                    <thead>
                        <tr style={{ background: 'var(--bg-secondary)' }}>
                            {['Feature', 'RDB', 'AOF'].map(h => <th key={h} style={{ padding: '12px 20px', textAlign: 'left', fontWeight: 700, fontSize: 12, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{h}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {[
                            ['Data loss risk', 'Up to minutes (save interval)', 'Up to 1 second (fsync)'],
                            ['File size', 'Compact binary', 'Larger, grows over time'],
                            ['Startup speed', 'Faster (load snapshot)', 'Slower (replay all commands)'],
                            ['Durability', 'Lower', 'Higher'],
                            ['Use case', 'Backups, RTO priority', 'Data safety, RPO priority'],
                        ].map(([feat, rdb, aof]) => (
                            <tr key={feat} style={{ borderTop: '1px solid var(--border)' }}>
                                <td style={{ padding: '10px 20px', color: 'var(--text-secondary)', fontWeight: 600 }}>{feat}</td>
                                <td style={{ padding: '10px 20px', color: '#ff9f43' }}>{rdb}</td>
                                <td style={{ padding: '10px 20px', color: '#4a9eff' }}>{aof}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </ModulePage>
    );
}
