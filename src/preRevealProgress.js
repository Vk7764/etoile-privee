const TERMINAL_PRE_REVEAL_STATUSES = new Set(['completed', 'skipped_all']);

export function getPreRevealResumeState(status, responseData, questionCount) {
  const answers = Array.isArray(responseData?.answers) ? responseData.answers : [];
  let resolvedStatus = status || 'not_opened';
  if (resolvedStatus === 'not_opened' && answers.length > 0) {
    resolvedStatus = 'in_progress';
  }
  const totalQuestions = Math.max(0, questionCount);

  return {
    status: resolvedStatus,
    answers,
    questionIndex: Math.min(answers.length, totalQuestions),
    mood: responseData?.mood ?? null,
    moodOpen:
      resolvedStatus === 'in_progress' &&
      totalQuestions > 0 &&
      answers.length >= totalQuestions,
    dismissed: TERMINAL_PRE_REVEAL_STATUSES.has(resolvedStatus),
  };
}

export function createPreRevealReplayState() {
  return {
    questionIndex: 0,
    reaction: '',
    answerLocked: false,
    responses: [],
    moodOpen: false,
    mood: null,
    dismissed: false,
  };
}

export function canPersistPreRevealResponses({
  isReplayMode,
  recipientViewMode,
  tributeToken,
  serial,
  token,
  preRevealMode,
}) {
  return Boolean(
    !isReplayMode &&
      recipientViewMode === 'recipient' &&
      tributeToken &&
      serial &&
      token &&
      preRevealMode !== 'none',
  );
}
