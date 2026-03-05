import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Editor from '@monaco-editor/react';
import useRedisStore from '../state/redisStore';
import { Terminal, Trash2, Download, ChevronRight, HelpCircle } from 'lucide-react';

const EXAMPLES = [
    'SET user:1 "John Doe"',
    'GET user:1',
    'SET counter 0',
    'INCR counter',
    'EXPIRE counter 30',
    'TTL counter',
    'LPUSH tasks "task1" "task2" "task3"',
    'LRANGE tasks 0 -1',
    'SADD tags "redis" "cache" "nosql"',
    'SMEMBERS tags',
    'ZADD scores 9800 alice 7600 bob',
    'ZRANGE scores 0 -1 WITHSCORES',
    'HSET user:profile name "Alice" age "28"',
    'HGETALL user:profile',
    'DBSIZE',
    'KEYS *',
    'INFO',
    'FLUSHDB',
];

const formatResult = (result) => {
    if (result === null || result === undefined) return '(nil)';
    if (Array.isArray(result)) {
        if (result.length === 0) return '(empty list or set)';
        return result.map((v, i) => `${i + 1}) "${v}"`).join('\n');
    }
    if (typeof result === 'number') return `(integer) ${result}`;
    if (result === 'OK') return 'OK';
    if (typeof result === 'string' && result.includes('\r\n')) {
        return result.split('\r\n').map(line => `  ${line}`).join('\n');
    }
    return `"${result}"`;
};

export default function CommandLab() {
    const [input, setInput] = useState('');
    const [output, setOutput] = useState([]);
    const outputRef = useRef(null);
    const execCommand = useRedisStore(s => s.execCommand);
    const commandHistory = useRedisStore(s => s.commandHistory);
    const exportHistory = useRedisStore(s => s.exportHistory);
    const keys = useRedisStore(s => s.keys);
    const [historyIdx, setHistoryIdx] = useState(-1);
    const [showExamples, setShowExamples] = useState(false);

    useEffect(() => {
        if (outputRef.current) outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }, [output]);

    const run = useCallback((cmd = input) => {
        if (!cmd.trim()) return;
        const result = execCommand(cmd.trim());
        setOutput(prev => [...prev, {
            command: cmd.trim(),
            result: result.ok ? formatResult(result.result) : null,
            error: result.error,
            time: new Date().toLocaleTimeString(),
        }]);
        setInput('');
        setHistoryIdx(-1);
    }, [input, execCommand]);

    const handleKey = (e) => {
        if (e.key === 'Enter') { run(); return; }
        if (e.key === 'ArrowUp') {
            e.preventDefault();
            const hist = commandHistory.map(h => h.command);
            const next = Math.min(historyIdx + 1, hist.length - 1);
            setHistoryIdx(next);
            setInput(hist[next] || '');
        }
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const next = Math.max(historyIdx - 1, -1);
            setHistoryIdx(next);
            setInput(next === -1 ? '' : commandHistory[next]?.command || '');
        }
    };

    const clear = () => setOutput([]);

    return (
        <div style={{ display: 'flex', height: '100%', gap: 0 }}>
            {/* Terminal panel */}
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: 20, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <Terminal size={20} style={{ color: '#e34234' }} />
                        <h1 style={{ fontFamily: 'Outfit, sans-serif', fontWeight: 700, fontSize: 20, color: 'var(--text-primary)' }}>Redis Command Lab</h1>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                        <button onClick={() => setShowExamples(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'rgba(74,158,255,0.1)', border: '1px solid rgba(74,158,255,0.3)', borderRadius: 8, color: '#4a9eff', cursor: 'pointer', fontSize: 13, fontWeight: 600 }}>
                            <HelpCircle size={14} /> Examples
                        </button>
                        <button onClick={exportHistory} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-secondary)', cursor: 'pointer', fontSize: 13 }}>
                            <Download size={14} /> Export
                        </button>
                        <button onClick={clear} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 14px', background: 'rgba(255,71,87,0.1)', border: '1px solid rgba(255,71,87,0.3)', borderRadius: 8, color: '#ff4757', cursor: 'pointer', fontSize: 13 }}>
                            <Trash2 size={14} /> Clear
                        </button>
                    </div>
                </div>

                {/* Output terminal */}
                <div ref={outputRef} className="terminal" style={{ flex: 1, overflowY: 'auto', padding: 16, marginBottom: 12, minHeight: 0 }}>
                    {output.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: 13, textAlign: 'center', marginTop: 40 }}>
                            <div style={{ fontSize: 40, marginBottom: 12 }}>⌨️</div>
                            <div>Type a Redis command below or pick an example</div>
                            <div style={{ marginTop: 8, fontSize: 12 }}>Try: <span style={{ color: '#ffd166' }}>SET greeting "Hello"</span> then <span style={{ color: '#ffd166' }}>GET greeting</span></div>
                        </div>
                    ) : (
                        <AnimatePresence>
                            {output.map((entry, i) => (
                                <motion.div key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} style={{ marginBottom: 10 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span style={{ color: '#e34234', fontWeight: 700 }}>127.0.0.1:6379&gt;</span>
                                        <span style={{ color: '#ffd166' }}>{entry.command}</span>
                                        <span style={{ color: 'var(--text-muted)', fontSize: 11, marginLeft: 'auto' }}>{entry.time}</span>
                                    </div>
                                    {entry.error ? (
                                        <div style={{ color: '#ff4757', marginTop: 2, paddingLeft: 20, fontSize: 13 }}>{entry.error}</div>
                                    ) : (
                                        <div style={{ color: '#22d46a', marginTop: 2, paddingLeft: 20, whiteSpace: 'pre-wrap', fontSize: 13 }}>{entry.result}</div>
                                    )}
                                </motion.div>
                            ))}
                        </AnimatePresence>
                    )}
                </div>

                {/* Input */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: '#050510', border: '1px solid var(--border-bright)', borderRadius: 8, padding: '8px 12px' }}>
                    <span style={{ color: '#e34234', fontWeight: 700, fontSize: 13, fontFamily: 'JetBrains Mono, monospace', whiteSpace: 'nowrap' }}>127.0.0.1:6379&gt;</span>
                    <input
                        value={input}
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={handleKey}
                        placeholder="Type a Redis command..."
                        autoFocus
                        style={{ flex: 1, background: 'none', border: 'none', outline: 'none', color: '#ffd166', fontFamily: 'JetBrains Mono, monospace', fontSize: 14, caretColor: '#ffd166' }}
                    />
                    <button onClick={() => run()} style={{ display: 'flex', alignItems: 'center', gap: 4, padding: '5px 12px', background: 'rgba(227,66,52,0.2)', border: '1px solid rgba(227,66,52,0.4)', borderRadius: 6, color: '#e34234', cursor: 'pointer', fontSize: 12, fontWeight: 600 }}>
                        Run <ChevronRight size={13} />
                    </button>
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>↑↓ for history · Enter to run · Ctrl+L to clear</div>
            </div>

            {/* Right panel: keyspace + examples */}
            <div style={{ width: 280, borderLeft: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
                {/* Examples */}
                <AnimatePresence>
                    {showExamples && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
                            <div style={{ padding: 16, borderBottom: '1px solid var(--border)' }}>
                                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Quick Examples</div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                    {EXAMPLES.map(ex => (
                                        <button key={ex} onClick={() => { setInput(ex); setShowExamples(false); }} style={{ textAlign: 'left', background: 'rgba(255,209,102,0.06)', border: '1px solid rgba(255,209,102,0.15)', borderRadius: 6, padding: '5px 10px', color: '#ffd166', cursor: 'pointer', fontSize: 11, fontFamily: 'JetBrains Mono, monospace' }}
                                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,209,102,0.12)'}
                                            onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,209,102,0.06)'}
                                        >{ex}</button>
                                    ))}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Keyspace */}
                <div style={{ flex: 1, padding: 16, overflowY: 'auto' }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 12, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Keyspace ({keys.length})</div>
                    {keys.length === 0 ? (
                        <div style={{ color: 'var(--text-muted)', fontSize: 12, textAlign: 'center', marginTop: 20 }}>No keys yet</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {keys.map(({ key, type, ttl, memoryBytes }) => {
                                const typeColors = { string: '#ffd166', list: '#4a9eff', set: '#22d46a', zset: '#ff9f43', hash: '#9b59f5', hyperloglog: '#00d2ff', stream: '#e34234' };
                                return (
                                    <div key={key} onClick={() => { setInput(`GET ${key}`); }} style={{ cursor: 'pointer', padding: '8px 10px', borderRadius: 8, background: 'var(--bg-card)', border: '1px solid var(--border)', transition: 'all 0.15s' }}
                                        onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-bright)'}
                                        onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                            <span style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: 12, color: 'var(--text-primary)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{key}</span>
                                            <span style={{ fontSize: 10, padding: '2px 6px', borderRadius: 4, background: `${typeColors[type]}18`, color: typeColors[type], fontWeight: 700, textTransform: 'uppercase' }}>{type}</span>
                                        </div>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4, fontSize: 10, color: 'var(--text-muted)' }}>
                                            <span>{ttl > 0 ? `TTL: ${ttl}s` : ttl === -1 ? 'No expiry' : 'Expired'}</span>
                                            <span>{memoryBytes}B</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
