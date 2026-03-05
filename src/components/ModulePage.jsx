import { motion } from 'framer-motion';
import { NavLink } from 'react-router-dom';
import useRedisStore from '../state/redisStore';
import { ChevronRight, CheckCircle2, ArrowLeft, ArrowRight } from 'lucide-react';

const levelColors = { Beginner: '#22d46a', Intermediate: '#ffd166', Advanced: '#ff9f43', Reference: '#4a9eff' };
const levelBg = { Beginner: 'rgba(34,212,106,0.1)', Intermediate: 'rgba(255,209,102,0.1)', Advanced: 'rgba(255,159,67,0.1)', Reference: 'rgba(74,158,255,0.1)' };

export default function ModulePage({ id, title, level, description, children }) {
    const completeModule = useRedisStore(s => s.completeModule);
    const completedModules = useRedisStore(s => s.completedModules);
    const done = completedModules.includes(id);
    const prev = id > 1 ? `/learn/${id - 1}` : null;
    const next = id < 18 ? `/learn/${id + 1}` : null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            style={{ padding: '28px 36px', maxWidth: 1100, margin: '0 auto' }}
        >
            {/* Header */}
            <div style={{ marginBottom: 28 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--bg-card)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, fontSize: 14, color: 'var(--text-muted)' }}>
                            {String(id).padStart(2, '0')}
                        </div>
                        <div>
                            <h1 className="font-display" style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--text-primary)', lineHeight: 1.2 }}>{title}</h1>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
                                <span style={{ padding: '2px 10px', borderRadius: 6, background: levelBg[level], color: levelColors[level], fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>{level}</span>
                                {done && <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#22d46a', fontSize: 12, fontWeight: 600 }}><CheckCircle2 size={13} /> Completed</span>}
                            </div>
                        </div>
                    </div>

                    {!done && (
                        <button onClick={() => completeModule(id)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '9px 18px', background: 'linear-gradient(135deg, #e34234, #ff6b35)', border: 'none', borderRadius: 10, color: 'white', cursor: 'pointer', fontWeight: 700, fontSize: 14 }}>
                            Mark Complete <CheckCircle2 size={15} />
                        </button>
                    )}
                </div>

                {description && (
                    <div style={{ padding: '14px 20px', background: 'rgba(227,66,52,0.06)', border: '1px solid rgba(227,66,52,0.2)', borderRadius: 10, color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6 }}>
                        {description}
                    </div>
                )}
            </div>

            {/* Content */}
            {children}

            {/* Navigation */}
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 36, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
                {prev ? (
                    <NavLink to={prev} style={{ textDecoration: 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 10, color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 14, transition: 'all 0.15s' }}
                            onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
                            onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                        ><ArrowLeft size={15} /> Previous</div>
                    </NavLink>
                ) : <div />}
                {next && (
                    <NavLink to={next} style={{ textDecoration: 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 18px', background: 'linear-gradient(135deg, #e34234, #ff6b35)', border: 'none', borderRadius: 10, color: 'white', cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>
                            Next Module <ArrowRight size={15} />
                        </div>
                    </NavLink>
                )}
            </div>
        </motion.div>
    );
}
