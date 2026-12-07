import test from 'node:test';
import assert from 'node:assert/strict';
import {finalAnswer} from '../functions/api/kumare.js';
test('reads final text from both supported envelopes',()=>{
  assert.equal(finalAnswer({response:'',choices:[{message:{content:'Help'}}]}),'Help');
  assert.equal(finalAnswer({response:'Local help'}),'Local help');
  assert.equal(finalAnswer({choices:[{message:{content:[{type:'text',text:'Help'}]}}]}),'Help');
});
test('never presents reasoning as the final answer',()=>{
  assert.equal(finalAnswer({choices:[{message:{reasoning_content:'internal'}}]}),'');
  assert.equal(finalAnswer({response:'<think>unfinished'}),'');
});
