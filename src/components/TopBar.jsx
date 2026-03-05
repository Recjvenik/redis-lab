import { NavLink } from 'react-router-dom';
import { motion } from 'framer-motion';
import useRedisStore from '../state/redisStore';
import { Menu, Zap, Database } from 'lucide-react';

export default function TopBar({ onMenuClick }) {
    const usedMemory = useRedisStore(s => s.usedMemory);
    const keys = useRedisStore(s => s.keys);
    const stats = useRedisStore(s => s.stats);

    const formatMem = (bytes) => {
        if (bytes < 1024) return `${bytes}B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
        return `${(bytes / 1024 / 1024).toFixed(2)}MB`;
    };

    const ops = stats.opsHistory?.length || 0;

    return (
        <div style={{
            height: 52, background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)',
            display: 'flex', alignItems: 'center', padding: '0 20px', gap: 16, flexShrink: 0,
        }}>
            <button
                onClick={onMenuClick}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)', padding: 6, borderRadius: 6, display: 'flex', alignItems: 'center' }}
            >
                <Menu size={18} />
            </button>

            <div style={{ height: 20, width: 1, background: 'var(--border)' }} />

            {/* Live stats */}
            <div style={{ display: 'flex', gap: 20, flex: 1 }}>
                <LiveStat icon={<Database size={13} />} label="Keys" value={keys.length} color="#22d46a" />
                <LiveStat icon={<Zap size={13} />} label="Ops/s" value={ops} color="#4a9eff" />
                <LiveStat icon={null} label="Memory" value={formatMem(usedMemory)} color="#ff9f43" />
                <LiveStat icon={null} label="Hits" value={stats.hits || 0} color="#9b59f5" />
            </div>

            {/* Status pill */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', background: 'rgba(34,212,106,0.1)', border: '1px solid rgba(34,212,106,0.3)', borderRadius: 9999, fontSize: 12, color: '#22d46a', fontWeight: 600, fontFamily: 'JetBrains Mono, monospace' }}>
                <motion.div
                    animate={{ opacity: [1, 0.3, 1] }}
                    transition={{ duration: 1.5, repeat: Infinity }}
                    style={{ width: 6, height: 6, borderRadius: '50%', background: '#22d46a' }}
                />
                RUNNING
            </div>
        </div>
    );
}

function LiveStat({ icon, label, value, color }) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {icon && <span style={{ color: 'var(--text-muted)' }}>{icon}</span>}
            <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{label}:</span>
            <motion.span
                key={value}
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                style={{ fontSize: 13, fontWeight: 700, color, fontFamily: 'JetBrains Mono, monospace' }}
            >
                {value}
            </motion.span>
        </div>
    );
}
