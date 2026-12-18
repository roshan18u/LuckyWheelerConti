import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DB_FILE = path.join(__dirname, 'data.json');

// Initial seed data for Continental brand
const initialData = {
  theme: {
    backgroundImage: '/assets/stage_continental_xmas.jpg',
    logoUrl: '/assets/ContinentalLogo.png',
    centerLogoUrl: '/assets/ContinentalLogo.png',
    primaryColor: '#003882',
    primaryDarkColor: '#00173D',
    secondaryColor: '#00509E',
    accentColor: '#E30613',
    wheelBorderColor: '#FFB800',
    wheelArrowColor: '#E30613',
    wheelArrowGlowColor: '#00E5FF',
    logoGlowColor: '#00E5FF',
    segmentStrokeColor: '#FFFFFF',
    segmentStrokeWidth: 3,
    enableSeparationLine: true,
    hideLogo: false,
    spinAudioUrl: '',
    wonAudioUrl: '',
    loseAudioUrl: ''
  },
  users: [
    {
      id: 'usr-admin',
      username: 'admin',
      password: 'password123',
      name: 'System Administrator',
      role: 'admin',
      assignedLocations: ['loc-1795358570791'],
      assignedCampaigns: ['camp-anchor-fest-2026']
    },
    {
      id: 'usr-op-colombo',
      username: 'operator_colombo',
      password: 'password123',
      name: 'Saman Kumara (Port City Hub)',
      role: 'operator',
      assignedLocations: ['loc-1795358570791'],
      assignedCampaigns: ['camp-anchor-fest-2026']
    },
    {
      id: 'usr-hruser',
      username: 'hruser',
      password: 'hradmin@139',
      name: 'HR User',
      role: 'HR_USER',
      assignedLocations: [],
      assignedCampaigns: []
    }
  ],
  locations: [
    {
      id: 'loc-1795358570791',
      name: 'Port City',
      code: 'G001',
      city: 'Colombo',
      assignedCampaignId: 'camp-anchor-fest-2026',
      spinCount: 0,
      winCount: 0
    }
  ],
  campaigns: [
    {
      id: 'camp-anchor-fest-2026',
      name: 'Continental X-mas Celebration 2026',
      description: 'Continental Insurance staff spin & win raffle.',
      status: 'active',
      durationMinutes: 180,
      startTime: new Date().toISOString(),
      startDate: '',
      endDate: '',
      workingHoursStart: '08:30',
      workingHoursEnd: '17:00',
      dailySpinLimit: 3,
      spinDurationSeconds: 5,
      targetParticipants: 0,
      excludePreviousWinners: false,
      excludeWeekends: false,
      assignedLocations: ['loc-1795358570791'],
      totalSpins: 0,
      totalPrizesWon: 0,
      gifts: [
        {
          id: 'gift-1',
          slotNumber: 1,
          name: 'Anchor umbrella',
          color: '#003882',
          imageUrl: '/uploads/1795357716361-564397151.png',
          totalInventory: 30,
          remainingInventory: 30,
          isPrize: true,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-2',
          slotNumber: 2,
          name: 'Better Luck Next Time',
          color: '#00173D',
          imageUrl: '',
          totalInventory: 9999,
          remainingInventory: 9999,
          isPrize: false,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-3',
          slotNumber: 3,
          name: 'Anchor t shirt ',
          color: '#E30613',
          imageUrl: '/uploads/1795357726633-591671347.png',
          totalInventory: 20,
          remainingInventory: 20,
          isPrize: true,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-4',
          slotNumber: 4,
          name: 'Better Luck Next Time',
          color: '#002F6C',
          imageUrl: '',
          totalInventory: 15,
          remainingInventory: 15,
          isPrize: false,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-5',
          slotNumber: 5,
          name: 'Anchor mug',
          color: '#00509E',
          imageUrl: '/uploads/1795357743338-334562698.png',
          totalInventory: 100,
          remainingInventory: 100,
          isPrize: true,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-6',
          slotNumber: 6,
          name: 'Better Luck Next Time',
          color: '#001F4D',
          imageUrl: '',
          totalInventory: 25,
          remainingInventory: 25,
          isPrize: false,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-7',
          slotNumber: 7,
          name: 'Anchor Cap',
          color: '#00838F',
          imageUrl: '/uploads/1795357775402-746064482.png',
          totalInventory: 40,
          remainingInventory: 40,
          isPrize: true,
          slices: 1,
          isEnabled: true
        },
        {
          id: 'gift-8',
          slotNumber: 8,
          name: 'So Close! Try Again',
          color: '#0A1D4E',
          imageUrl: '',
          totalInventory: 9999,
          remainingInventory: 9999,
          isPrize: false,
          slices: 1,
          isEnabled: true
        }
      ]
    }
  ],
  spinLogs: [],
  dailyEpfSpins: {},
  campaignWinners: {}
};

class JSONDatabase {
  constructor() {
    this.ensureDb();
  }

  ensureDb() {
    if (!fs.existsSync(DB_FILE)) {
      fs.writeFileSync(DB_FILE, JSON.stringify(initialData, null, 2), 'utf-8');
    }
  }

  read() {
    try {
      this.ensureDb();
      const raw = fs.readFileSync(DB_FILE, 'utf-8');
      return JSON.parse(raw);
    } catch (err) {
      console.error('Error reading DB, restoring fallback:', err);
      return initialData;
    }
  }

  write(data) {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    } catch (err) {
      console.error('Error writing DB:', err);
      return false;
    }
  }
}

export const db = new JSONDatabase();
