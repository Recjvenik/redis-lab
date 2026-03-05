import { motion } from 'framer-motion';
import ModulePage from '../../components/ModulePage';

const COMPARISONS = [
    {
        name: 'Redis vs Memcached',
        color: '#e34234',
        table: [
            ['Data Types', 'Strings, Lists, Sets, ZSets, Hash', 'Strings only'],
            ['Persistence', 'RDB + AOF', 'None (in-memory only)'],
            ['Replication', 'Master-replica + Sentinel', 'None built-in'],
            ['Pub/Sub', '✅ Built-in', '❌'],
            ['Cluster', '✅ Hash slots', '❌ Client-side only'],
            ['Use Case', 'Rich data structures, sessions, queues', 'Simple caching, high throughput'],
            ['Lua Scripts', '✅', '❌'],
            ['Transactions', '✅ MULTI/EXEC', '❌'],
        ],
        winner: 'Redis (more features)',
        winnerWhen: 'Need more than simple string caching',
        memcachedWhen: 'Extreme simplicity + horizontal scale',
    },
    {
        name: 'Redis vs MongoDB',
        color: '#22d46a',
        table: [
            ['Storage', 'RAM first', 'Disk first'],
            ['Query Language', 'Commands', 'MongoDB Query Language'],
            ['Data Model', 'Key-value + types', 'Documents (BSON/JSON)'],
            ['Speed', '⚡ Sub-ms', '~1-10ms'],
            ['Secondary Indexes', 'Limited', 'Rich indexes'],
            ['Aggregations', 'Limited', 'Powerful pipeline'],
            ['Best For', 'Cache, sessions, real-time', 'Primary database, complex queries'],
            ['Persistence', 'Optional', 'Always'],
        ],
        winner: 'Complementary tools',
        winnerWhen: 'Use Redis as cache in front of MongoDB',
        memcachedWhen: 'MongoDB for source of truth, Redis for speed',
    },
    {
        name: 'Redis vs Kafka (Streams)',
        color: '#4a9eff',
        table: [
            ['Message Retention', 'Limited (memory)', 'Unlimited (disk)'],
            ['Consumers', 'Consumer groups', 'Consumer groups'],
            ['Replay', 'Limited', 'Full replay from any offset'],
            ['Throughput', 'High', 'Extremely high (millions/s)'],
            ['Latency', 'Sub-ms', 'Low ms'],
            ['Ordering', 'Per stream', 'Per partition'],
            ['Use Case', 'Lightweight event log', 'Event sourcing, log aggregation'],
            ['Operations', 'Simple', 'Complex (partitions, brokers)'],
        ],
        winner: 'Kafka for large-scale events',
        winnerWhen: 'Need full replay history or millions of events/sec',
        memcachedWhen: 'Redis Streams for simpler, lighter use cases',
    },
];

export default function RedisVsOthers() {
    return (
        <ModulePage id={18} title="Redis vs Other Databases" level="Reference" description="Understand when to choose Redis over alternatives and how they complement each other in a modern stack.">
            <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
                {COMPARISONS.map(({ name, color, table, winner, winnerWhen, memcachedWhen }, gi) => (
                    <motion.div key={name} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: gi * 0.1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                            <div style={{ height: 3, width: 32, background: color, borderRadius: 9999 }} />
                            <h2 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 800, fontSize: 20, color }}>{name}</h2>
                        </div>

                        {/* Verdict */}
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
                            <div style={{ padding: '12px 16px', background: `${color}08`, border: `1px solid ${color}25`, borderRadius: 10 }}>
                                <div style={{ fontSize: 12, color, fontWeight: 700, marginBottom: 4 }}>⭐ Winner: {winner}</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>Choose when: {winnerWhen}</div>
                            </div>
                            <div style={{ padding: '12px 16px', background: 'rgba(136,136,170,0.06)', border: '1px solid rgba(136,136,170,0.2)', borderRadius: 10 }}>
                                <div style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 700, marginBottom: 4 }}>💡 Alternative</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>{memcachedWhen}</div>
                            </div>
                        </div>

                        <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 12, overflow: 'hidden' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                                <thead>
                                    <tr style={{ background: 'var(--bg-secondary)' }}>
                                        <th style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Feature</th>
                                        <th style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color: '#e34234', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Redis</th>
                                        <th style={{ padding: '10px 20px', textAlign: 'left', fontSize: 11, fontWeight: 700, color, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{name.split(' vs ')[1]}</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {table.map(([feat, redis, other]) => (
                                        <tr key={feat} style={{ borderTop: '1px solid var(--border)' }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-card-hover)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                                            <td style={{ padding: '10px 20px', fontSize: 13, color: 'var(--text-secondary)', fontWeight: 600 }}>{feat}</td>
                                            <td style={{ padding: '10px 20px', fontSize: 13, color: 'var(--text-primary)' }}>{redis}</td>
                                            <td style={{ padding: '10px 20px', fontSize: 13, color: 'var(--text-primary)' }}>{other}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </motion.div>
                ))}
            </div>
        </ModulePage>
    );
}
