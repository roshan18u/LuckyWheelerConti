import { determineSpinOutcome } from './server/distribution.js';

console.log('--- RUNNING TIME-GAP & INVENTORY DISTRIBUTION TESTS ---');

const mockCampaign = {
  id: 'test-camp',
  name: 'Test Anchor Campaign',
  durationMinutes: 120, // 120 minutes = 7200 seconds
  startTime: new Date(Date.now() - 60 * 1000).toISOString(), // Started 1 minute ago
  lastPrizeWonTime: null,
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug', isPrize: true, totalInventory: 60, remainingInventory: 60, isEnabled: true },
    { id: 'g2', slotNumber: 2, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true },
    { id: 'g3', slotNumber: 3, name: 'Anchor Umbrella', isPrize: true, totalInventory: 60, remainingInventory: 60, isEnabled: true },
    { id: 'g4', slotNumber: 4, name: 'Try Again', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};

// Test 1: Gap calculation
// 120 minutes / 120 total prizes = 1 minute = 60 seconds gap
const outcome1 = determineSpinOutcome(mockCampaign, 'loc1', 'admin');
console.log('Test 1 (Initial Spin):');
console.log('  Calculated Gap:', outcome1.pacingInfo.calculatedGapSeconds, 'seconds');
console.log('  Is Prize Won?', outcome1.isPrize, outcome1.selectedGift.name);
if (outcome1.pacingInfo.calculatedGapSeconds !== 60) {
  throw new Error(`Expected gap of 60s, got ${outcome1.pacingInfo.calculatedGapSeconds}s`);
}

// Test 2: Gap enforcement - Prize won just now, another spin 10 seconds later
const campaignAfterWin = {
  ...mockCampaign,
  lastPrizeWonTime: new Date(Date.now() - 10 * 1000).toISOString(), // 10 seconds ago
  gifts: mockCampaign.gifts.map(g => g.id === 'g1' ? { ...g, remainingInventory: 59 } : g)
};
const outcome2 = determineSpinOutcome(campaignAfterWin, 'loc1', 'admin');
console.log('\nTest 2 (Spin 10s after win, within 60s gap):');
console.log('  Is Prize Won?', outcome2.isPrize);
console.log('  Reason:', outcome2.reason);
console.log('  Seconds left in cooldown:', outcome2.pacingInfo.nextPrizeEligibleInSeconds);
if (outcome2.isPrize) {
  throw new Error('Test 2 FAILED: Prize was awarded within the required cooldown gap!');
}

// Test 3: Zero-inventory guard
const campaignZeroStock = {
  ...mockCampaign,
  durationMinutes: 120,
  startTime: new Date(Date.now() - 3600 * 1000).toISOString(), // 1 hour ago
  lastPrizeWonTime: new Date(Date.now() - 120 * 1000).toISOString(), // 2 minutes ago (> 60s gap)
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug', isPrize: true, totalInventory: 60, remainingInventory: 0, isEnabled: true }, // Out of stock!
    { id: 'g2', slotNumber: 2, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true },
    { id: 'g3', slotNumber: 3, name: 'Anchor Umbrella', isPrize: true, totalInventory: 60, remainingInventory: 50, isEnabled: true }, // Stock available
    { id: 'g4', slotNumber: 4, name: 'Try Again', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};

// Run 20 spins when gap is open - g1 with 0 inventory must NEVER be selected
console.log('\nTest 3 (Zero-Inventory Verification - 20 spins):');
for (let i = 0; i < 20; i++) {
  const outcome3 = determineSpinOutcome(campaignZeroStock, 'loc1', 'admin');
  if (outcome3.selectedGift.id === 'g1') {
    throw new Error('Test 3 FAILED: Depleted gift (0 stock) was selected!');
  }
}
console.log('  PASSED: 0-inventory gift (Anchor Mug) was never selected in 20 spins.');

// Test 4: All gifts depleted
const campaignAllDepleted = {
  ...campaignZeroStock,
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug', isPrize: true, totalInventory: 60, remainingInventory: 0, isEnabled: true },
    { id: 'g2', slotNumber: 2, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true },
    { id: 'g3', slotNumber: 3, name: 'Anchor Umbrella', isPrize: true, totalInventory: 60, remainingInventory: 0, isEnabled: true },
    { id: 'g4', slotNumber: 4, name: 'Try Again', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};
const outcome4 = determineSpinOutcome(campaignAllDepleted, 'loc1', 'admin');
console.log('\nTest 4 (All prize stock 0):');
console.log('  Is Prize Won?', outcome4.isPrize);
console.log('  Selected:', outcome4.selectedGift.name);
console.log('  Reason:', outcome4.reason);
if (outcome4.isPrize) {
  throw new Error('Test 4 FAILED: Prize was awarded when all inventory is 0!');
}

console.log('\n✅ ALL TIME-GAP, INVENTORY, AND ENTIRE PERIOD AVAILABILITY TESTS PASSED!');
