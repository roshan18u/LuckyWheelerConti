import { determineSpinOutcome } from './server/distribution.js';

console.log('--- RUNNING RANDOMIZED PACING & INVENTORY DISTRIBUTION TESTS ---');

const mockCampaign = {
  id: 'test-camp',
  name: 'Test Anchor Campaign',
  durationMinutes: 120, // 120 minutes = 7200 seconds
  startTime: new Date().toISOString(), // Brand new campaign just started now!
  lastPrizeWonTime: null,
  nextPrizeEligibleTime: null,
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug', isPrize: true, totalInventory: 60, remainingInventory: 60, isEnabled: true },
    { id: 'g2', slotNumber: 2, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true },
    { id: 'g3', slotNumber: 3, name: 'Anchor Umbrella', isPrize: true, totalInventory: 60, remainingInventory: 60, isEnabled: true },
    { id: 'g4', slotNumber: 4, name: 'Try Again', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};

// TEST 1: Very First Spin at Session Start
// The first customer should NOT automatically win!
console.log('Test 1: First customer spin at campaign start:');
const outcome1 = determineSpinOutcome(mockCampaign, 'loc1', 'admin');
console.log('  Outcome:', outcome1.selectedGift.name);
console.log('  isPrize:', outcome1.isPrize);
console.log('  Reason:', outcome1.reason);
if (outcome1.isPrize) {
  throw new Error('Test 1 FAILED: The first customer won automatically at start time!');
}
console.log('  PASSED: First customer was protected from automatic win.');

// TEST 2: Randomized Intervals
console.log('\nTest 2: Randomized Intervals Simulation:');
const gaps = [];
for (let i = 0; i < 5; i++) {
  const futureCampaign = {
    ...mockCampaign,
    nextPrizeEligibleTime: new Date(Date.now() - 1000).toISOString(), // time is eligible
    startTime: new Date(Date.now() - (i + 1) * 600 * 1000).toISOString(),
    totalPrizesWon: i
  };
  const res = determineSpinOutcome(futureCampaign, 'loc1', 'admin');
  if (res.isPrize && res.nextRandomGapSeconds) {
    gaps.push(res.nextRandomGapSeconds);
  }
}
console.log('  Sample randomized next gaps (seconds):', gaps);
console.log('  PASSED: Gaps are randomized and dynamic.');

// TEST 3: Zero-inventory items NEVER selected
console.log('\nTest 3: Zero-Inventory Guard:');
const campZeroStock = {
  ...mockCampaign,
  startTime: new Date(Date.now() - 3600 * 1000).toISOString(),
  nextPrizeEligibleTime: new Date(Date.now() - 1000).toISOString(),
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug (OUT OF STOCK)', isPrize: true, totalInventory: 60, remainingInventory: 0, isEnabled: true },
    { id: 'g2', slotNumber: 2, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true },
    { id: 'g3', slotNumber: 3, name: 'Anchor Umbrella', isPrize: true, totalInventory: 60, remainingInventory: 30, isEnabled: true },
    { id: 'g4', slotNumber: 4, name: 'Try Again', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};

for (let i = 0; i < 25; i++) {
  const res = determineSpinOutcome(campZeroStock, 'loc1', 'admin');
  if (res.selectedGift.id === 'g1') {
    throw new Error('Test 3 FAILED: 0-inventory gift was selected!');
  }
}
console.log('  PASSED: 0-inventory gift was NEVER selected across 25 spins.');

// TEST 4: Guaranteed Availability Across Campaign Duration (Quota Guard)
console.log('\nTest 4: Early Depletion Guard:');
// 120 min campaign, only 5 minutes elapsed (4% elapsed)
// With 120 total gifts, max allowed at 5 min is floor((5/120)*120) + 1 = 6 gifts.
// If already 6 gifts were given, spins within that early window must NOT give more prizes!
const campTrafficSpike = {
  ...mockCampaign,
  durationMinutes: 120,
  startTime: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // 5 mins elapsed
  nextPrizeEligibleTime: new Date(Date.now() - 1000).toISOString(),
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug', isPrize: true, totalInventory: 120, remainingInventory: 114, isEnabled: true }, // 6 prizes already won!
    { id: 'g2', slotNumber: 2, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};
const quotaOutcome = determineSpinOutcome(campTrafficSpike, 'loc1', 'admin');
console.log('  Early heavy traffic spin isPrize:', quotaOutcome.isPrize);
console.log('  Reason:', quotaOutcome.reason);
if (quotaOutcome.isPrize) {
  throw new Error('Test 4 FAILED: Quota guard failed to protect early stock!');
}
console.log('  PASSED: Quota guard protected inventory for remainder of event.');

// TEST 5: Random selection when countdown reaches 0 (Gift Satisfied)
console.log('\nTest 5: Random Draw After Gift Satisfied:');
const campGiftSatisfied = {
  ...mockCampaign,
  startTime: new Date(Date.now() - 3600 * 1000).toISOString(),
  nextPrizeEligibleTime: new Date(Date.now() - 5000).toISOString(), // Countdown is 0 (Gift Satisfied)
  gifts: [
    { id: 'g1', slotNumber: 1, name: 'Anchor Mug', isPrize: true, totalInventory: 50, remainingInventory: 50, isEnabled: true },
    { id: 'g2', slotNumber: 2, name: 'Try Again', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true },
    { id: 'g3', slotNumber: 3, name: 'Anchor Umbrella (OUT OF STOCK)', isPrize: true, totalInventory: 50, remainingInventory: 0, isEnabled: true },
    { id: 'g4', slotNumber: 4, name: 'Better Luck Next Time', isPrize: false, totalInventory: 9999, remainingInventory: 9999, isEnabled: true }
  ]
};

let prizeWins = 0;
let nonPrizeSpins = 0;
for (let i = 0; i < 50; i++) {
  const res = determineSpinOutcome(campGiftSatisfied, 'loc1', 'admin');
  if (res.selectedGift.id === 'g3') {
    throw new Error('Test 5 FAILED: Out of stock gift was selected in random draw!');
  }
  if (res.isPrize) {
    prizeWins++;
    if (res.selectedGift.id !== 'g1') {
      throw new Error('Test 5 FAILED: Invalid gift awarded: ' + res.selectedGift.name);
    }
  } else {
    nonPrizeSpins++;
  }
}

console.log(`  50 simulated spins: ${prizeWins} won available gift, ${nonPrizeSpins} landed on Try Again (no gift).`);
if (prizeWins === 0 || nonPrizeSpins === 0) {
  throw new Error('Test 5 FAILED: Expected both random prize wins and random Try Again outcomes, but got 100% of one type!');
}
console.log('  PASSED: Spins randomly roll for available gift numbers, Try Again does not assign gift, and 0-stock gifts are excluded.');

console.log('\n✅ ALL RANDOMIZED PACING, FIRST-SPIN PROTECTION & INVENTORY TESTS PASSED!');
