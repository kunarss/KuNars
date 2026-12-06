import test from 'node:test';
import assert from 'node:assert/strict';
import { catalog, filterSubjects } from '../src/subject-catalog.mjs';
test('45 unique provisional courses across 4 years',()=>{assert.equal(catalog.length,45);assert.equal(new Set(catalog.map(s=>s.id)).size,45);assert.deepEqual([1,2,3,4].map(y=>filterSubjects(y).length),[16,13,8,8]);assert.ok(catalog.every(s=>[1,2].includes(s.semester)));});
test('subject search and year filters',()=>{assert.equal(filterSubjects(2,'pharmacology')[0].id,'ncm-106');assert.equal(filterSubjects(1,'pharmacology').length,0);assert.equal(filterSubjects(4,'ncm 121')[0].id,'ncm-121');assert.equal(filterSubjects(0,'nonsense').length,0);});
