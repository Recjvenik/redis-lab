import { create } from 'zustand';
import { RedisEngine } from '../simulators/redisEngine';
import { ClusterEngine } from '../simulators/clusterEngine';
import { ReplicationEngine } from '../simulators/replicationEngine';
import { PubSubEngine } from '../simulators/pubsubEngine';
import { StreamEngine } from '../simulators/streamEngine';

// Initialize engines once
const redis = new RedisEngine();
const cluster = new ClusterEngine();
const replication = new ReplicationEngine();
const pubsub = new PubSubEngine();
const stream = new StreamEngine();

// Seed cluster with 3 nodes
cluster.initDefault();

// Seed some example data
redis.exec('SET greeting "Hello, Redis!"');
redis.exec('SET counter 42');
redis.exec('LPUSH tasks "Deploy to production" "Write tests" "Code review"');
redis.exec('SADD online:users alice bob charlie');
redis.exec('ZADD leaderboard 9800 alice 7600 bob 5200 charlie 3100 dave');
redis.exec('HSET user:1 name "Alice" email "alice@example.com" age "28"');
redis.exec('EXPIRE greeting 300');

const useRedisStore = create((set, get) => ({
    // ── Redis keyspace ─────────────────────────────────────────────
    keys: [],
    usedMemory: 0,
    memoryStats: { used: 0, max: 10 * 1024 * 1024 },
    stats: { hits: 0, misses: 0, commands: 0, evictions: 0, expirations: 0, opsHistory: [], latencyHistory: [] },

    // ── Cluster ────────────────────────────────────────────────────
    clusterNodes: [],
    slotOwnership: [],

    // ── Replication ────────────────────────────────────────────────
    master: null,
    replicas: [],
    replicationLog: [],

    // ── Pub/Sub ────────────────────────────────────────────────────
    pubsubChannels: {},
    pubsubMessages: [],

    // ── Streams ────────────────────────────────────────────────────
    streams: {},

    // ── Command history ────────────────────────────────────────────
    commandHistory: [],

    // ── Settings ───────────────────────────────────────────────────
    maxMemory: 10 * 1024 * 1024,
    evictionPolicy: 'allkeys-lru',

    // ── Metrics panel ──────────────────────────────────────────────
    metricsHistory: [], // array of { time, ops, memory, hits, misses }

    // ── Module progress ────────────────────────────────────────────
    completedModules: [],

    // ─── Actions ──────────────────────────────────────────────────

    execCommand: (commandStr) => {
        const result = redis.exec(commandStr);
        const snapshot = redis.getSnapshot();
        set(state => ({
            keys: snapshot.keys,
            usedMemory: snapshot.usedMemory,
            stats: snapshot.stats,
            commandHistory: [
                { command: commandStr, result: result.result, ok: result.ok, error: result.error, time: Date.now() },
                ...state.commandHistory,
            ].slice(0, 500),
        }));
        return result;
    },

    refreshSnapshot: () => {
        const snapshot = redis.getSnapshot();
        set({ keys: snapshot.keys, usedMemory: snapshot.usedMemory, stats: snapshot.stats });
    },

    setMaxMemory: (bytes) => {
        redis.maxMemory = bytes;
        set({ maxMemory: bytes, memoryStats: { ...get().memoryStats, max: bytes } });
    },

    setEvictionPolicy: (policy) => {
        redis.evictionPolicy = policy;
        set({ evictionPolicy: policy });
    },

    // Cluster actions
    addClusterNode: (role) => {
        cluster.addNode(role);
        const snap = cluster.getSnapshot();
        set({ clusterNodes: snap.nodes, slotOwnership: snap.slotOwnership });
    },
    removeClusterNode: (nodeId) => {
        cluster.removeNode(nodeId);
        const snap = cluster.getSnapshot();
        set({ clusterNodes: snap.nodes, slotOwnership: snap.slotOwnership });
    },
    reshardCluster: (from, to, count) => {
        cluster.reshardSlots(from, to, count);
        const snap = cluster.getSnapshot();
        set({ clusterNodes: snap.nodes, slotOwnership: snap.slotOwnership });
    },
    getClusterKeyInfo: (key) => cluster.getKeyNode(key),

    // Replication actions
    addReplica: () => {
        replication.addReplica();
        const snap = replication.getSnapshot();
        set({ master: snap.master, replicas: snap.replicas, replicationLog: snap.replicationLog });
    },
    removeReplica: (id) => {
        replication.removeReplica(id);
        const snap = replication.getSnapshot();
        set({ master: snap.master, replicas: snap.replicas, replicationLog: snap.replicationLog });
    },
    simulateMasterFailure: () => {
        replication.simulateMasterFailure();
        const snap = replication.getSnapshot();
        set({ master: snap.master, replicas: snap.replicas, replicationLog: snap.replicationLog });
    },

    // Pub/Sub actions
    subscribe: (clientId, name, ...channels) => {
        pubsub.subscribe(clientId, name, ...channels);
        const snap = pubsub.getSnapshot();
        set({ pubsubChannels: snap.channels, pubsubMessages: snap.messages });
    },
    publish: (publisherId, name, channel, message) => {
        const count = pubsub.publish(publisherId, name, channel, message);
        const snap = pubsub.getSnapshot();
        set({ pubsubChannels: snap.channels, pubsubMessages: snap.messages });
        return count;
    },
    unsubscribe: (clientId, ...channels) => {
        pubsub.unsubscribe(clientId, ...channels);
        const snap = pubsub.getSnapshot();
        set({ pubsubChannels: snap.channels, pubsubMessages: snap.messages });
    },

    // Stream actions
    streamXAdd: (key, fields) => stream.xadd(key, fields),
    streamXRead: (key, count) => stream.xread(key, count),
    streamGroupCreate: (key, group) => stream.xgroupCreate(key, group),

    // Module completion
    completeModule: (moduleId) => {
        set(state => ({
            completedModules: state.completedModules.includes(moduleId)
                ? state.completedModules
                : [...state.completedModules, moduleId],
        }));
    },

    // Export history
    exportHistory: () => {
        const { commandHistory } = get();
        const content = commandHistory.map(h => `> ${h.command}\n${h.ok ? h.result : `Error: ${h.error}`}`).join('\n\n');
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'redis-history.txt'; a.click();
    },

    // Engines exposed for direct use
    engines: { redis, cluster, replication, pubsub, stream },
}));

// Wire up engine listeners to store updates
redis.onChange(({ keys, usedMemory, stats }) => {
    useRedisStore.setState({ keys, usedMemory, stats });
});

cluster.onChange(({ nodes, slotOwnership }) => {
    useRedisStore.setState({ clusterNodes: nodes, slotOwnership });
});

replication.onChange(({ master, replicas, replicationLog }) => {
    useRedisStore.setState({ master, replicas, replicationLog });
});

pubsub.onChange(({ channels, messages }) => {
    useRedisStore.setState({ pubsubChannels: channels, pubsubMessages: messages });
});

stream.onChange((streams) => {
    useRedisStore.setState({ streams });
});

// Metrics rolling sampler
setInterval(() => {
    const state = useRedisStore.getState();
    const ops = state.stats.opsHistory.length;
    const memory = state.usedMemory;
    const total = state.stats.hits + state.stats.misses;
    const hitRate = total > 0 ? Math.round((state.stats.hits / total) * 100) : 0;
    const avgLatency = state.stats.latencyHistory.length
        ? (state.stats.latencyHistory.reduce((a, b) => a + b, 0) / state.stats.latencyHistory.length).toFixed(2)
        : 0;

    useRedisStore.setState(s => ({
        metricsHistory: [
            ...s.metricsHistory,
            { time: Date.now(), ops, memory, hitRate, latency: parseFloat(avgLatency), evictions: state.stats.evictions },
        ].slice(-60),
    }));
}, 1000);

// Init snapshot
const initSnap = redis.getSnapshot();
const clusterSnap = cluster.getSnapshot();
const replSnap = replication.getSnapshot();
useRedisStore.setState({
    keys: initSnap.keys,
    usedMemory: initSnap.usedMemory,
    stats: initSnap.stats,
    clusterNodes: clusterSnap.nodes,
    slotOwnership: clusterSnap.slotOwnership,
    master: replSnap.master,
    replicas: replSnap.replicas,
    replicationLog: replSnap.replicationLog,
});

export { redis, cluster, replication, pubsub, stream };
export default useRedisStore;
