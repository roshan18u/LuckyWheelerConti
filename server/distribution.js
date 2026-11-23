/**
 * Randomized Time-Gap Gift Distribution Engine
 * 
 * Rules enforced:
 * 1. Very First Customer Win Prevention: First customer does NOT automatically win.
 *    Requires an initial random elapsed interval and probabilistic check.
 * 2. Randomized Duration: Intervals between gifts are dynamic and randomized
 *    (varying between 50% and 150% of the base campaign interval).
 * 3. Entire Period Availability Guarantee: Cumulative prizes awarded are strictly
 *    governed by elapsed campaign time:
 *    maxAllowedPrizes = floor((elapsedTime / totalDuration) * totalInitialPrizes) + 1.
 *    Prizes can NEVER be depleted early.
 * 4. Zero-Inventory Guard: Any gift with remainingInventory <= 0 can NEVER be selected.
 */
export function determineSpinOutcome(campaign, locationId, operatorUser) {
  // Always sort gifts strictly by slotNumber ascending
  const rawGifts = campaign.gifts || [];
  const gifts = [...rawGifts].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));
  
  const activeGifts = gifts.filter(g => g.isEnabled !== false);
  const eligiblePrizes = activeGifts.filter(g => g.isPrize && (Number(g.remainingInventory) || 0) > 0);
  const nonPrizes = activeGifts.filter(g => !g.isPrize);

  if (activeGifts.length === 0) {
    throw new Error('No active segments configured in this campaign.');
  }

  // 1. Calculate Campaign Duration & Inventory
  const durationMinutes = Number(campaign.durationMinutes) || 120;
  const durationMs = durationMinutes * 60 * 1000;
  const startTime = new Date(campaign.startTime || Date.now()).getTime();
  const now = Date.now();
  const elapsedMs = Math.max(0, now - startTime);

  // Total initial prize units across all prize gifts
  const totalInitialPrizeUnits = activeGifts
    .filter(g => g.isPrize)
    .reduce((sum, g) => sum + (Number(g.totalInventory) || 0), 0);

  // Total prize units awarded so far
  const totalPrizeUnitsGiven = activeGifts
    .filter(g => g.isPrize)
    .reduce((sum, g) => sum + Math.max(0, (Number(g.totalInventory) || 0) - (Number(g.remainingInventory) || 0)), 0);

  // Base average gap across entire campaign: Duration / Total Initial Prizes
  const baseGapMs = totalInitialPrizeUnits > 0 ? (durationMs / totalInitialPrizeUnits) : durationMs;
  const baseGapSeconds = Math.round((baseGapMs / 1000) * 10) / 10;

  // 2. Randomized Target Time for Next Prize Eligibility
  let nextEligibleTime = campaign.nextPrizeEligibleTime ? new Date(campaign.nextPrizeEligibleTime).getTime() : null;

  // First customer protection & random initialization
  if (!nextEligibleTime) {
    if (campaign.lastPrizeWonTime) {
      const lastWon = new Date(campaign.lastPrizeWonTime).getTime();
      nextEligibleTime = lastWon + Math.round(baseGapMs * 0.75);
    } else {
      // First spin of campaign: delay first prize so 1st customer does NOT automatically win!
      const initialDelay = Math.round(baseGapMs * (0.35 + Math.random() * 0.65));
      nextEligibleTime = startTime + initialDelay;
    }
  }

  const secondsUntilEligible = Math.max(0, Math.round((nextEligibleTime - now) / 1000));
  const isTimeEligible = now >= nextEligibleTime;

  // 3. Strict Quota Guard: Guarantee gifts remain available across the ENTIRE campaign period
  const progressRatio = Math.min(1.0, elapsedMs / durationMs);
  const maxAllowedPrizesByTime = Math.min(totalInitialPrizeUnits, Math.floor(progressRatio * totalInitialPrizeUnits) + 1);
  const isQuotaAvailable = totalPrizeUnitsGiven < maxAllowedPrizesByTime;

  // Diagnostic Pacing Object
  const pacingInfo = {
    totalDurationMinutes: durationMinutes,
    totalInitialPrizeUnits,
    totalPrizeUnitsGiven,
    baseGapSeconds,
    secondsUntilNextEligible: secondsUntilEligible,
    isTimeEligible,
    maxAllowedPrizesByTime,
    isQuotaAvailable,
    campaignProgressPercent: Math.min(100, Math.round((elapsedMs / durationMs) * 100))
  };

  // Helper to return a non-prize outcome
  const getNonPrizeOutcome = (reason) => {
    let fallback = null;
    if (nonPrizes.length > 0) {
      fallback = nonPrizes[Math.floor(Math.random() * nonPrizes.length)];
    } else {
      fallback = activeGifts[0];
    }
    const idx = gifts.findIndex(g => g.id === fallback.id);
    return {
      selectedGift: fallback,
      index: idx,
      slotNumber: fallback.slotNumber,
      isPrize: false,
      reason,
      pacingInfo
    };
  };

  // Guard A: Are all prizes depleted (0 inventory)?
  if (eligiblePrizes.length === 0) {
    return getNonPrizeOutcome('All prize inventory depleted (0 remaining stock)');
  }

  // Guard B: Campaign duration expired?
  if (elapsedMs > durationMs) {
    pacingInfo.status = 'campaign_time_expired';
  }

  // Guard C: Randomized time interval not reached yet?
  if (!isTimeEligible) {
    return getNonPrizeOutcome(`Random interval pacing active. Next prize eligible in ~${secondsUntilEligible}s`);
  }

  // Guard D: ENTIRE PERIOD AVAILABILITY GUARD
  // Total prizes given cannot exceed scheduled allowance for current elapsed time
  if (!isQuotaAvailable) {
    return getNonPrizeOutcome(`Prize quota reached for elapsed time (${totalPrizeUnitsGiven}/${maxAllowedPrizesByTime}). Stock preserved for remaining period.`);
  }

  // Guard E: Natural Probabilistic Roll (prevents mechanical 100% predictability)
  const overdueMs = Math.max(0, now - nextEligibleTime);
  const winChance = Math.min(1.0, 0.45 + (overdueMs / (baseGapMs * 0.5)) * 0.55);
  if (Math.random() > winChance) {
    return getNonPrizeOutcome('Natural spin probability: try again');
  }

  // ALL GUARDS PASSED -> AWARD A PRIZE!
  // Weighted selection among eligible prizes with remainingInventory > 0
  const totalEligibleStock = eligiblePrizes.reduce((sum, p) => sum + (Number(p.remainingInventory) || 0), 0);
  let rand = Math.random() * totalEligibleStock;
  let selectedPrize = null;

  for (const p of eligiblePrizes) {
    const stock = Number(p.remainingInventory) || 0;
    if (rand <= stock) {
      selectedPrize = p;
      break;
    }
    rand -= stock;
  }

  if (!selectedPrize) {
    selectedPrize = eligiblePrizes[0];
  }

  const giftIndex = gifts.findIndex(g => g.id === selectedPrize.id);

  // Compute NEXT randomized duration (between 50% and 150% of base gap)
  const randomFactor = 0.5 + Math.random() * 1.0;
  const nextRandomGapMs = Math.round(baseGapMs * randomFactor);
  const nextPrizeEligibleTime = new Date(now + nextRandomGapMs).toISOString();

  return {
    selectedGift: selectedPrize,
    index: giftIndex,
    slotNumber: selectedPrize.slotNumber,
    isPrize: true,
    reason: `Randomized interval satisfied. Awarding prize from stock.`,
    nextPrizeEligibleTime,
    nextRandomGapSeconds: Math.round(nextRandomGapMs / 1000),
    pacingInfo: {
      ...pacingInfo,
      status: 'prize_awarded'
    }
  };
}
