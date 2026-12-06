import {test} from 'node:test';import assert from 'node:assert/strict';import {buildIntervals,rotateTopics,scoreQuiz,parseScores} from '../src/study-logic.mjs';
test('review dates cross calendar boundaries',()=>{assert.deepEqual(buildIntervals('2026-12-30'),['2026-12-30','2026-12-31','2027-01-02','2027-01-06','2027-01-13','2027-01-29']);assert.deepEqual(buildIntervals('2026-02-31'),[]);});
test('interleave alternates in input order',()=>assert.deepEqual(rotateTopics(['A','B','C'],2),['A','B','C','A','B','C']));
test('score only matching answers',()=>assert.equal(scoreQuiz([{correct:0},{correct:2},{correct:1}],{0:0,1:1}),1));
test('valid graph values only',()=>assert.deepEqual(parseScores('0,60, 100, -1, 101, x, ,90'),[0,60,100,90]));
