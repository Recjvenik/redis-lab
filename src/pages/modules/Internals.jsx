import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';

const EVENT_LOOP_STEPS = [
    { icon: '📥', label: 'Accept Connections', desc: 'epoll/kqueue monitors all client sockets', color: '#4a9eff' },
    { icon: '📖', label: 'Read Events', desc: 'Ready file descriptors reported by OS', color: '#22d46a' },
    { icon: '🔤', label: 'Parse Command', desc: 'RESP protocol parsing (e.g. SET foo bar)', color: '#ff9f43' },
    { icon: '⚙️', label: 'Execute Command', desc: 'Run handler in single thread, O(1) data structure ops', color: '#9b59f5' },
    { icon: '📤', label: 'Send Response', desc: 'Write RESP reply to socket buffer', color: '#e34234' },
    { icon: '⏱️', label: 'Process Timers', desc: 'Run time events: key expiry, BGSAVE schedule', color: '#ffd166' },
];

export default function Internals() {
    const [activeStep, setActiveStep] = useState(0);
    const [loopRunning, setLoopRunning] = useState(false);

    useEffect(() => {
        let interval;
        if (loopRunning) {
            interval = setInterval(() => {
                setActiveStep(s => (s + 1) % EVENT_LOOP_STEPS.length);
            }, 700);
        }
        return () => clearInterval(interval);
    }, [loopRunning]);

    return (
        <ModulePage id={16} title="Redis Internals" level="Advanced" description="Redis is single-threaded and uses I/O multiplexing (epoll/kqueue) to handle thousands of clients simultaneously.">
            {/* Event loop */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 28, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div>
                        <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 20 }}>Event Loop (ae.c)</div>
                        <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>Redis processes all commands in a single OS thread</div>
                    </div>
                    <button onClick={() => setLoopRunning(v => !v)} style={{ padding: '10px 20px', background: loopRunning ? 'rgba(255,71,87,0.15)' : 'linear-gradient(135deg,#22d46a,#00d2ff)', border: loopRunning ? '1px solid #ff4757' : 'none', borderRadius: 10, color: loopRunning ? '#ff4757' : 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>
                        {loopRunning ? '⏸ Pause Loop' : '▶ Run Loop'}
                    </button>
                </div>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                    {EVENT_LOOP_STEPS.map((step, i) => (
                        <motion.div key={i} animate={{ scale: activeStep === i ? 1.06 : 1, boxShadow: activeStep === i ? `0 0 20px ${step.color}50` : '0 0 0px transparent' }}
                            style={{ flex: '1 1 180px', padding: '16px', background: activeStep === i ? `${step.color}12` : 'var(--bg-secondary)', border: `2px solid ${activeStep === i ? step.color : 'var(--border)'}`, borderRadius: 14, cursor: 'pointer', textAlign: 'center', transition: 'background 0.2s, border-color 0.2s' }}
                            onClick={() => setActiveStep(i)}>
                            <div style={{ fontSize: 28, marginBottom: 8 }}>{step.icon}</div>
                            <div style={{ fontWeight: 700, fontSize: 13, color: activeStep === i ? step.color : 'var(--text-primary)', marginBottom: 4 }}>{step.label}</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.4 }}>{step.desc}</div>
                        </motion.div>
                    ))}
                </div>

                {/* Loop arrow */}
                <div style={{ marginTop: 16, textAlign: 'center', fontSize: 24, color: 'var(--text-muted)' }}>↻ Repeat ∞</div>
            </div>

            {/* Architecture concepts */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {[
                        { icon: '🧵', title: 'Single-Threaded Core', color: '#4a9eff', desc: 'All commands run in one thread. No locking overhead. CPU cache friendly. Background threads only for persistence.' },
                        { icon: '🔌', title: 'I/O Multiplexing', color: '#22d46a', desc: 'epoll (Linux), kqueue (macOS), select. One thread monitors thousands of sockets without blocking.' },
                        { icon: '📡', title: 'RESP Protocol', color: '#ff9f43', desc: 'Redis Serialization Protocol: simple text-based format. "+OK\\r\\n", ":42\\r\\n", "$5\\r\\nhello\\r\\n"' },
                    ].map(({ icon, title, color, desc }) => (
                        <div key={title} style={{ padding: '16px', background: 'var(--bg-card)', border: `1px solid ${color}25`, borderRadius: 12 }}>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 8 }}>
                                <span style={{ fontSize: 22 }}>{icon}</span>
                                <span style={{ fontWeight: 700, fontSize: 15, color }}>{title}</span>
                            </div>
                            <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.6 }}>{desc}</div>
                        </div>
                    ))}
                </div>

                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 20 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 16 }}>Why Single-Threaded?</div>
                    {[
                        { pros: true, text: 'No mutex locks → no deadlocks' },
                        { pros: true, text: 'No context switching overhead' },
                        { pros: true, text: 'Atomic commands guaranteed' },
                        { pros: true, text: 'Simpler, more predictable code' },
                        { pros: false, text: 'Can\'t use multiple CPU cores' },
                        { pros: false, text: 'Slow commands block everything' },
                        { pros: false, text: 'Single-node CPU saturation limit' },
                    ].map(({ pros, text }) => (
                        <div key={text} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                            <span style={{ fontSize: 14 }}>{pros ? '✅' : '⚠️'}</span>
                            <span style={{ fontSize: 13, color: pros ? '#22d46a' : '#ffd166' }}>{text}</span>
                        </div>
                    ))}

                    <div style={{ marginTop: 16, padding: '12px', background: 'rgba(74,158,255,0.08)', borderRadius: 8, fontSize: 12, color: '#4a9eff', lineHeight: 1.6 }}>
                        <strong>Redis 6+:</strong> I/O threads for reading/writing, but command processing still single-threaded.
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
