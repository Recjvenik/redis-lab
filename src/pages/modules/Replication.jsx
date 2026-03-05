import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

export default function Replication() {
    const master = useRedisStore(s => s.master);
    const replicas = useRedisStore(s => s.replicas);
    const replicationLog = useRedisStore(s => s.replicationLog);
    const addReplica = useRedisStore(s => s.addReplica);
    const removeReplica = useRedisStore(s => s.removeReplica);
    const simulateMasterFailure = useRedisStore(s => s.simulateMasterFailure);

    const statusColor = (s) => ({ online: '#22d46a', fail: '#ff4757', waiting: '#ffd166', promoted: '#4a9eff', connected: '#22d46a', syncing: '#ff9f43' }[s] || '#888');
    const statusLabel = (s) => ({ online: '● Online', fail: '✕ Failed', waiting: '⏸ Waiting', promoted: '★ Promoted', connected: '● Connected', syncing: '⟳ Syncing' }[s] || s);

    return (
        <ModulePage id={11} title="Redis Replication" level="Advanced" description="Redis supports master-replica replication. Replicas sync all writes from the master and can serve read requests.">
            {/* Node diagram */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, marginBottom: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                    <div style={{ fontWeight: 700, fontSize: 16 }}>Cluster Topology</div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={addReplica} style={{ padding: '8px 16px', background: 'rgba(34,212,106,0.12)', border: '1px solid rgba(34,212,106,0.3)', borderRadius: 8, color: '#22d46a', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>+ Add Replica</button>
                        <button onClick={simulateMasterFailure} style={{ padding: '8px 16px', background: 'rgba(255,71,87,0.12)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 8, color: '#ff4757', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>💥 Fail Master</button>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 24, overflowX: 'auto', paddingBottom: 8 }}>
                    {/* Master */}
                    {master && (
                        <motion.div layout style={{ textAlign: 'center', flexShrink: 0 }}>
                            <motion.div animate={{ boxShadow: master.status === 'online' ? '0 0 20px rgba(34,212,106,0.3)' : '0 0 20px rgba(255,71,87,0.4)' }}
                                style={{ width: 100, height: 100, borderRadius: 16, background: 'var(--bg-secondary)', border: `2px solid ${statusColor(master.status)}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, margin: '0 auto' }}>
                                <span style={{ fontSize: 28 }}>🏆</span>
                                <span style={{ fontSize: 10, fontWeight: 700, color: statusColor(master.status) }}>MASTER</span>
                            </motion.div>
                            <div style={{ marginTop: 8, fontSize: 11, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>{master.host}:{master.port}</div>
                            <div style={{ fontSize: 11, color: statusColor(master.status), fontWeight: 600 }}>{statusLabel(master.status)}</div>
                            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 2 }}>offset: {master.replicationOffset}</div>
                        </motion.div>
                    )}

                    {/* Arrows + replicas */}
                    {replicas.length > 0 && (
                        <>
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                <motion.div animate={{ opacity: [0.4, 1, 0.4] }} transition={{ duration: 1.5, repeat: Infinity }}
                                    style={{ fontSize: 24, color: '#4a9eff' }}>→</motion.div>
                                <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>async repl</span>
                            </div>
                            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                                <AnimatePresence>
                                    {replicas.map(r => (
                                        <motion.div key={r.id} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} layout style={{ textAlign: 'center' }}>
                                            <div style={{ width: 90, height: 90, borderRadius: 14, background: 'var(--bg-secondary)', border: `2px solid ${statusColor(r.status)}`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, margin: '0 auto', cursor: 'pointer' }}
                                                onClick={() => removeReplica(r.id)}>
                                                <span style={{ fontSize: 22 }}>📡</span>
                                                <span style={{ fontSize: 9, fontWeight: 700, color: statusColor(r.status) }}>REPLICA</span>
                                            </div>
                                            <div style={{ marginTop: 6, fontSize: 10, color: 'var(--text-muted)', fontFamily: 'JetBrains Mono, monospace' }}>:{r.port}</div>
                                            <div style={{ fontSize: 10, color: statusColor(r.status), fontWeight: 600 }}>{statusLabel(r.status)}</div>
                                            <div style={{ fontSize: 9, color: 'var(--text-muted)' }}>lag: {r.lag}ms</div>
                                            <div style={{ fontSize: 9, color: '#ff4757', cursor: 'pointer', marginTop: 2 }} onClick={() => removeReplica(r.id)}>✕ remove</div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>
                        </>
                    )}

                    {replicas.length === 0 && (
                        <div style={{ flex: 1, textAlign: 'center', color: 'var(--text-muted)', fontSize: 13, padding: '20px 0' }}>
                            Click "Add Replica" to add replica nodes
                        </div>
                    )}
                </div>
            </div>

            {/* Log + theory */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>📋 Replication Log</div>
                    <div style={{ maxHeight: 200, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }} className="terminal">
                        <div style={{ padding: 12 }}>
                            {replicationLog.length === 0 ? <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Waiting for events...</div> : [...replicationLog].reverse().map((l, i) => (
                                <div key={i} style={{ fontSize: 12, color: '#22d46a', marginBottom: 4 }}>
                                    <span style={{ color: 'var(--text-muted)' }}>{new Date(l.time).toLocaleTimeString()} </span>{l.message}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {[
                        { icon: '⚡', title: 'Async Replication', color: '#4a9eff', desc: 'Master doesn\'t wait for replica ACK. Writes are fast but replicas may lag.' },
                        { icon: '🔄', title: 'Full Resync', color: '#22d46a', desc: 'New replicas get an RDB snapshot + replay buffered commands to catch up.' },
                        { icon: '🌟', title: 'Read Scaling', color: '#ff9f43', desc: 'Direct read traffic to replicas to offload the master and scale horizontally.' },
                        { icon: '🚨', title: 'Failover', color: '#ff4757', desc: 'Sentinel or Cluster can auto-promote a replica to master after failure.' },
                    ].map(({ icon, title, color, desc }) => (
                        <div key={title} style={{ padding: '12px 14px', background: 'var(--bg-card)', border: `1px solid ${color}25`, borderRadius: 10 }}>
                            <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 6 }}>
                                <span>{icon}</span><span style={{ fontWeight: 700, fontSize: 13, color }}>{title}</span>
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{desc}</div>
                        </div>
                    ))}
                </div>
            </div>
        </ModulePage>
    );
}
