import { getAvailableSlots } from '../services/availability.service.js';

export async function getAvailability(req, res, next) {
  try {
    const { slug } = req.params;
    const { date, serviceId } = req.query;

    const result = await getAvailableSlots({
      slug,
      date,
      serviceId
    });

    res.json(result);
  } catch (error) {
    next(error);
  }
}
