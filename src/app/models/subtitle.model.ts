export interface Subtitle {
  id: number;
  startTime: number; // en segundos
  endTime: number; // en segundos
  text: string;
}

export interface SubtitleTrack {
  id: string;
  language: string;
  label: string;
  subtitles: Subtitle[];
}

export interface VideoState {
  videoUrl: string | null;
  videoFile: File | null;
  currentTime: number;
  duration: number;
  isPlaying: boolean;
  subtitleTracks: SubtitleTrack[];
  activeTrackId: string | null;
}
