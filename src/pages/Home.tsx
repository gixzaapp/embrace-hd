import { useEffect, useRef, useState } from 'react';
import {
  IonContent,
  IonPage,
  IonToast,
  useIonViewWillEnter,
} from '@ionic/react';
import { type MediaSource, type StatusLengthSec } from '../core';
import {
  adsManager,
  clearEmbraceHdMediaCache,
  clearGalleryLibrary,
  getSessionEditRecipe,
  getWorkingMedia,
  hasMeaningfulEditRecipe,
  isBackendEnabled,
  pickStatusMedia,
  shareMedia,
  videoGeneratorService,
  type ConvertPhase,
  type EncodeQualityChoice,
  DEFAULT_ENCODE_QUALITY,
} from '../services';
import { getPreferredStatusLength, setPreferredStatusLength } from '../services/statusLengthPreference';
import { saveVideoToDevice } from '../services/saveVideoToDevice';
import { probeVideoDurationSec } from '../services/videoDuration';
import {
  AppHeader,
  ConvertButton,
  ConvertProgressModal,
  QualityDecisionModal,
  StatusLengthPicker,
  UploadDropZone,
  useAuth,
  useMediaSession,
  useTrial,
  VideoTimelineThumbnails,
  WhatsAppDeliveredModal,
  type ConvertPhaseProgress,
} from '../ui';
import './Home.css';

function isAbortError(err: unknown): boolean {
  return (
    (err instanceof DOMException && err.name === 'AbortError') ||
    (err instanceof Error && /abort|cancel/i.test(err.message))
  );
}

const Home: React.FC = () => {
  const {
    canExportHd,
    canUse60sStatus,
    shouldShowAds,
    isTrialExpired,
    loading: trialLoading,
  } = useTrial();
  const { token, isAuthenticated } = useAuth();
  const {
    selectedMedia,
    videoDurationSec,
    setSelectedMedia,
    clearSelectedMedia,
  } = useMediaSession();

  const [statusLengthSec, setStatusLengthSec] = useState<StatusLengthSec>(
    getPreferredStatusLength
  );
  const [busy, setBusy] = useState(false);
  const [pickingMedia, setPickingMedia] = useState(false);
  const [qualityOpen, setQualityOpen] = useState(false);
  const [encodeQuality, setEncodeQuality] = useState<EncodeQualityChoice>(
    DEFAULT_ENCODE_QUALITY
  );
  const [convertOpen, setConvertOpen] = useState(false);
  const [convertPhases, setConvertPhases] = useState<ConvertPhaseProgress>({
    upload: 0,
    convert: 0,
    send: 0,
  });
  const [convertActivePhase, setConvertActivePhase] =
    useState<ConvertPhase>('upload');
  const abortRef = useRef<AbortController | null>(null);
  const contentRef = useRef<HTMLIonContentElement>(null);
  const convertAnchorRef = useRef<HTMLDivElement>(null);
  const [deliveredOpen, setDeliveredOpen] = useState(false);
  const [previewUris, setPreviewUris] = useState<string[]>([]);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    open: boolean;
    message: string;
    duration?: number;
  }>({
    open: false,
    message: '',
  });

  useEffect(() => {
    if (!shouldShowAds) return;
    void adsManager.prepareConvertInterstitial().catch(() => undefined);
  }, [shouldShowAds]);

  const scrollConvertIntoView = () => {
    window.setTimeout(() => {
      void (async () => {
        const content = contentRef.current;
        const anchor = convertAnchorRef.current;
        if (!content || !anchor) return;

        try {
          const scrollEl = await content.getScrollElement();
          const adFooter = document.getElementById('app-ad-footer');
          const tabBar = document.getElementById('app-tab-bar');

          let visibleBottom = window.innerHeight;
          if (adFooter) {
            const top = adFooter.getBoundingClientRect().top;
            if (top > 0) visibleBottom = Math.min(visibleBottom, top);
          } else if (tabBar) {
            const top = tabBar.getBoundingClientRect().top;
            if (top > 0) visibleBottom = Math.min(visibleBottom, top);
          }

          const overflow =
            anchor.getBoundingClientRect().bottom + 16 - visibleBottom;
          if (overflow <= 0) return;

          scrollEl.scrollBy({ top: overflow, behavior: 'smooth' });
        } catch {
          anchor.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      })();
    }, 220);
  };

  useEffect(() => {
    if (!selectedMedia?.uri) return;
    scrollConvertIntoView();
  }, [selectedMedia?.uri, videoDurationSec]);

  const applyMedia = (media: MediaSource, toastMessage?: string) => {
    void (async () => {
      let durationSec = 0;
      if (media.kind !== 'image' && media.uri) {
        try {
          durationSec = await probeVideoDurationSec(media.uri);
        } catch {
          // ignore probe failures
        }
      }
      setSelectedMedia(media, durationSec);
      if (toastMessage) {
        setToast({ open: true, message: toastMessage });
      } else {
        setToast({
          open: true,
          message: durationSec
            ? `Selected · ${Math.round(durationSec)}s · open Edit to crop, trim, or sound`
            : `Selected: ${media.name ?? media.kind ?? 'media'}`,
        });
      }
    })();
  };

  const selectedUriRef = useRef<string | null>(null);
  selectedUriRef.current = selectedMedia?.uri ?? null;

  // Library → Home handoff within the same app session
  useIonViewWillEnter(() => {
    const working = getWorkingMedia();
    if (working?.uri && working.kind !== 'image' && selectedUriRef.current !== working.uri) {
      applyMedia(
        working,
        `Ready · tap Convert${working.name ? ` · ${working.name}` : ''}`
      );
      return;
    }
    // Returning from Edit (or re-entering) with a video — reveal Convert above ads.
    if (selectedUriRef.current) {
      scrollConvertIntoView();
    }
  });

  useEffect(() => {
    if (canUse60sStatus) return;
    if (statusLengthSec === 30) return;
    setStatusLengthSec(30);
    setPreferredStatusLength(30);
  }, [canUse60sStatus, statusLengthSec]);

  const controlsDisabled = busy || pickingMedia || trialLoading;

  const onPickMedia = async () => {
    setPickingMedia(true);
    try {
      const media = await pickStatusMedia();
      applyMedia(media);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not pick media';
      if (!/cancel|dismiss|No media selected/i.test(message)) {
        setToast({ open: true, message });
      }
    } finally {
      setPickingMedia(false);
    }
  };

  const onCancelConvert = () => {
    abortRef.current?.abort();
  };

  const onDismissConvertError = () => {
    setConvertError(null);
    setConvertOpen(false);
    setBusy(false);
  };

  const onCancelQuality = () => {
    setQualityOpen(false);
  };

  const resetConvertPhases = () => {
    setConvertPhases({ upload: 0, convert: 0, send: 0 });
    setConvertActivePhase('upload');
  };

  const resetHomeWorkspace = () => {
    clearSelectedMedia();
    void clearEmbraceHdMediaCache();
  };

  const onCreateStatus = async () => {
    if (!selectedMedia?.uri) {
      setToast({
        open: true,
        message: 'Select a video first, then tap Convert to HD',
      });
      return;
    }

    if (isBackendEnabled() && (!isAuthenticated || !token)) {
      setToast({
        open: true,
        message: 'Could not start a session — check your connection and try again.',
      });
      return;
    }

    const recipePreview =
      selectedMedia.kind !== 'image' ? getSessionEditRecipe() : undefined;
    if (selectedMedia.kind !== 'image' && recipePreview === null) {
      setToast({
        open: true,
        message: 'Pick a music file in Sound on the Edit tab, or turn Mute off',
      });
      return;
    }

    setEncodeQuality(DEFAULT_ENCODE_QUALITY);
    setQualityOpen(true);
  };

  const onProceedConvert = async (quality: EncodeQualityChoice) => {
    if (!selectedMedia?.uri) {
      setQualityOpen(false);
      return;
    }

    const exportLengthSec: StatusLengthSec = canUse60sStatus
      ? statusLengthSec
      : 30;

    setEncodeQuality(quality);
    setQualityOpen(false);

    const recipeRaw =
      selectedMedia.kind !== 'image' ? getSessionEditRecipe() : undefined;
    if (selectedMedia.kind !== 'image' && recipeRaw === null) {
      setToast({
        open: true,
        message: 'Pick a music file in Sound on the Edit tab, or turn Mute off',
      });
      return;
    }
    const editRecipe = recipeRaw ?? undefined;

    if (hasMeaningfulEditRecipe(editRecipe) && !isBackendEnabled()) {
      setToast({
        open: true,
        message:
          'Edit settings need online Convert — connect the API or remove edits',
      });
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setConvertError(null);
    resetConvertPhases();
    setConvertOpen(true);

    // Warm interstitial during upload; show once when "Converting to HD" starts.
    let convertInterstitialShown = false;
    if (shouldShowAds) {
      void adsManager.prepareConvertInterstitial().catch(() => undefined);
    }

    try {
      const exported = await videoGeneratorService.generate({
        source: selectedMedia,
        statusLengthSec: exportLengthSec,
        canExportHd,
        authToken: token ?? undefined,
        x264Preset: quality,
        editRecipe,
        signal: controller.signal,
        onProgress: (update) => {
          setConvertActivePhase(update.phase);
          setConvertPhases((prev) => {
            const next = { ...prev };
            if (update.phase === 'convert' || update.phase === 'send') {
              next.upload = 1;
            }
            if (update.phase === 'send') {
              next.convert = 1;
            }
            next[update.phase] = update.progress;
            return next;
          });

          if (
            shouldShowAds &&
            !convertInterstitialShown &&
            update.phase === 'convert'
          ) {
            convertInterstitialShown = true;
            void adsManager.showConvertInterstitial().catch((err) => {
              console.warn('[Ads] convert-phase interstitial failed', err);
            });
          }
        },
      });

      if (!exported.previewUris?.length) {
        throw new Error(
          'Convert finished but the HD file was not returned to the app. Deploy the API update (WhatsApp delivery off + preview), then try again.'
        );
      }

      setConvertPhases({ upload: 1, convert: 1, send: 1 });
      setConvertActivePhase('send');

      const keepIds = exported.previewIds?.length
        ? exported.previewIds
        : exported.galleryItem?.id;
      void clearGalleryLibrary(keepIds).catch((err) => {
        console.warn('[Home] clear Library gallery failed', err);
      });

      // Close status modal only after the file is saved locally, then show result.
      setConvertOpen(false);
      setBusy(false);

      setPreviewUris(exported.previewUris);
      setDeliveredOpen(true);
      setToast({
        open: true,
        message: 'HD ready — play or save in the app',
      });
      resetHomeWorkspace();
    } catch (err) {
      if (isAbortError(err)) {
        setConvertOpen(false);
        setBusy(false);
        setToast({ open: true, message: 'Convert cancelled' });
      } else {
        const message =
          err instanceof Error ? err.message : 'Could not prepare video';
        // Keep modal + long toast so a late ad dismiss cannot hide the failure.
        setConvertError(message);
        setBusy(false);
        setToast({ open: true, message, duration: 12000 });
      }
    } finally {
      abortRef.current = null;
    }
  };

  const convertLabel = `Convert to HD · ${statusLengthSec}s`;

  return (
    <IonPage>
      <IonContent
        ref={contentRef}
        fullscreen
        className={`home-content${shouldShowAds ? ' home-content--with-ads' : ''}`}
      >
        <AppHeader />

        <div className="home-body">
          {isTrialExpired && !canUse60sStatus ? (
            <p className="home-lock-note" role="status">
              Free with ads — longer videos split into 30-second Status parts (e.g. 60s → 2 parts).
            </p>
          ) : null}

          <UploadDropZone
            selectedName={selectedMedia?.name ?? null}
            disabled={controlsDisabled}
            onClick={onPickMedia}
          />

          <StatusLengthPicker
            value={statusLengthSec}
            onChange={(next) => {
              setStatusLengthSec(next);
              setPreferredStatusLength(next);
            }}
            restrictedLengths={canUse60sStatus ? [] : [60]}
            onRestrictedSelect={() => {
              setToast({
                open: true,
                message:
                  '60-second Status is not available on the free plan. Longer videos are split into 30-second parts.',
              });
            }}
            disabled={controlsDisabled}
          />

          {selectedMedia?.uri && selectedMedia.kind !== 'image' ? (
            <VideoTimelineThumbnails
              uri={selectedMedia.uri}
              durationSec={videoDurationSec}
              chunkSec={statusLengthSec}
            />
          ) : null}

          <div ref={convertAnchorRef} className="home-convert-anchor">
            <ConvertButton
              label={convertLabel}
              busy={busy}
              disabled={controlsDisabled || !selectedMedia}
              onClick={onCreateStatus}
            />
          </div>
        </div>

        <QualityDecisionModal
          open={qualityOpen}
          videoDurationSec={videoDurationSec}
          statusLengthSec={statusLengthSec}
          value={encodeQuality}
          onChange={setEncodeQuality}
          onProceed={onProceedConvert}
          onCancel={onCancelQuality}
        />

        <ConvertProgressModal
          open={convertOpen}
          phases={convertPhases}
          activePhase={convertActivePhase}
          onCancel={onCancelConvert}
          errorMessage={convertError}
          onDismissError={onDismissConvertError}
        />

        <WhatsAppDeliveredModal
          open={deliveredOpen}
          previewUris={previewUris}
          onShare={async (uri) => {
            try {
              await shareMedia({
                title: 'HD Status',
                files: [uri],
                dialogTitle: 'Share video',
              });
            } catch (err) {
              console.warn('[Home] share preview failed', err);
              setToast({ open: true, message: 'Could not open Share' });
            }
          }}
          onSave={async (uri) => {
            try {
              await saveVideoToDevice(uri);
              setToast({
                open: true,
                message: 'Saved to Gallery (Embrace HD)',
              });
            } catch (err) {
              console.warn('[Home] save to device failed', err);
              setToast({
                open: true,
                message:
                  err instanceof Error ? err.message : 'Could not save video',
              });
              return;
            }
            // Close result + convert job modal (stuck under result previously).
            setDeliveredOpen(false);
            setPreviewUris([]);
            setConvertOpen(false);
            setConvertError(null);
            setBusy(false);
          }}
          onDismiss={() => {
            setDeliveredOpen(false);
            setPreviewUris([]);
            setConvertOpen(false);
            setConvertError(null);
            setBusy(false);
          }}
        />

        <IonToast
          className="eh-toast"
          isOpen={toast.open}
          message={toast.message}
          duration={toast.duration ?? 3600}
          position="bottom"
          positionAnchor={shouldShowAds ? 'app-ad-footer' : 'app-tab-bar'}
          onDidDismiss={() => setToast((t) => ({ ...t, open: false }))}
        />
      </IonContent>
    </IonPage>
  );
};

export default Home;
