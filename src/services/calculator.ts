// Bounded recursive descent parser. Never evaluates JavaScript or accesses globals.
export function calculate(source: string): number {
  if (!source.trim() || source.length > 200)
    throw new Error('Enter an expression, up to 200 characters.');
  const input = source.replace(/\s+/g, '');
  if (/[^0-9.+\-*/()%]/.test(input)) throw new Error('Use numbers, parentheses, + − × ÷ and %.');
  let pos = 0;
  function atom(): number {
    if (input[pos] === '+') {
      pos++;
      return atom();
    }
    if (input[pos] === '-') {
      pos++;
      return -atom();
    }
    let n: number;
    if (input[pos] === '(') {
      pos++;
      n = sum();
      if (input[pos++] !== ')') throw new Error('Close each parenthesis.');
    } else {
      const match = /^(?:\d+(?:\.\d*)?|\.\d+)/.exec(input.slice(pos));
      if (!match) throw new Error('Check your expression.');
      pos += match[0].length;
      n = Number(match[0]);
    }
    while (input[pos] === '%') {
      pos++;
      n /= 100;
    }
    return n;
  }
  function product(): number {
    let n = atom();
    while (input[pos] === '*' || input[pos] === '/') {
      const op = input[pos++];
      const value = atom();
      if (op === '/' && value === 0) throw new Error('Cannot divide by zero.');
      n = op === '*' ? n * value : n / value;
    }
    return n;
  }
  function sum(): number {
    let n = product();
    while (input[pos] === '+' || input[pos] === '-') {
      const op = input[pos++];
      const value = product();
      n = op === '+' ? n + value : n - value;
    }
    return n;
  }
  const value = sum();
  if (pos !== input.length || !Number.isFinite(value))
    throw new Error('Check your expression or try smaller numbers.');
  return Number(value.toPrecision(12));
}
