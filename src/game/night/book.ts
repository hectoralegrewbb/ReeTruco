const key = 'reetruco.libreta.v1';
const valid = (s: unknown): s is string => typeof s === 'string' && s.length <= 400;
export class Book {
  notes: string[] = [];
  temporary = false;
  constructor() {
    try {
      const data: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
      if (Array.isArray(data)) this.notes = data.filter(valid).slice(0, 80);
    } catch {
      this.temporary = true;
    }
  }
  write(note: string) {
    if (!valid(note)) return;
    this.notes = [note, ...this.notes].slice(0, 80);
    try {
      localStorage.setItem(key, JSON.stringify(this.notes));
    } catch {
      this.temporary = true;
    }
  }
  clear() {
    this.notes = [];
    try {
      localStorage.removeItem(key);
    } catch {
      this.temporary = true;
    }
  }
}
