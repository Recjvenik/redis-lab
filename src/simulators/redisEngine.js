/**
 * Redis Engine — Core in-browser simulation of Redis behavior
 * Simulates: key-value store, TTL, types, commands, eviction
 */

// Memory estimation helpers
const estimateSize = (value, type) => {
    if (type === 'string') return 64 + (typeof value === 'string' ? value.length * 2 : 8);
    if (type === 'list') return 64 + value.reduce((s, v) => s + v.length * 2 + 32, 0);
    if (type === 'set') return 64 + [...value].reduce((s, v) => s + v.length * 2 + 32, 0);
    if (type === 'zset') return 64 + Object.keys(value).reduce((s, v) => s + v.length * 2 + 40, 0);
    if (type === 'hash') return 64 + Object.entries(value).reduce((s, [k, v]) => s + k.length * 2 + v.length * 2 + 32, 0);
    if (type === 'stream') return 64 + value.length * 128;
    return 64;
};

export class RedisEngine {
    constructor() {
        this.store = new Map(); // key -> { type, value, ttl, createdAt, lastAccess, accessCount }
        this.maxMemory = 10 * 1024 * 1024; // 10 MB default
        this.evictionPolicy = 'allkeys-lru';
        this.usedMemory = 0;
        this.stats = {
            hits: 0,
            misses: 0,
            commands: 0,
            evictions: 0,
            expirations: 0,
            opsHistory: [],
            latencyHistory: [],
        };
        this._listeners = [];
        this._expirationTimer = null;
        this.startExpirationSweep();
    }

    // ─── Listeners ────────────────────────────────────────────────
    onChange(fn) { this._listeners.push(fn); }
    _notify() { this._listeners.forEach(fn => fn(this.getSnapshot())); }

    getSnapshot() {
        return {
            keys: this._getAllKeys(),
            usedMemory: this.usedMemory,
            stats: { ...this.stats },
        };
    }

    _getAllKeys() {
        const result = [];
        for (const [key, meta] of this.store.entries()) {
            const ttlMs = meta.ttl ? meta.ttl - Date.now() : null;
            result.push({
                key,
                type: meta.type,
                value: meta.value,
                ttl: ttlMs !== null ? Math.max(0, Math.ceil(ttlMs / 1000)) : -1,
                ttlMs,
                memoryBytes: meta.memoryBytes,
                createdAt: meta.createdAt,
                lastAccess: meta.lastAccess,
                accessCount: meta.accessCount,
            });
        }
        return result;
    }

    // ─── Expiration Sweep ─────────────────────────────────────────
    startExpirationSweep() {
        this._expirationTimer = setInterval(() => {
            const now = Date.now();
            for (const [key, meta] of this.store.entries()) {
                if (meta.ttl && meta.ttl <= now) {
                    this.usedMemory -= meta.memoryBytes;
                    this.store.delete(key);
                    this.stats.expirations++;
                }
            }
            this._notify();
        }, 250);
    }

    stop() {
        if (this._expirationTimer) clearInterval(this._expirationTimer);
    }

    // ─── Memory ───────────────────────────────────────────────────
    _recalcMemory() {
        this.usedMemory = 0;
        for (const meta of this.store.values()) {
            this.usedMemory += meta.memoryBytes;
        }
    }

    _checkEviction() {
        if (this.maxMemory === 0 || this.usedMemory <= this.maxMemory) return;
        if (this.evictionPolicy === 'noeviction') return;

        const now = Date.now();
        const entries = [...this.store.entries()];

        let candidates = entries;
        if (this.evictionPolicy.startsWith('volatile-')) {
            candidates = entries.filter(([, m]) => m.ttl !== null);
            if (candidates.length === 0) return;
        }

        let evictKey = null;
        if (this.evictionPolicy.includes('lru')) {
            candidates.sort((a, b) => a[1].lastAccess - b[1].lastAccess);
            evictKey = candidates[0][0];
        } else if (this.evictionPolicy.includes('lfu')) {
            candidates.sort((a, b) => a[1].accessCount - b[1].accessCount);
            evictKey = candidates[0][0];
        } else if (this.evictionPolicy.includes('ttl')) {
            candidates.sort((a, b) => (a[1].ttl || Infinity) - (b[1].ttl || Infinity));
            evictKey = candidates[0][0];
        } else {
            evictKey = candidates[Math.floor(Math.random() * candidates.length)][0];
        }

        if (evictKey) {
            const meta = this.store.get(evictKey);
            this.usedMemory -= meta.memoryBytes;
            this.store.delete(evictKey);
            this.stats.evictions++;
        }
    }

    _setKey(key, type, value) {
        const memoryBytes = estimateSize(value, type);
        const existing = this.store.get(key);
        if (existing) this.usedMemory -= existing.memoryBytes;

        this.store.set(key, {
            type,
            value,
            ttl: null,
            createdAt: Date.now(),
            lastAccess: Date.now(),
            accessCount: 1,
            memoryBytes,
        });
        this.usedMemory += memoryBytes;
        this._checkEviction();
    }

    _touchKey(key) {
        const meta = this.store.get(key);
        if (meta) {
            meta.lastAccess = Date.now();
            meta.accessCount++;
        }
    }

    _getKey(key) {
        const meta = this.store.get(key);
        if (!meta) return null;
        if (meta.ttl && meta.ttl <= Date.now()) {
            this.usedMemory -= meta.memoryBytes;
            this.store.delete(key);
            this.stats.expirations++;
            return null;
        }
        this._touchKey(key);
        return meta;
    }

    // ─── Command Executor ─────────────────────────────────────────
    exec(commandStr) {
        const start = performance.now();
        const tokens = this._tokenize(commandStr);
        if (!tokens.length) return { ok: false, result: '', error: 'Empty command' };

        const cmd = tokens[0].toUpperCase();
        const args = tokens.slice(1);
        this.stats.commands++;

        let result;
        try {
            result = this._dispatch(cmd, args);
            const latency = performance.now() - start;
            this.stats.latencyHistory.push(latency);
            if (this.stats.latencyHistory.length > 100) this.stats.latencyHistory.shift();
            this._recordOp();
            this._notify();
            return { ok: true, result, command: commandStr, cmd, args };
        } catch (e) {
            return { ok: false, result: '', error: e.message, command: commandStr };
        }
    }

    _recordOp() {
        const now = Date.now();
        this.stats.opsHistory.push(now);
        const cutoff = now - 1000;
        this.stats.opsHistory = this.stats.opsHistory.filter(t => t > cutoff);
    }

    _tokenize(input) {
        const tokens = [];
        let current = '';
        let inQuote = false;
        let quoteChar = '';
        for (let i = 0; i < input.length; i++) {
            const ch = input[i];
            if (inQuote) {
                if (ch === quoteChar) { inQuote = false; tokens.push(current); current = ''; }
                else current += ch;
            } else if (ch === '"' || ch === "'") { inQuote = true; quoteChar = ch; }
            else if (ch === ' ' || ch === '\t') { if (current) { tokens.push(current); current = ''; } }
            else current += ch;
        }
        if (current) tokens.push(current);
        return tokens;
    }

    _dispatch(cmd, args) {
        switch (cmd) {
            // ── Strings ──
            case 'SET': return this._SET(args);
            case 'GET': return this._GET(args);
            case 'GETSET': return this._GETSET(args);
            case 'MSET': return this._MSET(args);
            case 'MGET': return this._MGET(args);
            case 'INCR': return this._INCR(args);
            case 'INCRBY': return this._INCRBY(args);
            case 'DECR': return this._DECR(args);
            case 'DECRBY': return this._DECRBY(args);
            case 'APPEND': return this._APPEND(args);
            case 'STRLEN': return this._STRLEN(args);
            case 'SETNX': return this._SETNX(args);
            case 'SETEX': return this._SETEX(args);
            case 'GETRANGE': return this._GETRANGE(args);
            // ── Keys ──
            case 'DEL': return this._DEL(args);
            case 'EXISTS': return this._EXISTS(args);
            case 'EXPIRE': return this._EXPIRE(args);
            case 'EXPIREAT': return this._EXPIREAT(args);
            case 'TTL': return this._TTL(args);
            case 'PTTL': return this._PTTL(args);
            case 'PERSIST': return this._PERSIST(args);
            case 'KEYS': return this._KEYS(args);
            case 'TYPE': return this._TYPE(args);
            case 'RENAME': return this._RENAME(args);
            case 'RANDOMKEY': return this._RANDOMKEY();
            case 'SCAN': return this._SCAN(args);
            case 'FLUSHDB': return this._FLUSHDB();
            case 'DBSIZE': return this._DBSIZE();
            // ── Lists ──
            case 'LPUSH': return this._LPUSH(args);
            case 'RPUSH': return this._RPUSH(args);
            case 'LPOP': return this._LPOP(args);
            case 'RPOP': return this._RPOP(args);
            case 'LRANGE': return this._LRANGE(args);
            case 'LLEN': return this._LLEN(args);
            case 'LINDEX': return this._LINDEX(args);
            case 'LSET': return this._LSET(args);
            case 'LINSERT': return this._LINSERT(args);
            case 'LREM': return this._LREM(args);
            // ── Sets ──
            case 'SADD': return this._SADD(args);
            case 'SREM': return this._SREM(args);
            case 'SMEMBERS': return this._SMEMBERS(args);
            case 'SCARD': return this._SCARD(args);
            case 'SISMEMBER': return this._SISMEMBER(args);
            case 'SUNION': return this._SUNION(args);
            case 'SINTER': return this._SINTER(args);
            case 'SDIFF': return this._SDIFF(args);
            case 'SPOP': return this._SPOP(args);
            // ── Sorted Sets ──
            case 'ZADD': return this._ZADD(args);
            case 'ZREM': return this._ZREM(args);
            case 'ZRANGE': return this._ZRANGE(args);
            case 'ZREVRANGE': return this._ZREVRANGE(args);
            case 'ZRANK': return this._ZRANK(args);
            case 'ZREVRANK': return this._ZREVRANK(args);
            case 'ZSCORE': return this._ZSCORE(args);
            case 'ZCARD': return this._ZCARD(args);
            case 'ZINCRBY': return this._ZINCRBY(args);
            case 'ZCOUNT': return this._ZCOUNT(args);
            case 'ZRANGEBYSCORE': return this._ZRANGEBYSCORE(args);
            // ── Hashes ──
            case 'HSET': return this._HSET(args);
            case 'HGET': return this._HGET(args);
            case 'HMSET': return this._HMSET(args);
            case 'HMGET': return this._HMGET(args);
            case 'HGETALL': return this._HGETALL(args);
            case 'HDEL': return this._HDEL(args);
            case 'HKEYS': return this._HKEYS(args);
            case 'HVALS': return this._HVALS(args);
            case 'HLEN': return this._HLEN(args);
            case 'HEXISTS': return this._HEXISTS(args);
            case 'HINCRBY': return this._HINCRBY(args);
            // ── HyperLogLog ──
            case 'PFADD': return this._PFADD(args);
            case 'PFCOUNT': return this._PFCOUNT(args);
            // ── Info ──
            case 'INFO': return this._INFO();
            case 'PING': return 'PONG';
            case 'ECHO': return args.join(' ');
            case 'SELECT': return 'OK';
            case 'COMMAND': return 'OK';
            default:
                throw new Error(`ERR unknown command '${cmd}'`);
        }
    }

    // ═══ Command Implementations ══════════════════════════════════

    _SET(args) {
        if (args.length < 2) throw new Error('ERR wrong number of arguments for SET');
        const [key, value, ...opts] = args;
        this._setKey(key, 'string', value);
        // Handle EX, PX, NX, XX options
        for (let i = 0; i < opts.length; i++) {
            if (opts[i].toUpperCase() === 'EX') {
                const secs = parseInt(opts[i + 1]);
                this.store.get(key).ttl = Date.now() + secs * 1000;
                i++;
            } else if (opts[i].toUpperCase() === 'PX') {
                const ms = parseInt(opts[i + 1]);
                this.store.get(key).ttl = Date.now() + ms;
                i++;
            }
        }
        return 'OK';
    }
    _GET(args) {
        if (!args[0]) throw new Error('ERR wrong number of arguments for GET');
        const meta = this._getKey(args[0]);
        if (!meta) { this.stats.misses++; return '(nil)'; }
        if (meta.type !== 'string') throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
        this.stats.hits++;
        return meta.value;
    }
    _GETSET(args) {
        const old = this._GET([args[0]]);
        this._SET(args);
        return old;
    }
    _MSET(args) {
        if (args.length % 2 !== 0) throw new Error('ERR wrong number of arguments for MSET');
        for (let i = 0; i < args.length; i += 2) this._setKey(args[i], 'string', args[i + 1]);
        return 'OK';
    }
    _MGET(args) {
        return args.map(k => { const m = this._getKey(k); return m ? m.value : '(nil)'; });
    }
    _INCR(args) { return this._incrBy(args[0], 1); }
    _INCRBY(args) { return this._incrBy(args[0], parseInt(args[1])); }
    _DECR(args) { return this._incrBy(args[0], -1); }
    _DECRBY(args) { return this._incrBy(args[0], -parseInt(args[1])); }
    _incrBy(key, delta) {
        const meta = this._getKey(key);
        const val = meta ? parseInt(meta.value) : 0;
        if (meta && isNaN(val)) throw new Error('ERR value is not an integer or out of range');
        const newVal = (val + delta).toString();
        this._setKey(key, 'string', newVal);
        if (meta && meta.ttl) this.store.get(key).ttl = meta.ttl;
        return (val + delta);
    }
    _APPEND(args) {
        const meta = this._getKey(args[0]);
        const current = meta ? meta.value : '';
        this._setKey(args[0], 'string', current + args[1]);
        return (current + args[1]).length;
    }
    _STRLEN(args) {
        const meta = this._getKey(args[0]);
        return meta ? meta.value.length : 0;
    }
    _SETNX(args) {
        if (this.store.has(args[0])) return 0;
        this._SET(args);
        return 1;
    }
    _SETEX(args) {
        this._SET([args[0], args[2]]);
        this.store.get(args[0]).ttl = Date.now() + parseInt(args[1]) * 1000;
        return 'OK';
    }
    _GETRANGE(args) {
        const meta = this._getKey(args[0]);
        if (!meta) return '';
        const s = parseInt(args[1]), e = parseInt(args[2]);
        return meta.value.slice(s, e === -1 ? undefined : e + 1);
    }

    // Keys
    _DEL(args) {
        let count = 0;
        for (const k of args) {
            const meta = this.store.get(k);
            if (meta) { this.usedMemory -= meta.memoryBytes; this.store.delete(k); count++; }
        }
        return count;
    }
    _EXISTS(args) { return args.filter(k => this._getKey(k) !== null).length; }
    _EXPIRE(args) {
        const meta = this.store.get(args[0]);
        if (!meta) return 0;
        meta.ttl = Date.now() + parseInt(args[1]) * 1000;
        return 1;
    }
    _EXPIREAT(args) {
        const meta = this.store.get(args[0]);
        if (!meta) return 0;
        meta.ttl = parseInt(args[1]) * 1000;
        return 1;
    }
    _TTL(args) {
        const meta = this.store.get(args[0]);
        if (!meta) return -2;
        if (!meta.ttl) return -1;
        const remaining = Math.ceil((meta.ttl - Date.now()) / 1000);
        return remaining > 0 ? remaining : -2;
    }
    _PTTL(args) {
        const meta = this.store.get(args[0]);
        if (!meta) return -2;
        if (!meta.ttl) return -1;
        const remaining = meta.ttl - Date.now();
        return remaining > 0 ? remaining : -2;
    }
    _PERSIST(args) {
        const meta = this.store.get(args[0]);
        if (!meta || !meta.ttl) return 0;
        meta.ttl = null;
        return 1;
    }
    _KEYS(args) {
        const pattern = (args[0] || '*').replace(/\*/g, '.*').replace(/\?/g, '.');
        const re = new RegExp('^' + pattern + '$');
        return [...this.store.keys()].filter(k => re.test(k));
    }
    _TYPE(args) {
        const meta = this._getKey(args[0]);
        if (!meta) return 'none';
        return meta.type === 'zset' ? 'zset' : meta.type;
    }
    _RENAME(args) {
        const meta = this.store.get(args[0]);
        if (!meta) throw new Error('ERR no such key');
        this.store.set(args[1], meta);
        this.store.delete(args[0]);
        return 'OK';
    }
    _RANDOMKEY() {
        const keys = [...this.store.keys()];
        return keys.length ? keys[Math.floor(Math.random() * keys.length)] : '(nil)';
    }
    _SCAN(args) {
        const cursor = parseInt(args[0]) || 0;
        const keys = [...this.store.keys()];
        const page = keys.slice(cursor, cursor + 10);
        const next = cursor + 10 >= keys.length ? 0 : cursor + 10;
        return [next, page];
    }
    _FLUSHDB() {
        this.store.clear();
        this.usedMemory = 0;
        return 'OK';
    }
    _DBSIZE() { return this.store.size; }

    // Lists
    _getList(key, create = false) {
        let meta = this._getKey(key);
        if (!meta) {
            if (!create) return null;
            this._setKey(key, 'list', []);
            meta = this.store.get(key);
        }
        if (meta.type !== 'list') throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
        return meta;
    }
    _LPUSH(args) {
        const [key, ...vals] = args;
        const meta = this._getList(key, true);
        meta.value.unshift(...vals.reverse());
        meta.memoryBytes = estimateSize(meta.value, 'list');
        this._recalcMemory();
        return meta.value.length;
    }
    _RPUSH(args) {
        const [key, ...vals] = args;
        const meta = this._getList(key, true);
        meta.value.push(...vals);
        meta.memoryBytes = estimateSize(meta.value, 'list');
        this._recalcMemory();
        return meta.value.length;
    }
    _LPOP(args) {
        const meta = this._getList(args[0]);
        if (!meta || meta.value.length === 0) return '(nil)';
        const val = meta.value.shift();
        if (meta.value.length === 0) { this.usedMemory -= meta.memoryBytes; this.store.delete(args[0]); }
        else { meta.memoryBytes = estimateSize(meta.value, 'list'); this._recalcMemory(); }
        return val;
    }
    _RPOP(args) {
        const meta = this._getList(args[0]);
        if (!meta || meta.value.length === 0) return '(nil)';
        const val = meta.value.pop();
        if (meta.value.length === 0) { this.usedMemory -= meta.memoryBytes; this.store.delete(args[0]); }
        else { meta.memoryBytes = estimateSize(meta.value, 'list'); this._recalcMemory(); }
        return val;
    }
    _LRANGE(args) {
        const meta = this._getList(args[0]);
        if (!meta) return [];
        const s = parseInt(args[1]), e = parseInt(args[2]);
        const end = e < 0 ? meta.value.length + e + 1 : e + 1;
        return meta.value.slice(s, end);
    }
    _LLEN(args) { const m = this._getList(args[0]); return m ? m.value.length : 0; }
    _LINDEX(args) { const m = this._getList(args[0]); return m ? m.value[parseInt(args[1])] ?? '(nil)' : '(nil)'; }
    _LSET(args) {
        const m = this._getList(args[0]);
        if (!m) throw new Error('ERR no such key');
        m.value[parseInt(args[1])] = args[2];
        return 'OK';
    }
    _LINSERT(args) {
        const m = this._getList(args[0]);
        if (!m) return -1;
        const pivot = args[2], val = args[3];
        const idx = m.value.indexOf(pivot);
        if (idx === -1) return -1;
        m.value.splice(args[1].toUpperCase() === 'BEFORE' ? idx : idx + 1, 0, val);
        return m.value.length;
    }
    _LREM(args) {
        const m = this._getList(args[0]);
        if (!m) return 0;
        const count = parseInt(args[1]), val = args[2];
        let removed = 0;
        m.value = m.value.filter(v => { if (v === val && (count === 0 || removed < Math.abs(count))) { removed++; return false; } return true; });
        return removed;
    }

    // Sets
    _getSet(key, create = false) {
        let meta = this._getKey(key);
        if (!meta) {
            if (!create) return null;
            this._setKey(key, 'set', new Set());
            meta = this.store.get(key);
        }
        if (meta.type !== 'set') throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
        return meta;
    }
    _SADD(args) {
        const [key, ...members] = args;
        const meta = this._getSet(key, true);
        let added = 0;
        members.forEach(m => { if (!meta.value.has(m)) { meta.value.add(m); added++; } });
        meta.memoryBytes = estimateSize(meta.value, 'set');
        this._recalcMemory();
        return added;
    }
    _SREM(args) {
        const [key, ...members] = args;
        const meta = this._getSet(key);
        if (!meta) return 0;
        let removed = 0;
        members.forEach(m => { if (meta.value.delete(m)) removed++; });
        return removed;
    }
    _SMEMBERS(args) { const m = this._getSet(args[0]); return m ? [...m.value] : []; }
    _SCARD(args) { const m = this._getSet(args[0]); return m ? m.value.size : 0; }
    _SISMEMBER(args) { const m = this._getSet(args[0]); return m && m.value.has(args[1]) ? 1 : 0; }
    _SUNION(args) {
        const result = new Set();
        for (const k of args) { const m = this._getSet(k); if (m) m.value.forEach(v => result.add(v)); }
        return [...result];
    }
    _SINTER(args) {
        if (!args.length) return [];
        const sets = args.map(k => { const m = this._getSet(k); return m ? m.value : new Set(); });
        return [...sets[0]].filter(v => sets.every(s => s.has(v)));
    }
    _SDIFF(args) {
        if (!args.length) return [];
        const first = this._getSet(args[0]);
        if (!first) return [];
        const rest = args.slice(1).map(k => { const m = this._getSet(k); return m ? m.value : new Set(); });
        return [...first.value].filter(v => !rest.some(s => s.has(v)));
    }
    _SPOP(args) {
        const m = this._getSet(args[0]);
        if (!m || m.value.size === 0) return '(nil)';
        const val = [...m.value][0];
        m.value.delete(val);
        return val;
    }

    // Sorted Sets — stored as { member: score }
    _getZSet(key, create = false) {
        let meta = this._getKey(key);
        if (!meta) {
            if (!create) return null;
            this._setKey(key, 'zset', {});
            meta = this.store.get(key);
        }
        if (meta.type !== 'zset') throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
        return meta;
    }
    _ZADD(args) {
        let idx = 0;
        // skip optional flags
        while (['NX', 'XX', 'GT', 'LT', 'CH'].includes(args[idx]?.toUpperCase())) idx++;
        const key = args[idx++]; // key comes after options... but actually ZADD key [options] score member
        // Correct parsing: ZADD key score member [score member ...]
        // Re-parse properly
        const realKey = args[0];
        let startIdx = 1;
        while (['NX', 'XX', 'GT', 'LT', 'CH', 'INCR'].includes(args[startIdx]?.toUpperCase())) startIdx++;
        const meta = this._getZSet(realKey, true);
        let added = 0;
        for (let i = startIdx; i < args.length; i += 2) {
            const score = parseFloat(args[i]), member = args[i + 1];
            if (!meta.value[member]) added++;
            meta.value[member] = score;
        }
        meta.memoryBytes = estimateSize(meta.value, 'zset');
        this._recalcMemory();
        return added;
    }
    _ZREM(args) {
        const m = this._getZSet(args[0]); if (!m) return 0;
        let removed = 0;
        for (let i = 1; i < args.length; i++) { if (args[i] in m.value) { delete m.value[args[i]]; removed++; } }
        return removed;
    }
    _sortedEntries(meta) {
        return Object.entries(meta.value).sort((a, b) => a[1] - b[1]);
    }
    _ZRANGE(args) {
        const m = this._getZSet(args[0]); if (!m) return [];
        const entries = this._sortedEntries(m);
        const s = parseInt(args[1]), e = parseInt(args[2]);
        const end = e < 0 ? entries.length + e + 1 : e + 1;
        const slice = entries.slice(s, end);
        if (args[3]?.toUpperCase() === 'WITHSCORES') return slice.flatMap(([k, v]) => [k, v]);
        return slice.map(([k]) => k);
    }
    _ZREVRANGE(args) {
        const m = this._getZSet(args[0]); if (!m) return [];
        const entries = this._sortedEntries(m).reverse();
        const s = parseInt(args[1]), e = parseInt(args[2]);
        const end = e < 0 ? entries.length + e + 1 : e + 1;
        return entries.slice(s, end).map(([k]) => k);
    }
    _ZRANK(args) {
        const m = this._getZSet(args[0]); if (!m) return '(nil)';
        const idx = this._sortedEntries(m).findIndex(([k]) => k === args[1]);
        return idx === -1 ? '(nil)' : idx;
    }
    _ZREVRANK(args) {
        const m = this._getZSet(args[0]); if (!m) return '(nil)';
        const entries = this._sortedEntries(m).reverse();
        const idx = entries.findIndex(([k]) => k === args[1]);
        return idx === -1 ? '(nil)' : idx;
    }
    _ZSCORE(args) {
        const m = this._getZSet(args[0]); if (!m) return '(nil)';
        return m.value[args[1]] ?? '(nil)';
    }
    _ZCARD(args) { const m = this._getZSet(args[0]); return m ? Object.keys(m.value).length : 0; }
    _ZINCRBY(args) {
        const m = this._getZSet(args[0], true);
        m.value[args[2]] = (m.value[args[2]] || 0) + parseFloat(args[1]);
        return m.value[args[2]];
    }
    _ZCOUNT(args) {
        const m = this._getZSet(args[0]); if (!m) return 0;
        const min = parseFloat(args[1]), max = parseFloat(args[2]);
        return Object.values(m.value).filter(s => s >= min && s <= max).length;
    }
    _ZRANGEBYSCORE(args) {
        const m = this._getZSet(args[0]); if (!m) return [];
        const min = parseFloat(args[1]), max = parseFloat(args[2]);
        return this._sortedEntries(m).filter(([, s]) => s >= min && s <= max).map(([k]) => k);
    }

    // Hashes
    _getHash(key, create = false) {
        let meta = this._getKey(key);
        if (!meta) {
            if (!create) return null;
            this._setKey(key, 'hash', {});
            meta = this.store.get(key);
        }
        if (meta.type !== 'hash') throw new Error('WRONGTYPE Operation against a key holding the wrong kind of value');
        return meta;
    }
    _HSET(args) {
        const key = args[0];
        const meta = this._getHash(key, true);
        let added = 0;
        for (let i = 1; i < args.length; i += 2) {
            if (!meta.value[args[i]]) added++;
            meta.value[args[i]] = args[i + 1];
        }
        meta.memoryBytes = estimateSize(meta.value, 'hash');
        this._recalcMemory();
        return added;
    }
    _HGET(args) { const m = this._getHash(args[0]); return m ? (m.value[args[1]] ?? '(nil)') : '(nil)'; }
    _HMSET(args) { return this._HSET(args); }
    _HMGET(args) { const m = this._getHash(args[0]); return args.slice(1).map(k => m ? (m.value[k] ?? '(nil)') : '(nil)'); }
    _HGETALL(args) {
        const m = this._getHash(args[0]);
        if (!m) return [];
        return Object.entries(m.value).flatMap(([k, v]) => [k, v]);
    }
    _HDEL(args) {
        const m = this._getHash(args[0]); if (!m) return 0;
        let removed = 0;
        for (let i = 1; i < args.length; i++) { if (args[i] in m.value) { delete m.value[args[i]]; removed++; } }
        return removed;
    }
    _HKEYS(args) { const m = this._getHash(args[0]); return m ? Object.keys(m.value) : []; }
    _HVALS(args) { const m = this._getHash(args[0]); return m ? Object.values(m.value) : []; }
    _HLEN(args) { const m = this._getHash(args[0]); return m ? Object.keys(m.value).length : 0; }
    _HEXISTS(args) { const m = this._getHash(args[0]); return m && args[1] in m.value ? 1 : 0; }
    _HINCRBY(args) {
        const m = this._getHash(args[0], true);
        m.value[args[1]] = ((parseInt(m.value[args[1]]) || 0) + parseInt(args[2])).toString();
        return parseInt(m.value[args[1]]);
    }

    // HyperLogLog (simulated with Set)
    _getPfStore(key, create = false) {
        let meta = this._getKey(key);
        if (!meta) {
            if (!create) return null;
            this._setKey(key, 'hyperloglog', new Set());
            meta = this.store.get(key);
        }
        return meta;
    }
    _PFADD(args) {
        const [key, ...elements] = args;
        const meta = this._getPfStore(key, true);
        const before = meta.value.size;
        elements.forEach(e => meta.value.add(e));
        return meta.value.size > before ? 1 : 0;
    }
    _PFCOUNT(args) {
        let total = new Set();
        for (const k of args) {
            const m = this._getKey(k);
            if (m) m.value.forEach(v => total.add(v));
        }
        return total.size;
    }

    _INFO() {
        return [
            `# Server`,
            `redis_version:7.0.0-browser-sim`,
            `# Keyspace`,
            `db0:keys=${this.store.size},expires=${[...this.store.values()].filter(m => m.ttl).length}`,
            `# Memory`,
            `used_memory:${this.usedMemory}`,
            `maxmemory:${this.maxMemory}`,
            `maxmemory_policy:${this.evictionPolicy}`,
            `# Stats`,
            `total_commands_processed:${this.stats.commands}`,
            `keyspace_hits:${this.stats.hits}`,
            `keyspace_misses:${this.stats.misses}`,
            `evicted_keys:${this.stats.evictions}`,
            `expired_keys:${this.stats.expirations}`,
        ].join('\r\n');
    }
}

export default RedisEngine;
