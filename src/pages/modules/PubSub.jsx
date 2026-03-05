import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModulePage from '../../components/ModulePage';
import useRedisStore from '../../state/redisStore';

const CHANNELS = ['news', 'sports', 'tech', 'gaming'];
const CLIENT_COLORS = ['#e34234', '#4a9eff', '#22d46a', '#ff9f43', '#9b59f5', '#00d2ff'];

export default function PubSub() {
    const subscribe = useRedisStore(s => s.subscribe);
    const unsubscribe = useRedisStore(s => s.unsubscribe);
    const publish = useRedisStore(s => s.publish);
    const pubsubChannels = useRedisStore(s => s.pubsubChannels);
    const pubsubMessages = useRedisStore(s => s.pubsubMessages);

    const [clients, setClients] = useState([
        { id: 'c1', name: 'Client A', subscribed: [], color: CLIENT_COLORS[0] },
        { id: 'c2', name: 'Client B', subscribed: [], color: CLIENT_COLORS[1] },
        { id: 'c3', name: 'Client C', subscribed: [], color: CLIENT_COLORS[2] },
    ]);
    const [publishForm, setPublishForm] = useState({ channel: 'news', message: 'Breaking news!' });

    const toggleSub = (clientId, channel) => {
        const client = clients.find(c => c.id === clientId);
        if (!client) return;
        if (client.subscribed.includes(channel)) {
            unsubscribe(clientId, channel);
            setClients(prev => prev.map(c => c.id === clientId ? { ...c, subscribed: c.subscribed.filter(ch => ch !== channel) } : c));
        } else {
            subscribe(clientId, client.name, channel);
            setClients(prev => prev.map(c => c.id === clientId ? { ...c, subscribed: [...c.subscribed, channel] } : c));
        }
    };

    const doPublish = () => {
        if (!publishForm.message.trim()) return;
        publish('pub1', 'Publisher', publishForm.channel, publishForm.message);
    };

    const recentMessages = [...pubsubMessages].reverse().slice(0, 15);

    return (
        <ModulePage id={9} title="Redis Pub/Sub" level="Intermediate" description="Redis has a built-in publish/subscribe messaging system. Publishers send messages to channels; subscribers receive them in real time.">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
                {/* Clients */}
                <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: 'var(--text-secondary)' }}>Clients & Subscriptions</div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {clients.map(client => (
                            <div key={client.id} style={{ background: 'var(--bg-card)', border: `1px solid ${client.color}30`, borderRadius: 12, padding: 16 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                                    <div style={{ width: 10, height: 10, borderRadius: '50%', background: client.color }} />
                                    <span style={{ fontWeight: 700, fontSize: 14, color: client.color }}>{client.name}</span>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>{client.subscribed.length} channel(s)</span>
                                </div>
                                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                    {CHANNELS.map(channel => {
                                        const subbed = client.subscribed.includes(channel);
                                        return (
                                            <button key={channel} onClick={() => toggleSub(client.id, channel)} style={{
                                                padding: '5px 12px', borderRadius: 20,
                                                border: `1px solid ${subbed ? client.color : 'var(--border)'}`,
                                                background: subbed ? `${client.color}20` : 'var(--bg-secondary)',
                                                color: subbed ? client.color : 'var(--text-muted)',
                                                cursor: 'pointer', fontSize: 12, fontWeight: subbed ? 700 : 400, transition: 'all 0.15s',
                                            }}>
                                                {subbed ? '✓' : '+'} #{channel}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Publisher */}
                <div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12, color: 'var(--text-secondary)' }}>Publisher</div>
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18, marginBottom: 12 }}>
                        <div style={{ marginBottom: 10 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Channel</div>
                            <select value={publishForm.channel} onChange={e => setPublishForm(f => ({ ...f, channel: e.target.value }))} style={{ width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none' }}>
                                {CHANNELS.map(ch => <option key={ch} value={ch}>#{ch}</option>)}
                            </select>
                        </div>
                        <div style={{ marginBottom: 12 }}>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6 }}>Message</div>
                            <input value={publishForm.message} onChange={e => setPublishForm(f => ({ ...f, message: e.target.value }))} onKeyDown={e => e.key === 'Enter' && doPublish()} style={{ width: '100%', background: 'var(--bg-secondary)', border: '1px solid var(--border)', borderRadius: 8, padding: '9px 12px', color: 'var(--text-primary)', fontSize: 13, outline: 'none', boxSizing: 'border-box' }} />
                        </div>
                        <button onClick={doPublish} style={{ width: '100%', padding: '10px', background: 'linear-gradient(135deg,#e34234,#ff6b35)', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>
                            📤 PUBLISH
                        </button>
                    </div>

                    {/* Channel info */}
                    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 14 }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 10 }}>Active Channels</div>
                        {Object.entries(pubsubChannels).length === 0 ? (
                            <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>No active subscriptions yet</div>
                        ) : (
                            Object.entries(pubsubChannels).map(([ch, subs]) => (
                                <div key={ch} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid var(--border)', fontSize: 12 }}>
                                    <span style={{ color: '#4a9eff', fontWeight: 600 }}>#{ch}</span>
                                    <span style={{ color: 'var(--text-muted)' }}>{subs.length} subscriber(s)</span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Message feed */}
            <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, padding: 18 }}>
                <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 12 }}>📨 Message Feed</div>
                <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <AnimatePresence>
                        {recentMessages.length === 0 ? (
                            <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', padding: 20 }}>Subscribe some clients and publish messages to see the feed!</div>
                        ) : (
                            recentMessages.map(msg => {
                                const chColor = { news: '#e34234', sports: '#22d46a', tech: '#4a9eff', gaming: '#ff9f43' }[msg.channel] || '#9b59f5';
                                return (
                                    <motion.div key={msg.id} initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                                        style={{ display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', background: 'var(--bg-secondary)', borderRadius: 9, border: `1px solid ${chColor}20` }}>
                                        <span style={{ padding: '2px 8px', borderRadius: 10, background: `${chColor}20`, color: chColor, fontSize: 11, fontWeight: 700, whiteSpace: 'nowrap' }}>#{msg.channel}</span>
                                        <div style={{ flex: 1 }}>
                                            <div style={{ fontSize: 13, color: 'var(--text-primary)' }}>{msg.message}</div>
                                            {msg.deliveredTo.length > 0 && <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 3 }}>→ {msg.deliveredTo.join(', ')}</div>}
                                        </div>
                                        <span style={{ fontSize: 10, color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>{new Date(msg.publishedAt).toLocaleTimeString()}</span>
                                    </motion.div>
                                );
                            })
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </ModulePage>
    );
}
