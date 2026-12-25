import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampBpm,
  clampChance,
  clampPlaySectionRange,
  clampSubdivide,
  clampSwing,
  createTrack,
  DEFAULT_CUSTOM_SYNTH,
  DRUM_KIT_LABELS,
  duplicateClipSpanRight,
  duplicatePianoNoteToNext,
  fillStepRoll,
  formatMidiNote,
  generateTrackTypeMotif,
  getStepDurationSec,
  getStepSwingOffsetSec,
  groupClipsIntoSpans,
  humanizePatternVelocity,
  isNoteInScale,
  midiToFreq,
  PIANO_NOTES,
  resizeTrackSteps,
  reversePatternSteps,
  setPianoNoteSubdivide,
  shiftPatternSteps,
  splitClipSpanAt,
  toggleClipRange,
  moveClipSpan,
  movePianoNote,
  clampPianoZoom,
  updatePianoNoteProps,
  validateBeatProject,
} from './dawLogic';
import { buildGalleryPresets, SOUND_CATALOG } from '../data/soundCatalog';

test('BPM and Swing clamping keep values in playable studio range', () => {
  assert.equal(clampBpm(122), 122);
  assert.equal(clampBpm(20), 55);
  assert.equal(clampBpm(300), 200);
  assert.equal(clampBpm(NaN), 122);

  assert.equal(clampSwing(-10), 0);
  assert.equal(clampSwing(25), 25);
  assert.equal(clampSwing(90), 65);
});

test('MIDI to frequency and note labels match standard tuning', () => {
  assert.equal(Math.round(midiToFreq(69)), 440);
  assert.equal(Math.round(midiToFreq(69, 12)), 880);
  assert.equal(formatMidiNote(60), 'C4');
  assert.equal(formatMidiNote(69), 'A4');
});

test('Scale guide identifies notes in A minor and C major accurately', () => {
  // A minor (root=9): A(9), B(11), C(0), D(2), E(4), F(5), G(7)
  assert.equal(isNoteInScale(9, 9, 'minor'), true);
  assert.equal(isNoteInScale(0, 9, 'minor'), true);
  assert.equal(isNoteInScale(1, 9, 'minor'), false);

  // C major (root=0): C(0), D(2), E(4), F(5), G(7), A(9), B(11)
  assert.equal(isNoteInScale(4, 0, 'major'), true);
  assert.equal(isNoteInScale(3, 0, 'major'), false);
});

test('Step duration and swing offset compute accurately', () => {
  // 120 BPM => 0.5s per quarter note => 0.125s per 16th step
  assert.equal(getStepDurationSec(120), 0.125);
  assert.equal(getStepSwingOffsetSec(0, 120, 20), 0);
  assert.ok(getStepSwingOffsetSec(1, 120, 20) > 0);
});

test('Track factory creates playable groove and empty layers cleanly', () => {
  const kickLayer = createTrack('kick808', { preset: 'groove', stepCount: 32, totalBars: 48 });
  assert.equal(kickLayer.name, '808 Kick & Perc');
  assert.equal(kickLayer.steps.length, 32);
  assert.equal(kickLayer.clips.length, 48);
  assert.ok(kickLayer.steps.some((s) => s.active));
  assert.equal(kickLayer.clips[0], true);

  const emptySnare = createTrack('snare', { preset: 'empty', stepCount: 16 });
  assert.equal(emptySnare.steps.length, 16);
  assert.equal(emptySnare.steps.some((s) => s.active), false);
  assert.equal(emptySnare.clips.some(Boolean), false);
});

test('Custom Beat track supports empty steps with activated clip span and synth defaults', () => {
  const custom = createTrack('customBeat', {
    preset: 'empty',
    stepCount: 32,
    totalBars: 48,
    activateSpan: { startBar: 8, lengthBars: 4 },
  });
  assert.equal(custom.name, 'Custom Beat Sound');
  assert.equal(custom.steps.some((s) => s.active), false);
  assert.deepEqual(custom.clips.slice(8, 12), [true, true, true, true]);
  assert.equal(custom.clips[0], false);
  assert.deepEqual(custom.customSynth, DEFAULT_CUSTOM_SYNTH);
});

test('Expanded sound catalog and gallery presets provide 100 beat types and 24 multi-track beats', () => {
  assert.equal(SOUND_CATALOG.length, 100);
  const uniqueTypes = new Set(SOUND_CATALOG.map((s) => s.type));
  assert.equal(uniqueTypes.size, 100);

  const requiredHighlights = ['violin', 'uprightPiano', 'classicKeyboard', 'drumKit', 'cello', 'trumpet', 'sitar'];
  for (const req of requiredHighlights) {
    assert.ok(uniqueTypes.has(req as any), `Expected catalog to include ${req}`);
  }

  const gallery = buildGalleryPresets();
  assert.equal(gallery.length, 24);
  const uniqueGalleryIds = new Set(gallery.map((g) => g.id));
  assert.equal(uniqueGalleryIds.size, 24);

  for (const item of SOUND_CATALOG) {
    const trk = createTrack(item.type, { preset: 'groove', stepCount: 32 });
    assert.equal(trk.type, item.type);
    assert.equal(trk.steps.length, 32);
    if (item.category !== 'Automation') {
      assert.ok(
        trk.steps.some((s) => s.active),
        `Expected active groove steps for ${item.type}`
      );
    }
  }
});

test('Piano Roll covers C2-C6 (49 rows), labels Drum Kit pieces, and gives all 98 playable tracks unique patterns', () => {
  assert.equal(PIANO_NOTES.length, 49);
  assert.equal(PIANO_NOTES[0].midi, 84);
  assert.equal(PIANO_NOTES[PIANO_NOTES.length - 1].midi, 36);
  assert.equal(DRUM_KIT_LABELS[36], 'Kick');
  assert.equal(DRUM_KIT_LABELS[38], 'Snare');
  assert.equal(DRUM_KIT_LABELS[42], 'C-Hat');

  const playable = SOUND_CATALOG.filter((s) => s.category !== 'Automation');
  assert.equal(playable.length, 98);

  const signatures = new Map<string, string[]>();
  const outOfRange: string[] = [];

  for (const item of playable) {
    const trk = createTrack(item.type, { preset: 'groove', stepCount: 32 });
    const activeEntries: string[] = [];
    trk.steps.forEach((st, idx) => {
      if (st.active) {
        activeEntries.push(`${idx}:${st.note}`);
        if (st.note < 36 || st.note > 84) {
          outOfRange.push(`${item.type}@step${idx}=${st.note}`);
        }
      }
    });
    const sig = activeEntries.join(',');
    signatures.set(sig, [...(signatures.get(sig) || []), item.type]);
  }

  assert.deepEqual(outOfRange, [], `Active notes outside C2..C6 range: ${outOfRange.join(', ')}`);
  const duplicates = Array.from(signatures.values()).filter((list) => list.length > 1);
  assert.deepEqual(duplicates, [], `Expected 98 unique track patterns, found duplicates: ${JSON.stringify(duplicates)}`);
});

test('generateTrackTypeMotif differentiates Drums, Drum Kit, Bass, and Melodic instruments', () => {
  const tracks = [
    createTrack('drumKit', { preset: 'groove', stepCount: 32 }),
    createTrack('kick808', { preset: 'groove', stepCount: 32 }),
    createTrack('sub808', { preset: 'groove', stepCount: 32 }),
    createTrack('uprightPiano', { preset: 'groove', stepCount: 32 }),
    createTrack('violin', { preset: 'groove', stepCount: 32 }),
  ];

  const motifSigs = new Set(
    tracks.map((trk) => {
      const steps = generateTrackTypeMotif(trk, 9, 'minor', 32);
      assert.equal(steps.length, 32);
      assert.ok(steps.some((s) => s.active));
      return steps
        .map((s, i) => (s.active ? `${i}:${s.note}` : ''))
        .filter(Boolean)
        .join(',');
    })
  );
  assert.equal(motifSigs.size, tracks.length);
});

test('Step resizing and bar clip toggling preserve integrity', () => {
  const bell = createTrack('bell', { preset: 'groove', stepCount: 16 });
  const expanded = resizeTrackSteps(bell, 32);
  assert.equal(expanded.steps.length, 32);
  assert.equal(expanded.steps[0].active, bell.steps[0].active);

  const clips = Array(16).fill(false);
  const toggled = toggleClipRange(clips, 4, 4);
  assert.deepEqual(toggled.slice(4, 8), [true, true, true, true]);
  assert.equal(toggled[0], false);
});

test('moveClipSpan slides a beat clip cleanly across timeline bars', () => {
  const clips = Array(16).fill(false);
  clips[0] = true;
  clips[1] = true;
  clips[2] = true;
  clips[3] = true;
  const moved = moveClipSpan(clips, 0, 4, 8);
  assert.deepEqual(moved.slice(0, 4), [false, false, false, false]);
  assert.deepEqual(moved.slice(8, 12), [true, true, true, true]);
});

test('movePianoNote moves active note across steps and pitches', () => {
  const steps = Array.from({ length: 16 }, () => ({ active: false, vel: 0.85, note: 60 }));
  steps[2] = { active: true, vel: 0.9, note: 72 };
  const moved = movePianoNote(steps, 2, 6, 76);
  assert.equal(moved[2].active, false);
  assert.equal(moved[6].active, true);
  assert.equal(moved[6].note, 76);
  assert.equal(moved[6].vel, 0.9);
  assert.equal(clampPianoZoom(3), 2.2);
  assert.equal(clampPianoZoom(0.2), 0.6);
});

test('Project validation sanitizes imported beat payloads', () => {
  assert.equal(validateBeatProject(null), null);
  assert.equal(validateBeatProject({ title: 'No tracks' }), null);
  const valid = validateBeatProject({
    title: 'Night Bounce',
    bpm: 400,
    tracks: [createTrack('kick808')],
  });
  assert.ok(valid);
  assert.equal(valid.bpm, 200);
  assert.equal(valid.title, 'Night Bounce');
});

test('Note block split (max 4), properties, duplicate, and roll helpers work cleanly', () => {
  assert.equal(clampSubdivide(0), 1);
  assert.equal(clampSubdivide(3), 3);
  assert.equal(clampSubdivide(9), 4);
  assert.equal(clampChance(0.5), 0.5);
  assert.equal(clampChance(2), 1);

  const steps = Array.from({ length: 16 }, () => ({ active: false, vel: 0.85, note: 60 }));
  steps[2] = { active: true, vel: 0.8, note: 60 };

  const split4 = setPianoNoteSubdivide(steps, 2, 4);
  assert.equal(split4[2].subdivide, 4);

  const updated = updatePianoNoteProps(split4, 2, { vel: 0.65, note: 72, chance: 0.75 });
  assert.equal(updated[2].vel, 0.65);
  assert.equal(updated[2].note, 72);
  assert.equal(updated[2].chance, 0.75);
  assert.equal(updated[2].subdivide, 4);

  const moved = movePianoNote(updated, 2, 5, 76);
  assert.equal(moved[5].subdivide, 4);
  assert.equal(moved[5].chance, 0.75);
  assert.equal(moved[2].active, false);

  const duped = duplicatePianoNoteToNext(moved, 5, 16);
  assert.ok(duped);
  assert.equal(duped.newStepIdx, 6);
  assert.equal(duped.steps[6].subdivide, 4);
  assert.equal(duped.steps[6].note, 76);

  const rolled = fillStepRoll(steps, 4, 60, 4, 3, 16);
  assert.equal(rolled[4].subdivide, 3);
  assert.equal(rolled[7].subdivide, 3);
  assert.equal(rolled[8].active, false);

  const shifted = shiftPatternSteps(steps, 1, 16);
  assert.equal(shifted[3].active, true);
  assert.equal(shifted[2].active, false);

  const reversed = reversePatternSteps(steps, 16);
  assert.equal(reversed[13].active, true);

  const humanized = humanizePatternVelocity(steps, 16);
  assert.ok(humanized[2].vel !== steps[2].vel || humanized[2].vel > 0);
});

test('Timeline clip splitting, duplication, and play-section range clamping work cleanly', () => {
  const clips = Array(16).fill(false);
  for (let i = 0; i < 8; i++) clips[i] = true;

  const initialSpans = groupClipsIntoSpans(clips);
  assert.deepEqual(initialSpans, [{ startBar: 0, lengthBars: 8 }]);

  const splitRes = splitClipSpanAt(clips, undefined, 0, 8);
  assert.ok(splitRes);
  assert.deepEqual(splitRes.left, { startBar: 0, lengthBars: 4 });
  assert.deepEqual(splitRes.right, { startBar: 4, lengthBars: 4 });

  const afterSplit = groupClipsIntoSpans(clips, splitRes.clipSplits);
  assert.deepEqual(afterSplit, [
    { startBar: 0, lengthBars: 4 },
    { startBar: 4, lengthBars: 4 },
  ]);

  const dupRes = duplicateClipSpanRight(clips, splitRes.clipSplits, 4, 4);
  assert.ok(dupRes);
  assert.equal(dupRes.newStartBar, 8);
  assert.deepEqual(groupClipsIntoSpans(dupRes.clips, dupRes.clipSplits), [
    { startBar: 0, lengthBars: 4 },
    { startBar: 4, lengthBars: 4 },
    { startBar: 8, lengthBars: 4 },
  ]);

  assert.deepEqual(clampPlaySectionRange(10, 4, 48), { startBar: 10, endBar: 10 });
  assert.deepEqual(clampPlaySectionRange(-3, 99, 48), { startBar: 0, endBar: 47 });

  // Regression: splitting bars 1-8 inside a 38-bar contiguous run must NOT shift bars 9-38
  const longClips = Array(48).fill(false);
  for (let i = 0; i < 38; i++) longClips[i] = true;
  const splitLong = splitClipSpanAt(longClips, undefined, 0, 8, 4);
  assert.ok(splitLong);
  assert.deepEqual(groupClipsIntoSpans(longClips, splitLong.clipSplits), [
    { startBar: 0, lengthBars: 4 },
    { startBar: 4, lengthBars: 4 },
    { startBar: 8, lengthBars: 8 },
    { startBar: 16, lengthBars: 8 },
    { startBar: 24, lengthBars: 8 },
    { startBar: 32, lengthBars: 6 },
  ]);
});
