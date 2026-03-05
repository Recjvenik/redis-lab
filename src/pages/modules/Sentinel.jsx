import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';

export default function Sentinel() {
    const [phase, setPhase] = useState(0);
    const [masterStatus, setMasterStatus] = useState('online');
    const [sentinelVotes, setSentinelVotes] = useState({ s1: null, s2: null, s3: null });
    const [winner, setWinner] = useState(null);

    const runFailover = async () => {
        setPhase(1); setMasterStatus('fail'); setSentinelVotes({ s1: null, s2: null, s3: null }); setWinner(null);
        await new Promise(r => setTimeout(r, 800));
        setPhase(2); setSentinelVotes(v => ({ ...v, s1: 'replica-1' }));
        await new Promise(r => setTimeout(r, 500));
        setSentinelVotes(v => ({ ...v, s2: 'replica-1' }));
        await new Promise(r => setTimeout(r, 500));
        setSentinelVotes(v => ({ ...v, s3: 'replica-1' }));
        setPhase(3);
        await new Promise(r => setTimeout(r, 800));
        setPhase(4); setWinner('replica-1'); setMasterStatus('promoted');
    };

    const reset = () => { setPhase(0); setMasterStatus('online'); setSentinelVotes({ s1: null, s2: null, s3: null }); setWinner(null); };

    const phases = [
        'Normal operation — master is healthy',
        '⚠️ Master becomes unreachable',
        '🗳️ Sentinels voting — quorum achieved',
        '🔄 Promoting replica to master...',
        '✅ Failover complete — new master elected',
    ];

    return (
        <ModulePage id={13} title="Redis Sentinel & High Availability" level="Advanced" description="Redis Sentinel provides monitoring, notification, and automatic failover for Redis deployments.">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                {/* Architecture diagram */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24 }}>
                    <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 20 }}>Sentinel Architecture</div>

                    {/* Phase indicator */}
                    <div style={{ padding: '10px 14px', background: phase === 4 ? 'rgba(34,212,106,0.1)' : phase >= 1 ? 'rgba(255,71,87,0.1)' : 'rgba(74,158,255,0.1)', border: `1px solid ${phase === 4 ? 'rgba(34,212,106,0.3)' : phase >= 1 ? 'rgba(255,71,87,0.3)' : 'rgba(74,158,255,0.3)'}`, borderRadius: 8, fontSize: 13, color: phase === 4 ? '#22d46a' : phase >= 1 ? '#ff4757' : '#4a9eff', fontWeight: 600, marginBottom: 16, textAlign: 'center' }}>
                        {phases[phase]}
                    </div>

                    {/* Master */}
                    <div style={{ textAlign: 'center', marginBottom: 20 }}>
                        <motion.div animate={{ scale: masterStatus === 'fail' ? [1, 0.9, 1] : 1, boxShadow: masterStatus === 'online' ? '0 0 20px rgba(34,212,106,0.3)' : masterStatus === 'promoted' ? '0 0 20px rgba(74,158,255,0.3)' : '0 0 20px rgba(255,71,87,0.4)' }}
                            style={{ width: 80, height: 80, borderRadius: 16, background: 'var(--bg-secondary)', border: `2px solid ${masterStatus === 'online' ? '#22d46a' : masterStatus === 'promoted' ? '#4a9eff' : '#ff4757'}`, display: 'inline-flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                            <span style={{ fontSize: 24 }}>{masterStatus === 'fail' ? '💀' : '🏆'}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: masterStatus === 'online' ? '#22d46a' : masterStatus === 'promoted' ? '#4a9eff' : '#ff4757' }}>MASTER</span>
                        </motion.div>
                    </div>

                    {/* Sentinels */}
                    <div style={{ display: 'flex', justifyContent: 'space-around', marginBottom: 16 }}>
                        {Object.entries(sentinelVotes).map(([sid, vote]) => (
                            <div key={sid} style={{ textAlign: 'center' }}>
                                <motion.div animate={{ scale: vote ? [1, 1.1, 1] : 1 }}
                                    style={{ width: 64, height: 64, borderRadius: 12, background: 'var(--bg-secondary)', border: `2px solid ${vote ? '#4a9eff' : 'var(--border)'}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 2, margin: '0 auto' }}>
                                    <span style={{ fontSize: 20 }}>👁️</span>
                                    <span style={{ fontSize: 9, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase' }}>{sid}</span>
                                </motion.div>
                                {vote && <div style={{ fontSize: 10, color: '#4a9eff', marginTop: 4, fontWeight: 600 }}>Votes: {vote}</div>}
                            </div>
                        ))}
                    </div>

                    {/* Replica */}
                    <div style={{ textAlign: 'center' }}>
                        <div style={{ width: 72, height: 72, borderRadius: 14, background: 'var(--bg-secondary)', border: `2px solid ${winner ? '#22d46a' : 'var(--border)'}`, display: 'inline-flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3 }}>
                            <span style={{ fontSize: 20 }}>{winner ? '🏆' : '📡'}</span>
                            <span style={{ fontSize: 9, fontWeight: 700, color: winner ? '#22d46a' : 'var(--text-muted)' }}>{winner ? 'NEW MASTER' : 'REPLICA'}</span>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 20 }}>
                        <button onClick={runFailover} disabled={phase > 0 && phase < 4} style={{ flex: 1, padding: '10px', background: 'linear-gradient(135deg,#ff4757,#e34234)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                            💥 Kill Master
                        </button>
                        <button onClick={reset} style={{ flex: 1, padding: '10px', background: 'rgba(74,158,255,0.1)', border: '1px solid rgba(74,158,255,0.3)', borderRadius: 8, color: '#4a9eff', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>↺ Reset</button>
                    </div>
                </div>

                {/* Concepts */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {[
                        { icon: '👁️', title: 'Monitoring', color: '#4a9eff', desc: 'Sentinel constantly checks if master and replicas are working.' },
                        { icon: '📢', title: 'Notification', color: '#ffd166', desc: 'Sentinel notifies admins via API when something wrong is detected.' },
                        { icon: '🗳️', title: 'Quorum Voting', color: '#9b59f5', desc: 'Majority of sentinels must agree before failover begins. Prevents split-brain.' },
                        { icon: '🔄', title: 'Automatic Failover', color: '#22d46a', desc: 'When master fails, sentinel promotes the best replica automatically.' },
                        { icon: '🌐', title: 'Service Discovery', color: '#ff9f43', desc: 'Clients ask Sentinel for current master address — always connects to right node.' },
                    ].map(({ icon, title, color, desc }) => (
                        <div key={title} style={{ padding: '14px 16px', background: 'var(--bg-card)', border: `1px solid ${color}25`, borderRadius: 12 }}>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                                <span style={{ fontSize: 18 }}>{icon}</span>
                                <span style={{ fontWeight: 700, fontSize: 14, color }}>{title}</span>
                            </div>
                            <div style={{ fontSize: 13, color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</div>
                        </div>
                    ))}
                </div>
            </div>
        </ModulePage>
    );
}
