/**
 * Replication Engine — Master/Replica simulation
 */
export class ReplicationEngine {
    constructor() {
        this.master = { id: 'master-1', host: '127.0.0.1', port: 6379, status: 'online', replicationOffset: 0 };
        this.replicas = [];
        this.replicationLog = [];
        this.replicationLag = 150; // ms simulated lag
        this._listeners = [];
        this._replicaCounter = 0;
        this._pingInterval = null;
        this._startHeartbeat();
    }

    onChange(fn) { this._listeners.push(fn); }
    _notify() { this._listeners.forEach(fn => fn(this.getSnapshot())); }

    getSnapshot() {
        return {
            master: { ...this.master },
            replicas: this.replicas.map(r => ({ ...r })),
            replicationLog: [...this.replicationLog].slice(-30),
        };
    }

    _startHeartbeat() {
        this._pingInterval = setInterval(() => {
            if (this.master.status === 'online') {
                this.master.replicationOffset += Math.floor(Math.random() * 100);
                this.replicas.forEach(r => {
                    if (r.status === 'connected') {
                        r.replicationOffset = this.master.replicationOffset;
                        r.lag = Math.floor(Math.random() * this.replicationLag);
                    }
                });
                this._notify();
            }
        }, 1000);
    }

    stop() {
        if (this._pingInterval) clearInterval(this._pingInterval);
    }

    addReplica() {
        const id = `replica-${++this._replicaCounter}`;
        this.replicas.push({
            id,
            host: '127.0.0.1',
            port: 6380 + this._replicaCounter,
            status: 'connected',
            replicationOffset: this.master.replicationOffset,
            lag: 0,
            syncProgress: 100,
        });
        this._log(`REPLICA ${id} connected to master, starting FULLSYNC`);
        this._notify();
        return id;
    }

    removeReplica(replicaId) {
        this.replicas = this.replicas.filter(r => r.id !== replicaId);
        this._log(`REPLICA ${replicaId} disconnected`);
        this._notify();
    }

    simulateMasterFailure() {
        this.master.status = 'fail';
        this._log('MASTER is DOWN! Sentinel detected failure.');
        this.replicas.forEach(r => {
            if (r.status === 'connected') r.status = 'waiting';
        });
        this._notify();
        // Simulate failover after 2 seconds
        setTimeout(() => this.promoteReplica(), 2000);
    }

    promoteReplica() {
        const eligible = this.replicas.find(r => r.status === 'waiting' || r.status === 'connected');
        if (!eligible) return;
        this._log(`Promoting ${eligible.id} to MASTER`);
        eligible.status = 'promoted';
        eligible.role = 'master';
        this.master = { ...this.master, id: eligible.id, port: eligible.port, status: 'online', replicationOffset: eligible.replicationOffset };
        this.replicas = this.replicas.filter(r => r.id !== eligible.id);
        this.replicas.forEach(r => { r.status = 'connected'; r.role = 'replica'; });
        this._notify();
    }

    setLag(ms) {
        this.replicationLag = ms;
    }

    _log(msg) {
        this.replicationLog.push({ time: Date.now(), message: msg });
        if (this.replicationLog.length > 50) this.replicationLog.shift();
    }
}

export default ReplicationEngine;
