import { useState } from 'react';
import { motion } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

const SLOT_COUNT = 16384;

export default function ClusterMode() {
    const clusterNodes = useRedisStore(s => s.clusterNodes);
    const slotOwnership = useRedisStore(s => s.slotOwnership);
    const addClusterNode = useRedisStore(s => s.addClusterNode);
    const removeClusterNode = useRedisStore(s => s.removeClusterNode);
    const reshardCluster = useRedisStore(s => s.reshardCluster);
    const getClusterKeyInfo = useRedisStore(s => s.getClusterKeyInfo);

    const [keyLookup, setKeyLookup] = useState('user:1000');
    const [keyInfo, setKeyInfo] = useState(null);
    const [reshardForm, setReshardForm] = useState({ from: '', to: '', count: 100 });

    const nodes = clusterNodes.filter(n => n.role !== 'replica');
    const nodeColors = ['#e34234', '#4a9eff', '#22d46a', '#ff9f43', '#9b59f5', '#00d2ff'];

    const lookupKey = () => {
        const info = getClusterKeyInfo(keyLookup);
        setKeyInfo(info);
    };

    const doReshard = () => {
        if (!reshardForm.from || !reshardForm.to) return;
        reshardCluster(reshardForm.from, reshardForm.to, Number(reshardForm.count));
    };

    // Build slot visualization (16384 slots as colored blocks)
    const nodeColorMap = {};
    nodes.forEach((n, i) => { nodeColorMap[n.id] = nodeColors[i % nodeColors.length]; });

    // Compact slot bar — 128 segments of 128 slots each
    const SEGMENTS = 128;
    const SLOTS_PER_SEG = Math.floor(SLOT_COUNT / SEGMENTS);
    const slotSegments = Array.from({ length: SEGMENTS }, (_, i) => {
        const slotIdx = i * SLOTS_PER_SEG;
        const owner = slotOwnership[slotIdx];
        return { owner, color: owner ? (nodeColorMap[owner] || '#888') : '#1e1e3a' };
    });

    return (
        <ModulePage id={12} title="Redis Cluster Mode" level="Advanced" description="Redis Cluster distributes data across multiple nodes using 16,384 hash slots. Each key hashes to a slot; each slot is owned by a node.">
            {/* Slot visualization */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 16, padding: 24, marginBottom: 20 }}>
                <div style={{ fontWeight: 700, fontSize: 16, marginBottom: 4 }}>Hash Slot Distribution (16,384 slots)</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>Each colored block represents ~128 slots owned by a node</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 2, marginBottom: 16 }}>
                    {slotSegments.map((seg, i) => (
                        <div key={i} style={{ width: 8, height: 20, background: seg.color, borderRadius: 2 }} title={`Slots ${i * SLOTS_PER_SEG}-${(i + 1) * SLOTS_PER_SEG - 1}: ${seg.owner || 'unassigned'}`} />
                    ))}
                </div>
                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                    {nodes.map((node, i) => (
                        <div key={node.id} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div style={{ width: 12, height: 12, borderRadius: 3, background: nodeColors[i % nodeColors.length] }} />
                            <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{node.id}: {node.slots.length} slots</span>
                        </div>
                    ))}
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                {/* Node management */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Node Management</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 14 }}>
                        {nodes.map((node, i) => (
                            <div key={node.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', background: 'var(--bg-secondary)', border: `1px solid ${nodeColors[i % nodeColors.length]}30`, borderRadius: 10 }}>
                                <div style={{ width: 10, height: 10, borderRadius: '50%', background: node.status === 'connected' ? '#22d46a' : '#ff4757', flexShrink: 0 }} />
                                <div style={{ flex: 1 }}>
                                    <div style={{ fontSize: 13, fontWeight: 600, fontFamily: 'JetBrains Mono, monospace', color: nodeColors[i % nodeColors.length] }}>{node.id}</div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{node.host}:{node.port} · {node.slots.length} slots</div>
                                </div>
                                {nodes.length > 1 && (
                                    <button onClick={() => removeClusterNode(node.id)} style={{ padding: '3px 8px', background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 6, color: '#ff4757', cursor: 'pointer', fontSize: 11 }}>✕</button>
                                )}
                            </div>
                        ))}
                    </div>
                    <button onClick={() => addClusterNode('master')} style={{ width: '100%', padding: '10px', background: 'rgba(34,212,106,0.1)', border: '1px solid rgba(34,212,106,0.3)', borderRadius: 8, color: '#22d46a', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                        + Add Node
                    </button>
                </div>

                {/* Key lookup + reshard */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Key Slot Lookup</div>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                            <input value={keyLookup} onChange={e => setKeyLookup(e.target.value)} onKeyDown={e => e.key === 'Enter' && lookupKey()} style={{ flex: 1, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 12px', color: '#ffd166', fontFamily: 'JetBrains Mono, monospace', fontSize: 13, outline: 'none' }} />
                            <button onClick={lookupKey} style={{ padding: '8px 14px', background: 'linear-gradient(135deg,#e34234,#ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>Lookup</button>
                        </div>
                        {keyInfo && (
                            <div style={{ padding: '10px 14px', background: 'rgba(74,158,255,0.08)', border: '1px solid rgba(74,158,255,0.25)', borderRadius: 8 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Hash Slot</span>
                                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 14, fontWeight: 800, color: '#4a9eff' }}>{keyInfo.slot}</span>
                                </div>
                                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Owner Node</span>
                                    <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 13, color: '#22d46a' }}>{keyInfo.nodeId || 'unassigned'}</span>
                                </div>
                            </div>
                        )}
                    </div>

                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                        <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 10 }}>Reshard Slots</div>
                        <select value={reshardForm.from} onChange={e => setReshardForm(f => ({ ...f, from: e.target.value }))} style={{ width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px', color: 'var(--text-primary)', fontSize: 13, marginBottom: 8, outline: 'none' }}>
                            <option value="">From node...</option>
                            {nodes.map(n => <option key={n.id} value={n.id}>{n.id} ({n.slots.length} slots)</option>)}
                        </select>
                        <select value={reshardForm.to} onChange={e => setReshardForm(f => ({ ...f, to: e.target.value }))} style={{ width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px', color: 'var(--text-primary)', fontSize: 13, marginBottom: 8, outline: 'none' }}>
                            <option value="">To node...</option>
                            {nodes.filter(n => n.id !== reshardForm.from).map(n => <option key={n.id} value={n.id}>{n.id}</option>)}
                        </select>
                        <div style={{ marginBottom: 8 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 4 }}>Slots to move: {reshardForm.count}</div>
                            <input type="range" min={1} max={500} value={reshardForm.count} onChange={e => setReshardForm(f => ({ ...f, count: Number(e.target.value) }))} style={{ width: '100%', accentColor: '#e34234' }} />
                        </div>
                        <button onClick={doReshard} style={{ width: '100%', padding: '9px', background: 'linear-gradient(135deg,#e34234,#ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>Reshard</button>
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
