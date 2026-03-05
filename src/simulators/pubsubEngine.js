/**
 * Pub/Sub Engine — Simulates Redis Publish/Subscribe
 */
export class PubSubEngine {
    constructor() {
        this.channels = new Map(); // channel -> Set of subscriber objects { id, name }
        this.messages = []; // { channel, message, publishedAt, publisherId }
        this._listeners = [];
    }

    onChange(fn) { this._listeners.push(fn); }
    _notify() { this._listeners.forEach(fn => fn(this.getSnapshot())); }

    getSnapshot() {
        return {
            channels: Object.fromEntries([...this.channels.entries()].map(([ch, subs]) => [ch, [...subs]])),
            messages: [...this.messages].slice(-50),
            channelCount: this.channels.size,
            subscriberCount: [...this.channels.values()].reduce((s, subs) => s + subs.size, 0),
        };
    }

    subscribe(clientId, clientName, ...channels) {
        channels.forEach(ch => {
            if (!this.channels.has(ch)) this.channels.set(ch, new Set());
            this.channels.get(ch).add({ id: clientId, name: clientName });
        });
        this._notify();
        return channels.map(ch => ({ channel: ch, subscriberCount: this.channels.get(ch).size }));
    }

    unsubscribe(clientId, ...channels) {
        const targets = channels.length ? channels : [...this.channels.keys()];
        targets.forEach(ch => {
            const subs = this.channels.get(ch);
            if (subs) {
                subs.forEach(s => { if (s.id === clientId) subs.delete(s); });
                if (subs.size === 0) this.channels.delete(ch);
            }
        });
        this._notify();
    }

    publish(publisherId, publisherName, channel, message) {
        const subs = this.channels.get(channel);
        const subscriberCount = subs ? subs.size : 0;
        const msg = {
            id: Date.now() + Math.random(),
            channel,
            message,
            publishedAt: Date.now(),
            publisherId,
            publisherName,
            deliveredTo: subs ? [...subs].map(s => s.name) : [],
        };
        this.messages.push(msg);
        if (this.messages.length > 200) this.messages.shift();
        this._notify();
        return subscriberCount;
    }

    psubscribe(clientId, clientName, pattern) {
        // pattern subscribe — store with * wildcard
        const ch = `__pattern__${pattern}`;
        if (!this.channels.has(ch)) this.channels.set(ch, new Set());
        this.channels.get(ch).add({ id: clientId, name: clientName, pattern });
        this._notify();
    }
}

export default PubSubEngine;
