/**
 * Real-time Voice Streaming Module
 * Supports chunked audio streaming and progressive response playback
 *
 * This module is browser-side: it needs WebAudio (AudioContext) and a DOM
 * window, so it cannot run inside the API process. It is kept here as plain
 * JavaScript rather than TypeScript so the backend source parses under
 * node --check like every other file in the service.
 */

import { logger } from '../utils/logger.js';

export class VoiceStreamProcessor {
  constructor() {
    this.stream = null;
    this.audioContext = null;
    this.audioBuffer = [];
    this.isProcessing = false;
  }

  /**
   * Initialize WebAudio context for real-time processing
   */
  async initializeAudioContext() {
    if (this.audioContext) return this.audioContext;

    const audioContextClass =
      typeof AudioContext !== 'undefined' ? AudioContext : window.webkitAudioContext;
    this.audioContext = new audioContextClass();
    return this.audioContext;
  }

  /**
   * Stream audio chunks and process in real-time
   */
  async *streamAudioChunks(arrayBuffer, chunkSize = 4096) {
    const buffer = new Uint8Array(arrayBuffer);
    for (let i = 0; i < buffer.length; i += chunkSize) {
      const chunk = buffer.slice(i, i + chunkSize);
      yield chunk;
      // Small delay to simulate real-time streaming
      await new Promise((resolve) => setTimeout(resolve, 10));
    }
  }

  /**
   * Decode audio data and prepare for streaming
   */
  async decodeAudioStream(audioData) {
    if (!this.audioContext) {
      await this.initializeAudioContext();
    }

    return new Promise((resolve, reject) => {
      if (!this.audioContext) {
        return reject(new Error('AudioContext not initialized'));
      }

      this.audioContext.decodeAudioData(
        audioData,
        resolve,
        (error) => {
          logger.error('Audio decode error:', error);
          reject(error);
        }
      );
    });
  }

  /**
   * Play audio buffer with streaming visualization
   */
  async playAudioStream(audioBuffer, onProgress) {
    if (!this.audioContext) {
      await this.initializeAudioContext();
    }

    return new Promise((resolve) => {
      const source = this.audioContext.createBufferSource();
      source.buffer = audioBuffer;

      // Add gain for volume control
      const gainNode = this.audioContext.createGain();
      gainNode.gain.value = 1.0;

      source.connect(gainNode);
      gainNode.connect(this.audioContext.destination);

      // Update progress
      const updateInterval = setInterval(() => {
        if (source.playbackRate.value > 0) {
          const progress = (source.context.currentTime * 100) / audioBuffer.duration;
          if (onProgress) onProgress(Math.min(progress, 100));
        }
      }, 100);

      source.onended = () => {
        clearInterval(updateInterval);
        if (onProgress) onProgress(100);
        resolve();
      };

      source.start(0);
    });
  }

  /**
   * Get real-time audio levels for visualization
   */
  async getAudioLevels(audioBuffer, bands = 32) {
    const rawData = audioBuffer.getChannelData(0);
    const blockSize = Math.floor(rawData.length / bands);
    const levels = [];

    for (let i = 0; i < bands; i++) {
      let sum = 0;
      for (let j = 0; j < blockSize; j++) {
        sum += Math.abs(rawData[i * blockSize + j]);
      }
      levels.push((sum / blockSize) * 100);
    }

    return levels;
  }

  /**
   * Stop processing and cleanup
   */
  stop() {
    this.isProcessing = false;
    this.stream = null;
    this.audioBuffer = [];
  }
}

// Export singleton
export const voiceStreamProcessor = new VoiceStreamProcessor();
export default VoiceStreamProcessor;
