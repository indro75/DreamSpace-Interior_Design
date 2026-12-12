import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import Modal from '../components/ui/Modal';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import SkeletonImage from '../components/ui/SkeletonImage';
import {
  BUDGET_RANGES_BDT,
  COLOR_PALETTES,
  DECOR_PREFERENCES,
  FLOOR_PREFERENCES,
  FURNITURE_PREFERENCES,
  INITIAL_SAMPLE_PROJECTS,
  INTERIOR_STYLES,
  LIGHTING_ATMOSPHERES,
  ROOM_TYPES,
  SAMPLE_ROOMS,
  WALL_FINISHES,
} from '../data/dreamspaceData';
import {
  buildEnhancedPrompt,
  deleteRoomImage,
  enhanceDesignPrompt,
  requestDesignGeneration,
  uploadRoomImage,
} from '../services/api';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 10 * 1024 * 1024; // 10 MB

const INSTRUCTION_CHIPS = [
  'Add warm layered lighting and sheer linen curtains',
  'Keep existing bed frame position and maximize natural light',
  'Use budget-friendly teak and cotton accents under ৳1,50,000',
];

export default function StudioPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();
  const {
    isAuthenticated,
    studio,
    updateStudio,
    setActiveResultId,
    upsertGeneratedProject,
  } = useApp();

  const fileInputRef = useRef(null);
  const uploadSectionRef = useRef(null);

  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);
  const [generationStage, setGenerationStage] = useState('');
  const [providerModalOpen, setProviderModalOpen] = useState(false);
  const [providerErrorInfo, setProviderErrorInfo] = useState(null);

  // Sync URL query param ?style=... when entering from Landing or Dashboard
  useEffect(() => {
    const requestedStyle = searchParams.get('style');
    if (requestedStyle) {
      const matched = INTERIOR_STYLES.find(
        (s) => s.name.toLowerCase() === requestedStyle.toLowerCase()
      );
      if (matched && matched.name !== studio.selectedStyle) {
        updateStudio({ selectedStyle: matched.name });
      }
    }
  }, [searchParams, studio.selectedStyle, updateStudio]);

  const compiledPrompt = useMemo(() => buildEnhancedPrompt(studio), [studio]);

  const validateAndLoadFile = async (file) => {
    setUploadError('');
    if (!file) return;

    if (!ACCEPTED_TYPES.includes(file.type)) {
      const msg = 'Unsupported format. Please upload a JPG, PNG, or WEBP room image.';
      setUploadError(msg);
      showToast(msg, 'error');
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      const msg = 'Image exceeds the 10 MB limit. Please choose a smaller photograph.';
      setUploadError(msg);
      showToast(msg, 'error');
      return;
    }

    const previousPublicId = studio.imagePublicId;
    const previousProvider = studio.imageStorageProvider;

    setIsUploading(true);
    setUploadProgress(10);

    if (isAuthenticated) {
      try {
        const uploaded = await uploadRoomImage(file, (pct) => setUploadProgress(pct));
        const kb = Math.round(uploaded.bytes / 1024);
        const sizeText = kb >= 1024 ? `${(kb / 1024).toFixed(2)} MB` : `${kb} KB`;
        const providerLabel =
          uploaded.storage_provider === 'cloudinary' ? 'Cloudinary CDN' : 'Local Backend Storage';

        updateStudio({
          imageUrl: uploaded.image_url,
          imageName: uploaded.original_filename || file.name,
          imageSizeLabel: `${providerLabel} · ${uploaded.width}×${uploaded.height}px · ${sizeText}`,
          imagePublicId: uploaded.public_id,
          imageStorageProvider: uploaded.storage_provider,
          isUploadedFile: true,
        });

        if (previousPublicId) {
          deleteRoomImage({
            publicId: previousPublicId,
            storageProvider: previousProvider,
          }).catch(() => {});
        }

        showToast(`Uploaded & optimized "${file.name}" (${providerLabel}).`, 'success');
      } catch (err) {
        const msg = err.message || 'Image upload failed.';
        setUploadError(msg);
        showToast(msg, 'error');
      } finally {
        setIsUploading(false);
        setUploadProgress(0);
      }
      return;
    }

    const reader = new FileReader();
    reader.onprogress = (ev) => {
      if (ev.lengthComputable) {
        const pct = Math.min(90, Math.round((ev.loaded / ev.total) * 90));
        setUploadProgress(pct);
      }
    };
    reader.onload = () => {
      setUploadProgress(100);
      setTimeout(() => {
        const mb = (file.size / (1024 * 1024)).toFixed(2);
        updateStudio({
          imageUrl: String(reader.result),
          imageName: file.name,
          imageSizeLabel: `Browser Preview Only · ${mb} MB`,
          imagePublicId: '',
          imageStorageProvider: 'browser_preview',
          isUploadedFile: true,
        });
        setIsUploading(false);
        setUploadProgress(0);
        showToast(`Loaded local preview for "${file.name}". Sign in to upload to storage.`, 'info');
      }, 220);
    };
    reader.onerror = () => {
      setIsUploading(false);
      setUploadProgress(0);
      setUploadError('Could not read the selected image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndLoadFile(file);
  };

  const handleSelectSampleRoom = (sample) => {
    setUploadError('');
    updateStudio({
      imageUrl: sample.url,
      imageName: sample.label,
      imageSizeLabel: `Sample Room · ${sample.dimensions}`,
      imagePublicId: '',
      imageStorageProvider: 'sample',
      isUploadedFile: false,
      roomType: sample.roomType,
    });
    showToast(`Selected sample room: ${sample.label}`, 'info');
  };

  const handleRemoveImage = () => {
    if (studio.imagePublicId) {
      deleteRoomImage({
        publicId: studio.imagePublicId,
        storageProvider: studio.imageStorageProvider,
      }).catch(() => {});
    }
    updateStudio({
      imageUrl: '',
      imageName: '',
      imageSizeLabel: '',
      imagePublicId: '',
      imageStorageProvider: '',
      isUploadedFile: false,
    });
    if (fileInputRef.current) fileInputRef.current.value = '';
    showToast('Room image removed.', 'info');
  };

  const handleEnhancePromptWithGemini = async () => {
    if (!isAuthenticated) {
      showToast('Sign in to enhance prompts with Gemini Vision.', 'info');
      return;
    }
    setIsEnhancing(true);
    try {
      const res = await enhanceDesignPrompt({
        ...studio,
        budget: studio.customBudgetBdt ? `৳${studio.customBudgetBdt}` : studio.budget,
      });
      updateStudio({ additionalInstructions: res.prompt });
      showToast(
        res.used_gemini
          ? `Enhanced prompt using ${res.model}.`
          : res.note || 'Compiled structured architectural prompt.',
        res.used_gemini ? 'success' : 'info'
      );
    } catch (err) {
      showToast(err.message || 'Could not enhance prompt.', 'error');
    } finally {
      setIsEnhancing(false);
    }
  };

  const handleGenerateDesign = async () => {
    if (!studio.imageUrl) {
      const msg = 'Please upload a room photograph or select a sample room first.';
      setUploadError(msg);
      showToast(msg, 'error');
      uploadSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (studio.imageStorageProvider === 'browser_preview') {
      const msg = 'Sign in and re-upload your photo so the backend can process it securely.';
      showToast(msg, 'info');
      return;
    }

    setIsSubmitting(true);
    setGenerationStage('Validating room & checking AI provider...');

    try {
      const completed = await requestDesignGeneration(
        {
          ...studio,
          budget: studio.customBudgetBdt ? `৳${studio.customBudgetBdt}` : studio.budget,
        },
        (statusLabel) => {
          if (statusLabel === 'pending') {
            setGenerationStage('Queued AI generation job...');
          } else if (statusLabel === 'processing') {
            setGenerationStage('Enhancing prompt & redesigning room...');
          } else if (statusLabel === 'completed') {
            setGenerationStage('Finalizing high-resolution result...');
          }
        }
      );

      const saved = upsertGeneratedProject(completed, studio);
      showToast('AI room transformation complete!', 'success');
      navigate(`/results/${saved.id}`);
    } catch (err) {
      if (err.code === 'AI_PROVIDER_NOT_CONNECTED' || err.status === 503) {
        setProviderErrorInfo({
          message: err.message,
          details: err.details,
          compiledPrompt: err.compiledPrompt || compiledPrompt,
        });
        setProviderModalOpen(true);
      } else if (err.status === 401) {
        showToast('Please sign in to run AI room generation.', 'info');
        navigate('/login');
      } else {
        showToast(err.message || 'AI generation failed.', 'error');
      }
    } finally {
      setIsSubmitting(false);
      setGenerationStage('');
    }
  };

  const handleOpenMatchingSampleResult = () => {
    const match =
      INITIAL_SAMPLE_PROJECTS.find(
        (p) => p.selectedStyle.toLowerCase() === studio.selectedStyle.toLowerCase()
      ) || INITIAL_SAMPLE_PROJECTS[0];

    setProviderModalOpen(false);
    setActiveResultId(match.id);
    showToast(`Opened "${match.title}" sample showcase result.`, 'info');
    navigate(`/results/${match.id}`);
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(providerErrorInfo?.compiledPrompt || compiledPrompt);
      showToast('Enhanced AI prompt copied to clipboard.', 'success');
    } catch {
      showToast('Unable to access clipboard automatically.', 'error');
    }
  };

  const activeBudgetDisplay = studio.noBudgetLimit
    ? 'Explore without a budget'
    : studio.customBudgetBdt
    ? `৳${Number(studio.customBudgetBdt).toLocaleString()} (Custom BDT)`
    : studio.budget;

  return (
    <AppShell
      subtitle="AI Design Studio"
      title="Reimagine Your Room"
      actions={<ProvenanceBadge variant="disconnected" label="AI Provider Pending (Phase 4)" />}
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN: 6-Step Studio Form (8 Cols) */}
        <div className="xl:col-span-8 min-w-0 space-y-6">
          {/* STEP 1: UPLOAD ROOM IMAGE */}
          <section
            ref={uploadSectionRef}
            className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#B78362]">
                  Step 01
                </span>
                <h2 className="font-heading text-lg font-bold text-[#30352F]">
                  Upload Room Image
                </h2>
              </div>
              <span className="text-xs text-[#5E6158]">JPG, PNG, WEBP · Max 10 MB</span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              className="hidden"
              onChange={(e) => validateAndLoadFile(e.target.files?.[0])}
            />

            {studio.imageUrl ? (
              <div className="space-y-3">
                <div className="relative rounded-xl overflow-hidden border border-[#E2DDD4] bg-[#EDEAE2]">
                  <SkeletonImage
                    src={studio.imageUrl}
                    alt={studio.imageName || 'Uploaded room preview'}
                    loading="eager"
                    wrapperClassName="w-full aspect-[16/10]"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute top-3 left-3">
                    <ProvenanceBadge
                      variant={studio.isUploadedFile ? 'verified' : 'sample'}
                      label={
                        studio.imageStorageProvider === 'cloudinary'
                          ? 'Stored in Cloudinary'
                          : studio.imageStorageProvider === 'local_storage'
                          ? 'Uploaded to Backend Storage'
                          : studio.isUploadedFile
                          ? 'Browser Preview Only'
                          : 'Sample Room Photo'
                      }
                    />
                  </div>
                </div>

                {!isAuthenticated && (
                  <div className="p-3 rounded-lg bg-[#EDEAE2] border border-[#E2DDD4] flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#30352F]">
                    <span>
                      Guest mode previews locally. Sign in to optimize and upload room photos to DreamSpace storage.
                    </span>
                    <Link
                      to="/login"
                      className="font-semibold text-[#B78362] hover:text-[#9E6D4E] shrink-0"
                    >
                      Sign In →
                    </Link>
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4]">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#30352F] truncate">
                      {studio.imageName}
                    </p>
                    <p className="text-[11px] text-[#5E6158]">{studio.imageSizeLabel}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs font-medium text-[#30352F] hover:bg-[#EDEAE2]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs font-medium text-[#B3503C] hover:bg-[#FBF3EE]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`rounded-xl border-2 border-dashed p-8 text-center transition-colors ${
                  dragActive
                    ? 'border-[#B78362] bg-[#FBF3EE]'
                    : 'border-[#E2DDD4] bg-[#F7F5F0]'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-[#EDEAE2] text-[#B78362] flex items-center justify-center mx-auto mb-3">
                  <ImagePlus className="w-5 h-5" />
                </div>
                <p className="font-heading text-sm font-bold text-[#30352F]">
                  Drag and drop your room photograph here
                </p>
                <p className="text-xs text-[#5E6158] mt-1">
                  Clear daylight photos taken from a corner work best for perspective preservation.
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#30352F] text-[#FCFBF8] text-xs font-semibold hover:bg-[#252924]"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Browse Files
                </button>
              </div>
            )}

            {isUploading && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-[11px] font-medium text-[#30352F]">
                  <span>Processing image...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#EDEAE2] overflow-hidden">
                  <div
                    className="h-full bg-[#9A6544] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <p className="text-xs text-[#B3503C] font-medium flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                {uploadError}
              </p>
            )}

            {/* Sample Room Quick Selector */}
            <div className="pt-3 border-t border-[#E2DDD4] space-y-2.5">
              <p className="text-xs font-semibold text-[#5E6158]">
                Or test with a sample room photograph:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SAMPLE_ROOMS.map((sample) => {
                  const selected = !studio.isUploadedFile && studio.imageUrl === sample.url;
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleSelectSampleRoom(sample)}
                      className={`rounded-lg overflow-hidden border text-left transition-all ${
                        selected
                          ? 'border-[#B78362] ring-1 ring-[#B78362]'
                          : 'border-[#E2DDD4] hover:border-[#B78362]/60'
                      }`}
                    >
                      <SkeletonImage
                        src={sample.url}
                        alt={sample.label}
                        wrapperClassName="w-full aspect-[16/10]"
                        className="w-full h-full object-cover"
                      />
                      <div className="p-2 bg-[#FCFBF8]">
                        <p className="text-[11px] font-semibold text-[#30352F] truncate">
                          {sample.label}
                        </p>
                        <p className="text-[10px] text-[#5E6158]">{sample.roomType}</p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* STEP 2: CHOOSE ROOM TYPE */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#B78362]">
                Step 02
              </span>
              <h2 className="font-heading text-lg font-bold text-[#30352F]">Choose Room Type</h2>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
              {ROOM_TYPES.map((rt) => {
                const active = studio.roomType === rt.label;
                return (
                  <button
                    key={rt.id}
                    type="button"
                    onClick={() => updateStudio({ roomType: rt.label })}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      active
                        ? 'bg-[#30352F] text-[#FCFBF8] border-[#30352F]'
                        : 'bg-[#F7F5F0] text-[#30352F] border-[#E2DDD4] hover:bg-[#EDEAE2]'
                    }`}
                  >
                    <p className="font-heading text-xs sm:text-sm font-semibold">{rt.label}</p>
                    <p
                      className={`text-[10px] mt-0.5 line-clamp-1 ${
                        active ? 'text-[#D0D2CB]' : 'text-[#5E6158]'
                      }`}
                    >
                      {rt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>

          {/* STEP 3: CHOOSE INTERIOR STYLE (8 IMAGE CARDS) */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#B78362]">
                Step 03
              </span>
              <h2 className="font-heading text-lg font-bold text-[#30352F]">
                Choose Interior Style
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3.5">
              {INTERIOR_STYLES.map((style) => {
                const active = studio.selectedStyle === style.name;
                return (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => updateStudio({ selectedStyle: style.name })}
                    className={`relative rounded-xl overflow-hidden border text-left transition-all flex flex-col ${
                      active
                        ? 'border-[#B78362] ring-2 ring-[#B78362]/40 bg-[#FCFBF8]'
                        : 'border-[#E2DDD4] bg-[#F7F5F0] hover:border-[#B78362]/60'
                    }`}
                  >
                    <div className="relative">
                      <SkeletonImage
                        src={style.image}
                        alt={style.name}
                        wrapperClassName="w-full aspect-[4/3]"
                        className="w-full h-full object-cover"
                      />
                      {active && (
                        <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#9A6544] text-[#FCFBF8] flex items-center justify-center shadow-sm">
                          <Check className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </div>
                    <div className="p-3 space-y-1 flex-1">
                      <p className="font-heading text-sm font-bold text-[#30352F]">{style.name}</p>
                      <p className="text-[11px] text-[#5E6158] leading-snug line-clamp-2">
                        {style.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* STEP 4: CUSTOMIZE THE DESIGN */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-[#B78362]">
                Step 04
              </span>
              <h2 className="font-heading text-lg font-bold text-[#30352F]">
                Customize Finishes, Lighting & Budget (BDT)
              </h2>
            </div>

            {/* Wall Colors */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-[#30352F]">
                Wall Colors & Surface Finish
              </label>
              <div className="grid grid-cols-1 min-[380px]:grid-cols-2 sm:grid-cols-3 gap-2.5">
                {WALL_FINISHES.map((wall) => {
                  const active = studio.wallFinish === wall.label;
                  return (
                    <button
                      key={wall.id}
                      type="button"
                      onClick={() => updateStudio({ wallFinish: wall.label })}
                      className={`p-2.5 rounded-lg border flex items-center gap-2.5 text-left transition-colors ${
                        active
                          ? 'border-[#B78362] bg-[#FBF3EE]/60'
                          : 'border-[#E2DDD4] bg-[#F7F5F0] hover:bg-[#EDEAE2]'
                      }`}
                    >
                      <span
                        className="w-6 h-6 rounded-md border border-[#E2DDD4] shrink-0"
                        style={{ backgroundColor: wall.hex }}
                      />
                      <span className="text-xs font-medium text-[#30352F] truncate">
                        {wall.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Palettes */}
            <div className="space-y-2.5">
              <label className="block text-xs font-semibold text-[#30352F]">Color Palette</label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {COLOR_PALETTES.map((pal) => {
                  const active = studio.colorPalette === pal.name;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      onClick={() => updateStudio({ colorPalette: pal.name })}
                      className={`p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                        active
                          ? 'border-[#B78362] bg-[#FBF3EE]/60'
                          : 'border-[#E2DDD4] bg-[#F7F5F0] hover:bg-[#EDEAE2]'
                      }`}
                    >
                      <span className="text-xs font-semibold text-[#30352F]">{pal.name}</span>
                      <div className="flex items-center gap-1">
                        {pal.swatches.map((hex) => (
                          <span
                            key={hex}
                            className="w-4 h-4 rounded-full border border-[#E2DDD4]"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Floor, Furniture, Lighting, Decor Selects */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="floor-pref" className="block text-xs font-semibold text-[#30352F]">
                  Floor Preference
                </label>
                <select
                  id="floor-pref"
                  value={studio.floorPreference}
                  onChange={(e) => updateStudio({ floorPreference: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
                >
                  {FLOOR_PREFERENCES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="furniture-pref"
                  className="block text-xs font-semibold text-[#30352F]"
                >
                  Furniture Preference
                </label>
                <select
                  id="furniture-pref"
                  value={studio.furniturePreference}
                  onChange={(e) => updateStudio({ furniturePreference: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
                >
                  {FURNITURE_PREFERENCES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="lighting-pref"
                  className="block text-xs font-semibold text-[#30352F]"
                >
                  Lighting Atmosphere
                </label>
                <select
                  id="lighting-pref"
                  value={studio.lightingAtmosphere}
                  onChange={(e) => updateStudio({ lightingAtmosphere: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
                >
                  {LIGHTING_ATMOSPHERES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="decor-pref" className="block text-xs font-semibold text-[#30352F]">
                  Decoration Preference
                </label>
                <select
                  id="decor-pref"
                  value={studio.decorationPreference}
                  onChange={(e) => updateStudio({ decorationPreference: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
                >
                  {DECOR_PREFERENCES.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Budget Range in BDT (৳) */}
            <div className="pt-3 border-t border-[#E2DDD4] space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="text-xs font-semibold text-[#30352F]">
                  Budget Range in BDT (৳)
                </label>
                <label className="inline-flex items-center gap-2 text-xs text-[#30352F] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={studio.noBudgetLimit}
                    onChange={(e) =>
                      updateStudio({
                        noBudgetLimit: e.target.checked,
                        customBudgetBdt: e.target.checked ? '' : studio.customBudgetBdt,
                      })
                    }
                    className="rounded border-[#E2DDD4] accent-[#B78362]"
                  />
                  Explore without a budget
                </label>
              </div>

              {!studio.noBudgetLimit && (
                <div className="space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {BUDGET_RANGES_BDT.map((tier) => {
                      const active = !studio.customBudgetBdt && studio.budget === tier.label;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() =>
                            updateStudio({ budget: tier.label, customBudgetBdt: '' })
                          }
                          className={`p-3 rounded-lg border text-left transition-colors ${
                            active
                              ? 'border-[#B78362] bg-[#FBF3EE]/60'
                              : 'border-[#E2DDD4] bg-[#F7F5F0] hover:bg-[#EDEAE2]'
                          }`}
                        >
                          <p className="font-heading text-xs font-bold text-[#30352F]">
                            {tier.label}
                          </p>
                          <p className="text-[11px] text-[#5E6158] mt-0.5">{tier.description}</p>
                        </button>
                      );
                    })}
                  </div>

                  <div>
                    <label
                      htmlFor="custom-bdt"
                      className="block text-[11px] font-medium text-[#5E6158] mb-1"
                    >
                      Or enter a custom target budget in BDT (৳)
                    </label>
                    <div className="relative max-w-xs">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#5E6158]">
                        ৳
                      </span>
                      <input
                        id="custom-bdt"
                        type="number"
                        min="5000"
                        step="5000"
                        value={studio.customBudgetBdt}
                        onChange={(e) => updateStudio({ customBudgetBdt: e.target.value })}
                        placeholder="e.g. 150000"
                        className="w-full pl-8 pr-3 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F]"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* STEP 5: ADDITIONAL INSTRUCTIONS */}
          <section className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#B78362]">
                  Step 05
                </span>
                <h2 className="font-heading text-lg font-bold text-[#30352F]">
                  Additional Instructions
                </h2>
              </div>

              <button
                type="button"
                disabled={isEnhancing}
                onClick={handleEnhancePromptWithGemini}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs font-semibold text-[#30352F] hover:bg-[#EDEAE2] disabled:opacity-60 self-start sm:self-auto"
              >
                {isEnhancing ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B78362]" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5 text-[#B78362]" />
                )}
                {isEnhancing ? 'Enhancing...' : 'Enhance Prompt with Gemini'}
              </button>
            </div>

            <textarea
              rows={4}
              value={studio.additionalInstructions}
              onChange={(e) => updateStudio({ additionalInstructions: e.target.value })}
              placeholder="Make this bedroom look modern and cozy. Add warm lighting, wooden furniture, neutral wall colors, and minimalist decoration."
              className="w-full px-3.5 py-3 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-sm text-[#30352F] leading-relaxed"
            />

            <div className="flex flex-wrap gap-2">
              {INSTRUCTION_CHIPS.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() =>
                    updateStudio({
                      additionalInstructions: studio.additionalInstructions
                        ? `${studio.additionalInstructions.trim()} ${chip}.`
                        : `${chip}.`,
                    })
                  }
                  className="px-2.5 py-1 rounded-md bg-[#EDEAE2] text-[11px] font-medium text-[#30352F] hover:bg-[#E2DDD4] transition-colors"
                >
                  + {chip}
                </button>
              ))}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: STEP 6 LIVE DESIGN BRIEF & GENERATE CTA (4 Cols) */}
        <aside className="xl:col-span-4 min-w-0 space-y-4 xl:sticky xl:top-6">
          <div className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-widest text-[#B78362]">
                  Step 06
                </span>
                <h2 className="font-heading text-lg font-bold text-[#30352F]">
                  Live Design Brief
                </h2>
              </div>
              <ProvenanceBadge variant="preview" label="Prompt Ready" />
            </div>

            {studio.imageUrl ? (
              <SkeletonImage
                src={studio.imageUrl}
                alt="Room brief thumbnail"
                wrapperClassName="w-full aspect-[16/10] rounded-lg border border-[#E2DDD4]"
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full aspect-[16/10] rounded-lg border border-dashed border-[#E2DDD4] bg-[#F7F5F0] flex items-center justify-center text-xs text-[#5E6158]">
                No room photograph selected
              </div>
            )}

            <dl className="space-y-2 text-xs border-y border-[#E2DDD4] py-3.5">
              <div className="flex justify-between gap-3">
                <dt className="text-[#5E6158]">Room Type</dt>
                <dd className="font-semibold text-[#30352F] text-right">{studio.roomType}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5E6158]">Style</dt>
                <dd className="font-semibold text-[#30352F] text-right">{studio.selectedStyle}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5E6158]">Wall Finish</dt>
                <dd className="font-semibold text-[#30352F] text-right">{studio.wallFinish}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5E6158]">Color Palette</dt>
                <dd className="font-semibold text-[#30352F] text-right">{studio.colorPalette}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-[#5E6158]">Budget (BDT)</dt>
                <dd className="font-semibold text-[#B78362] text-right">{activeBudgetDisplay}</dd>
              </div>
            </dl>

            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5E6158]">
                Compiled AI Prompt Preview
              </p>
              <p className="p-3 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] text-[11px] text-[#30352F] leading-relaxed max-h-36 overflow-y-auto">
                {compiledPrompt}
              </p>
            </div>

            {isSubmitting && (
              <div className="p-3 rounded-lg bg-[#EDEAE2] text-xs text-[#30352F] flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin text-[#B78362] shrink-0" />
                <span>{generationStage}</span>
              </div>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleGenerateDesign}
              className="w-full py-3.5 px-4 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] transition-colors disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Checking AI Provider...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Generate Design
                </>
              )}
            </button>

            <p className="text-[11px] text-[#5E6158] leading-relaxed">
              Structural preservation rule active: original windows, doors, ceiling height, and camera perspective are locked into the prompt.
            </p>
          </div>
        </aside>
      </div>

      {/* Honest AI Provider Disconnected Modal (No Fake Generation) */}
      <Modal
        open={providerModalOpen}
        onClose={() => setProviderModalOpen(false)}
        title="AI Image Provider Not Connected"
        subtitle="Configure Provider in backend/.env"
        maxWidth="max-w-xl"
      >
        <div className="space-y-4">
          <div className="p-3.5 rounded-lg bg-[#FBF3EE] border border-[#B78362]/30 text-xs text-[#30352F] leading-relaxed flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-[#B78362] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">No simulated AI output was fabricated for your image.</p>
              <p className="text-[#5E6158] mt-1">
                {providerErrorInfo?.details ||
                  'Real image-to-image transformation requires connecting the FastAPI backend and a configured AI image provider (Phase 4).'}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#30352F]">
                Compiled Architectural Prompt
              </span>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#B78362] hover:text-[#9E6D4E]"
              >
                <Copy className="w-3.5 h-3.5" />
                Copy Prompt
              </button>
            </div>
            <div className="p-3 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] text-xs text-[#30352F] leading-relaxed">
              {providerErrorInfo?.compiledPrompt || compiledPrompt}
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={handleOpenMatchingSampleResult}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#30352F] text-[#FCFBF8] text-xs sm:text-sm font-semibold hover:bg-[#252924] inline-flex items-center justify-center gap-2"
            >
              View Sample {studio.selectedStyle} Result
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setProviderModalOpen(false)}
              className="py-2.5 px-4 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs sm:text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
            >
              Stay in Studio
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
