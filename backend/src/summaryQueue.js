// Each conversation has its own queue, shared within this server process.
export const createSummaryQueue = (updateSummary) => {
  const pending = new Map();

  return (conversationId, logger) => {
    const previous = pending.get(conversationId) || Promise.resolve();

    const task = previous
      .then(() => updateSummary(conversationId, logger))
      .catch(() => {
        logger?.error("Conversation summary update failed");
      })
      .finally(() => {
        if (pending.get(conversationId) === task) {
          pending.delete(conversationId);
        }
      });

    pending.set(conversationId, task);
    return task;
  };
};
