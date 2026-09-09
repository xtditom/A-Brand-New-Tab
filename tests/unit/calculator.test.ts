import { describe, expect, it } from 'vitest';
import { calculate } from '../../src/services/calculator';
describe('safe arithmetic', () => {
  it.each([
    ['2+3*4', 14],
    ['(2+3)*4', 20],
    ['-2 * -(3+4)', 14],
    ['200*15%', 30],
    ['.5 + 0.1', 0.6],
    ['1/4', 0.25],
    ['2--3', 5],
    ['(20+5)%', 0.25],
  ])('calculates %s', (expression, expected) => expect(calculate(expression)).toBe(expected));
  it.each([
    '',
    '1/0',
    '1/(2-2)',
    '1+',
    '(2+3',
    '2(3)',
    'Math.random()',
    'alert(1)',
    '1;fetch("evil")',
    '2**3',
    '1..2',
    '3)',
  ])('rejects invalid expression %s', (expression) =>
    expect(() => calculate(expression)).toThrow(),
  );
  it('bounds parser work', () => expect(() => calculate('('.repeat(201))).toThrow());
});
