import { useEffect, useRef, useState } from 'react';
import { useHistory } from 'react-router-dom';
import {
  IonContent,
  IonPage,
  IonToast,
  useIonViewWillEnter,
} from '@ionic/react';
import { OUTPUT_REQUIREMENTS, type MediaSource } from '../core';
import {
  adsManager,
  clearEmbraceHdMediaCache,
  clearGalleryLibrary,
  getSessionEditRecipe,
  getWorkingMedia,
  hasMeaningfulEditRecipe,
  isBackendEnabled,
  openBusinessWhatsAppChat,
  pickStatusMedia,
  shareMedia,
  videoGeneratorService,
  type ConvertPhase,
  type EncodeQualityChoice,
  DEFAULT_ENCODE_QUALITY,
} from '../services';
import { saveVideoToDevice } from '../services/saveVideoToDevice';
import { probeVideoDurationSec } from '../services/videoDuration';
import { fetchDeliveryStatus } from '../services/whatsappDelivery';
import {
  AppHeader,
  ConvertButton,
  ConvertProgressModal,
  QualityDecisionModal,
  UploadDropZone,
  useAuth,
  useMediaSession,
  useLanguage,
  useTrial,
  VideoTimelineThumbnails,
  WhatsAppActivateModal,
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

const STATUS_MAX_SEC = OUTPUT_REQUIREMENTS.maxDurationSec;
const STATUS_PART_SEC = OUTPUT_REQUIREMENTS.defaultStatusLengthSec;
function trimmedDurationSec(
  sourceDurationSec: number,
  trim?: { startSec: number; endSec: number }
): number {
  if (!trim) return sourceDurationSec;
  return Math.max(0, trim.endSec - trim.startSec);
}

const Home: React.FC = () => {
  const history = useHistory();
  const {
    canExportHd,
    shouldShowAds,
    loading: trialLoading,
    refreshConvertsRemaining,
  } = useTrial();
  const { token, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const {
    selectedMedia,
    videoDurationSec,
    setSelectedMedia,
    clearSelectedMedia,
  } = useMediaSession();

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
  const savedUrisRef = useRef(new Set<string>());
  // Premium: the message to send before converting, when WhatsApp isn't ready.
  const [waLink, setWaLink] = useState<{ phone: string; message: string } | null>(
    null
  );
  const [checkingDelivery, setCheckingDelivery] = useState(false);
  const expectWhatsAppRef = useRef(false);
  // The Edit tab changes the trim outside React state; bump to re-read it.
  const [, setRecipeRevision] = useState(0);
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
      if (durationSec > STATUS_MAX_SEC + 0.05) {
        setToast({ open: true, message: t('home.trimToast'), duration: 6000 });
      } else if (toastMessage) {
        setToast({ open: true, message: toastMessage });
      } else {
        setToast({
          open: true,
          message: durationSec
            ? t('home.selectedDuration', { sec: Math.round(durationSec) })
            : t('home.selectedName', { name: media.name ?? media.kind ?? 'media' }),
        });
      }
    })();
  };

  const selectedUriRef = useRef<string | null>(null);
  selectedUriRef.current = selectedMedia?.uri ?? null;

  // Library → Home handoff within the same app session
  useIonViewWillEnter(() => {
    setRecipeRevision((n) => n + 1);
    void refreshConvertsRemaining();
    const working = getWorkingMedia();
    if (working?.uri && working.kind !== 'image' && selectedUriRef.current !== working.uri) {
      applyMedia(
        working,
        t('home.readyConvert', {
          name: working.name ? ` · ${working.name}` : '',
        })
      );
      return;
    }
    // Returning from Edit (or re-entering) with a video — reveal Convert above ads.
    if (selectedUriRef.current) {
      scrollConvertIntoView();
    }
  });

  const controlsDisabled = busy || pickingMedia || trialLoading;

  const clipNeedsTrim = (): boolean => {
    if (!selectedMedia || selectedMedia.kind === 'image') return false;
    const recipe = getSessionEditRecipe();
    const lengthSec = trimmedDurationSec(videoDurationSec, recipe?.trim);
    return lengthSec > STATUS_MAX_SEC + 0.05;
  };

  const askToTrim = () => {
    setToast({ open: true, message: t('home.trimToast'), duration: 6000 });
    history.push('/edit');
  };

  const needsTrim = clipNeedsTrim();
  const sessionTrim =
    selectedMedia && selectedMedia.kind !== 'image'
      ? getSessionEditRecipe()?.trim
      : undefined;
  const outputDurationSec = trimmedDurationSec(videoDurationSec, sessionTrim);

  const onPickMedia = async () => {
    setPickingMedia(true);
    try {
      const media = await pickStatusMedia();
      applyMedia(media);
    } catch (err) {
      const message = err instanceof Error ? err.message : t('home.pickFailed');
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
        message: t('home.selectFirst'),
      });
      return;
    }

    if (isBackendEnabled() && (!isAuthenticated || !token)) {
      setToast({
        open: true,
        message: t('home.sessionFailed'),
      });
      return;
    }

    const recipePreview =
      selectedMedia.kind !== 'image' ? getSessionEditRecipe() : undefined;
    if (selectedMedia.kind !== 'image' && recipePreview === null) {
      setToast({
        open: true,
        message: t('home.needMusic'),
      });
      return;
    }

    if (clipNeedsTrim()) {
      askToTrim();
      return;
    }

    expectWhatsAppRef.current = false;
    if (isBackendEnabled() && token) {
      setCheckingDelivery(true);
      const status = await fetchDeliveryStatus(token);
      setCheckingDelivery(false);
      if (status?.remaining === 0) {
        setToast({
          open: true,
          message: t('wa.limit', { limit: status.limit ?? 0 }),
          duration: 8000,
        });
        return;
      }
      const wa = status?.whatsapp;
      expectWhatsAppRef.current = Boolean(wa?.required);
      if (wa?.required && !wa.ready && wa.businessPhoneE164 && wa.message) {
        setWaLink({ phone: wa.businessPhoneE164, message: wa.message });
        return;
      }
    }

    setEncodeQuality(DEFAULT_ENCODE_QUALITY);
    setQualityOpen(true);
  };

  // While the link screen is up, wait for the server to see the user's message.
  useEffect(() => {
    if (!waLink || !token) return;
    let cancelled = false;
    const timer = window.setInterval(() => {
      void fetchDeliveryStatus(token).then((status) => {
        if (cancelled || !status?.whatsapp.ready) return;
        cancelled = true;
        setWaLink(null);
        setEncodeQuality(DEFAULT_ENCODE_QUALITY);
        setQualityOpen(true);
      });
    }, 3000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [waLink, token]);

  const onProceedConvert = async (quality: EncodeQualityChoice) => {
    if (!selectedMedia?.uri) {
      setQualityOpen(false);
      return;
    }

    if (clipNeedsTrim()) {
      setQualityOpen(false);
      askToTrim();
      return;
    }

    setEncodeQuality(quality);
    setQualityOpen(false);

    const recipeRaw =
      selectedMedia.kind !== 'image' ? getSessionEditRecipe() : undefined;
    if (selectedMedia.kind !== 'image' && recipeRaw === null) {
      setToast({
        open: true,
        message: t('home.needMusic'),
      });
      return;
    }
    const editRecipe = recipeRaw ?? undefined;

    if (hasMeaningfulEditRecipe(editRecipe) && !isBackendEnabled()) {
      setToast({
        open: true,
        message: t('home.needOnline'),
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
        statusLengthSec: STATUS_PART_SEC,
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

      const sentToWhatsApp = exported.deliveredVia === 'whatsapp';
      const resultUris = exported.previewUris ?? [];
      if (!resultUris.length && !sentToWhatsApp) {
        throw new Error(
          t('home.previewMissing')
        );
      }

      setConvertPhases({ upload: 1, convert: 1, send: 1 });
      setConvertActivePhase('send');

      if (resultUris.length) {
        const keepIds = exported.previewIds?.length
          ? exported.previewIds
          : exported.galleryItem?.id;
        void clearGalleryLibrary(keepIds).catch((err) => {
          console.warn('[Home] clear Library gallery failed', err);
        });
      }

      // Close status modal only after the file is saved locally, then show result.
      setConvertOpen(false);
      setBusy(false);

      if (resultUris.length) {
        savedUrisRef.current = new Set();
        setPreviewUris(resultUris);
        setDeliveredOpen(true);
      }
      const whatsAppFailed = expectWhatsAppRef.current && !sentToWhatsApp;
      setToast({
        open: true,
        message: sentToWhatsApp
          ? t('wa.sent')
          : whatsAppFailed
            ? t('wa.failed')
            : t('home.readyToast'),
        duration: whatsAppFailed ? 12000 : undefined,
      });
      resetHomeWorkspace();
      void refreshConvertsRemaining();
    } catch (err) {
      void refreshConvertsRemaining();
      if (isAbortError(err)) {
        setConvertOpen(false);
        setBusy(false);
        setToast({ open: true, message: t('home.cancelled') });
      } else {
        const message =
          err instanceof Error ? err.message : t('home.prepareFailed');
        // Keep modal + long toast so a late ad dismiss cannot hide the failure.
        setConvertError(message);
        setBusy(false);
        setToast({ open: true, message, duration: 12000 });
      }
    } finally {
      abortRef.current = null;
    }
  };

  const convertLabel = t('home.convert');

  return (
    <IonPage>
      <IonContent
        ref={contentRef}
        fullscreen
        className={`home-content${shouldShowAds ? ' home-content--with-ads' : ''}`}
      >
        <AppHeader />

        <div className="home-body">
          <UploadDropZone
            selectedName={selectedMedia?.name ?? null}
            disabled={controlsDisabled}
            onClick={onPickMedia}
          />

          {needsTrim ? (
            <p className="home-lock-note" role="status">
              {t('home.trimNeeded')}
            </p>
          ) : null}

          {selectedMedia?.uri && selectedMedia.kind !== 'image' && !needsTrim ? (
            <VideoTimelineThumbnails
              uri={selectedMedia.uri}
              durationSec={outputDurationSec}
              chunkSec={STATUS_PART_SEC}
              startOffsetSec={sessionTrim?.startSec ?? 0}
            />
          ) : null}

          <div ref={convertAnchorRef} className="home-convert-anchor">
            <ConvertButton
              label={convertLabel}
              busy={busy}
              disabled={
                controlsDisabled || checkingDelivery || !selectedMedia || needsTrim
              }
              onClick={onCreateStatus}
            />
          </div>
        </div>

        <QualityDecisionModal
          open={qualityOpen}
          videoDurationSec={outputDurationSec}
          statusLengthSec={STATUS_PART_SEC}
          value={encodeQuality}
          onChange={setEncodeQuality}
          onProceed={onProceedConvert}
          onCancel={onCancelQuality}
        />

        <WhatsAppActivateModal
          open={Boolean(waLink)}
          onActivate={() => {
            if (!waLink) return;
            void openBusinessWhatsAppChat({
              businessPhoneE164: waLink.phone,
              text: waLink.message,
            }).catch((err) => console.warn('[Home] open WhatsApp failed', err));
          }}
          onDismiss={() => setWaLink(null)}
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
                dialogTitle: t('home.shareTitle'),
              });
            } catch (err) {
              console.warn('[Home] share preview failed', err);
              setToast({ open: true, message: t('home.shareFailed') });
            }
          }}
          onSave={async (uri) => {
            try {
              await saveVideoToDevice(uri);
              setToast({
                open: true,
                message: t('home.saved'),
              });
            } catch (err) {
              console.warn('[Home] save to device failed', err);
              setToast({
                open: true,
                message:
                  err instanceof Error ? err.message : t('home.saveFailed'),
              });
              return;
            }
            // With two parts, stay open until both are saved.
            savedUrisRef.current.add(uri);
            if (previewUris.some((u) => !savedUrisRef.current.has(u))) return;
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
