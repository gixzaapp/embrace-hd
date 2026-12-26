import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Capacitor } from '@capacitor/core';
import {
  IonAccordion,
  IonAccordionGroup,
  IonIcon,
  IonItem,
  IonTextarea,
  IonLabel,
  IonRange,
} from '@ionic/react';
import { pauseOutline, playOutline } from 'ionicons/icons';
import type { MediaSource } from '../core';
import { useLanguage } from './LanguageProvider';
import {
  BRAND_TEXT_COLORS,
  DEFAULT_BRAND_FONT_SIZE,
  DEFAULT_BRAND_TEXT_COLOR,
  DEFAULT_LOGO_POSITION,
  DEFAULT_LOGO_SCALE,
  MAX_BRAND_FONT_SIZE,
  MAX_LOGO_SCALE,
  MIN_BRAND_FONT_SIZE,
  MIN_LOGO_SCALE,
  formatTrimTime,
  getSessionEditRecipe,
  hasCropInsets,
  mediaDisplaySrc,
  normalizeBrandFontSize,
  normalizeBrandPhone,
  normalizeBrandTextColor,
  normalizeLogoPosition,
  normalizeLogoScale,
  type BrandTextColor,
  pickAudioFile,
  pickImageFile,
  probeAudioDurationSec,
  probeVideoDurationSec,
  type CropInsets,
  type EditRecipe,
  type SoundMode,
} from '../services';
import '../pages/Gallery.css';

function previewSrc(uri: string): string {
  if (!uri) return '';
  if (uri.startsWith('blob:') || uri.startsWith('http')) return uri;
  return Capacitor.isNativePlatform() ? Capacitor.convertFileSrc(uri) : uri;
}

function clampLogoInFrame(
  x: number,
  y: number,
  frame: HTMLElement,
  logoEl: HTMLElement
): { x: number; y: number } {
  const fw = Math.max(1, frame.clientWidth);
  const fh = Math.max(1, frame.clientHeight);
  const maxX = Math.max(0, (fw - logoEl.offsetWidth) / fw);
  const maxY = Math.max(0, (fh - logoEl.offsetHeight) / fh);
  return {
    x: Math.min(maxX, Math.max(0, x)),
    y: Math.min(maxY, Math.max(0, y)),
  };
}

const DEFAULT_INSETS: CropInsets = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
};

const EDGE_FIELDS: { key: keyof CropInsets }[] = [
  { key: 'top' },
  { key: 'bottom' },
  { key: 'left' },
  { key: 'right' },
];

export type EditWorkspaceHandle = {
  /** Build the current EditRecipe for Convert (null if music file required but missing). */
  getRecipe: () => EditRecipe | null;
  pausePreview: () => void;
};

type Props = {
  source: MediaSource;
  disabled?: boolean;
  onChangeSource?: () => void;
  onToast?: (message: string) => void;
  /** Keeps Home Convert in sync when Edit lives on another tab. */
  onRecipeChange?: (recipe: EditRecipe | null) => void;
};

export const EditWorkspace = forwardRef<EditWorkspaceHandle, Props>(
  function EditWorkspace(
    { source, disabled, onChangeSource, onToast, onRecipeChange },
    ref
  ) {
    const { t } = useLanguage();
    const previewVideoRef = useRef<HTMLVideoElement | null>(null);
    const previewFrameRef = useRef<HTMLDivElement | null>(null);
    const logoPreviewRef = useRef<HTMLImageElement | null>(null);
    const logoDragRef = useRef<{
      pointerId: number;
      grabX: number;
      grabY: number;
    } | null>(null);
    const musicPreviewRef = useRef<HTMLAudioElement | null>(null);

    const [insets, setInsets] = useState<CropInsets>(DEFAULT_INSETS);
    const [durationSec, setDurationSec] = useState(0);
    const [trimRange, setTrimRange] = useState<{ lower: number; upper: number }>({
      lower: 0,
      upper: 30,
    });
    const trimRangeRef = useRef(trimRange);
    trimRangeRef.current = trimRange;
    const [openAccordion, setOpenAccordion] = useState<string | undefined>(undefined);
    const [soundMode, setSoundMode] = useState<SoundMode>('keep');
    const [customMusic, setCustomMusic] = useState<{
      uri: string;
      name: string;
      durationSec: number;
    } | null>(null);
    const [musicOffsetSec, setMusicOffsetSec] = useState(0);
    const [logo, setLogo] = useState<{ uri: string; name: string } | null>(null);
    const [logoPos, setLogoPos] = useState(DEFAULT_LOGO_POSITION);
    const [logoScale, setLogoScale] = useState(DEFAULT_LOGO_SCALE);
    const [logoAspect, setLogoAspect] = useState(1);
    const [phoneNumber, setPhoneNumber] = useState('');
    const [phoneColor, setPhoneColor] = useState<BrandTextColor>(
      DEFAULT_BRAND_TEXT_COLOR
    );
    const [phoneFontSize, setPhoneFontSize] = useState(DEFAULT_BRAND_FONT_SIZE);
    const [readyUri, setReadyUri] = useState<string | null>(null);
    const [previewPlaying, setPreviewPlaying] = useState(true);
    const fileMusicWindowRef = useRef({ start: 0, window: 0.5 });
    const soundModeRef = useRef(soundMode);
    soundModeRef.current = soundMode;
    const customMusicRef = useRef(customMusic);
    customMusicRef.current = customMusic;
    const musicOffsetRef = useRef(musicOffsetSec);
    musicOffsetRef.current = musicOffsetSec;

    const muteOriginalInPreview =
      soundMode === 'mute' || soundMode === 'file';

    const videoSrc = useMemo(
      () => (source.uri ? previewSrc(source.uri) : ''),
      [source.uri]
    );

    const trimDurationSec = Math.max(
      0.5,
      Number(trimRange.upper) - Number(trimRange.lower)
    );

    fileMusicWindowRef.current = {
      start: Math.max(0, musicOffsetSec),
      window: Math.max(0.5, trimDurationSec),
    };

    const maxMusicOffset = useMemo(() => {
      if (!customMusic) return 0;
      const audioDur = Math.max(0.5, customMusic.durationSec);
      if (audioDur <= trimDurationSec + 0.05) {
        return Math.max(0, audioDur - 0.05);
      }
      return Math.max(0, audioDur - trimDurationSec);
    }, [customMusic, trimDurationSec]);

    const seekPreviewToTrimStart = useCallback(() => {
      const el = previewVideoRef.current;
      if (!el) return;
      const start = Math.max(0, Number(trimRangeRef.current.lower) || 0);
      try {
        el.currentTime = start;
      } catch {
        /* seek may fail before metadata */
      }
    }, []);

    const prevTrimRef = useRef(trimRange);
    const prevVideoSrcRef = useRef(videoSrc);

    const stopMusicPreview = useCallback(() => {
      const audio = musicPreviewRef.current;
      if (!audio) return;
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      musicPreviewRef.current = null;
    }, []);

    const ensureBedMusic = useCallback((): HTMLAudioElement | null => {
      const music = customMusicRef.current;
      if (!music?.uri) return null;
      const src = mediaDisplaySrc(music.uri);
      if (!src) return null;
      let audio = musicPreviewRef.current;
      const same =
        audio &&
        (audio.getAttribute('data-music-uri') === music.uri || audio.src === src);
      if (!audio || !same) {
        if (audio) {
          audio.pause();
          musicPreviewRef.current = null;
        }
        audio = new Audio(src);
        audio.setAttribute('data-music-uri', music.uri);
        audio.loop = true;
        musicPreviewRef.current = audio;
      }
      return audio;
    }, []);

    const syncBedMusicToVideo = useCallback(
      (forceSeek = false) => {
        if (soundModeRef.current !== 'file') return;
        const video = previewVideoRef.current;
        const audio = musicPreviewRef.current ?? ensureBedMusic();
        if (!video || !audio) return;
        const trimStart = Math.max(0, Number(trimRangeRef.current.lower) || 0);
        const trimEnd = Math.max(
          trimStart + 0.15,
          Number(trimRangeRef.current.upper) || trimStart + 0.15
        );
        const windowSec = Math.max(0.5, trimEnd - trimStart);
        const offset = Math.max(0, musicOffsetRef.current);
        fileMusicWindowRef.current = { start: offset, window: windowSec };
        const progress = Math.max(0, video.currentTime - trimStart);
        const target = offset + Math.min(progress, windowSec - 0.05);
        if (forceSeek || Math.abs(audio.currentTime - target) > 0.3) {
          try {
            audio.currentTime = target;
          } catch {
            /* ignore */
          }
        }
      },
      [ensureBedMusic]
    );

    const startBedMusicWithVideo = useCallback(async () => {
      if (soundModeRef.current !== 'file') return;
      const audio = ensureBedMusic();
      if (!audio) return;
      syncBedMusicToVideo(true);
      try {
        await audio.play();
      } catch (err) {
        console.warn('[Edit] bed music play failed', err);
      }
    }, [ensureBedMusic, syncBedMusicToVideo]);

    const onPreviewTimeUpdate = () => {
      const el = previewVideoRef.current;
      if (!el || el.seeking) return;
      const { lower, upper } = trimRangeRef.current;
      const start = Math.max(0, Number(lower) || 0);
      const end = Math.max(start + 0.15, Number(upper) || start + 0.15);
      let looped = false;
      if (el.currentTime < start - 0.02) {
        el.currentTime = start;
        looped = true;
      } else if (el.currentTime >= end - 0.04) {
        el.currentTime = start;
        looped = true;
      }
      syncBedMusicToVideo(looped);
    };

    useEffect(() => {
      const el = previewVideoRef.current;
      if (!el) return;
      el.muted = muteOriginalInPreview;
      if (soundMode === 'keep' || soundMode === 'mute') {
        stopMusicPreview();
      } else if (soundMode === 'file' && customMusic?.uri && !el.paused) {
        void startBedMusicWithVideo();
      }
    }, [
      soundMode,
      videoSrc,
      muteOriginalInPreview,
      customMusic?.uri,
      stopMusicPreview,
      startBedMusicWithVideo,
    ]);

    useEffect(() => {
      setPreviewPlaying(true);
    }, [videoSrc]);

    // Reset / restore controls when the source video changes (or Edit remounts).
    useEffect(() => {
      stopMusicPreview();
      setOpenAccordion(undefined);
      setReadyUri(null);
      if (!source.uri) return;

      const saved = getSessionEditRecipe();
      let cancelled = false;

      // Restore session edits immediately so remounting Edit does not wipe them
      // via onRecipeChange syncing empty defaults.
      if (saved) {
        setInsets(
          saved.crop
            ? {
                top: saved.crop.top ?? 0,
                bottom: saved.crop.bottom ?? 0,
                left: saved.crop.left ?? 0,
                right: saved.crop.right ?? 0,
              }
            : DEFAULT_INSETS
        );
        setSoundMode(saved.soundMode);
        setMusicOffsetSec(saved.musicOffsetSec ?? 0);
        if (saved.trim) {
          setTrimRange({
            lower: Math.max(0, saved.trim.startSec),
            upper: Math.max(saved.trim.startSec + 0.5, saved.trim.endSec),
          });
        }
        if (saved.soundMode === 'file' && saved.musicUri) {
          setCustomMusic({
            uri: saved.musicUri,
            name: saved.musicName ?? 'Music',
            durationSec: Math.max(
              0.5,
              saved.musicDurationSec ??
                (saved.musicOffsetSec ?? 0) + 30
            ),
          });
        } else {
          setCustomMusic(null);
        }
        setLogo(
          saved.logoUri
            ? { uri: saved.logoUri, name: saved.logoName ?? 'Logo' }
            : null
        );
        setLogoPos(normalizeLogoPosition(saved.logoX, saved.logoY));
        setLogoScale(normalizeLogoScale(saved.logoScale));
        setPhoneNumber(normalizeBrandPhone(saved.phoneNumber));
        setPhoneColor(normalizeBrandTextColor(saved.phoneColor));
        setPhoneFontSize(normalizeBrandFontSize(saved.phoneFontSize));
      } else {
        setInsets(DEFAULT_INSETS);
        setCustomMusic(null);
        setMusicOffsetSec(0);
        setSoundMode('keep');
        setTrimRange({ lower: 0, upper: 30 });
        setLogo(null);
        setLogoPos(DEFAULT_LOGO_POSITION);
        setLogoScale(DEFAULT_LOGO_SCALE);
        setPhoneNumber('');
        setPhoneColor(DEFAULT_BRAND_TEXT_COLOR);
        setPhoneFontSize(DEFAULT_BRAND_FONT_SIZE);
      }
      setReadyUri(source.uri);

      void (async () => {
        let sec = 0;
        try {
          sec = await probeVideoDurationSec(source.uri);
        } catch {
          // ignore
        }
        if (cancelled) return;
        const d = Math.max(1, sec || 30);
        setDurationSec(d);

        const recipe = getSessionEditRecipe();
        if (recipe?.trim) {
          setTrimRange({
            lower: Math.max(0, recipe.trim.startSec),
            upper: Math.min(
              d,
              Math.max(recipe.trim.startSec + 0.5, recipe.trim.endSec)
            ),
          });
        } else {
          setTrimRange({ lower: 0, upper: Math.min(d, Math.max(1, d)) });
        }

        if (recipe?.soundMode === 'file' && recipe.musicUri) {
          let musicDur = recipe.musicDurationSec ?? 0;
          if (musicDur <= 0) {
            try {
              musicDur = await probeAudioDurationSec(recipe.musicUri);
            } catch {
              musicDur = Math.max(0.5, (recipe.musicOffsetSec ?? 0) + 30);
            }
          }
          if (cancelled) return;
          setCustomMusic({
            uri: recipe.musicUri,
            name: recipe.musicName ?? 'Music',
            durationSec: Math.max(0.5, musicDur),
          });
        }
      })();

      return () => {
        cancelled = true;
      };
    }, [source.uri, stopMusicPreview]);

    useEffect(() => {
      const el = previewVideoRef.current;
      if (!el) return;
      const srcChanged = prevVideoSrcRef.current !== videoSrc;
      prevVideoSrcRef.current = videoSrc;
      const prev = prevTrimRef.current;
      const { lower, upper } = trimRange;
      prevTrimRef.current = trimRange;
      const start = Math.max(0, Number(lower) || 0);
      const end = Math.max(start + 0.15, Number(upper) || start + 0.15);
      try {
        if (srcChanged) {
          el.currentTime = start;
        } else if (Math.abs(lower - prev.lower) >= 0.001) {
          el.currentTime = start;
        } else if (Math.abs(upper - prev.upper) >= 0.001) {
          el.currentTime = Math.max(start, end - 0.35);
        }
        if (soundModeRef.current === 'file') {
          syncBedMusicToVideo(true);
        }
      } catch {
        /* ignore */
      }
    }, [trimRange, videoSrc, syncBedMusicToVideo]);

    useEffect(() => {
      if (openAccordion === 'trim') {
        seekPreviewToTrimStart();
      }
    }, [openAccordion, seekPreviewToTrimStart]);

    useEffect(() => {
      setMusicOffsetSec((prev) => {
        const next = Math.min(Math.max(0, prev), maxMusicOffset);
        return Math.abs(next - prev) < 0.001 ? prev : next;
      });
    }, [maxMusicOffset]);

    useEffect(() => {
      if (soundMode !== 'file') return;
      syncBedMusicToVideo(true);
    }, [musicOffsetSec, soundMode, syncBedMusicToVideo]);

    useEffect(() => {
      return () => {
        stopMusicPreview();
      };
    }, [stopMusicPreview]);

    const togglePreviewPlayback = () => {
      const el = previewVideoRef.current;
      if (!el || disabled) return;
      const mode = soundModeRef.current;

      if (el.paused) {
        el.muted = mode === 'mute' || mode === 'file';
        const { lower, upper } = trimRangeRef.current;
        const start = Math.max(0, Number(lower) || 0);
        const end = Math.max(start + 0.15, Number(upper) || start + 0.15);
        if (el.currentTime < start || el.currentTime >= end - 0.05) {
          el.currentTime = start;
        }
        void el
          .play()
          .then(async () => {
            setPreviewPlaying(true);
            if (mode === 'file') {
              await startBedMusicWithVideo();
            } else {
              stopMusicPreview();
            }
          })
          .catch(() => {
            setPreviewPlaying(false);
          });
      } else {
        el.pause();
        musicPreviewRef.current?.pause();
        setPreviewPlaying(false);
      }
    };

    const previewStyle = {
      ['--crop-top' as string]: `${insets.top}%`,
      ['--crop-bottom' as string]: `${insets.bottom}%`,
      ['--crop-left' as string]: `${insets.left}%`,
      ['--crop-right' as string]: `${insets.right}%`,
    };

    const playFileMusicPreview = useCallback(
      (uri: string, offsetSec: number) => {
        const video = previewVideoRef.current;
        if (video && !video.paused) {
          video.pause();
          setPreviewPlaying(false);
        }
        stopMusicPreview();
        const src = mediaDisplaySrc(uri);
        if (!src) return;
        const start = Math.max(0, offsetSec);
        fileMusicWindowRef.current = {
          start,
          window: Math.max(
            0.5,
            trimRangeRef.current.upper - trimRangeRef.current.lower
          ),
        };
        const audio = new Audio(src);
        audio.setAttribute('data-music-uri', uri);
        musicPreviewRef.current = audio;

        const constrain = () => {
          if (audio.seeking) return;
          const { start: s, window: w } = fileMusicWindowRef.current;
          if (audio.currentTime < s - 0.02) {
            audio.currentTime = s;
            return;
          }
          if (audio.currentTime >= s + w - 0.04) {
            audio.currentTime = s;
          }
        };

        audio.addEventListener('timeupdate', constrain);
        audio.addEventListener('ended', () => {
          const { start: s } = fileMusicWindowRef.current;
          audio.currentTime = s;
          void audio.play().catch(() => undefined);
        });
        const begin = () => {
          audio.currentTime = start;
          void audio.play().catch((err) => {
            console.warn('[Edit] file music preview failed', err);
          });
        };
        audio.addEventListener('loadedmetadata', begin);
        if (audio.readyState >= 1) begin();
      },
      [stopMusicPreview]
    );

    // Same limit as the server: the logo is never taller than half the video.
    const logoWidth = Math.min(logoScale, 0.5 * logoAspect * (16 / 9));

    // A bigger logo must not hang off the edge of the video.
    useLayoutEffect(() => {
      const frame = previewFrameRef.current;
      const logoEl = logoPreviewRef.current;
      if (!frame || !logoEl) return;
      setLogoPos((prev) => {
        const next = clampLogoInFrame(prev.x, prev.y, frame, logoEl);
        return next.x === prev.x && next.y === prev.y ? prev : next;
      });
    }, [logoWidth]);

    const onPickLogo = async () => {
      if (disabled) return;
      try {
        const picked = await pickImageFile();
        setLogo({ uri: picked.uri, name: picked.name });
        setLogoPos((prev) => (logo ? prev : DEFAULT_LOGO_POSITION));
        setLogoScale((prev) => (logo ? prev : DEFAULT_LOGO_SCALE));
      } catch (err) {
        if (err instanceof Error && /cancel|dismiss|abort|No image selected/i.test(err.message)) {
          return;
        }
        onToast?.(
          err instanceof Error ? err.message : t('edit.logoFailed')
        );
      }
    };

    const onPickMusicFile = async () => {
      if (disabled) return;
      try {
        const picked = await pickAudioFile();
        setCustomMusic({
          uri: picked.uri,
          name: picked.name,
          durationSec: picked.durationSec,
        });
        setMusicOffsetSec(0);
        setSoundMode('file');
        const video = previewVideoRef.current;
        if (video) {
          video.muted = true;
          seekPreviewToTrimStart();
          void video
            .play()
            .then(async () => {
              setPreviewPlaying(true);
              customMusicRef.current = {
                uri: picked.uri,
                name: picked.name,
                durationSec: picked.durationSec,
              };
              musicOffsetRef.current = 0;
              soundModeRef.current = 'file';
              await startBedMusicWithVideo();
            })
            .catch(() => undefined);
        } else {
          playFileMusicPreview(picked.uri, 0);
        }
      } catch (err) {
        if (err instanceof Error && /cancel|dismiss|abort/i.test(err.message)) {
          return;
        }
        onToast?.(
          err instanceof Error ? err.message : t('edit.audioFailed')
        );
      }
    };

    const buildEditRecipe = (): EditRecipe | null => {
      if (!source.uri) return null;
      if (soundMode === 'file' && !customMusic?.uri) return null;

      const startSec = Math.max(0, Number(trimRange.lower) || 0);
      const endSec = Math.max(
        startSec + 0.5,
        Number(trimRange.upper) || durationSec || startSec + 0.5
      );
      const fullStart = startSec <= 0.05;
      const fullEnd = durationSec <= 0 || endSec >= durationSec - 0.05;
      const crop = hasCropInsets(insets)
        ? {
            top: insets.top,
            bottom: insets.bottom,
            left: insets.left,
            right: insets.right,
          }
        : undefined;

      return {
        crop,
        trim: fullStart && fullEnd ? undefined : { startSec, endSec },
        soundMode,
        musicOffsetSec: soundMode === 'file' ? musicOffsetSec : undefined,
        musicUri: soundMode === 'file' ? customMusic?.uri : undefined,
        musicName: soundMode === 'file' ? customMusic?.name : undefined,
        musicDurationSec:
          soundMode === 'file' ? customMusic?.durationSec : undefined,
        logoUri: logo?.uri,
        logoName: logo?.name,
        logoX: logo ? logoPos.x : undefined,
        logoY: logo ? logoPos.y : undefined,
        logoScale: logo ? logoScale : undefined,
        phoneNumber: normalizeBrandPhone(phoneNumber) || undefined,
        phoneColor: normalizeBrandPhone(phoneNumber) ? phoneColor : undefined,
        phoneFontSize: normalizeBrandPhone(phoneNumber)
          ? phoneFontSize
          : undefined,
      };
    };

    useImperativeHandle(
      ref,
      () => ({
        getRecipe: buildEditRecipe,
        pausePreview: () => {
          stopMusicPreview();
          const el = previewVideoRef.current;
          if (el && !el.paused) el.pause();
          setPreviewPlaying(false);
        },
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps -- rebuild via live state on each call
      [
        source.uri,
        soundMode,
        customMusic,
        trimRange,
        durationSec,
        insets,
        musicOffsetSec,
        logo,
        logoPos,
        logoScale,
        phoneNumber,
        phoneColor,
        phoneFontSize,
        stopMusicPreview,
      ]
    );

    useEffect(() => {
      // Wait until session edits are restored, otherwise the first empty paint
      // overwrites logo, phone, crop, trim, and sound.
      if (!source.uri || readyUri !== source.uri) return;
      onRecipeChange?.(buildEditRecipe());
      // eslint-disable-next-line react-hooks/exhaustive-deps -- sync whenever recipe inputs change
    }, [
      onRecipeChange,
      readyUri,
      source.uri,
      soundMode,
      customMusic,
      trimRange,
      durationSec,
      insets,
      musicOffsetSec,
      logo,
      logoPos,
      logoScale,
      phoneNumber,
      phoneColor,
      phoneFontSize,
    ]);

    return (
      <div className="crop-workspace glass-card">
        <div className="crop-workspace-head">
          <p className="crop-source-name">{source.name ?? t('edit.selectedVideo')}</p>
          {onChangeSource ? (
            <button
              type="button"
              className="crop-clear"
              onClick={onChangeSource}
              disabled={disabled}
            >
              {t('edit.change')}
            </button>
          ) : null}
        </div>

        <div className="crop-preview-stage">
          <div className="crop-preview-frame" ref={previewFrameRef}>
            <video
              key={videoSrc}
              ref={previewVideoRef}
              className="crop-preview-video"
              src={videoSrc}
              playsInline
              autoPlay
              muted={muteOriginalInPreview}
              controls={false}
              onPlay={() => setPreviewPlaying(true)}
              onPause={() => setPreviewPlaying(false)}
              onLoadedMetadata={seekPreviewToTrimStart}
              onTimeUpdate={onPreviewTimeUpdate}
            />
            {openAccordion === 'crop' ? (
              <>
                <div
                  className="crop-preview-mask"
                  style={previewStyle}
                  aria-hidden
                />
                <div
                  className="crop-preview-keep"
                  style={previewStyle}
                  aria-hidden
                />
              </>
            ) : null}
            {logo || normalizeBrandPhone(phoneNumber) ? (
              <div className="brand-preview-overlay">
                {logo ? (
                  <img
                    ref={logoPreviewRef}
                    className="brand-preview-logo"
                    src={previewSrc(logo.uri)}
                    alt=""
                    draggable={false}
                    style={{
                      left: `${logoPos.x * 100}%`,
                      top: `${logoPos.y * 100}%`,
                      width: `${logoWidth * 100}%`,
                    }}
                    onLoad={() => {
                      const frame = previewFrameRef.current;
                      const logoEl = logoPreviewRef.current;
                      if (!frame || !logoEl) return;
                      const image = logoEl as HTMLImageElement;
                      if (image.naturalWidth && image.naturalHeight) {
                        setLogoAspect(image.naturalWidth / image.naturalHeight);
                      }
                      setLogoPos((prev) =>
                        clampLogoInFrame(prev.x, prev.y, frame, logoEl)
                      );
                    }}
                    onPointerDown={(event) => {
                      if (disabled) return;
                      const frame = previewFrameRef.current;
                      const logoEl = logoPreviewRef.current;
                      if (!frame || !logoEl) return;
                      event.preventDefault();
                      event.stopPropagation();
                      const logoRect = logoEl.getBoundingClientRect();
                      logoDragRef.current = {
                        pointerId: event.pointerId,
                        grabX: event.clientX - logoRect.left,
                        grabY: event.clientY - logoRect.top,
                      };
                      logoEl.setPointerCapture(event.pointerId);
                    }}
                    onPointerMove={(event) => {
                      const drag = logoDragRef.current;
                      const frame = previewFrameRef.current;
                      const logoEl = logoPreviewRef.current;
                      if (!drag || drag.pointerId !== event.pointerId || !frame || !logoEl) {
                        return;
                      }
                      event.preventDefault();
                      const frameRect = frame.getBoundingClientRect();
                      const nextX = (event.clientX - frameRect.left - drag.grabX) / frameRect.width;
                      const nextY = (event.clientY - frameRect.top - drag.grabY) / frameRect.height;
                      setLogoPos(clampLogoInFrame(nextX, nextY, frame, logoEl));
                    }}
                    onPointerUp={(event) => {
                      if (logoDragRef.current?.pointerId === event.pointerId) {
                        logoDragRef.current = null;
                      }
                    }}
                    onPointerCancel={(event) => {
                      if (logoDragRef.current?.pointerId === event.pointerId) {
                        logoDragRef.current = null;
                      }
                    }}
                  />
                ) : null}
                {normalizeBrandPhone(phoneNumber) ? (
                  <span
                    className={`brand-preview-phone${
                      phoneColor === 'black' ? ' brand-preview-phone--black' : ''
                    }`}
                    style={{
                      color: phoneColor,
                      fontSize: `${Math.max(9, Math.round(phoneFontSize * 0.42))}px`,
                    }}
                  >
                    {normalizeBrandPhone(phoneNumber)}
                  </span>
                ) : null}
              </div>
            ) : null}
            <button
              type="button"
              className="crop-preview-toggle"
              aria-label={previewPlaying ? t('edit.pause') : t('edit.play')}
              disabled={disabled}
              onClick={togglePreviewPlayback}
            >
              <IonIcon icon={previewPlaying ? pauseOutline : playOutline} />
            </button>
          </div>
        </div>

        <IonAccordionGroup
          value={openAccordion}
          onIonChange={(e) => {
            const v = e.detail.value;
            const next =
              typeof v === 'string'
                ? v
                : Array.isArray(v)
                  ? (v[0] as string | undefined)
                  : undefined;
            setOpenAccordion(next || undefined);
          }}
          className="crop-accordions"
        >
          <IonAccordion value="crop" className="crop-accordion">
            <IonItem slot="header" className="crop-accordion-header" lines="none">
              <IonLabel>
                <h3>{t('edit.crop')}</h3>
                <p>{t('edit.cropHint')}</p>
              </IonLabel>
            </IonItem>
            <div className="crop-accordion-body" slot="content">
              {EDGE_FIELDS.map(({ key }) => (
                <div key={key} className="crop-edge-row">
                  <span className="crop-edge-label">
                    {t(`edit.${key}`)}
                    <strong>{insets[key]}%</strong>
                  </span>
                  <IonRange
                    min={0}
                    max={40}
                    step={1}
                    value={insets[key]}
                    disabled={disabled}
                    onIonInput={(e) => {
                      const v = Number(e.detail.value);
                      if (Number.isNaN(v)) return;
                      setInsets((prev) => ({ ...prev, [key]: v }));
                    }}
                    className="crop-range"
                  />
                </div>
              ))}
            </div>
          </IonAccordion>

          <IonAccordion value="trim" className="crop-accordion">
            <IonItem slot="header" className="crop-accordion-header" lines="none">
              <IonLabel>
                <h3>{t('edit.trim')}</h3>
                <p>{t('edit.trimHint')}</p>
              </IonLabel>
            </IonItem>
            <div className="crop-accordion-body" slot="content">
              <div className="crop-edge-label crop-trim-label">
                <span>
                  {t('edit.start')} <strong>{formatTrimTime(trimRange.lower)}</strong>
                </span>
                <span>
                  {t('edit.end')} <strong>{formatTrimTime(trimRange.upper)}</strong>
                </span>
              </div>
              <p className="crop-trim-meta">
                {durationSec > 0
                  ? t('edit.keepOf', {
                      keep: formatTrimTime(Math.max(0, trimRange.upper - trimRange.lower)),
                      total: formatTrimTime(durationSec),
                    })
                  : t('edit.keep', {
                      time: formatTrimTime(Math.max(0, trimRange.upper - trimRange.lower)),
                    })}
              </p>
              {trimRange.upper - trimRange.lower > 90.05 ? (
                <p className="crop-trim-meta" role="status">
                  {t('edit.trim90')}
                </p>
              ) : null}
              <IonRange
                dualKnobs
                min={0}
                max={Math.max(1, durationSec || 30)}
                step={0.1}
                value={trimRange}
                disabled={disabled || durationSec <= 0}
                onIonInput={(e) => {
                  const v = e.detail.value;
                  if (
                    v &&
                    typeof v === 'object' &&
                    'lower' in v &&
                    'upper' in v
                  ) {
                    const lower = Number(v.lower);
                    const upper = Number(v.upper);
                    if (Number.isNaN(lower) || Number.isNaN(upper)) return;
                    setTrimRange({
                      lower: Math.min(lower, upper - 0.5),
                      upper: Math.max(upper, lower + 0.5),
                    });
                  }
                }}
                className="crop-range"
              />
            </div>
          </IonAccordion>

          <IonAccordion value="brand" className="crop-accordion">
            <IonItem slot="header" className="crop-accordion-header" lines="none">
              <IonLabel>
                <h3>{t('edit.brand')}</h3>
                <p>{t('edit.brandHint')}</p>
              </IonLabel>
            </IonItem>
            <div className="crop-accordion-body" slot="content">
              <button
                type="button"
                className={`sound-file-btn${logo ? ' sound-file-btn--active' : ''}`}
                disabled={disabled}
                onClick={() => void onPickLogo()}
              >
                {logo?.name ? t('edit.changeLogo', { name: logo.name }) : t('edit.selectLogo')}
              </button>
              {logo ? (
                <div className="brand-logo-row">
                  <img
                    className="brand-logo-thumb"
                    src={previewSrc(logo.uri)}
                    alt={t('edit.selectedLogo')}
                  />
                  <button
                    type="button"
                    className="brand-remove-btn"
                    disabled={disabled}
                    onClick={() => {
                      setLogo(null);
                      setLogoPos(DEFAULT_LOGO_POSITION);
                      setLogoScale(DEFAULT_LOGO_SCALE);
                    }}
                  >
                    {t('edit.removeLogo')}
                  </button>
                </div>
              ) : null}
              {logo ? (
                <div className="crop-edge-row">
                  <span className="crop-edge-label">
                    {t('edit.logoSize')}
                    <strong>{Math.round(logoScale * 100)}%</strong>
                  </span>
                  <IonRange
                    min={Math.round(MIN_LOGO_SCALE * 100)}
                    max={Math.round(MAX_LOGO_SCALE * 100)}
                    step={1}
                    value={Math.round(logoScale * 100)}
                    disabled={disabled}
                    onIonInput={(e) => {
                      const v = Number(e.detail.value);
                      if (Number.isNaN(v)) return;
                      setLogoScale(normalizeLogoScale(v / 100));
                    }}
                    className="crop-range"
                  />
                </div>
              ) : null}
              <p className="crop-trim-meta">
                {t('edit.logoHint')}
              </p>

              <p className="sound-music-heading">{t('edit.phone')}</p>
              <IonTextarea
                className="brand-phone-input"
                autoGrow
                rows={3}
                maxlength={160}
                placeholder={t('edit.phonePlaceholder')}
                value={phoneNumber}
                disabled={disabled}
                onIonInput={(e) =>
                  setPhoneNumber(String(e.detail.value ?? ''))
                }
                onIonBlur={() =>
                  setPhoneNumber((prev) => normalizeBrandPhone(prev))
                }
              />
              <p className="crop-trim-meta">
                {t('edit.phoneHint')}
              </p>
              <p className="sound-music-heading">{t('edit.phoneColor')}</p>
              <div className="brand-color-row" role="listbox" aria-label={t('edit.phoneColor')}>
                {BRAND_TEXT_COLORS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    className={`brand-color-swatch brand-color-swatch--${color}${
                      phoneColor === color ? ' brand-color-swatch--active' : ''
                    }`}
                    aria-label={color}
                    aria-selected={phoneColor === color}
                    disabled={disabled}
                    onClick={() => setPhoneColor(color)}
                  />
                ))}
              </div>
              <div className="crop-edge-row">
                <span className="crop-edge-label">
                  {t('edit.phoneSize')}
                  <strong>{phoneFontSize}</strong>
                </span>
                <IonRange
                  min={MIN_BRAND_FONT_SIZE}
                  max={MAX_BRAND_FONT_SIZE}
                  step={1}
                  value={phoneFontSize}
                  disabled={disabled}
                  onIonInput={(e) => {
                    const v = Number(e.detail.value);
                    if (Number.isNaN(v)) return;
                    setPhoneFontSize(normalizeBrandFontSize(v));
                  }}
                  className="crop-range"
                />
              </div>
            </div>
          </IonAccordion>

          <IonAccordion value="sound" className="crop-accordion">
            <IonItem slot="header" className="crop-accordion-header" lines="none">
              <IonLabel>
                <h3>{t('edit.sound')}</h3>
                <p>{t('edit.soundHint')}</p>
              </IonLabel>
            </IonItem>
            <div className="crop-accordion-body" slot="content">
              <button
                type="button"
                className={`sound-mute-btn${
                  soundMode === 'mute' || soundMode === 'file'
                    ? ' sound-mute-btn--on'
                    : ' sound-mute-btn--off'
                }`}
                disabled={disabled}
                aria-pressed={soundMode === 'mute' || soundMode === 'file'}
                onClick={() => {
                  const el = previewVideoRef.current;
                  const muteOn = soundMode === 'mute' || soundMode === 'file';
                  if (muteOn) {
                    stopMusicPreview();
                    setCustomMusic(null);
                    setMusicOffsetSec(0);
                    setSoundMode('keep');
                    if (el) el.muted = false;
                  } else {
                    setSoundMode('mute');
                    if (el) {
                      el.muted = true;
                      if (el.paused) {
                        void el
                          .play()
                          .then(() => setPreviewPlaying(true))
                          .catch(() => undefined);
                      }
                    }
                  }
                }}
              >
                <span className="sound-mute-btn-label">{t('edit.mute')}</span>
                <span className="sound-mute-btn-state">
                  {soundMode === 'mute' || soundMode === 'file' ? t('edit.on') : t('edit.off')}
                </span>
              </button>
              <p className="crop-trim-meta">
                {soundMode === 'file'
                  ? t('edit.muteFile')
                  : soundMode === 'mute'
                    ? t('edit.muteOn')
                    : t('edit.muteOff')}
              </p>

              <p className="sound-music-heading">{t('edit.fromFiles')}</p>
              <button
                type="button"
                className={`sound-file-btn${
                  soundMode === 'file' ? ' sound-file-btn--active' : ''
                }`}
                disabled={disabled}
                onClick={() => void onPickMusicFile()}
              >
                {customMusic?.name
                  ? t('edit.changeMusic', { name: customMusic.name })
                  : t('edit.selectMusic')}
              </button>
              {soundMode === 'file' && customMusic ? (
                <div className="sound-file-seek">
                  <div className="crop-edge-label crop-trim-label">
                    <span>
                      {t('edit.audioStart')}{' '}
                      <strong>{formatTrimTime(musicOffsetSec)}</strong>
                    </span>
                    <span>
                      {t('edit.use')} <strong>{formatTrimTime(trimDurationSec)}</strong>
                    </span>
                  </div>
                  <p className="crop-trim-meta">
                    {t('edit.matchesTrim', {
                      track:
                        customMusic.durationSec > 0
                          ? t('edit.track', { time: formatTrimTime(customMusic.durationSec) })
                          : '',
                    })}
                  </p>
                  <IonRange
                    min={0}
                    max={Math.max(0.1, maxMusicOffset)}
                    step={0.1}
                    value={musicOffsetSec}
                    disabled={disabled || maxMusicOffset <= 0}
                    onIonInput={(e) => {
                      const v = Number(e.detail.value);
                      if (Number.isNaN(v)) return;
                      setMusicOffsetSec(
                        Math.min(Math.max(0, v), maxMusicOffset)
                      );
                    }}
                    className="crop-range"
                  />
                  <button
                    type="button"
                    className="sound-preview-audio"
                    disabled={disabled}
                    onClick={() =>
                      playFileMusicPreview(customMusic.uri, musicOffsetSec)
                    }
                  >
                    {t('edit.previewAudio')}
                  </button>
                </div>
              ) : null}
            </div>
          </IonAccordion>
        </IonAccordionGroup>
      </div>
    );
  }
);
