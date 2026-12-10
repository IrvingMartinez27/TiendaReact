import { getDashboardMetrics } from '../services/dashboard.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createDashboardController = ({ repository, now } = {}) => {
  const metrics = asyncHandler(async (req, res) => {
    const data = await getDashboardMetrics(
      { role: req.user.role, now: typeof now === 'function' ? now() : undefined },
      { repository }
    );

    return res.status(200).json({ ok: true, metrics: data });
  });

  return { metrics };
};
