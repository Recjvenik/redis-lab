/**
 * Cluster Engine — Simulates Redis Cluster with hash slots
 * 16384 slots distributed across nodes
 */

// CRC16 implementation for hash slot calculation
function crc16(str) {
    let crc = 0;
    for (let i = 0; i < str.length; i++) {
        crc = ((crc << 8) ^ CRC16_TABLE[((crc >> 8) ^ str.charCodeAt(i)) & 0xFF]) & 0xFFFF;
    }
    return crc;
}

const CRC16_TABLE = (() => {
    const table = [];
    for (let i = 0; i < 256; i++) {
        let crc = i << 8;
        for (let j = 0; j < 8; j++) {
            crc = (crc & 0x8000) ? ((crc << 1) ^ 0x1021) : (crc << 1);
        }
        table.push(crc & 0xFFFF);
    }
    return table;
})();

export const TOTAL_SLOTS = 16384;

export class ClusterEngine {
    constructor() {
        this.nodes = new Map(); // nodeId -> { id, host, port, role, slots, status }
        this.slotOwnership = new Array(TOTAL_SLOTS).fill(null); // slot -> nodeId
        this._listeners = [];
        this._nodeCounter = 0;
    }

    onChange(fn) { this._listeners.push(fn); }
    _notify() { this._listeners.forEach(fn => fn(this.getSnapshot())); }

    getSnapshot() {
        return {
            nodes: [...this.nodes.values()],
            slotOwnership: [...this.slotOwnership],
            totalSlots: TOTAL_SLOTS,
        };
    }

    /** Add a node and distribute slots evenly */
    addNode(role = 'master') {
        const id = `node-${++this._nodeCounter}`;
        const port = 7000 + this._nodeCounter;
        this.nodes.set(id, {
            id,
            host: `127.0.0.1`,
            port,
            role,
            slots: [],
            status: 'connected',
            keyCount: 0,
        });
        this._redistributeSlots();
        this._notify();
        return id;
    }

    removeNode(nodeId) {
        if (!this.nodes.has(nodeId)) return;
        // reassign its slots
        const node = this.nodes.get(nodeId);
        const remainingNodes = [...this.nodes.keys()].filter(id => id !== nodeId && this.nodes.get(id).role === 'master');
        if (remainingNodes.length > 0) {
            node.slots.forEach((slot, i) => {
                const target = remainingNodes[i % remainingNodes.length];
                this.slotOwnership[slot] = target;
                this.nodes.get(target).slots.push(slot);
            });
        }
        this.nodes.delete(nodeId);
        this._notify();
    }

    _redistributeSlots() {
        const masterNodes = [...this.nodes.values()].filter(n => n.role === 'master');
        if (masterNodes.length === 0) return;

        // Reset all slot assignments
        this.slotOwnership.fill(null);
        masterNodes.forEach(n => n.slots = []);

        // Distribute slots evenly
        const perNode = Math.floor(TOTAL_SLOTS / masterNodes.length);
        masterNodes.forEach((node, i) => {
            const start = i * perNode;
            const end = i === masterNodes.length - 1 ? TOTAL_SLOTS : start + perNode;
            for (let s = start; s < end; s++) {
                this.slotOwnership[s] = node.id;
                node.slots.push(s);
            }
        });
    }

    /** Move a range of slots from one node to another */
    reshardSlots(fromNodeId, toNodeId, count) {
        const from = this.nodes.get(fromNodeId);
        const to = this.nodes.get(toNodeId);
        if (!from || !to) return;

        const slotsToMove = from.slots.slice(0, count);
        slotsToMove.forEach(slot => {
            this.slotOwnership[slot] = toNodeId;
            to.slots.push(slot);
        });
        from.slots = from.slots.slice(count);
        this._notify();
    }

    /** Get which node owns a key */
    getKeyNode(key) {
        // Extract hashtag if present: {tag}
        const match = key.match(/\{(.+?)\}/);
        const hashKey = match ? match[1] : key;
        const slot = crc16(hashKey) % TOTAL_SLOTS;
        const nodeId = this.slotOwnership[slot];
        return { slot, nodeId, node: nodeId ? this.nodes.get(nodeId) : null };
    }

    getSlotForKey(key) {
        const match = key.match(/\{(.+?)\}/);
        const hashKey = match ? match[1] : key;
        return crc16(hashKey) % TOTAL_SLOTS;
    }

    /** Fail a node (simulate crash) */
    failNode(nodeId) {
        const node = this.nodes.get(nodeId);
        if (node) {
            node.status = 'fail';
            this._notify();
        }
    }

    recoverNode(nodeId) {
        const node = this.nodes.get(nodeId);
        if (node) {
            node.status = 'connected';
            this._notify();
        }
    }

    /** Initialize with a default 3-node cluster */
    initDefault() {
        this.addNode('master');
        this.addNode('master');
        this.addNode('master');
    }
}

export default ClusterEngine;
