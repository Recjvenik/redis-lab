import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import { stream as streamEngine } from '../../state/redisStore';

export default function Streams() {
    const [entries, setEntries] = useState([]);
    const [groups, setGroups] = useState([]);
    const [addForm, setAddForm] = useState({ event: 'click', userId: '1', page: '/home' });
    const [groupName, setGroupName] = useState('analytics-workers');
    const [consumer, setConsumer] = useState('worker-1');
    const [pending, setPending] = useState([]);

    const refresh = () => {
        const snap = streamEngine.getSnapshot();
        const s = snap['events:stream'];
        if (s) {
            setEntries([...s.entries].reverse().slice(0, 12));
            setGroups(Object.keys(s.groups));
        }
    };

    useEffect(() => {
        streamEngine.onChange(refresh);
        streamEngine.xgroupCreate('events:stream', 'analytics-workers', '0');
        for (let i = 0; i < 3; i++) {
            streamEngine.xadd('events:stream', { event: 'pageview', userId: String(i + 1), page: '/home' });
        }
        refresh();
    }, []);

    const addEntry = () => {
        streamEngine.xadd('events:stream', { event: addForm.event, userId: addForm.userId, page: addForm.page });
        refresh();
    };

    const createGroup = () => {
        streamEngine.xgroupCreate('events:stream', groupName, '0');
        refresh();
    };

    const readFromGroup = () => {
        const msgs = streamEngine.xreadgroup('events:stream', groups[0] || 'analytics-workers', consumer, 3);
        setPending(msgs.slice(0, 6));
        refresh();
    };

    const ackMessage = (id) => {
        streamEngine.xack('events:stream', groups[0] || 'analytics-workers', id);
        setPending(p => p.filter(m => m.id !== id));
        refresh();
    };

    return (
        <ModulePage id={10} title="Redis Streams" level="Advanced" description="Streams are append-only logs — like Kafka inside Redis. Ideal for event sourcing, activity feeds, and inter-service messaging.">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                {/* Add event */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#ff9f43' }}>XADD — Add Event</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 12 }}>
                        {[
                            { label: 'event', key: 'event', placeholder: 'click, view, purchase...' },
                            { label: 'userId', key: 'userId', placeholder: '1' },
                            { label: 'page', key: 'page', placeholder: '/home' },
                        ].map(({ label, key, placeholder }) => (
                            <div key={key} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: '#9b59f5', width: 60 }}>{label}</span>
                                <input value={addForm[key]} onChange={e => setAddForm(f => ({ ...f, [key]: e.target.value }))} placeholder={placeholder}
                                    style={{ flex: 1, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '7px 12px', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontSize: 12, outline: 'none' }} />
                            </div>
                        ))}
                    </div>
                    <button onClick={addEntry} style={{ width: '100%', padding: '10px', background: 'linear-gradient(135deg,#ff9f43,#e34234)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                        + XADD events:stream * ...
                    </button>
                </div>

                {/* Consumer group */}
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 14, color: '#4a9eff' }}>Consumer Groups</div>
                    <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                        <input value={groupName} onChange={e => setGroupName(e.target.value)} placeholder="Group name" style={{ flex: 1, background: '#050510', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontSize: 12, outline: 'none' }} />
                        <button onClick={createGroup} style={{ padding: '8px 14px', background: 'rgba(74,158,255,0.15)', border: '1px solid rgba(74,158,255,0.35)', borderRadius: 8, color: '#4a9eff', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>Create</button>
                    </div>
                    <div style={{ marginBottom: 10 }}>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>Active: </span>
                        {groups.map(g => <span key={g} style={{ padding: '2px 8px', marginLeft: 6, borderRadius: 10, background: 'rgba(74,158,255,0.1)', border: '1px solid rgba(74,158,255,0.3)', color: '#4a9eff', fontSize: 11, fontWeight: 600 }}>{g}</span>)}
                    </div>
                    <input value={consumer} onChange={e => setConsumer(e.target.value)} placeholder="Consumer name" style={{ width: '100%', background: '#050510', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 12px', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono, monospace', fontSize: 12, outline: 'none', marginBottom: 8, boxSizing: 'border-box' }} />
                    <button onClick={readFromGroup} style={{ width: '100%', padding: '10px', background: 'linear-gradient(135deg,#4a9eff,#9b59f5)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 13 }}>
                        📥 XREADGROUP (read 3 messages)
                    </button>
                </div>
            </div>

            {/* Stream entries + pending */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#e34234' }}>📜 Stream Log (events:stream)</div>
                    <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {entries.length === 0 ? <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', padding: 20 }}>No entries yet</div> : entries.map(e => (
                            <motion.div key={e.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                                style={{ padding: '8px 12px', background: 'var(--bg-secondary)', border: '1px solid rgba(227,66,52,0.2)', borderRadius: 8 }}>
                                <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#e34234', marginBottom: 4 }}>{e.id}</div>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    {Object.entries(e.fields).map(([k, v]) => (
                                        <span key={k} style={{ fontSize: 11, fontFamily: 'JetBrains Mono, monospace', color: 'var(--text-secondary)' }}><span style={{ color: '#9b59f5' }}>{k}</span>=<span style={{ color: '#22d46a' }}>{v}</span></span>
                                    ))}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </div>

                <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 16 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12, color: '#ffd166' }}>⏳ Pending Messages (ACK required)</div>
                    <div style={{ maxHeight: 280, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        {pending.length === 0 ? <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', padding: 20 }}>Read messages via XREADGROUP to see pending list</div> : pending.map(e => (
                            <motion.div key={e.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                                style={{ padding: '8px 12px', background: 'rgba(255,209,102,0.06)', border: '1px solid rgba(255,209,102,0.2)', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <div>
                                    <div style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 10, color: '#ffd166', marginBottom: 2 }}>{e.id}</div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Consumer: {e.consumer}</div>
                                </div>
                                <button onClick={() => ackMessage(e.id)} style={{ padding: '4px 10px', background: 'rgba(34,212,106,0.15)', border: '1px solid rgba(34,212,106,0.35)', borderRadius: 6, color: '#22d46a', cursor: 'pointer', fontSize: 11, fontWeight: 700 }}>XACK</button>
                            </motion.div>
                        ))}
                    </div>
                </div>
            </div>
        </ModulePage>
    );
}
