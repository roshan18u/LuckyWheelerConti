import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';
import { db } from './db.js';
import { determineSpinOutcome } from './distribution.js';
import { getEmployeeByEpf, fetchEhrmPhoto } from './ehrm.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Ensure upload directory exists
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Static directories
app.use('/uploads', express.static(uploadDir));
app.use('/assets', express.static(path.join(__dirname, '..', 'public', 'assets')));

// Multer storage for uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  }
});
const upload = multer({ storage });

// Helper to sort gifts by slotNumber
const sortGifts = (gifts = []) => [...gifts].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));

// Local date string (YYYY-MM-DD) in server timezone
const getLocalDateString = (date = new Date()) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const parseTimeMinutes = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return null;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
};

const formatTime12h = (hhmm) => {
  if (!hhmm || typeof hhmm !== 'string' || !hhmm.includes(':')) return hhmm || '';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${period}`;
};

// Evaluate if a promotion is currently open based on status, startDate/endDate, and daily working hours
const evaluatePromotionSchedule = (campaign, now = new Date()) => {
  if (!campaign) {
    return { isOpen: false, code: 'NOT_FOUND', reason: 'X-mas Raffle Draw not found.' };
  }

  const scheduleMeta = {
    campaignName: campaign.name || '',
    startDate: campaign.startDate || '',
    endDate: campaign.endDate || '',
    workingHoursStart: campaign.workingHoursStart || '',
    workingHoursEnd: campaign.workingHoursEnd || '',
    workingHoursFormatted: (campaign.workingHoursStart && campaign.workingHoursEnd)
      ? `${formatTime12h(campaign.workingHoursStart)} - ${formatTime12h(campaign.workingHoursEnd)}`
      : '',
    excludeWeekends: Boolean(campaign.excludeWeekends)
  };

  if (campaign.status !== 'active') {
    const reason = campaign.status === 'paused'
      ? 'This X-mas Celebration Raffle Draw is currently paused.'
      : 'This X-mas Celebration Raffle Draw has ended or is not active.';
    return { isOpen: false, code: 'NOT_ACTIVE', reason, ...scheduleMeta };
  }

  const todayStr = getLocalDateString(now);

  if (campaign.startDate && todayStr < campaign.startDate) {
    const hoursNote = scheduleMeta.workingHoursFormatted ? ` (${scheduleMeta.workingHoursFormatted})` : '';
    return {
      isOpen: false,
      code: 'BEFORE_START_DATE',
      reason: `Our X-mas Celebration Raffle Draw has not started yet. Join us starting ${campaign.startDate}${hoursNote}!`,
      ...scheduleMeta
    };
  }

  if (campaign.endDate && todayStr > campaign.endDate) {
    return {
      isOpen: false,
      code: 'AFTER_END_DATE',
      reason: `This X-mas Celebration Raffle Draw ended on ${campaign.endDate}. Thank you for celebrating with us!`,
      ...scheduleMeta
    };
  }

  if (campaign.excludeWeekends) {
    const dayOfWeek = now.getDay(); // 0 = Sunday, 6 = Saturday
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      const hoursNote = scheduleMeta.workingHoursFormatted ? ` between ${scheduleMeta.workingHoursFormatted}` : '';
      return {
        isOpen: false,
        code: 'WEEKEND_EXCLUDED',
        reason: `This X-mas Celebration Raffle Draw is open on weekdays (Monday to Friday)${hoursNote}.`,
        ...scheduleMeta
      };
    }
  }

  const startMin = parseTimeMinutes(campaign.workingHoursStart);
  const endMin = parseTimeMinutes(campaign.workingHoursEnd);
  if (startMin !== null && endMin !== null) {
    const nowMin = now.getHours() * 60 + now.getMinutes();
    const withinHours = startMin <= endMin
      ? (nowMin >= startMin && nowMin <= endMin)
      : (nowMin >= startMin || nowMin <= endMin);

    if (!withinHours) {
      const daysNote = campaign.excludeWeekends ? ' (Monday to Friday)' : '';
      return {
        isOpen: false,
        code: 'OUTSIDE_WORKING_HOURS',
        reason: `This X-mas Celebration Raffle Draw is open during ${scheduleMeta.workingHoursFormatted}${daysNote}.`,
        ...scheduleMeta
      };
    }
  }

  return { isOpen: true, code: 'OPEN', reason: null, ...scheduleMeta };
};

// Compute live daily gift allocation & runtime stats from schedule + spinLogs
const computeCampaignDailyStats = (campaign, spinLogs = [], now = new Date()) => {
  const gifts = (campaign.gifts || []).filter(g => g.isEnabled !== false);
  const totalInitialPrizeUnits = gifts
    .filter(g => g.isPrize)
    .reduce((sum, g) => sum + (Number(g.totalInventory) || 0), 0);
  const totalRemainingPrizeUnits = gifts
    .filter(g => g.isPrize)
    .reduce((sum, g) => sum + (Number(g.remainingInventory) || 0), 0);
  const totalPrizeUnitsGiven = Math.max(0, totalInitialPrizeUnits - totalRemainingPrizeUnits);

  let totalDays = 1;
  let dayIndex = 1;
  if (campaign.startDate && campaign.endDate) {
    const startD = new Date(`${campaign.startDate}T00:00:00`);
    const endD = new Date(`${campaign.endDate}T00:00:00`);
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (campaign.excludeWeekends) {
      let activeTotal = 0;
      let activeElapsed = 0;
      const cur = new Date(startD.getTime());
      while (cur.getTime() <= endD.getTime()) {
        const dow = cur.getDay();
        if (dow !== 0 && dow !== 6) {
          activeTotal += 1;
          if (cur.getTime() <= todayMidnight.getTime()) {
            activeElapsed += 1;
          }
        }
        cur.setDate(cur.getDate() + 1);
      }
      totalDays = Math.max(1, activeTotal);
      dayIndex = Math.max(1, Math.min(totalDays, activeElapsed || 1));
    } else {
      totalDays = Math.max(1, Math.floor((endD.getTime() - startD.getTime()) / (24 * 60 * 60 * 1000)) + 1);
      const completedDays = Math.max(0, Math.min(totalDays - 1, Math.floor((todayMidnight.getTime() - startD.getTime()) / (24 * 60 * 60 * 1000))));
      dayIndex = Math.max(1, Math.min(totalDays, completedDays + 1));
    }
  }

  let dailyMinutes = 480;
  const startMin = parseTimeMinutes(campaign.workingHoursStart);
  const endMin = parseTimeMinutes(campaign.workingHoursEnd);
  if (startMin !== null && endMin !== null) {
    dailyMinutes = endMin >= startMin
      ? Math.max(1, endMin - startMin)
      : Math.max(1, (24 * 60 - startMin) + endMin);
  }

  const todayStr = getLocalDateString(now);
  const todayLogs = (spinLogs || []).filter(
    l => l.campaignId === campaign.id && getLocalDateString(new Date(l.timestamp)) === todayStr
  );
  const spinsDoneToday = todayLogs.length;
  const prizesWonToday = todayLogs.filter(l => l.isPrize).length;
  const remainingDaysIncludingToday = Math.max(1, totalDays - dayIndex + 1);
  const remainingStockAtStartOfToday = totalRemainingPrizeUnits + prizesWonToday;

  const dailyAllocatedGifts = Math.min(
    remainingStockAtStartOfToday,
    Math.ceil(remainingStockAtStartOfToday / remainingDaysIncludingToday)
  );
  const dailyRemainingGifts = Math.min(
    totalRemainingPrizeUnits,
    Math.max(0, dailyAllocatedGifts - prizesWonToday)
  );

  return {
    totalDays,
    dayIndex,
    dailyMinutes,
    totalDurationMinutes: totalDays * dailyMinutes,
    totalInitialPrizeUnits,
    totalRemainingPrizeUnits,
    dailyAllocatedGifts,
    prizesWonToday,
    dailyRemainingGifts,
    spinsDoneToday
  };
};

const normalizeEpf = (epf) => (epf ? String(epf).trim().toUpperCase() : '');

// Decode Base64 (standard or URL-safe) encoded EPF and validate it is a clean alphanumeric EPF
const decodeEpfParam = (raw) => {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    // Convert URL-safe base64 to standard base64
    let b64 = trimmed.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) {
      b64 += '=';
    }
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) {
      return null;
    }
    const decoded = Buffer.from(b64, 'base64').toString('utf8').trim();
    // Must be a clean alphanumeric EPF (1-30 chars, e.g. 12345 or E12345)
    if (!/^[A-Za-z0-9_-]{1,30}$/.test(decoded)) {
      return null;
    }
    // Verify round-trip so plain unencoded strings cannot accidentally pass
    const reEncoded = Buffer.from(decoded, 'utf8').toString('base64').replace(/=+$/, '');
    const inputNoPad = b64.replace(/=+$/, '');
    if (reEncoded !== inputNoPad) {
      return null;
    }
    return normalizeEpf(decoded);
  } catch {
    return null;
  }
};

const getDailyEpfSpins = (data, campaignId, epf, dateStr = getLocalDateString()) => {
  const norm = normalizeEpf(epf);
  if (!norm) return 0;
  return Number(data?.dailyEpfSpins?.[dateStr]?.[campaignId]?.[norm]) || 0;
};

const incrementDailyEpfSpins = (data, campaignId, epf, dateStr = getLocalDateString()) => {
  const norm = normalizeEpf(epf);
  if (!norm) return 0;
  if (!data.dailyEpfSpins) data.dailyEpfSpins = {};
  if (!data.dailyEpfSpins[dateStr]) data.dailyEpfSpins[dateStr] = {};
  if (!data.dailyEpfSpins[dateStr][campaignId]) data.dailyEpfSpins[dateStr][campaignId] = {};
  const next = (Number(data.dailyEpfSpins[dateStr][campaignId][norm]) || 0) + 1;
  data.dailyEpfSpins[dateStr][campaignId][norm] = next;
  return next;
};

// Helper to guarantee relational data integrity across campaigns, locations, and users
const sanitizeRelationalData = (data) => {
  if (!data) return data;
  const validLocIds = new Set((data.locations || []).map(l => l.id));
  const validCampIds = new Set((data.campaigns || []).map(c => c.id));
  let modified = false;

  if (Array.isArray(data.users)) {
    data.users.forEach(u => {
      if (Array.isArray(u.assignedLocations)) {
        const cleaned = u.assignedLocations.filter(id => validLocIds.has(id));
        if (cleaned.length !== u.assignedLocations.length) {
          u.assignedLocations = cleaned;
          modified = true;
        }
      }
      if (Array.isArray(u.assignedCampaigns)) {
        const cleaned = u.assignedCampaigns.filter(id => validCampIds.has(id));
        if (cleaned.length !== u.assignedCampaigns.length) {
          u.assignedCampaigns = cleaned;
          modified = true;
        }
      }
    });
  }

  if (Array.isArray(data.campaigns)) {
    data.campaigns.forEach(c => {
      if (Array.isArray(c.assignedLocations)) {
        const cleaned = c.assignedLocations.filter(id => validLocIds.has(id));
        if (cleaned.length !== c.assignedLocations.length) {
          c.assignedLocations = cleaned;
          modified = true;
        }
      }
    });
  }

  if (Array.isArray(data.locations)) {
    data.locations.forEach(l => {
      if (l.assignedCampaignId && !validCampIds.has(l.assignedCampaignId)) {
        l.assignedCampaignId = data.campaigns?.[0]?.id || '';
        modified = true;
      }
    });
  }

  // Ensure default HR_USER account exists without overwriting existing users
  if (!Array.isArray(data.users)) data.users = [];
  if (!data.users.some(u => u.username === 'hruser' || u.id === 'usr-hruser')) {
    data.users.push({
      id: 'usr-hruser',
      username: 'hruser',
      password: 'hradmin@139',
      name: 'HR User',
      role: 'HR_USER',
      assignedLocations: [],
      assignedCampaigns: []
    });
    modified = true;
  }

  if (!data.campaignWinners || typeof data.campaignWinners !== 'object') {
    data.campaignWinners = {};
    modified = true;
  }

  // Backfill campaignWinners from existing spinLogs so no historical winner is ever lost
  if (Array.isArray(data.spinLogs)) {
    for (const l of data.spinLogs) {
      if (l.isPrize && l.campaignId && l.epf) {
        const epf = String(l.epf).trim().toUpperCase();
        if (!data.campaignWinners[l.campaignId]) data.campaignWinners[l.campaignId] = {};
        if (!data.campaignWinners[l.campaignId][epf]) {
          data.campaignWinners[l.campaignId][epf] = {
            id: l.id,
            epf,
            operatorName: l.operatorName || '',
            locationName: l.locationName || '',
            giftName: l.giftName,
            giftImage: l.giftImage || '',
            slotNumber: l.slotNumber,
            timestamp: l.timestamp
          };
          modified = true;
        }
      }
    }
  }

  if (modified) {
    db.write(data);
  }
  return data;
};

// Helper to resolve authenticated user from Bearer token
const getAuthUser = (req, data) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return null;
  const token = authHeader.replace('Bearer ', '').trim();
  const raw = token.replace(/^token-/, '');
  const lastDash = raw.lastIndexOf('-');
  const userId = lastDash !== -1 ? raw.substring(0, lastDash) : raw;
  return (data.users || []).find(u => u.id === userId) || null;
};

// ==========================================
// 1. AUTHENTICATION ROUTES
// ==========================================
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body;
  const data = db.read();
  const user = data.users.find(u => u.username === username && u.password === password);
  
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' });
  }

  const { password: _, ...userInfo } = user;
  res.json({
    token: `token-${user.id}-${Date.now()}`,
    user: userInfo
  });
});

app.get('/api/auth/me', (req, res) => {
  const authHeader = req.headers.authorization;
  if (!authHeader) return res.status(401).json({ error: 'Unauthorized' });
  
  const token = authHeader.replace('Bearer ', '');
  const raw = token.replace(/^token-/, '');
  const lastDash = raw.lastIndexOf('-');
  const userId = lastDash !== -1 ? raw.substring(0, lastDash) : raw;
  const data = db.read();
  const user = data.users.find(u => u.id === userId);
  
  if (!user) return res.status(401).json({ error: 'Session expired' });
  const { password: _, ...userInfo } = user;
  res.json({ user: userInfo });
});

// ==========================================
// 2. CAMPAIGNS API
// ==========================================
app.get('/api/campaigns', (req, res) => {
  const data = sanitizeRelationalData(db.read());
  const campaigns = (data.campaigns || []).map(c => ({
    ...c,
    gifts: sortGifts(c.gifts),
    dailyStats: computeCampaignDailyStats(c, data.spinLogs)
  }));
  res.json(campaigns);
});

app.get('/api/campaigns/:id', (req, res) => {
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  res.json({
    ...campaign,
    gifts: sortGifts(campaign.gifts),
    dailyStats: computeCampaignDailyStats(campaign, data.spinLogs)
  });
});

// Public endpoint for Intranet staff link (?epf=...)
app.get('/api/public/campaigns/:id', (req, res) => {
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ error: 'X-mas Raffle Draw not found.' });

  const scheduleStatus = evaluatePromotionSchedule(campaign);
  const dailyLimit = Number(campaign.dailySpinLimit) > 0 ? Number(campaign.dailySpinLimit) : 3;
  const rawEpf = req.query.epf;
  const epf = rawEpf ? decodeEpfParam(String(rawEpf)) : null;

  if (rawEpf && !epf) {
    return res.status(400).json({
      error: 'Invalid or unencoded Staff EPF. Please access this X-mas Raffle Draw from the Continental Insurance Intranet Portal.'
    });
  }

  let staffStatus = null;
  if (epf) {
    const spinsUsedToday = getDailyEpfSpins(data, campaign.id, epf);
    staffStatus = {
      epf,
      spinsUsedToday,
      dailyLimit,
      spinsRemaining: Math.max(0, dailyLimit - spinsUsedToday)
    };
  }

  const mergedTheme = {
    ...(data.theme || {}),
    ...(campaign.theme || {})
  };

  res.json({
    campaign: {
      ...campaign,
      gifts: sortGifts(campaign.gifts)
    },
    theme: mergedTheme,
    scheduleStatus,
    staffStatus
  });
});

app.post('/api/campaigns', (req, res) => {
  const data = db.read();
  const newCampaign = {
    id: `camp-${Date.now()}`,
    name: req.body.name || 'New Continental Promotion',
    description: req.body.description || '',
    status: req.body.status || 'active',
    durationMinutes: Number(req.body.durationMinutes) || 120,
    startTime: req.body.startTime || new Date().toISOString(),
    startDate: req.body.startDate || '',
    endDate: req.body.endDate || '',
    workingHoursStart: req.body.workingHoursStart || '08:30',
    workingHoursEnd: req.body.workingHoursEnd || '17:00',
    dailySpinLimit: Number(req.body.dailySpinLimit) > 0 ? Number(req.body.dailySpinLimit) : 3,
    spinDurationSeconds: Number(req.body.spinDurationSeconds) > 0 ? Number(req.body.spinDurationSeconds) : 5,
    targetParticipants: Number(req.body.targetParticipants) || 0,
    excludePreviousWinners: Boolean(req.body.excludePreviousWinners),
    excludeWeekends: Boolean(req.body.excludeWeekends),
    assignedLocations: req.body.assignedLocations || [],
    totalSpins: 0,
    totalPrizesWon: 0,
    gifts: sortGifts(req.body.gifts || [])
  };

  data.campaigns.push(newCampaign);
  db.write(data);
  res.status(201).json(newCampaign);
});

app.put('/api/campaigns/:id', (req, res) => {
  const data = db.read();
  const index = data.campaigns.findIndex(c => c.id === req.params.id);
  const updatedGifts = req.body.gifts ? sortGifts(req.body.gifts) : [];

  if (index === -1) {
    // Campaign does not exist yet -> Upsert / Create it
    const newCampaign = {
      id: req.params.id,
      name: req.body.name || 'New Anchor Campaign',
      description: req.body.description || '',
      status: req.body.status || 'active',
      durationMinutes: Number(req.body.durationMinutes) || 120,
      startTime: req.body.startTime || new Date().toISOString(),
      assignedLocations: req.body.assignedLocations || [],
      totalSpins: 0,
      totalPrizesWon: 0,
      ...req.body,
      gifts: updatedGifts
    };
    data.campaigns.push(newCampaign);
    db.write(data);
    return res.status(201).json(newCampaign);
  }

  const mergedCamp = {
    ...data.campaigns[index],
    ...req.body,
    gifts: updatedGifts.length > 0 ? updatedGifts : data.campaigns[index].gifts,
    id: req.params.id
  };
  const stats = computeCampaignDailyStats(mergedCamp, data.spinLogs);
  if (mergedCamp.workingHoursStart && mergedCamp.workingHoursEnd) {
    mergedCamp.durationMinutes = stats.totalDurationMinutes;
  }
  data.campaigns[index] = mergedCamp;

  db.write(data);
  res.json({
    ...data.campaigns[index],
    dailyStats: stats
  });
});

app.delete('/api/campaigns/:id', (req, res) => {
  const data = db.read();
  const campId = req.params.id;
  data.campaigns = (data.campaigns || []).filter(c => c.id !== campId);

  // Cascade cleanup: remove deleted campaign from all users
  if (Array.isArray(data.users)) {
    data.users.forEach(u => {
      if (Array.isArray(u.assignedCampaigns)) {
        u.assignedCampaigns = u.assignedCampaigns.filter(id => id !== campId);
      }
    });
  }

  // Update locations assigned to this campaign
  if (Array.isArray(data.locations)) {
    data.locations.forEach(l => {
      if (l.assignedCampaignId === campId) {
        l.assignedCampaignId = data.campaigns?.[0]?.id || '';
      }
    });
  }

  // Cascade cleanup: remove spinLogs, campaignWinners, and dailyEpfSpins for deleted campaign
  if (Array.isArray(data.spinLogs)) {
    data.spinLogs = data.spinLogs.filter(l => l.campaignId !== campId);
  }
  if (data.campaignWinners && data.campaignWinners[campId]) {
    delete data.campaignWinners[campId];
  }
  if (data.dailyEpfSpins && typeof data.dailyEpfSpins === 'object') {
    for (const dateKey of Object.keys(data.dailyEpfSpins)) {
      if (data.dailyEpfSpins[dateKey] && data.dailyEpfSpins[dateKey][campId]) {
        delete data.dailyEpfSpins[dateKey][campId];
      }
    }
  }

  db.write(data);
  res.json({ success: true });
});

app.post('/api/campaigns/:id/reset-inventory', (req, res) => {
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  campaign.gifts = sortGifts(campaign.gifts).map(g => ({
    ...g,
    remainingInventory: g.totalInventory
  }));
  campaign.startTime = new Date().toISOString();
  campaign.lastPrizeWonTime = null;

  const totalPrizeUnits = campaign.gifts.filter(g => g.isPrize).reduce((s, g) => s + (Number(g.totalInventory) || 0), 0);
  const durationMs = (Number(campaign.durationMinutes) || 120) * 60 * 1000;
  const baseGapMs = totalPrizeUnits > 0 ? durationMs / totalPrizeUnits : 60000;
  const initialDelay = Math.round(baseGapMs * (0.35 + Math.random() * 0.65));
  campaign.nextPrizeEligibleTime = new Date(Date.now() + initialDelay).toISOString();

  campaign.totalSpins = 0;
  campaign.totalPrizesWon = 0;

  db.write(data);
  res.json(campaign);
});

app.post('/api/campaigns/:id/start', (req, res) => {
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });

  campaign.status = 'active';
  if (!campaign.startTime) {
    campaign.startTime = new Date().toISOString();
  }
  db.write(data);
  res.json({
    ...campaign,
    gifts: sortGifts(campaign.gifts),
    scheduleStatus: evaluatePromotionSchedule(campaign)
  });
});

// ==========================================
// 3. MULTI-LOCATION SPIN EXECUTION
// ==========================================
app.post('/api/campaigns/:id/spin', (req, res) => {
  const { locationId, operatorId, epf: rawEpf } = req.body;
  const epf = rawEpf ? decodeEpfParam(String(rawEpf)) : '';
  if (rawEpf && !epf) {
    return res.status(400).json({
      error: 'Invalid or unencoded Staff EPF. Please access this X-mas Raffle Draw from the Continental Insurance Intranet Portal.'
    });
  }
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);

  if (!campaign) {
    return res.status(404).json({ error: 'Campaign not found' });
  }

  const scheduleStatus = evaluatePromotionSchedule(campaign);
  if (!scheduleStatus.isOpen) {
    return res.status(400).json({
      error: scheduleStatus.reason,
      scheduleStatus
    });
  }

  const dailyLimit = Number(campaign.dailySpinLimit) > 0 ? Number(campaign.dailySpinLimit) : 3;
  const todayStr = getLocalDateString();

  if (epf) {
    const spinsUsedToday = getDailyEpfSpins(data, campaign.id, epf, todayStr);
    if (spinsUsedToday >= dailyLimit) {
      return res.status(400).json({
        error: `Daily spin limit reached! Staff EPF ${epf} has already used all ${dailyLimit} daily spins for today. Please try again tomorrow.`,
        dailyLimitReached: true,
        spinsUsedToday,
        dailyLimit,
        spinsRemaining: 0
      });
    }
  }

  // Ensure gifts are sorted by slotNumber
  campaign.gifts = sortGifts(campaign.gifts);

  // Match location by ID or name
  const location = data.locations.find(l => l.id === locationId || l.name === locationId)
    || (epf ? { name: 'Intranet Portal', id: 'intranet' } : data.locations[0])
    || { name: 'Direct Terminal', id: locationId };

  const operator = data.users.find(u => u.id === operatorId)
    || (epf ? { name: `Staff EPF: ${epf}`, id: `epf-${epf}`, role: 'staff' } : { name: 'Booth Operator', id: operatorId });

  // Authorization check for non-admin operators (skip for public staff EPF spins)
  if (!epf && operator && operator.role !== 'admin') {
    // If operator has specific assigned campaigns, verify this campaign is allowed
    if (Array.isArray(operator.assignedCampaigns) && operator.assignedCampaigns.length > 0) {
      if (!operator.assignedCampaigns.includes(campaign.id)) {
        return res.status(403).json({ error: 'You are not authorized to run spins for this campaign.' });
      }
    }

    // If operator has specific assigned locations, verify this location is allowed
    if (Array.isArray(operator.assignedLocations) && operator.assignedLocations.length > 0) {
      if (!operator.assignedLocations.includes(location.id)) {
        return res.status(403).json({ error: 'You are not authorized to run spins at this location.' });
      }
    }
  }

  // Verify campaign is active at this location (skip for intranet EPF portal spins)
  if (!epf && Array.isArray(campaign.assignedLocations) && campaign.assignedLocations.length > 0) {
    if (!campaign.assignedLocations.includes(location.id)) {
      return res.status(400).json({ error: 'This campaign is not active at the selected location booth.' });
    }
  }

  try {
    const campLogs = (data.spinLogs || []).filter(l => l.campaignId === campaign.id);
    const todayLogs = campLogs.filter(l => getLocalDateString(new Date(l.timestamp)) === todayStr);
    const spinsDoneToday = todayLogs.length;
    const prizesWonToday = todayLogs.filter(l => l.isPrize).length;
    const hasWonPreviously = epf
      ? Boolean(data.campaignWinners?.[campaign.id]?.[epf]) || campLogs.some(l => l.isPrize && normalizeEpf(l.epf) === epf)
      : false;

    const outcome = determineSpinOutcome(campaign, location.id, operator, {
      spinsDoneToday,
      prizesWonToday,
      hasWonPreviously
    });

    if (outcome.isPrize) {
      const giftToUpdate = campaign.gifts.find(g => g.id === outcome.selectedGift.id);
      if (giftToUpdate && giftToUpdate.remainingInventory > 0) {
        giftToUpdate.remainingInventory -= 1;
        campaign.totalPrizesWon = (campaign.totalPrizesWon || 0) + 1;
        campaign.lastPrizeWonTime = new Date().toISOString();
        if (outcome.nextPrizeEligibleTime) {
          campaign.nextPrizeEligibleTime = outcome.nextPrizeEligibleTime;
        }
        if (location && typeof location.winCount === 'number') location.winCount = (location.winCount || 0) + 1;
      }
    }

    campaign.totalSpins = (campaign.totalSpins || 0) + 1;
    if (location && typeof location.spinCount === 'number') location.spinCount = (location.spinCount || 0) + 1;

    let staffStatus = null;
    if (epf) {
      const updatedCount = incrementDailyEpfSpins(data, campaign.id, epf, todayStr);
      staffStatus = {
        epf,
        spinsUsedToday: updatedCount,
        dailyLimit,
        spinsRemaining: Math.max(0, dailyLimit - updatedCount)
      };
    }

    const logEntry = {
      id: `spin-${Date.now()}-${Math.round(Math.random() * 1000)}`,
      campaignId: campaign.id,
      campaignName: campaign.name,
      locationId: location.id,
      locationName: location.name,
      operatorId: operator.id,
      operatorName: operator.name,
      epf: epf || '',
      giftId: outcome.selectedGift.id,
      giftName: outcome.selectedGift.name,
      giftImage: outcome.selectedGift.imageUrl || '',
      isPrize: outcome.isPrize,
      slotNumber: outcome.slotNumber,
      timestamp: new Date().toISOString(),
      remainingAfter: outcome.selectedGift.remainingInventory
    };

    if (!data.spinLogs) data.spinLogs = [];
    data.spinLogs.unshift(logEntry);

    if (outcome.isPrize && epf) {
      if (!data.campaignWinners) data.campaignWinners = {};
      if (!data.campaignWinners[campaign.id]) data.campaignWinners[campaign.id] = {};
      if (!data.campaignWinners[campaign.id][epf]) {
        data.campaignWinners[campaign.id][epf] = {
          id: logEntry.id,
          epf,
          operatorName: logEntry.operatorName || '',
          locationName: logEntry.locationName || '',
          giftName: logEntry.giftName,
          giftImage: logEntry.giftImage || '',
          slotNumber: logEntry.slotNumber,
          timestamp: logEntry.timestamp
        };
      }
    }

    db.write(data);

    res.json({
      outcome,
      campaign,
      log: logEntry,
      staffStatus,
      scheduleStatus
    });
  } catch (err) {
    console.error('Spin error:', err);
    res.status(500).json({ error: err.message || 'Error processing spin' });
  }
});

// ==========================================
// 4. LOCATIONS API
// ==========================================
app.get('/api/locations', (req, res) => {
  const data = sanitizeRelationalData(db.read());
  res.json(data.locations);
});

app.post('/api/locations', (req, res) => {
  const data = db.read();
  const newLocation = {
    id: `loc-${Date.now()}`,
    name: req.body.name || 'New Outlet',
    code: req.body.code || 'OUT',
    city: req.body.city || '',
    assignedCampaignId: req.body.assignedCampaignId || (data.campaigns[0]?.id || ''),
    spinCount: 0,
    winCount: 0
  };
  data.locations.push(newLocation);
  
  // Also assign this location to the active campaign automatically
  if (data.campaigns.length > 0) {
    data.campaigns.forEach(c => {
      if (!c.assignedLocations) c.assignedLocations = [];
      if (!c.assignedLocations.includes(newLocation.id)) {
        c.assignedLocations.push(newLocation.id);
      }
    });
  }

  // Also assign to users
  data.users.forEach(u => {
    if (!u.assignedLocations) u.assignedLocations = [];
    if (!u.assignedLocations.includes(newLocation.id)) {
      u.assignedLocations.push(newLocation.id);
    }
  });

  db.write(data);
  res.status(201).json(newLocation);
});

app.put('/api/locations/:id', (req, res) => {
  const data = db.read();
  const idx = data.locations.findIndex(l => l.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Location not found' });
  data.locations[idx] = { ...data.locations[idx], ...req.body, id: req.params.id };
  db.write(data);
  res.json(data.locations[idx]);
});

app.delete('/api/locations/:id', (req, res) => {
  const data = db.read();
  const locId = req.params.id;
  data.locations = (data.locations || []).filter(l => l.id !== locId);

  // Cascade cleanup: remove deleted location from all users
  if (Array.isArray(data.users)) {
    data.users.forEach(u => {
      if (Array.isArray(u.assignedLocations)) {
        u.assignedLocations = u.assignedLocations.filter(id => id !== locId);
      }
    });
  }

  // Cascade cleanup: remove deleted location from all campaigns
  if (Array.isArray(data.campaigns)) {
    data.campaigns.forEach(c => {
      if (Array.isArray(c.assignedLocations)) {
        c.assignedLocations = c.assignedLocations.filter(id => id !== locId);
      }
    });
  }

  db.write(data);
  res.json({ success: true });
});

app.post('/api/locations/:id/reset', (req, res) => {
  const data = db.read();
  const loc = data.locations.find(l => l.id === req.params.id);
  if (!loc) return res.status(404).json({ error: 'Location not found' });
  loc.spinCount = 0;
  loc.winCount = 0;
  db.write(data);
  res.json(loc);
});

// ==========================================
// 5. USERS API
// ==========================================
app.get('/api/users', (req, res) => {
  const data = sanitizeRelationalData(db.read());
  const authUser = getAuthUser(req, data);
  let usersList = data.users || [];
  if (authUser && authUser.role === 'HR_USER') {
    usersList = usersList.filter(u => u.id === authUser.id);
  }
  const safeUsers = usersList.map(({ password, ...u }) => u);
  res.json(safeUsers);
});

app.post('/api/users', (req, res) => {
  const data = db.read();
  const authUser = getAuthUser(req, data);
  if (authUser && authUser.role === 'HR_USER') {
    return res.status(403).json({ error: 'HR_USER is not permitted to create user accounts.' });
  }
  const newUser = {
    id: `usr-${Date.now()}`,
    username: req.body.username,
    password: req.body.password || 'password123',
    name: req.body.name,
    role: req.body.role || 'operator',
    assignedLocations: req.body.assignedLocations || [],
    assignedCampaigns: req.body.assignedCampaigns || []
  };
  data.users.push(newUser);
  db.write(data);
  const { password: _, ...safeUser } = newUser;
  res.status(201).json(safeUser);
});

app.put('/api/users/:id', (req, res) => {
  const data = db.read();
  const authUser = getAuthUser(req, data);
  if (authUser && authUser.role === 'HR_USER' && req.params.id !== authUser.id) {
    return res.status(403).json({ error: 'HR_USER can only view and update their own account.' });
  }
  const idx = data.users.findIndex(u => u.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'User not found' });

  const existing = data.users[idx];
  const updatedRole = (authUser && authUser.role === 'HR_USER') ? 'HR_USER' : (req.body.role || existing.role);
  data.users[idx] = {
    ...existing,
    ...req.body,
    role: updatedRole,
    password: req.body.password ? req.body.password : existing.password,
    id: req.params.id
  };
  db.write(data);
  const { password: _, ...safeUser } = data.users[idx];
  res.json(safeUser);
});

app.delete('/api/users/:id', (req, res) => {
  const data = db.read();
  const authUser = getAuthUser(req, data);
  if (authUser && authUser.role === 'HR_USER') {
    return res.status(403).json({ error: 'HR_USER is not permitted to delete user accounts.' });
  }
  data.users = data.users.filter(u => u.id !== req.params.id);
  db.write(data);
  res.json({ success: true });
});

// ==========================================
// 6. THEME & DISPLAY IMAGES API
// ==========================================
app.get('/api/theme', (req, res) => {
  const data = db.read();
  res.json(data.theme);
});

app.put('/api/theme', (req, res) => {
  const data = db.read();
  data.theme = {
    ...data.theme,
    ...req.body
  };
  db.write(data);
  res.json(data.theme);
});

app.get('/api/campaigns/:id/theme', (req, res) => {
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  // Automatically apply default theme if no custom theme
  const mergedTheme = {
    ...data.theme,
    ...(campaign.theme || {})
  };
  res.json({
    theme: mergedTheme,
    isCustom: !!campaign.theme
  });
});

app.put('/api/campaigns/:id/theme', (req, res) => {
  const data = db.read();
  const campaign = data.campaigns.find(c => c.id === req.params.id);
  if (!campaign) return res.status(404).json({ error: 'Campaign not found' });
  if (req.body.resetToDefault) {
    delete campaign.theme;
  } else {
    campaign.theme = {
      ...(campaign.theme || {}),
      ...req.body
    };
  }
  db.write(data);
  res.json({
    theme: {
      ...data.theme,
      ...(campaign.theme || {})
    },
    isCustom: !!campaign.theme
  });
});

// ==========================================
// 7. FILE UPLOADS API
// ==========================================
app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file uploaded' });
  }
  const fileUrl = `/uploads/${req.file.filename}`;
  res.json({ url: fileUrl, filename: req.file.filename });
});

// ==========================================
// 8. AUDIT LOGS & EHRM EMPLOYEE ENRICHMENT
// ==========================================
app.get('/api/ehrm/photo', async (req, res) => {
  try {
    const photoUrl = req.query.url;
    const result = await fetchEhrmPhoto(String(photoUrl || ''));
    if (!result) {
      return res.status(404).end();
    }
    res.setHeader('Content-Type', result.contentType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.send(result.buffer);
  } catch (err) {
    console.error('Photo proxy error:', err.message);
    res.status(500).end();
  }
});

app.get('/api/campaigns/:id/winners', async (req, res) => {
  const data = db.read();
  const limit = Number(req.query.limit) || 500;
  const dateFilter = (req.query.date && req.query.date !== 'undefined' && req.query.date !== 'null')
    ? String(req.query.date).trim()
    : '';
  const scope = req.query.scope === 'all' ? 'all' : 'today';
  const todayStr = getLocalDateString(new Date());

  // Merge spinLogs winners with permanent campaignWinners map so evicted historical winners are preserved
  const mergedMap = new Map();
  const savedWinners = Object.values(data.campaignWinners?.[req.params.id] || {});
  for (const w of savedWinners) {
    if (w && w.id) mergedMap.set(w.id, { ...w, campaignId: req.params.id, isPrize: true });
  }
  for (const l of (data.spinLogs || [])) {
    if (l.campaignId === req.params.id && l.isPrize) {
      mergedMap.set(l.id, l);
    }
  }

  const rawWinners = [...mergedMap.values()]
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .filter(l => {
      if (dateFilter) {
        return getLocalDateString(new Date(l.timestamp)) === dateFilter;
      }
      if (scope === 'all') return true;
      return getLocalDateString(new Date(l.timestamp)) === todayStr;
    })
    .slice(0, limit);

  const uniqueEpfs = [...new Set(rawWinners.map(w => normalizeEpf(w.epf)).filter(Boolean))];
  const empEntries = await Promise.all(
    uniqueEpfs.map(async (epf) => [epf, await getEmployeeByEpf(epf)])
  );
  const empMap = Object.fromEntries(empEntries);

  const winners = rawWinners.map(l => {
    const normEpf = normalizeEpf(l.epf);
    const emp = normEpf ? empMap[normEpf] : null;
    return {
      id: l.id,
      epf: l.epf || '',
      employeeName: emp?.fullName || '',
      employeePhoto: emp?.photoUrl || '',
      department: emp?.department || '',
      branch: emp?.branch || '',
      designation: emp?.designation || '',
      operatorName: l.operatorName || '',
      locationName: l.locationName || '',
      giftName: l.giftName,
      giftImage: l.giftImage || '',
      slotNumber: l.slotNumber,
      timestamp: l.timestamp
    };
  });
  res.json(winners);
});

app.get('/api/logs', (req, res) => {
  const data = db.read();
  const { campaignId, locationId, date, limit } = req.query;
  let logs = data.spinLogs || [];
  if (campaignId && campaignId !== 'undefined' && campaignId !== 'null') {
    logs = logs.filter(l => l.campaignId === campaignId);
  }
  if (locationId && locationId !== 'undefined' && locationId !== 'null') {
    logs = logs.filter(l => l.locationId === locationId);
  }
  if (date && date !== 'undefined' && date !== 'null') {
    logs = logs.filter(l => getLocalDateString(new Date(l.timestamp)) === date);
  }
  if (limit && limit !== 'all' && limit !== '0' && !Number.isNaN(Number(limit))) {
    logs = logs.slice(0, Number(limit));
  }
  res.json(logs);
});

// Production client serving
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

app.listen(PORT, () => {
  sanitizeRelationalData(db.read());
  console.log(`Lucky Wheeler API Server running on port ${PORT}`);
});
