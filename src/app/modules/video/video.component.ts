import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VideoPlayerComponent } from './components/video-player/video-player.component';
import { SubtitleEditorComponent } from './components/subtitle-editor/subtitle-editor.component';
import { Subtitle } from '../../models/subtitle.model';

@Component({
  selector: 'app-video',
  standalone: true,
  imports: [
    CommonModule,
    VideoPlayerComponent,
    SubtitleEditorComponent
  ],
  templateUrl: './video.component.html',
  styleUrls: ['./video.component.scss']
})
export class VideoComponent implements OnInit {
  @ViewChild(VideoPlayerComponent) videoPlayer!: VideoPlayerComponent;
  
  subtitles: Subtitle[] = [];
  currentTime: number = 0;
  videoDuration: number = 0;
  videoLoaded: boolean = false;

  constructor() {}

  ngOnInit(): void {}

  onTimeUpdate(time: number): void {
    this.currentTime = time;
  }

  onVideoLoaded(event: { duration: number, url: string }): void {
    this.videoDuration = event.duration;
    this.videoLoaded = true;
  }

  onSubtitlesChange(subtitles: Subtitle[]): void {
    this.subtitles = subtitles;
  }

  onSeekTo(time: number): void {
    if (this.videoPlayer) {
      this.videoPlayer.seekTo(time);
    }
  }
}
