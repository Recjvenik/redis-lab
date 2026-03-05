# 🔴 Redis Lab — Interactive Learning Playground

A production-quality **browser-based Redis simulator** that teaches Redis from beginner to advanced through interactive simulations, visual playgrounds, and real-world scenarios — no backend required.

🌐 **[Live Demo →](https://radis-lab.vercel.app)**

---

## ✨ Features

- **18 interactive learning modules** — Beginner → Advanced → Distributed Systems
- **In-browser Redis engine** — execute real commands, see live keyspace changes
- **Simulation engines** for Cluster, Replication, Pub/Sub, and Streams
- **Live metrics dashboard** — ops/sec, memory, cache hit rate charts
- **Visual data structure explorer** — 9 Redis types with animated visualizations
- **Real-world scenario simulators** — Cache Stampede, Hot Key, Sentinel Failover, and more

---

## 📚 Modules

| # | Module | Level |
|---|---|---|
| 1 | What is Redis? — Latency comparison, RAM vs Disk | Beginner |
| 2 | Data Structures — 9 types with live visualizer | Beginner |
| 3 | Command Lab — Full Redis CLI simulator | Beginner |
| 4 | Keyspace Visualizer — Browse and manage all keys | Beginner |
| 5 | TTL & Expiration — Live countdown timers | Intermediate |
| 6 | Memory Management — Eviction policies + pressure sim | Intermediate |
| 7 | Caching Patterns — Cache-aside, Write-through, Write-behind | Intermediate |
| 8 | Cache Stampede — Thundering herd + mitigations | Intermediate |
| 9 | Pub/Sub — Multi-client channel messaging | Intermediate |
| 10 | Streams — XADD, consumer groups, XACK | Advanced |
| 11 | Replication — Master/replica + failover | Advanced |
| 12 | Cluster Mode — 16,384 hash slots + resharding | Advanced |
| 13 | Sentinel — Quorum voting + auto-failover | Advanced |
| 14 | Performance — Live benchmark throughput/latency | Advanced |
| 15 | Hot Key Problem — Bottleneck sim + sharding fix | Advanced |
| 16 | Internals — Event loop (ae.c), single-thread, epoll | Advanced |
| 17 | Persistence — RDB snapshots vs AOF logging | Advanced |
| 18 | Redis vs Others — Memcached, MongoDB, Kafka | Reference |

---

## 🛠 Tech Stack

- **React 19** + **Vite 7**
- **Zustand** — global state management
- **Framer Motion** — animations
- **Recharts** — live metrics charts
- **Tailwind CSS v4** — styling
- **Lucide React** — icons

---

## 🚀 Running Locally

```bash
git clone https://github.com/yourusername/radis-lab.git
cd radis-lab
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

---

## 📦 Deploying

```bash
npm run build        # builds to /dist
```

Deploy the `/dist` folder to any static host (Vercel, Netlify, GitHub Pages, etc.)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https://github.com/yourusername/radis-lab)

---

## 📁 Project Structure

```
src/
├── simulators/        # In-browser Redis engines
│   ├── redisEngine.js       — 50+ commands, TTL, eviction
│   ├── clusterEngine.js     — Hash slots, resharding
│   ├── replicationEngine.js — Master/replica, failover
│   ├── pubsubEngine.js      — Pub/Sub channels
│   └── streamEngine.js      — Streams, consumer groups
├── state/
│   └── redisStore.js        — Zustand store wiring all engines
├── pages/
│   ├── modules/             — 18 module pages
│   ├── LearnHub.jsx         — Module navigator
│   ├── Playground.jsx       — Free sandbox
│   ├── CommandLab.jsx       — Redis CLI
│   ├── CacheSimulator.jsx   — Cache flow visualizer
│   └── Scenarios.jsx        — Scenario hub
└── components/
    ├── Layout.jsx / Sidebar.jsx / TopBar.jsx
    └── ModulePage.jsx       — Shared module wrapper
```

---

## 🤝 Contributing

PRs welcome! Please open an issue first for large changes.

---

## 📄 License

MIT
