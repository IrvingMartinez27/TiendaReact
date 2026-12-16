import { getDashboardMetrics } from '../services/dashboard.service.js';
import { analyzeDashboard } from '../services/dashboardAnalysis.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createDashboardController = ({ repository, now, ai } = {}) => {
  const metrics = asyncHandler(async (req, res) => {
    const data = await getDashboardMetrics(
      { role: req.user.role, now: typeof now === 'function' ? now() : undefined },
      { repository }
    );

    return res.status(200).json({ ok: true, metrics: data });
  });

  const analysis = asyncHandler(async (_req, res) => {
    const result = await analyzeDashboard(
      { now: typeof now === 'function' ? now() : undefined },
      { repository, ...ai }
    );

    // RF-11: la indisponibilidad de la IA es una respuesta controlada, no un error HTTP.
    return res.status(200).json({ ok: true, ...result });
  });

  return { metrics, analysis };
};
