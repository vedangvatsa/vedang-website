import assert from 'node:assert/strict';
import test from 'node:test';
import data from '../src/data/ai-personality.json';

test('ai-personality dataset matches ALL-10 study totals', () => {
  assert.equal(data.models.length, 55);
  assert.equal(data.items.length, 50);
  assert.equal(data.pairs.length, 1899);
  assert.equal(data.summary.attempts, 460);
  assert.equal(data.summary.usable, 422);
  assert.equal(data.summary.completeProfiles, 22);
  assert.equal(data.summary.eligibleEstimates, 178);
  assert.equal(data.summary.combinedGuaranteed, 26);
  assert.equal(data.summary.nullOnlyGuaranteed, 31);
  assert.equal(
    data.models.reduce((sum, m) => sum + m.eligibleTraits, 0),
    178,
  );
  for (const p of data.pairs) {
    const [, , , , , total, rev, tied] = p;
    assert.ok(rev + tied <= total);
  }
});
