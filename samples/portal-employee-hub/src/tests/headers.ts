export class TestHeaders implements Headers {
  private readonly data = new Map<string, string>();
  public constructor(init?: HeadersInit) {
    if (init instanceof TestHeaders || Array.isArray(init)) for (const [name, value] of init) this.set(name, value);
    else if (init) for (const [name, value] of Object.entries(init)) this.set(name, String(value));
  }
  public append(name: string, value: string): void { this.set(name, this.has(name) ? `${this.get(name)}, ${value}` : value); }
  public delete(name: string): void { this.data.delete(name.toLowerCase()); }
  // eslint-disable-next-line @rushstack/no-new-null
  public get(name: string): string | null { return this.data.get(name.toLowerCase()) ?? null; }
  public has(name: string): boolean { return this.data.has(name.toLowerCase()); }
  public set(name: string, value: string): void { this.data.set(name.toLowerCase(), value); }
  public getSetCookie(): string[] { return []; }
  public entries(): HeadersIterator<[string, string]> { return this.data.entries(); }
  public keys(): HeadersIterator<string> { return this.data.keys(); }
  public values(): HeadersIterator<string> { return this.data.values(); }
  public [Symbol.iterator](): HeadersIterator<[string, string]> { return this.data.entries(); }
  public forEach(callback: (value: string, key: string, parent: Headers) => void, thisArg?: object): void {
    this.data.forEach((value, key) => callback.call(thisArg, value, key, this));
  }
}
