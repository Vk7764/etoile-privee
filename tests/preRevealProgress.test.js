import assert from 'node:assert/strict';
import test from 'node:test';
import { getPreRevealResumeState } from '../src/preRevealProgress.js';

test('resumes an in-progress game at the next unanswered question', () => {
  const answers = [{ question: 'Q1', selectedOption: 'A', skipped: false }];
  const progress = getPreRevealResumeState('in_progress', { answers, mood: null }, 4);

  assert.equal(progress.questionIndex, 1);
  assert.equal(progress.moodOpen, false);
  assert.equal(progress.dismissed, false);
  assert.deepEqual(progress.answers, answers);
});

test('dismisses completed and skipped games', () => {
  for (const status of ['completed', 'skipped_all']) {
    assert.equal(getPreRevealResumeState(status, { answers: [] }, 4).dismissed, true);
  }
});

test('opens the mood card when all saved answers exist', () => {
  const answers = Array.from({ length: 4 }, (_, index) => ({
    question: `Q${index + 1}`,
    selectedOption: 'A',
    skipped: false,
  }));
  const progress = getPreRevealResumeState('in_progress', { answers }, 4);

  assert.equal(progress.questionIndex, 4);
  assert.equal(progress.moodOpen, true);
});
