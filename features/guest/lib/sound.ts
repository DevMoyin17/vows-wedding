/**
 * Music: starts only after the guest taps "Open your invitation"
 * (browsers allow sound after a user gesture). Always-visible mute chip.
 * The invitation stays complete with audio off, missing, or not included
 * in the package (configure(null)).
 */
type Listener = (playing: boolean, available: boolean) => void;

class SoundController {
  private el: HTMLAudioElement | null = null;
  private src: string | null = null;
  private listeners = new Set<Listener>();
  started = false;

  /** Set the track for this invitation. Null disables music entirely. */
  configure(src: string | null): void {
    if (src === this.src) return;
    this.el?.pause();
    this.el = null;
    this.src = src;
    this.started = false;
    this.notify();
  }

  private ensureEl(): HTMLAudioElement | null {
    if (!this.src) return null;
    if (!this.el) {
      this.el = new Audio(this.src);
      this.el.loop = true;
      this.el.volume = 0.55;
      this.el.preload = "auto";
      this.el.addEventListener("error", () => this.notify());
    }
    return this.el;
  }

  private notify(): void {
    const available = this.isAvailable();
    const playing = this.isPlaying();
    this.listeners.forEach((fn) => fn(playing, available));
  }

  isAvailable(): boolean {
    if (!this.src) return false;
    return !this.el || this.el.error === null;
  }

  isPlaying(): boolean {
    return !!this.el && !this.el.paused && this.el.error === null;
  }

  async startOnGesture(): Promise<void> {
    this.started = true;
    const el = this.ensureEl();
    if (el) {
      try {
        await el.play();
      } catch {
        /* blocked or missing: stay silent */
      }
    }
    this.notify();
  }

  toggle(): void {
    const el = this.ensureEl();
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
    this.notify();
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    fn(this.isPlaying(), this.isAvailable());
    return () => {
      this.listeners.delete(fn);
    };
  }
}

export const sound = new SoundController();
