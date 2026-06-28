class EventEmitter {
  constructor() { this._map = {}; }
  on(event, fn)     { (this._map[event] = this._map[event] || []).push(fn); return this; }
  off(event, fn)    { this._map[event] = (this._map[event] || []).filter(f => f !== fn); }
  emit(event, data) { (this._map[event] || []).slice().forEach(fn => fn(data)); }
  once(event, fn) {
    const wrapper = d => { fn(d); this.off(event, wrapper); };
    this.on(event, wrapper);
  }
}

export const GameEvents = new EventEmitter();
