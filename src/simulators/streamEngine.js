/**
 * Stream Engine — Simulates Redis Streams (XADD, XREAD, consumer groups)
 */
export class StreamEngine {
    constructor() {
        this.streams = new Map(); // streamKey -> { entries: [], groups: {} }
        this._listeners = [];
        this._seqCounters = new Map();
    }

    onChange(fn) { this._listeners.push(fn); }
    _notify() { this._listeners.forEach(fn => fn(this.getSnapshot())); }

    getSnapshot() {
        const result = {};
        for (const [key, stream] of this.streams.entries()) {
            result[key] = {
                length: stream.entries.length,
                entries: stream.entries.slice(-20),
                groups: Object.fromEntries(
                    Object.entries(stream.groups).map(([g, data]) => [g, {
                        ...data,
                        pending: data.pending.length,
                    }])
                ),
            };
        }
        return result;
    }

    _generateId(streamKey) {
        const ts = Date.now();
        const prev = this._seqCounters.get(streamKey) || { ts: 0, seq: 0 };
        const seq = ts === prev.ts ? prev.seq + 1 : 0;
        this._seqCounters.set(streamKey, { ts, seq });
        return `${ts}-${seq}`;
    }

    xadd(streamKey, fields, id = '*') {
        if (!this.streams.has(streamKey)) {
            this.streams.set(streamKey, { entries: [], groups: {} });
        }
        const stream = this.streams.get(streamKey);
        const entryId = id === '*' ? this._generateId(streamKey) : id;
        const entry = { id: entryId, fields, timestamp: Date.now() };
        stream.entries.push(entry);
        // Deliver to consumer groups
        Object.values(stream.groups).forEach(group => {
            group.pending.push({ ...entry, consumer: null });
        });
        this._notify();
        return entryId;
    }

    xread(streamKey, count = 10, fromId = '0') {
        const stream = this.streams.get(streamKey);
        if (!stream) return [];
        return stream.entries.filter(e => e.id > fromId).slice(0, count);
    }

    xgroupCreate(streamKey, groupName, startId = '$') {
        if (!this.streams.has(streamKey)) {
            this.streams.set(streamKey, { entries: [], groups: {} });
        }
        const stream = this.streams.get(streamKey);
        stream.groups[groupName] = { name: groupName, consumers: new Set(), pending: [], lastDelivered: startId };
        this._notify();
        return 'OK';
    }

    xreadgroup(streamKey, groupName, consumerName, count = 1) {
        const stream = this.streams.get(streamKey);
        if (!stream || !stream.groups[groupName]) return [];
        const group = stream.groups[groupName];
        group.consumers.add(consumerName);
        const toDeliver = group.pending.filter(e => !e.consumer).slice(0, count);
        toDeliver.forEach(e => { e.consumer = consumerName; e.deliveredAt = Date.now(); });
        this._notify();
        return toDeliver;
    }

    xack(streamKey, groupName, ...ids) {
        const stream = this.streams.get(streamKey);
        if (!stream || !stream.groups[groupName]) return 0;
        const group = stream.groups[groupName];
        const idSet = new Set(ids);
        const before = group.pending.length;
        group.pending = group.pending.filter(e => !idSet.has(e.id) || !e.consumer);
        this._notify();
        return before - group.pending.length;
    }
}

export default StreamEngine;
