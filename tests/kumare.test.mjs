import test from 'node:test';
import assert from 'node:assert/strict';
import {answer} from '../src/kumare-guide.mjs';
test('specific help precedes general destinations',()=>{assert.match(answer('Hindi ko ma-print ang reviewer'),/title/);assert.match(answer('How do I save my reviewer draft?'),/open page/);assert.match(answer('paano gumawa ng concept map?'),/Subtopic/);assert.match(answer('are flashcards ready?'),/Coming soon/);assert.match(answer('something else'),/Which feature/);});
