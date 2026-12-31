// Shop details and licence rules, shared by the pages and the background worker.
var RN = globalThis.RN || (globalThis.RN = {});

// Fill these in from the Dodo Payments dashboard (README, "Bán hàng").
// While productIds is empty the shop is off: nothing is locked and no licence screen is shown.
RN.SHOP = {
  api: 'https://live.dodopayments.com', // test mode: https://test.dodopayments.com
  productIds: [],                       // e.g. ['pdt_abc123']; a key bought for any other product is refused
  checkoutUrl: '',                      // the product's payment link
  trialDays: 7,
};

RN.DAY = 86400000;
RN.RECHECK_AFTER = RN.DAY;      // ask the licence server again once a day
RN.OFFLINE_GRACE = 14 * RN.DAY; // and keep Pro this long when it cannot be reached

// record: { key, instanceId, productId, valid, checkedAt } as saved by the background worker.
// Returns { pro, status: off | pro | trial | free, daysLeft?, problem?: stale | revoked }.
RN.licenseState = (record, trialStart, now = Date.now()) => {
  if (!RN.SHOP.productIds.length) return { pro: true, status: 'off' };
  const r = record && typeof record === 'object' ? record : {};
  let problem;
  if (typeof r.key === 'string' && r.key) {
    const fresh = Number.isFinite(r.checkedAt) && now - r.checkedAt < RN.OFFLINE_GRACE;
    if (r.valid === true && fresh) return { pro: true, status: 'pro' };
    problem = r.valid === true ? 'stale' : 'revoked';
  }
  // No start date yet means the worker is about to write one.
  const start = Number.isFinite(trialStart) ? trialStart : now;
  const daysLeft = Math.ceil((start + RN.SHOP.trialDays * RN.DAY - now) / RN.DAY);
  // A clock set back before the start date does not buy more days.
  if (daysLeft > 0 && now > start - RN.DAY) return { pro: true, status: 'trial', daysLeft: Math.min(daysLeft, RN.SHOP.trialDays), problem };
  return { pro: false, status: 'free', problem };
};
