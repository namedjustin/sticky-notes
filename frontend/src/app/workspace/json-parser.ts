export class JsonParser {
  static parse(value: string | null): unknown {
    if (value === null) {
      return null;
    }

    try {
      return JSON.parse(value);
    } catch {
      return null;
    }
  }

  static isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }

  static isInteger(value: unknown): value is number {
    return typeof value === 'number' && Number.isInteger(value);
  }
}
