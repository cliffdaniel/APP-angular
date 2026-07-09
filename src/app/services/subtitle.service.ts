import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Subtitle, SubtitleTrack } from '../models/subtitle.model';

@Injectable({
  providedIn: 'root'
})
export class SubtitleService {
  private subtitleTracksSubject = new BehaviorSubject<SubtitleTrack[]>([]);
  public subtitleTracks$ = this.subtitleTracksSubject.asObservable();

  constructor() {}

  /**
   * Parsea un archivo SRT y devuelve un array de subtítulos
   */
  parseSRT(content: string): Subtitle[] {
    const subtitles: Subtitle[] = [];
    const blocks = content.trim().split(/\n\n+/);

    blocks.forEach((block, index) => {
      const lines = block.split('\n');
      if (lines.length >= 3) {
        const timeLine = lines[1];
        const timeMatch = timeLine.match(
          /(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})/
        );

        if (timeMatch) {
          const startTime = this.timeToSeconds(
            parseInt(timeMatch[1]),
            parseInt(timeMatch[2]),
            parseInt(timeMatch[3]),
            parseInt(timeMatch[4])
          );
          const endTime = this.timeToSeconds(
            parseInt(timeMatch[5]),
            parseInt(timeMatch[6]),
            parseInt(timeMatch[7]),
            parseInt(timeMatch[8])
          );

          const text = lines.slice(2).join('\n');

          subtitles.push({
            id: index + 1,
            startTime,
            endTime,
            text
          });
        }
      }
    });

    return subtitles;
  }

  /**
   * Parsea un archivo VTT y devuelve un array de subtítulos
   */
  parseVTT(content: string): Subtitle[] {
    const subtitles: Subtitle[] = [];
    // Remover el header WEBVTT
    const cleanContent = content.replace(/^WEBVTT.*\n\n?/i, '');
    const blocks = cleanContent.trim().split(/\n\n+/);

    blocks.forEach((block, index) => {
      const lines = block.split('\n');
      
      // Encontrar la línea de tiempo
      let timeLineIndex = 0;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].includes('-->')) {
          timeLineIndex = i;
          break;
        }
      }

      const timeLine = lines[timeLineIndex];
      const timeMatch = timeLine?.match(
        /(\d{2}):(\d{2}):(\d{2})\.(\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})\.(\d{3})/
      ) || timeLine?.match(
        /(\d{2}):(\d{2})\.(\d{3})\s*-->\s*(\d{2}):(\d{2})\.(\d{3})/
      );

      if (timeMatch) {
        let startTime: number, endTime: number;

        if (timeMatch.length === 9) {
          // Formato HH:MM:SS.mmm
          startTime = this.timeToSeconds(
            parseInt(timeMatch[1]),
            parseInt(timeMatch[2]),
            parseInt(timeMatch[3]),
            parseInt(timeMatch[4])
          );
          endTime = this.timeToSeconds(
            parseInt(timeMatch[5]),
            parseInt(timeMatch[6]),
            parseInt(timeMatch[7]),
            parseInt(timeMatch[8])
          );
        } else {
          // Formato MM:SS.mmm
          startTime = this.timeToSeconds(
            0,
            parseInt(timeMatch[1]),
            parseInt(timeMatch[2]),
            parseInt(timeMatch[3])
          );
          endTime = this.timeToSeconds(
            0,
            parseInt(timeMatch[4]),
            parseInt(timeMatch[5]),
            parseInt(timeMatch[6])
          );
        }

        const text = lines.slice(timeLineIndex + 1).join('\n');

        subtitles.push({
          id: index + 1,
          startTime,
          endTime,
          text
        });
      }
    });

    return subtitles;
  }

  /**
   * Convierte tiempo a segundos
   */
  private timeToSeconds(hours: number, minutes: number, seconds: number, milliseconds: number): number {
    return hours * 3600 + minutes * 60 + seconds + milliseconds / 1000;
  }

  /**
   * Convierte segundos a formato de tiempo legible
   */
  formatTime(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const ms = Math.floor((totalSeconds % 1) * 1000);

    if (hours > 0) {
      return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)},${this.pad(ms, 3)}`;
    }
    return `${this.pad(minutes)}:${this.pad(seconds)},${this.pad(ms, 3)}`;
  }

  private pad(num: number, size: number = 2): string {
    return num.toString().padStart(size, '0');
  }

  /**
   * Genera contenido SRT desde subtítulos
   */
  generateSRT(subtitles: Subtitle[]): string {
    return subtitles.map((sub, index) => {
      const startTime = this.formatTimeForSRT(sub.startTime);
      const endTime = this.formatTimeForSRT(sub.endTime);
      return `${index + 1}\n${startTime} --> ${endTime}\n${sub.text}`;
    }).join('\n\n');
  }

  private formatTimeForSRT(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const ms = Math.floor((totalSeconds % 1) * 1000);
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)},${this.pad(ms, 3)}`;
  }

  /**
   * Genera contenido VTT desde subtítulos
   */
  generateVTT(subtitles: Subtitle[]): string {
    const vttContent = subtitles.map((sub) => {
      const startTime = this.formatTimeForVTT(sub.startTime);
      const endTime = this.formatTimeForVTT(sub.endTime);
      return `${startTime} --> ${endTime}\n${sub.text}`;
    }).join('\n\n');

    return `WEBVTT\n\n${vttContent}`;
  }

  private formatTimeForVTT(totalSeconds: number): string {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = Math.floor(totalSeconds % 60);
    const ms = Math.floor((totalSeconds % 1) * 1000);
    return `${this.pad(hours)}:${this.pad(minutes)}:${this.pad(seconds)}.${this.pad(ms, 3)}`;
  }

  /**
   * Obtiene el subtítulo actual basado en el tiempo
   */
  getCurrentSubtitle(subtitles: Subtitle[], currentTime: number): Subtitle | null {
    return subtitles.find(
      sub => currentTime >= sub.startTime && currentTime <= sub.endTime
    ) || null;
  }

  /**
   * Agrega un nuevo track de subtítulos
   */
  addTrack(track: SubtitleTrack): void {
    const current = this.subtitleTracksSubject.value;
    this.subtitleTracksSubject.next([...current, track]);
  }

  /**
   * Actualiza un subtítulo específico
   */
  updateSubtitle(trackId: string, subtitleId: number, updates: Partial<Subtitle>): void {
    const tracks = this.subtitleTracksSubject.value.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          subtitles: track.subtitles.map(sub => 
            sub.id === subtitleId ? { ...sub, ...updates } : sub
          )
        };
      }
      return track;
    });
    this.subtitleTracksSubject.next(tracks);
  }

  /**
   * Agrega un nuevo subtítulo a un track
   */
  addSubtitle(trackId: string, subtitle: Subtitle): void {
    const tracks = this.subtitleTracksSubject.value.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          subtitles: [...track.subtitles, subtitle].sort((a, b) => a.startTime - b.startTime)
        };
      }
      return track;
    });
    this.subtitleTracksSubject.next(tracks);
  }

  /**
   * Elimina un subtítulo de un track
   */
  deleteSubtitle(trackId: string, subtitleId: number): void {
    const tracks = this.subtitleTracksSubject.value.map(track => {
      if (track.id === trackId) {
        return {
          ...track,
          subtitles: track.subtitles.filter(sub => sub.id !== subtitleId)
        };
      }
      return track;
    });
    this.subtitleTracksSubject.next(tracks);
  }

  /**
   * Limpia todos los tracks
   */
  clearTracks(): void {
    this.subtitleTracksSubject.next([]);
  }
}
