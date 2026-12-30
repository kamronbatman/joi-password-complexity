import { mock } from 'bun:test';
import Joi17 from 'joi17';

// Runs the suite against joi 17 by serving it wherever `joi` is imported.
await mock.module('joi', () => ({ default: Joi17 }));
process.env.EXPECT_JOI = '17';
