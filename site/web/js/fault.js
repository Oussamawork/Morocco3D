// A part that breaks must not take the rest of the picture with it: whatever is drawn here goes on, and the fault is told once.
// It still counts as a script error, in the browser's console and in the checks, so nobody misses it.
import { count } from './count.js';
const told = new Set();
export function fault(part, e) { if (told.has(part)) return; told.add(part); console.warn('broken', part); count('problem', 'part'); setTimeout(() => { throw e; }); }
export const safely = (part, f) => { try { return f(); } catch (e) { fault(part, e); } };
