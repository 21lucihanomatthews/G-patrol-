import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '15mb' }));

// File-backed simple data storage for server persistence
const DATA_FILE = path.join(process.cwd(), 'data_store.json');

interface ShiftData {
  id: string;
  day: string;
  siteName: string;
  rate: number;
  hours: number;
  salary: number;
  status: string;
}

interface ClockPointData {
  id: string;
  name: string;
  completed: boolean;
  failed?: boolean;
  completedAt?: string;
}

interface PatrolTimeData {
  id: string;
  time: string;
  title: string;
  location: string;
  alarmEnabled: boolean;
  alarmTime?: string;
  completed: boolean;
  failed?: boolean;
  notes?: string;
  clockPoints?: ClockPointData[];
}

interface DocumentData {
  id: string;
  name: string;
  size: string;
  uploadDate: string;
  type: string;
  dataUrl?: string;
}

interface PhotoData {
  id: string;
  url: string;
  timestamp: string;
  title?: string;
  note?: string;
}

interface StoreSchema {
  shifts: ShiftData[];
  patrols: PatrolTimeData[];
  documents: DocumentData[];
  photos: PhotoData[];
  isProActive: boolean;
  trialStartTime: number;
  dailyPhotoCounts: Record<string, number>;
}

const DEFAULT_STORE: StoreSchema = {
  shifts: [
    {
      id: '1',
      day: 'Monday',
      siteName: 'Sandton City Mall - Gate A',
      rate: 120,
      hours: 8,
      salary: 960,
      status: 'In Progress',
    },
    {
      id: '2',
      day: 'Wednesday',
      siteName: 'Rosebank Office Park',
      rate: 150,
      hours: 10,
      salary: 1500,
      status: 'Upcoming',
    },
    {
      id: '3',
      day: 'Friday',
      siteName: 'V&A Waterfront Perimeter',
      rate: 135.5,
      hours: 8,
      salary: 1084,
      status: 'Upcoming',
    },
  ],
  patrols: [
    {
      id: 'p-1',
      time: '08:00 AM',
      title: 'Morning Perimeter Check',
      location: 'Gate A & Fencing',
      alarmEnabled: true,
      alarmTime: '08:00',
      completed: true,
      failed: false,
      clockPoints: [
        { id: 'cp-101', name: 'Gate A Biometric Scanner', completed: true, completedAt: '08:05 AM' },
        { id: 'cp-102', name: 'North Fence Sensor 04', completed: true, completedAt: '08:12 AM' },
        { id: 'cp-103', name: 'East Boundary Gate Lock', completed: true, completedAt: '08:18 AM' },
      ],
    },
    {
      id: 'p-2',
      time: '11:30 AM',
      title: 'Midday Server Room Scan',
      location: 'Building B - 2nd Floor',
      alarmEnabled: true,
      alarmTime: '11:30',
      completed: false,
      failed: true,
      notes: 'Guard uncontactable during scan window',
      clockPoints: [
        { id: 'cp-201', name: 'Server Hall Keycard Terminal', completed: true, completedAt: '11:32 AM' },
        { id: 'cp-202', name: 'Main Power Distribution Unit', completed: false, failed: true },
        { id: 'cp-203', name: 'HVAC Cooling Node B', completed: false, failed: true },
      ],
    },
    {
      id: 'p-3',
      time: '02:00 PM',
      title: 'Loading Dock & Bay Audit',
      location: 'South Dock Entrance',
      alarmEnabled: false,
      alarmTime: '14:00',
      completed: false,
      failed: false,
      clockPoints: [
        { id: 'cp-301', name: 'Bay 1 Cargo Gate Barricade', completed: false },
        { id: 'cp-302', name: 'Forklift Key Control Box', completed: false },
        { id: 'cp-303', name: 'Hazardous Material Vault Lock', completed: false },
      ],
    },
    {
      id: 'p-4',
      time: '05:30 PM',
      title: 'Evening Lockup & Patrol',
      location: 'Main Complex Exit',
      alarmEnabled: true,
      alarmTime: '17:30',
      completed: false,
      failed: false,
      clockPoints: [
        { id: 'cp-401', name: 'Main Lobby Turnstiles', completed: false },
        { id: 'cp-402', name: 'Executive Suite Security Door', completed: false },
      ],
    },
  ],
  documents: [
    {
      id: 'doc-1',
      name: 'Site Security License 2026.pdf',
      size: '1.2 MB',
      uploadDate: '2026-08-01',
      type: 'PDF',
    },
    {
      id: 'doc-2',
      name: 'PSIRA Certification Guard #884.pdf',
      size: '850 KB',
      uploadDate: '2026-08-03',
      type: 'PDF',
    },
  ],
  photos: [
    {
      id: 'sample-1',
      url: 'https://images.unsplash.com/photo-1584438784894-089d6a62b8fa?auto=format&fit=crop&w=1200&q=80',
      timestamp: 'Today, 08:15 AM',
      title: 'Main Gate Audit',
    },
    {
      id: 'sample-2',
      url: 'https://images.unsplash.com/photo-1541888946425-d0fbb18f86f8?auto=format&fit=crop&w=1200&q=80',
      timestamp: 'Today, 10:45 AM',
      title: 'Perimeter Check',
    },
  ],
  isProActive: false,
  trialStartTime: Date.now(),
  dailyPhotoCounts: {},
};

function readStore(): StoreSchema {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const data = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(data);
    }
  } catch (e) {
    console.error('Failed to read database file', e);
  }
  writeStore(DEFAULT_STORE);
  return DEFAULT_STORE;
}

function writeStore(store: StoreSchema) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(store, null, 2), 'utf-8');
  } catch (e) {
    console.error('Failed to write database file', e);
  }
}

// REST API ROUTES
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// LIVE SECURITY INDUSTRY NEWS ENDPOINT
app.get('/api/security-news', async (req, res) => {
  const country = (req.query.country as string) || 'South Africa';
  try {
    let query = 'security guard industry news';
    if (country === 'United States') query = 'US private security guard industry news';
    else if (country === 'United Kingdom') query = 'UK SIA security guard industry news';
    else if (country === 'Australia') query = 'Australia security services industry news';
    else if (country === 'Canada') query = 'Canada security guard industry news';
    else if (country === 'European Union') query = 'EU private security industry news';
    else if (country === 'South Africa') query = 'South Africa private security PSIRA industry news';

    const rssUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const response = await fetch(rssUrl);
    const text = await response.text();

    const items: Array<{ id: string; title: string; url: string; timeAgo: string; source: string; summary: string; category: string }> = [];
    const itemMatches = text.match(/<item>([\s\S]*?)<\/item>/g) || [];

    itemMatches.slice(0, 6).forEach((itemXml, idx) => {
      const titleMatch = itemXml.match(/<title>([\s\S]*?)<\/title>/);
      const linkMatch = itemXml.match(/<link>([\s\S]*?)<\/link>/);
      const dateMatch = itemXml.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
      const sourceMatch = itemXml.match(/<source[^>]*>([\s\S]*?)<\/source>/);
      const descMatch = itemXml.match(/<description>([\s\S]*?)<\/description>/);

      const title = titleMatch ? titleMatch[1].replace(/<\/?[^>]+(>|$)/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"') : 'Security Industry Report';
      const url = linkMatch ? linkMatch[1].trim() : 'https://news.google.com';
      const pubDate = dateMatch ? new Date(dateMatch[1]).toLocaleDateString() : 'Live Update';
      const source = sourceMatch ? sourceMatch[1].replace(/<\/?[^>]+(>|$)/g, '') : 'Global Security Feed';
      const summary = descMatch ? descMatch[1].replace(/<\/?[^>]+(>|$)/g, '').slice(0, 160) + '...' : 'Read live reports on security guard operations, compliance, and regulations.';

      items.push({
        id: `news-${idx}-${Date.now()}`,
        title,
        url,
        timeAgo: pubDate,
        source,
        summary,
        category: 'Industry Intelligence'
      });
    });

    res.json({ country, items });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch live security news', items: [] });
  }
});

// SHIFTS ENDPOINTS
app.get('/api/shifts', (req, res) => {
  const store = readStore();
  res.json(store.shifts);
});

app.post('/api/shifts', (req, res) => {
  const store = readStore();
  const newShift = req.body;
  if (!newShift.id) newShift.id = Date.now().toString();
  store.shifts = [newShift, ...store.shifts];
  writeStore(store);
  res.status(201).json(newShift);
});

app.put('/api/shifts/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  const index = store.shifts.findIndex((s) => s.id === id);
  if (index !== -1) {
    store.shifts[index] = { ...store.shifts[index], ...req.body };
    writeStore(store);
    res.json(store.shifts[index]);
  } else {
    res.status(404).json({ error: 'Shift not found' });
  }
});

app.delete('/api/shifts/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  store.shifts = store.shifts.filter((s) => s.id !== id);
  writeStore(store);
  res.json({ success: true, id });
});

// PATROLS ENDPOINTS
app.get('/api/patrols', (req, res) => {
  const store = readStore();
  res.json(store.patrols);
});

app.post('/api/patrols', (req, res) => {
  const store = readStore();
  const newPatrol = req.body;
  if (!newPatrol.id) newPatrol.id = Date.now().toString();
  store.patrols = [...store.patrols, newPatrol];
  writeStore(store);
  res.status(201).json(newPatrol);
});

app.put('/api/patrols/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  const index = store.patrols.findIndex((p) => p.id === id);
  if (index !== -1) {
    store.patrols[index] = { ...store.patrols[index], ...req.body };
    writeStore(store);
    res.json(store.patrols[index]);
  } else {
    res.status(404).json({ error: 'Patrol not found' });
  }
});

app.delete('/api/patrols/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  store.patrols = store.patrols.filter((p) => p.id !== id);
  writeStore(store);
  res.json({ success: true, id });
});

// DOCUMENTS ENDPOINTS
app.get('/api/documents', (req, res) => {
  const store = readStore();
  res.json(store.documents);
});

app.post('/api/documents', (req, res) => {
  const store = readStore();
  const doc = req.body;
  if (!doc.id) doc.id = Date.now().toString();
  store.documents = [doc, ...store.documents];
  writeStore(store);
  res.status(201).json(doc);
});

app.delete('/api/documents/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  store.documents = store.documents.filter((d) => d.id !== id);
  writeStore(store);
  res.json({ success: true, id });
});

// PHOTOS ENDPOINTS
app.get('/api/photos', (req, res) => {
  const store = readStore();
  res.json(store.photos);
});

app.post('/api/photos', (req, res) => {
  const store = readStore();
  const photo = req.body;
  if (!photo.id) photo.id = Date.now().toString();
  store.photos = [photo, ...store.photos];

  // Also increment daily photo count
  const todayStr = new Date().toISOString().slice(0, 10);
  store.dailyPhotoCounts[todayStr] = (store.dailyPhotoCounts[todayStr] || 0) + 1;

  writeStore(store);
  res.status(201).json(photo);
});

app.delete('/api/photos/:id', (req, res) => {
  const store = readStore();
  const { id } = req.params;
  store.photos = store.photos.filter((p) => p.id !== id);
  writeStore(store);
  res.json({ success: true, id });
});

// SUBSCRIPTION & TRIAL ENDPOINTS
app.get('/api/subscription', (req, res) => {
  const store = readStore();
  const todayStr = new Date().toISOString().slice(0, 10);
  res.json({
    isProActive: store.isProActive,
    trialStartTime: store.trialStartTime,
    todayPhotoCount: store.dailyPhotoCounts[todayStr] || 0,
  });
});

app.post('/api/subscription', (req, res) => {
  const store = readStore();
  const { isProActive } = req.body;
  if (typeof isProActive === 'boolean') {
    store.isProActive = isProActive;
    writeStore(store);
  }
  res.json({ isProActive: store.isProActive });
});

app.post('/api/subscription/reset-trial', (req, res) => {
  const store = readStore();
  store.shifts = DEFAULT_STORE.shifts;
  store.patrols = DEFAULT_STORE.patrols;
  store.documents = DEFAULT_STORE.documents;
  store.photos = DEFAULT_STORE.photos;
  store.trialStartTime = Date.now();
  store.dailyPhotoCounts = {};
  writeStore(store);
  res.json({ success: true, store });
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Backend server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
