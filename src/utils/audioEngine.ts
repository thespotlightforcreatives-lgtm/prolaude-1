export type AmbientMode = 'binaural' | 'rain' | 'space' | 'fireplace' | 'forest';

class FocusAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes: AudioNode[] = [];
  private isPlaying = false;

  private ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'white' | 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    if (type === 'white') {
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    } else {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 1.8;
      }
    }
    return buffer;
  }

  public start(mode: AmbientMode, volume = 0.35): void {
    this.stop();
    const ctx = this.ensureContext();
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(Math.max(0.01, Math.min(1, volume)), ctx.currentTime + 0.6);
    master.connect(ctx.destination);
    this.masterGain = master;

    if (mode === 'binaural') {
      // 432 Hz left / 442 Hz right gentle alpha binaural wave + soft pink bed
      const merger = ctx.createChannelMerger(2);
      const leftOsc = ctx.createOscillator();
      const rightOsc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      oscGain.gain.value = 0.14;
      leftOsc.type = 'sine';
      rightOsc.type = 'sine';
      leftOsc.frequency.value = 216;
      rightOsc.frequency.value = 226;
      leftOsc.connect(merger, 0, 0);
      rightOsc.connect(merger, 0, 1);
      merger.connect(oscGain);
      oscGain.connect(master);
      leftOsc.start();
      rightOsc.start();

      const bed = ctx.createBufferSource();
      bed.buffer = this.createNoiseBuffer(ctx, 'pink');
      bed.loop = true;
      const bedFilter = ctx.createBiquadFilter();
      bedFilter.type = 'lowpass';
      bedFilter.frequency.value = 340;
      const bedGain = ctx.createGain();
      bedGain.gain.value = 0.25;
      bed.connect(bedFilter);
      bedFilter.connect(bedGain);
      bedGain.connect(master);
      bed.start();

      this.activeNodes = [leftOsc, rightOsc, merger, oscGain, bed, bedFilter, bedGain];
    } else if (mode === 'rain') {
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 'pink');
      noise.loop = true;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 420;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2400;
      const rumble = ctx.createBufferSource();
      rumble.buffer = this.createNoiseBuffer(ctx, 'brown');
      rumble.loop = true;
      const rlp = ctx.createBiquadFilter();
      rlp.type = 'lowpass';
      rlp.frequency.value = 140;
      const rg = ctx.createGain();
      rg.gain.value = 0.45;

      noise.connect(hp);
      hp.connect(lp);
      lp.connect(master);
      rumble.connect(rlp);
      rlp.connect(rg);
      rg.connect(master);
      noise.start();
      rumble.start();
      this.activeNodes = [noise, hp, lp, rumble, rlp, rg];
    } else if (mode === 'space') {
      const brown = ctx.createBufferSource();
      brown.buffer = this.createNoiseBuffer(ctx, 'brown');
      brown.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      const sub = ctx.createOscillator();
      sub.type = 'sine';
      sub.frequency.value = 64;
      const subGain = ctx.createGain();
      subGain.gain.value = 0.12;

      brown.connect(filter);
      filter.connect(master);
      sub.connect(subGain);
      subGain.connect(master);
      brown.start();
      sub.start();
      this.activeNodes = [brown, filter, sub, subGain];
    } else if (mode === 'fireplace') {
      const brown = ctx.createBufferSource();
      brown.buffer = this.createNoiseBuffer(ctx, 'brown');
      brown.loop = true;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 320;
      const pink = ctx.createBufferSource();
      pink.buffer = this.createNoiseBuffer(ctx, 'pink');
      pink.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600;
      bp.Q.value = 0.8;
      const pg = ctx.createGain();
      pg.gain.value = 0.18;

      brown.connect(lp);
      lp.connect(master);
      pink.connect(bp);
      bp.connect(pg);
      pg.connect(master);
      brown.start();
      pink.start();
      this.activeNodes = [brown, lp, pink, bp, pg];
    } else {
      const pink = ctx.createBufferSource();
      pink.buffer = this.createNoiseBuffer(ctx, 'pink');
      pink.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 720;
      filter.Q.value = 0.5;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.12;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 260;
      lfo.connect(lfoGain);
      lfoGain.connect(filter.frequency);

      pink.connect(filter);
      filter.connect(master);
      pink.start();
      lfo.start();
      this.activeNodes = [pink, filter, lfo, lfoGain];
    }

    this.isPlaying = true;
  }

  public setVolume(volume: number): void {
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(Math.max(0.001, Math.min(1, volume)), this.ctx.currentTime, 0.08);
    }
  }

  public stop(): void {
    for (const node of this.activeNodes) {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // Ignore nodes already stopped
      }
    }
    this.activeNodes = [];
    if (this.masterGain) {
      try {
        this.masterGain.disconnect();
      } catch {
        // Ignore
      }
      this.masterGain = null;
    }
    this.isPlaying = false;
  }

  public getIsPlaying(): boolean {
    return this.isPlaying;
  }
}

export const focusAudioEngine = new FocusAudioEngine();
