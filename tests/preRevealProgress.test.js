import assert from 'node:assert/strict';
import test from 'node:test';
import {
  canPersistPreRevealResponses,
  createPreRevealReplayState,
  getPreRevealResumeState,
} from '../src/preRevealProgress.js';
import { makeT } from '../src/i18n.js';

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

test('starts a replay with fresh local game state', () => {
  assert.deepEqual(createPreRevealReplayState(), {
    questionIndex: 0,
    reaction: '',
    answerLocked: false,
    responses: [],
    moodOpen: false,
    mood: null,
    dismissed: false,
  });
});

test('provides a replay label in every supported locale', () => {
  const labels = {
    en: 'Replay mini-game',
    hi: 'मिनी-गेम फिर से खेलें',
    'hi-Latn': 'Mini-game dobara khelein',
    es: 'Repetir el minijuego',
    fr: 'Rejouer le mini-jeu',
  };
  for (const [locale, label] of Object.entries(labels)) {
    assert.equal(makeT(locale).pre_reveal_replay, label);
  }
});

test('prevents all response posts during read-only replay', () => {
  const context = {
    isReplayMode: true,
    recipientViewMode: 'recipient',
    tributeToken: 'tribute-token',
    serial: 'EP-123456',
    token: 'tribute-token',
    preRevealMode: 'cute',
  };

  assert.equal(canPersistPreRevealResponses(context), false);
  assert.equal(canPersistPreRevealResponses({ ...context, isReplayMode: false }), true);
});
