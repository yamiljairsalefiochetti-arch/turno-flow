import { getQueueStatus } from '../services/queue.service.js';

export async function getQueue(req, res, next) {
  try {
    const { slug } = req.params;
    const queueData = await getQueueStatus(slug);
    res.json(queueData);
  } catch (error) {
    next(error);
  }
}
