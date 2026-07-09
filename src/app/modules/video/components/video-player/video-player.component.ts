import { Component, OnInit, OnDestroy, ViewChild, ElementRef, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSliderModule } from '@angular/material/slider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subtitle } from '../../../../models/subtitle.model';
import { SubtitleService } from '../../../../services/subtitle.service';

@Component({
  selector: 'app-video-player',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    MatButtonModule,
    MatIconModule,
    MatSliderModule,
    MatTooltipModule
  ],
  templateUrl: './video-player.component.html',
  styleUrls: ['./video-player.component.scss']
})
export class VideoPlayerComponent implements OnInit, OnDestroy {
  @ViewChild('videoElement') videoElement!: ElementRef<HTMLVideoElement>;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  
  @Input() subtitles: Subtitle[] = [];
  @Output() timeUpdate = new EventEmitter<number>();
  @Output() videoLoaded = new EventEmitter<{ duration: number, url: string }>();

  videoUrl: string | null = null;
  isPlaying = false;
  currentTime = 0;
  duration = 0;
  volume = 1;
  isMuted = false;
  currentSubtitle: Subtitle | null = null;
  showControls = true;
  private controlsTimeout: any;

  constructor(private subtitleService: SubtitleService) {}

  ngOnInit(): void {}

  ngOnDestroy(): void {
    if (this.videoUrl) {
      URL.revokeObjectURL(this.videoUrl);
    }
    if (this.controlsTimeout) {
      clearTimeout(this.controlsTimeout);
    }
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (this.videoUrl) {
        URL.revokeObjectURL(this.videoUrl);
      }
      this.videoUrl = URL.createObjectURL(file);
    }
  }

  onVideoLoaded(): void {
    const video = this.videoElement.nativeElement;
    this.duration = video.duration;
    this.videoLoaded.emit({ duration: this.duration, url: this.videoUrl! });
  }

  togglePlay(): void {
    const video = this.videoElement.nativeElement;
    if (this.isPlaying) {
      video.pause();
    } else {
      video.play();
    }
    this.isPlaying = !this.isPlaying;
  }

  onTimeUpdate(): void {
    const video = this.videoElement.nativeElement;
    this.currentTime = video.currentTime;
    this.timeUpdate.emit(this.currentTime);
    this.updateCurrentSubtitle();
  }

  private updateCurrentSubtitle(): void {
    this.currentSubtitle = this.subtitleService.getCurrentSubtitle(
      this.subtitles,
      this.currentTime
    );
  }

  seek(event: any): void {
    const video = this.videoElement.nativeElement;
    video.currentTime = event.value;
    this.currentTime = event.value;
  }

  seekTo(time: number): void {
    const video = this.videoElement.nativeElement;
    video.currentTime = time;
    this.currentTime = time;
  }

  setVolume(event: any): void {
    const video = this.videoElement.nativeElement;
    this.volume = event.value;
    video.volume = this.volume;
    this.isMuted = this.volume === 0;
  }

  toggleMute(): void {
    const video = this.videoElement.nativeElement;
    this.isMuted = !this.isMuted;
    video.muted = this.isMuted;
  }

  skipBackward(): void {
    this.seekTo(Math.max(0, this.currentTime - 5));
  }

  skipForward(): void {
    this.seekTo(Math.min(this.duration, this.currentTime + 5));
  }

  formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

  onMouseMove(): void {
    this.showControls = true;
    if (this.controlsTimeout) {
      clearTimeout(this.controlsTimeout);
    }
    if (this.isPlaying) {
      this.controlsTimeout = setTimeout(() => {
        this.showControls = false;
      }, 3000);
    }
  }

  openFileDialog(): void {
    this.fileInput.nativeElement.click();
  }

  onVideoEnded(): void {
    this.isPlaying = false;
  }
}
