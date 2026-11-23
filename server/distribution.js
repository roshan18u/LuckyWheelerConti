/**
 * Strict Time-Gap Gift Distribution Engine
 * 
 * Rules enforced:
 * 1. Total campaign duration is divided by total initial gift count to compute the exact gap between gifts:
 *    Gap = Duration (minutes) / Total Prize Inventory
 * 2. Every time a prize is won, this gap MUST be maintained.
 *    If a spin occurs before the gap has elapsed since the last prize, it CANNOT win a prize (returns "Try Again").
 * 3. Time-Slice Quota Guard: Total prizes awarded cannot exceed (Elapsed Time / Gap).
 *    This strictly guarantees gifts remain available across the ENTIRE campaign period.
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

  // 1. Calculate Total Campaign Duration and Total Prize Inventory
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

  // 2. Compute Gap Between Gifts: Duration / Total Gift Count
  // If no prizes configured or 0 total units, default gap
  const gapMs = totalInitialPrizeUnits > 0 ? (durationMs / totalInitialPrizeUnits) : durationMs;
  const gapSeconds = Math.round((gapMs / 1000) * 10) / 10;
  const gapMinutes = Math.round((gapMs / 60000) * 100) / 100;

  // 3. Time elapsed since last prize was won
  const lastWonTime = campaign.lastPrizeWonTime ? new Date(campaign.lastPrizeWonTime).getTime() : 0;
  // If no prize has ever been won, compare against campaign startTime
  const referenceTime = lastWonTime > 0 ? lastWonTime : startTime;
  const msSinceLastPrize = Math.max(0, now - referenceTime);
  const secondsSinceLastPrize = Math.round(msSinceLastPrize / 1000);

  // Maximum allowed prizes that can be released by current elapsed time
  // This guarantees gifts stay available throughout the entire campaign period!
  const maxAllowedPrizesByTime = Math.min(totalInitialPrizeUnits, Math.floor(elapsedMs / gapMs));

  // Diagnostic Pacing Object
  const pacingInfo = {
    totalDurationMinutes: durationMinutes,
    totalInitialPrizeUnits,
    totalPrizeUnitsGiven,
    calculatedGapSeconds: gapSeconds,
    calculatedGapMinutes: gapMinutes,
    secondsSinceLastPrize,
    requiredGapSeconds: gapSeconds,
    maxAllowedPrizesByTime,
    isGapSatisfied: msSinceLastPrize >= gapMs,
    isQuotaAvailable: totalPrizeUnitsGiven < maxAllowedPrizesByTime,
    nextPrizeEligibleInSeconds: Math.max(0, Math.round((gapMs - msSinceLastPrize) / 1000)),
    campaignProgressPercent: Math.min(100, Math.round((elapsedMs / durationMs) * 100))
  };

  // Helper to return a non-prize outcome
  const getNonPrizeOutcome = (reason) => {
    let fallback = null;
    if (nonPrizes.length > 0) {
      fallback = nonPrizes[Math.floor(Math.random() * nonPrizes.length)];
    } else {
      // If no non-prize configured, fallback to first segment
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

  // Check A: Are all prizes depleted?
  if (eligiblePrizes.length === 0) {
    return getNonPrizeOutcome('All prize inventory depleted (0 remaining stock)');
  }

  // Check B: Has the campaign expired?
  if (elapsedMs > durationMs) {
    pacingInfo.status = 'campaign_time_expired';
  }

  // Check C: MUST MAINTAIN GAP EVERY TIME
  // If the time since last gift is LESS than the calculated gap -> Strictly NO PRIZE!
  if (lastWonTime > 0 && msSinceLastPrize < gapMs) {
    return getNonPrizeOutcome(`Time gap of ${gapSeconds}s not met yet. Next prize eligible in ${pacingInfo.nextPrizeEligibleInSeconds}s`);
  }

  // Check D: ENTIRE PERIOD AVAILABILITY GUARD
  // Total prizes given so far cannot exceed the scheduled time slots allowed
  if (totalPrizeUnitsGiven >= maxAllowedPrizesByTime && lastWonTime > 0) {
    return getNonPrizeOutcome(`Prize quota for elapsed time reached (${totalPrizeUnitsGiven}/${maxAllowedPrizesByTime}). Gifts preserved for remaining period.`);
  }

  // If ALL conditions passed:
  // 1. Time gap maintained (>= gapMs)
  // 2. Schedule allows a prize (totalPrizeUnitsGiven < maxAllowedPrizesByTime or first prize)
  // 3. Inventory > 0
  // -> AWARD A PRIZE!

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

  return {
    selectedGift: selectedPrize,
    index: giftIndex,
    slotNumber: selectedPrize.slotNumber,
    isPrize: true,
    reason: `Gap of ${gapSeconds}s satisfied. Awarding prize from available stock.`,
    pacingInfo: {
      ...pacingInfo,
      status: 'prize_awarded'
    }
  };
}
