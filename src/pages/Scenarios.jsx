import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';

const SCENARIOS = [
    { path: '/learn/8', emoji: '🔥', title: 'Cache Stampede', desc: 'Thundering herd when a popular key expires simultaneously for all users.', color: '#ff4757', tags: ['Caching', 'Concurrency'] },
    { path: '/learn/15', emoji: '🌡️', title: 'Hot Key Problem', desc: 'A single key under massive read traffic creating a bottleneck.', color: '#ff9f43', tags: ['Performance', 'Scaling'] },
    { path: '/learn/11', emoji: '💥', title: 'Master Failure', desc: 'Simulate Redis master crash and watch replica get auto-promoted.', color: '#22d46a', tags: ['HA', 'Replication'] },
    { path: '/learn/9', emoji: '📡', title: 'Real-Time Pub/Sub', desc: 'Set up publishers and subscribers across multiple channels.', color: '#4a9eff', tags: ['Messaging', 'Real-time'] },
    { path: '/learn/6', emoji: '🧠', title: 'Memory Pressure', desc: 'Fill memory and watch eviction policies in action.', color: '#9b59f5', tags: ['Memory', 'Eviction'] },
    { path: '/learn/13', emoji: '🛡️', title: 'Sentinel Failover', desc: 'Watch Sentinel vote and elect a new master automatically.', color: '#00d2ff', tags: ['HA', 'Sentinel'] },
    { path: '/learn/12', emoji: '🌐', title: 'Cluster Resharding', desc: 'Move hash slots between nodes as the cluster scales.', color: '#ffd166', tags: ['Cluster', 'Scaling'] },
    { path: '/learn/10', emoji: '🌊', title: 'Stream Consumer Groups', desc: 'Distribute stream messages across multiple consumer workers.', color: '#e34234', tags: ['Streams', 'Consumers'] },
];

export default function Scenarios() {
    return (
        <div style={{ padding: '28px 36px', maxWidth: 1100, margin: '0 auto' }}>
            <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}>
                <div style={{ marginBottom: 32 }}>
                    <h1 className="font-display" style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 8 }}>Scenarios</h1>
                    <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
                        Real-world Redis scenarios to explore. Each leads to an interactive simulation where you can experiment with the concept.
                    </p>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
                    {SCENARIOS.map(({ path, emoji, title, desc, color, tags }, i) => (
                        <motion.div key={path} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }}>
                            <NavLink to={path} style={{ textDecoration: 'none' }}>
                                <div className="module-card" style={{ background: 'var(--bg-card)', border: `1px solid ${color}25`, borderRadius: 14, padding: 22, cursor: 'pointer' }}
                                    onMouseEnter={e => { e.currentTarget.style.borderColor = `${color}60`; e.currentTarget.style.boxShadow = `0 4px 20px ${color}15`; }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor = `${color}25`; e.currentTarget.style.boxShadow = 'none'; }}>
                                    <div style={{ fontSize: 36, marginBottom: 12 }}>{emoji}</div>
                                    <div style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 18, color, marginBottom: 8 }}>{title}</div>
                                    <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 14 }}>{desc}</div>
                                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                                        {tags.map(tag => (
                                            <span key={tag} style={{ padding: '3px 10px', borderRadius: 20, background: `${color}12`, border: `1px solid ${color}30`, fontSize: 11, color, fontWeight: 600 }}>{tag}</span>
                                        ))}
                                    </div>
                                    <div style={{ marginTop: 14, fontSize: 12, color, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                                        Go to simulation →
                                    </div>
                                </div>
                            </NavLink>
                        </motion.div>
                    ))}
                </div>
            </motion.div>
        </div>
    );
}
