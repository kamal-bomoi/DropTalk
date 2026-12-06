export type EmptyObject = Record<string | number | symbol, never>;

export interface AnyObject {
  [key: string]: Anything;
}

// biome-ignore lint/suspicious/noExplicitAny: _
export type Anything = any;

export type Fn = (...args: Anything[]) => Anything;
