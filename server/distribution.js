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
export function determineSpinOutcome(campaign, locationId, operatorUser, context = {}) {
  // Always sort gifts strictly by slotNumber ascending
  const rawGifts = campaign.gifts || [];
  const gifts = [...rawGifts].sort((a, b) => (Number(a.slotNumber) || 0) - (Number(b.slotNumber) || 0));
  
  const activeGifts = gifts.filter(g => g.isEnabled !== false);
  const eligiblePrizes = activeGifts.filter(g => g.isPrize && (Number(g.remainingInventory) || 0) > 0);
  const nonPrizes = activeGifts.filter(g => !g.isPrize);

  if (activeGifts.length === 0) {
    throw new Error('No active segments configured in this campaign.');
  }

  // Helper to return a non-prize outcome
  const buildNonPrize = (reason, extraPacing = {}) => {
    const fallback = nonPrizes.length > 0
      ? nonPrizes[Math.floor(Math.random() * nonPrizes.length)]
      : activeGifts[0];
    const idx = gifts.findIndex(g => g.id === fallback.id);
    return {
      selectedGift: fallback,
      index: idx,
      slotNumber: fallback.slotNumber,
      isPrize: false,
      reason,
      pacingInfo: extraPacing
    };
  };

  // Guard 0: Exclude previous winners if configured
  if (campaign.excludePreviousWinners && context.hasWonPreviously) {
    return buildNonPrize('Previous winners are excluded from winning another prize in this campaign.', {
      status: 'excluded_previous_winner'
    });
  }

  // Guard A: Are all prizes depleted (0 inventory)?
  if (eligiblePrizes.length === 0) {
    return buildNonPrize('All prize inventory depleted (0 remaining stock)', {
      status: 'out_of_stock'
    });
  }

  // =========================================================================
  // MODE 1: TARGET PARTICIPANTS DYNAMIC DAILY PACING (when targetParticipants > 0)
  // =========================================================================
  const targetParticipants = Number(campaign.targetParticipants) || 0;
  if (targetParticipants > 0) {
    const totalInitialPrizeUnits = activeGifts
      .filter(g => g.isPrize)
      .reduce((sum, g) => sum + (Number(g.totalInventory) || 0), 0);
    const totalRemainingPrizeUnits = activeGifts
      .filter(g => g.isPrize)
      .reduce((sum, g) => sum + (Number(g.remainingInventory) || 0), 0);
    const totalPrizeUnitsGiven = Math.max(0, totalInitialPrizeUnits - totalRemainingPrizeUnits);

    let totalDays = 1;
    let dayIndex = 1;
    if (campaign.startDate && campaign.endDate) {
      const startD = new Date(`${campaign.startDate}T00:00:00`);
      const endD = new Date(`${campaign.endDate}T00:00:00`);
      const nowDate = new Date();
      const todayMidnight = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate());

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

    const prizesWonToday = Math.max(0, Number(context.prizesWonToday) || 0);
    const prizesWonBeforeToday = Math.max(0, totalPrizeUnitsGiven - prizesWonToday);
    const targetCumulativeByEndOfToday = Math.min(
      totalInitialPrizeUnits,
      Math.ceil((dayIndex / totalDays) * totalInitialPrizeUnits)
    );
    const dailyAllocatedGifts = Math.max(0, targetCumulativeByEndOfToday - prizesWonBeforeToday);
    const dailyRemainingGifts = Math.min(
      totalRemainingPrizeUnits,
      Math.max(0, dailyAllocatedGifts - prizesWonToday)
    );

    const dailySpinLimit = Number(campaign.dailySpinLimit) > 0 ? Number(campaign.dailySpinLimit) : 3;
    const dailyTargetSpins = targetParticipants * dailySpinLimit;
    const spinsDoneToday = Math.max(0, Number(context.spinsDoneToday) || 0);
    const dailyPendingSpins = Math.max(1, dailyTargetSpins - spinsDoneToday);

    // End-of-day time awareness: if closing time is within 45 mins, scale effective pending spins
    let effectivePendingSpins = dailyPendingSpins;
    if (campaign.workingHoursStart && campaign.workingHoursEnd) {
      const [sh, sm] = campaign.workingHoursStart.split(':').map(Number);
      const [eh, em] = campaign.workingHoursEnd.split(':').map(Number);
      const workStartMin = (sh || 0) * 60 + (sm || 0);
      const workEndMin = (eh || 0) * 60 + (em || 0);
      const totalWorkMin = workEndMin >= workStartMin
        ? Math.max(1, workEndMin - workStartMin)
        : Math.max(1, (24 * 60 - workStartMin) + workEndMin);
      const nowD = new Date();
      const nowMin = nowD.getHours() * 60 + nowD.getMinutes();
      const remMin = workEndMin >= workStartMin
        ? Math.max(0, workEndMin - nowMin)
        : (nowMin <= workEndMin ? workEndMin - nowMin : (24 * 60 - nowMin) + workEndMin);
      if (remMin > 0 && remMin <= 45) {
        const timeCapped = Math.max(dailyRemainingGifts, Math.round(dailyTargetSpins * (remMin / totalWorkMin)));
        effectivePendingSpins = Math.min(dailyPendingSpins, timeCapped);
      }
    }

    const baseProb = dailyRemainingGifts > 0
      ? Math.min(1.0, dailyRemainingGifts / Math.max(1, effectivePendingSpins))
      : 0;

    // Smooth pace-catchup boost when actual wins fall behind spin progress
    const spinProgress = Math.min(1.0, spinsDoneToday / Math.max(1, dailyTargetSpins));
    const expectedGiftsByNow = spinProgress * dailyAllocatedGifts;
    const deficit = Math.max(0, expectedGiftsByNow - prizesWonToday);
    const catchupBoost = (dailyRemainingGifts > 0 && deficit > 0.5)
      ? (deficit / Math.max(1, dailyAllocatedGifts)) * (dailyRemainingGifts / Math.max(1, effectivePendingSpins * 0.35))
      : 0;

    const winProbability = dailyRemainingGifts > 0
      ? Math.min(1.0, baseProb + catchupBoost)
      : 0;

    const dynamicPacingInfo = {
      mode: 'participant_dynamic',
      targetParticipants,
      dailySpinLimit,
      dailyTargetSpins,
      spinsDoneToday,
      dailyPendingSpins,
      totalDays,
      dayIndex,
      dailyAllocatedGifts,
      prizesWonToday,
      dailyRemainingGifts,
      winProbabilityPercent: Math.round(winProbability * 10000) / 100
    };

    if (dailyRemainingGifts <= 0) {
      return buildNonPrize(
        `Daily gift allocation satisfied (${prizesWonToday}/${dailyAllocatedGifts} gifts awarded today).`,
        { ...dynamicPacingInfo, status: 'daily_gift_quota_satisfied' }
      );
    }

    if (Math.random() >= winProbability) {
      return buildNonPrize(
        `Spin did not match dynamic gift criteria (${dynamicPacingInfo.winProbabilityPercent}% chance; ${dailyRemainingGifts} gifts left / ${dailyPendingSpins} pending spins).`,
        { ...dynamicPacingInfo, status: 'dynamic_criteria_try_again' }
      );
    }

    // Won! Pick from eligible prizes respecting slices
    const prizePool = [];
    for (const seg of eligiblePrizes) {
      const slices = Math.max(1, Number(seg.slices) || 1);
      for (let i = 0; i < slices; i++) {
        prizePool.push(seg);
      }
    }
    const chosenPrize = prizePool[Math.floor(Math.random() * prizePool.length)];
    const prizeIdx = gifts.findIndex(g => g.id === chosenPrize.id);

    return {
      selectedGift: chosenPrize,
      index: prizeIdx,
      slotNumber: chosenPrize.slotNumber,
      isPrize: true,
      reason: `Winner selected via dynamic participant pacing (${dynamicPacingInfo.winProbabilityPercent}% chance; ${dailyRemainingGifts} gifts / ${dailyPendingSpins} pending spins).`,
      pacingInfo: { ...dynamicPacingInfo, status: 'prize_won' }
    };
  }

  // 1. Calculate Campaign Duration & Inventory
  let durationMinutes = Number(campaign.durationMinutes) || 120;
  const now = Date.now();
  let startTime = new Date(campaign.startTime || now).getTime();
  let elapsedMs = Math.max(0, now - startTime);

  // If promotion has scheduled startDate & endDate, pace prizes across the entire scheduled period & working hours
  if (campaign.startDate && campaign.endDate) {
    const startD = new Date(`${campaign.startDate}T00:00:00`);
    const endD = new Date(`${campaign.endDate}T00:00:00`);
    const totalDays = Math.max(1, Math.floor((endD.getTime() - startD.getTime()) / (24 * 60 * 60 * 1000)) + 1);

    let dailyWorkingMinutes = 24 * 60;
    let workStartMin = 0;
    let workEndMin = 24 * 60;
    if (campaign.workingHoursStart && campaign.workingHoursEnd) {
      const [sh, sm] = campaign.workingHoursStart.split(':').map(Number);
      const [eh, em] = campaign.workingHoursEnd.split(':').map(Number);
      workStartMin = (sh || 0) * 60 + (sm || 0);
      workEndMin = (eh || 0) * 60 + (em || 0);
      dailyWorkingMinutes = workEndMin >= workStartMin
        ? Math.max(1, workEndMin - workStartMin)
        : Math.max(1, (24 * 60 - workStartMin) + workEndMin);
    }

    durationMinutes = totalDays * dailyWorkingMinutes;

    const nowDate = new Date(now);
    const todayMidnight = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()).getTime();
    const completedDays = Math.max(0, Math.min(totalDays, Math.floor((todayMidnight - startD.getTime()) / (24 * 60 * 60 * 1000))));
    const nowMin = nowDate.getHours() * 60 + nowDate.getMinutes();
    let todayActiveMin = 0;
    if (todayMidnight >= startD.getTime() && todayMidnight <= endD.getTime()) {
      if (workEndMin >= workStartMin) {
        todayActiveMin = Math.max(0, Math.min(dailyWorkingMinutes, nowMin - workStartMin));
      } else {
        todayActiveMin = nowMin >= workStartMin
          ? nowMin - workStartMin
          : (nowMin <= workEndMin ? (24 * 60 - workStartMin) + nowMin : dailyWorkingMinutes);
      }
    }
    const elapsedWorkingMin = Math.min(durationMinutes, completedDays * dailyWorkingMinutes + todayActiveMin);
    elapsedMs = Math.max(0, elapsedWorkingMin * 60 * 1000);
  }

  const durationMs = durationMinutes * 60 * 1000;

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
  const getNonPrizeOutcome = (reason, specificGift = null) => {
    let fallback = specificGift;
    if (!fallback) {
      if (nonPrizes.length > 0) {
        fallback = nonPrizes[Math.floor(Math.random() * nonPrizes.length)];
      } else {
        fallback = activeGifts[0];
      }
    }
    const idx = gifts.findIndex(g => g.id === fallback.id);
    return {
      selectedGift: fallback,
      index: idx,
      slotNumber: fallback.slotNumber,
      isPrize: false,
      reason,
      pacingInfo: {
        ...pacingInfo,
        status: isTimeEligible ? 'gift_satisfied_random_try_again' : 'cooldown'
      }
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

  // Guard C: Countdown not reached yet (cooldown active)?
  // While in cooldown, no gift can be won
  if (!isTimeEligible) {
    return getNonPrizeOutcome(`Interval cooldown active. Next prize eligible in ~${secondsUntilEligible}s`);
  }

  // Guard D: ENTIRE PERIOD AVAILABILITY GUARD
  // Total prizes given cannot exceed scheduled allowance for current elapsed time
  if (!isQuotaAvailable) {
    return getNonPrizeOutcome(`Prize quota reached for elapsed time (${totalPrizeUnitsGiven}/${maxAllowedPrizesByTime}). Stock preserved for remaining period.`);
  }

  // =========================================================================
  // RANDOM SELECTION AFTER GAP/COUNTDOWN IS SATISFIED (USER REQUIREMENT):
  // "From the next spin onward, generate a random number for each spin.
  // Assign a gift only if the generated random number matches a gift number
  // with available inventory. When generating the random number, exclude all
  // gift numbers with an inventory count of 0. If no available gift matches
  // the generated number, do not assign a gift."
  // =========================================================================

  // 1. Exclude all gift numbers with an inventory count of 0:
  const candidateSegments = activeGifts.filter(g => {
    if (g.isPrize) {
      return (Number(g.remainingInventory) || 0) > 0;
    }
    return true; // Non-prizes (Try Again / Better Luck Next Time) are included
  });

  if (candidateSegments.length === 0) {
    return getNonPrizeOutcome('No candidate slots available with inventory');
  }

  // If no Try Again segments were configured on the wheel, roll 50% probability
  // to ensure it does not mechanically award on 100% of spins
  if (nonPrizes.length === 0 && Math.random() < 0.5) {
    return getNonPrizeOutcome('Random spin did not match gift quota');
  }

  // 2. Build candidate pool respecting slice count if configured
  const candidatePool = [];
  for (const seg of candidateSegments) {
    const slices = Math.max(1, Number(seg.slices) || 1);
    for (let i = 0; i < slices; i++) {
      candidatePool.push(seg);
    }
  }

  // 3. Generate random number / select random candidate slot for this spin:
  const chosenSegment = candidatePool[Math.floor(Math.random() * candidatePool.length)];
  const generatedSlotNumber = chosenSegment.slotNumber;
  const giftIndex = gifts.findIndex(g => g.id === chosenSegment.id);

  // 4. Check if the generated random number matches an available gift:
  const matchesAvailableGift = chosenSegment.isPrize && (Number(chosenSegment.remainingInventory) || 0) > 0;

  if (matchesAvailableGift) {
    // MATCHED AN AVAILABLE GIFT -> ASSIGN GIFT!
    // Compute NEXT randomized duration (between 50% and 150% of base gap)
    const randomFactor = 0.5 + Math.random() * 1.0;
    const nextRandomGapMs = Math.round(baseGapMs * randomFactor);
    const nextPrizeEligibleTime = new Date(now + nextRandomGapMs).toISOString();

    return {
      selectedGift: chosenSegment,
      index: giftIndex,
      slotNumber: chosenSegment.slotNumber,
      isPrize: true,
      reason: `Random spin generated slot #${generatedSlotNumber} (${chosenSegment.name}). Matched available gift!`,
      nextPrizeEligibleTime,
      nextRandomGapSeconds: Math.round(nextRandomGapMs / 1000),
      pacingInfo: {
        ...pacingInfo,
        status: 'prize_awarded',
        generatedSlotNumber
      }
    };
  } else {
    // DID NOT MATCH AN AVAILABLE GIFT (landed on a non-prize / Try Again slot)
    // -> DO NOT ASSIGN A GIFT!
    // nextPrizeEligibleTime is NOT reset, so status remains Gift Satisfied for subsequent spins!
    return {
      selectedGift: chosenSegment,
      index: giftIndex,
      slotNumber: chosenSegment.slotNumber,
      isPrize: false,
      reason: `Random spin generated slot #${generatedSlotNumber} (${chosenSegment.name}). Did not match an available gift.`,
      pacingInfo: {
        ...pacingInfo,
        status: 'gift_satisfied_random_try_again',
        generatedSlotNumber
      }
    };
  }
}
