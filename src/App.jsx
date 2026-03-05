import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';

// Pages
import LearnHub from './pages/LearnHub';
import Playground from './pages/Playground';
import CommandLab from './pages/CommandLab';
import CacheSimulator from './pages/CacheSimulator';
import Scenarios from './pages/Scenarios';

// Module pages
import WhatIsRedis from './pages/modules/WhatIsRedis';
import DataStructures from './pages/modules/DataStructures';
import KeyspaceVisualizer from './pages/modules/KeyspaceVisualizer';
import TTLExpiration from './pages/modules/TTLExpiration';
import MemoryManagement from './pages/modules/MemoryManagement';
import CachingPatterns from './pages/modules/CachingPatterns';
import CacheStampede from './pages/modules/CacheStampede';
import PubSub from './pages/modules/PubSub';
import Streams from './pages/modules/Streams';
import Replication from './pages/modules/Replication';
import ClusterMode from './pages/modules/ClusterMode';
import Sentinel from './pages/modules/Sentinel';
import Performance from './pages/modules/Performance';
import HotKeyProblem from './pages/modules/HotKeyProblem';
import Internals from './pages/modules/Internals';
import Persistence from './pages/modules/Persistence';
import RedisVsOthers from './pages/modules/RedisVsOthers';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Navigate to="/learn" replace />} />
          <Route path="learn" element={<LearnHub />} />
          <Route path="learn/1" element={<WhatIsRedis />} />
          <Route path="learn/2" element={<DataStructures />} />
          <Route path="learn/3" element={<CommandLab />} />
          <Route path="learn/4" element={<KeyspaceVisualizer />} />
          <Route path="learn/5" element={<TTLExpiration />} />
          <Route path="learn/6" element={<MemoryManagement />} />
          <Route path="learn/7" element={<CachingPatterns />} />
          <Route path="learn/8" element={<CacheStampede />} />
          <Route path="learn/9" element={<PubSub />} />
          <Route path="learn/10" element={<Streams />} />
          <Route path="learn/11" element={<Replication />} />
          <Route path="learn/12" element={<ClusterMode />} />
          <Route path="learn/13" element={<Sentinel />} />
          <Route path="learn/14" element={<Performance />} />
          <Route path="learn/15" element={<HotKeyProblem />} />
          <Route path="learn/16" element={<Internals />} />
          <Route path="learn/17" element={<Persistence />} />
          <Route path="learn/18" element={<RedisVsOthers />} />
          <Route path="playground" element={<Playground />} />
          <Route path="command-lab" element={<CommandLab />} />
          <Route path="cache-simulator" element={<CacheSimulator />} />
          <Route path="scenarios" element={<Scenarios />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
