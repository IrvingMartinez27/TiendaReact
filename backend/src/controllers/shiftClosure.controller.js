import { buildShiftPreview, closeShift } from '../services/shiftClosure.service.js';
import asyncHandler from '../utils/asyncHandler.js';

export const createShiftClosureController = ({ repository, predictNextDay, now } = {}) => {
  const currentTime = () => (typeof now === 'function' ? now() : new Date());

  const preview = asyncHandler(async (_req, res) => {
    const summary = await buildShiftPreview({ repository, now: currentTime() });
    return res.status(200).json({
      ok: true,
      preview: summary,
    });
  });

  const close = asyncHandler(async (req, res) => {
    const result = await closeShift(
      req.body,
      { closedBy: req.user?.id },
      { repository, predictNextDay, now: currentTime() }
    );
    return res.status(201).json({
      ok: true,
      message: 'Corte de turno guardado correctamente.',
      ...result,
    });
  });

  return { preview, close };
};
