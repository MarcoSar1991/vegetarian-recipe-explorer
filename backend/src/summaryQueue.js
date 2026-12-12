// Each conversation has its own queue, shared within this server process.
export const createSummaryQueue = (updateSummary) => {
  const pending = new Map();

  return (conversationId, onError = () => {}) => {
    const previous = pending.get(conversationId) || Promise.resolve();

    const task = previous
      .then(() => updateSummary(conversationId))
      .catch(() => {
        onError();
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
