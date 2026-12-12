import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Check,
  Columns,
  Copy,
  Download,
  Edit3,
  Heart,
  Info,
  Maximize2,
  RefreshCw,
  Share2,
  Sparkles,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import BeforeAfterSlider from '../components/ui/BeforeAfterSlider';
import Modal from '../components/ui/Modal';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import SkeletonImage from '../components/ui/SkeletonImage';
import Tooltip from '../components/ui/Tooltip';
import {
  COLOR_PALETTES,
  FURNITURE_RECOMMENDATIONS_BY_STYLE,
  INITIAL_SAMPLE_PROJECTS,
} from '../data/dreamspaceData';
import {
  checkAiProviderStatus,
  createDesignVariation,
  fetchProjectDetail,
  pollDesignCompletion,
} from '../services/api';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';

export default function ResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    isAuthenticated,
    userProjects,
    sampleProjects,
    activeResult,
    setActiveResultId,
    toggleFavorite,
    saveSampleComparisonToProjects,
    upsertGeneratedProject,
    updateStudio,
  } = useApp();

  const [fetchedProject, setFetchedProject] = useState(null);
  const [selectedVariationId, setSelectedVariationId] = useState(null);
  const [viewMode, setViewMode] = useState('slider'); // slider | split
  const [fullscreenOpen, setFullscreenOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [variationModalOpen, setVariationModalOpen] = useState(false);
  const [generatingVariation, setGeneratingVariation] = useState(false);

  const allLocalProjects = [...userProjects, ...sampleProjects];
  const localMatch = id ? allLocalProjects.find((p) => p.id === id) : null;
  const design =
    localMatch ||
    (fetchedProject && fetchedProject.id === id ? fetchedProject : null) ||
    (id && INITIAL_SAMPLE_PROJECTS.find((p) => p.id === id)) ||
    activeResult;

  useEffect(() => {
    let active = true;
    if (id && isAuthenticated && !localMatch && !id.startsWith('sample-')) {
      fetchProjectDetail(id)
        .then((proj) => {
          if (active) setFetchedProject(proj);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [id, isAuthenticated, localMatch]);

  useEffect(() => {
    if (id && design?.id === id) {
      setActiveResultId(id);
    }
  }, [id, design?.id, setActiveResultId]);

  const variations = Array.isArray(design.variations) ? design.variations : [];
  const activeVariation =
    variations.find((v) => v.id === selectedVariationId && v.generated_image_url) || null;
  const displayedAfterUrl =
    activeVariation?.generated_image_url || design.generatedImageUrl;
  const displayedPrompt = activeVariation?.prompt || design.prompt;

  const isSavedInProjects = allLocalProjects.some((p) => p.id === design.id);
  const recommendations =
    FURNITURE_RECOMMENDATIONS_BY_STYLE[design.selectedStyle] ||
    FURNITURE_RECOMMENDATIONS_BY_STYLE.Default;
  const matchedPalette =
    COLOR_PALETTES.find((p) => p.name === design.colorPalette) || COLOR_PALETTES[0];

  const handleSaveProject = () => {
    const added = saveSampleComparisonToProjects(design);
    if (added) {
      showToast('Saved to My Projects.', 'success');
    } else {
      showToast('This design is already in My Projects.', 'info');
    }
  };

  const handleDownload = async () => {
    try {
      const response = await fetch(displayedAfterUrl);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${design.title.toLowerCase().replace(/\s+/g, '-')}.jpg`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      showToast('Design image downloaded.', 'success');
    } catch {
      window.open(displayedAfterUrl, '_blank', 'noopener,noreferrer');
      showToast('Opened image in a new tab for saving.', 'info');
    }
  };

  const handleEditPreferences = () => {
    updateStudio({
      imageUrl: design.originalImageUrl,
      imageName: `${design.title} (Original)`,
      imageSizeLabel: design.isSample ? 'Sample Room' : 'Uploaded Room',
      isUploadedFile: !design.isSample,
      roomType: design.roomType,
      selectedStyle: design.selectedStyle,
      colorPalette: design.colorPalette,
      wallFinish: design.wallFinish || 'Warm Ivory Plaster',
      floorPreference: design.floorPreference || 'Natural Oak Plank',
      furniturePreference: design.furniturePreference || 'Low-Profile Solid Timber',
      lightingAtmosphere: design.lightingAtmosphere || 'Warm Layered Ambient (2700K)',
      decorationPreference: design.decorationPreference || 'Minimalist Ceramics & Vessels',
      budget: design.budget,
      additionalInstructions: design.prompt,
    });
    showToast('Loaded design preferences into Studio.', 'info');
    navigate('/studio');
  };

  const handleGenerateVariation = async () => {
    const status = await checkAiProviderStatus();
    if (!status.connected) {
      setVariationModalOpen(true);
      return;
    }
    if (!isAuthenticated || design.isSample) {
      handleEditPreferences();
      return;
    }

    setGeneratingVariation(true);
    showToast('Generating a fresh room variation...', 'info');
    try {
      const job = await createDesignVariation(design.id, {
        selectedStyle: design.selectedStyle,
      });
      const completed = await pollDesignCompletion(job.design_id);
      upsertGeneratedProject(completed, design);
      showToast('New AI variation ready!', 'success');
    } catch (err) {
      showToast(err.message || 'Could not generate variation.', 'error');
    } finally {
      setGeneratingVariation(false);
    }
  };

  const shareUrl = `${window.location.origin}/results/${design.id}`;

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast('Design link copied to clipboard.', 'success');
    } catch {
      showToast('Copy the link from the box manually.', 'info');
    }
  };

  return (
    <AppShell
      subtitle="Design Results & Recommendations"
      title={design.title}
      actions={
        <>
          <ProvenanceBadge
            variant={design.isSample ? 'sample' : 'ai'}
            label={design.isSample ? 'Sample Showcase' : 'AI-Generated Result'}
          />
          <button
            type="button"
            onClick={() => toggleFavorite(design.id)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs font-medium text-[#30352F] hover:bg-[#EDEAE2]"
          >
            <Heart
              className={`w-4 h-4 ${
                design.favorite ? 'fill-[#B78362] text-[#B78362]' : 'text-[#5E6158]'
              }`}
            />
            {design.favorite ? 'Favorited' : 'Favorite'}
          </button>
        </>
      }
    >
      <div className="space-y-8">
        {/* Provenance Notice Banner */}
        {design.isSample && (
          <div className="p-4 rounded-xl bg-[#EDEAE2] border border-[#E2DDD4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-[#30352F]">
              <Info className="w-4 h-4 text-[#B78362] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Sample Showcase:</strong> This transformation uses curated editorial photography to demonstrate the DreamSpace comparison and BDT (৳) budget experience. Live AI generations appear here once Phase 4 is connected.
              </p>
            </div>
            <button
              type="button"
              onClick={handleEditPreferences}
              className="shrink-0 px-3.5 py-2 rounded-lg bg-[#FCFBF8] border border-[#E2DDD4] text-xs font-semibold text-[#30352F] hover:bg-[#F7F5F0]"
            >
              Customize in Studio
            </button>
          </div>
        )}

        {/* Primary Comparison Workspace */}
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left: Interactive Slider / Split View + Actions (8 Cols) */}
          <div className="xl:col-span-8 min-w-0 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex rounded-lg bg-[#EDEAE2] p-1 border border-[#E2DDD4]">
                <button
                  type="button"
                  onClick={() => setViewMode('slider')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    viewMode === 'slider' ? 'bg-[#FCFBF8] text-[#30352F] shadow-xs' : 'text-[#5E6158]'
                  }`}
                >
                  <Columns className="w-3.5 h-3.5" />
                  Slider Compare
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('split')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    viewMode === 'split' ? 'bg-[#FCFBF8] text-[#30352F] shadow-xs' : 'text-[#5E6158]'
                  }`}
                >
                  Side-by-Side
                </button>
              </div>

              <Tooltip label="Open full-size comparison">
                <button
                  type="button"
                  onClick={() => setFullscreenOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs font-medium text-[#30352F] hover:bg-[#EDEAE2]"
                >
                  <Maximize2 className="w-3.5 h-3.5" />
                  Full-Size Preview
                </button>
              </Tooltip>
            </div>

            {viewMode === 'slider' ? (
              <BeforeAfterSlider
                beforeImg={design.originalImageUrl}
                afterImg={displayedAfterUrl}
                beforeLabel="Original Room"
                afterLabel={`${design.selectedStyle} Redesign`}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#5E6158]">Original Room</span>
                  <SkeletonImage
                    src={design.originalImageUrl}
                    alt="Original room"
                    loading="eager"
                    wrapperClassName="w-full aspect-[4/3] rounded-xl border border-[#E2DDD4]"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold text-[#B78362]">
                    {design.selectedStyle} Concept
                  </span>
                  <SkeletonImage
                    src={displayedAfterUrl}
                    alt="Redesigned room"
                    loading="eager"
                    wrapperClassName="w-full aspect-[4/3] rounded-xl border border-[#E2DDD4]"
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>
            )}

            {variations.length > 1 && (
              <div className="p-3.5 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-2">
                <p className="text-xs font-semibold text-[#30352F]">
                  Saved Variations ({variations.length})
                </p>
                <div className="flex gap-2.5 overflow-x-auto no-scrollbar">
                  {variations.map((v, idx) => {
                    if (!v.generated_image_url) return null;
                    const isSelected = displayedAfterUrl === v.generated_image_url;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelectedVariationId(v.id)}
                        className={`shrink-0 rounded-lg overflow-hidden border text-left transition-all ${
                          isSelected
                            ? 'border-[#B78362] ring-1 ring-[#B78362]'
                            : 'border-[#E2DDD4] opacity-80 hover:opacity-100'
                        }`}
                      >
                        <SkeletonImage
                          src={v.generated_image_url}
                          alt={`Variation ${idx + 1}`}
                          wrapperClassName="w-24 h-16"
                          className="w-full h-full object-cover"
                        />
                        <span className="block px-2 py-1 text-[10px] font-medium text-[#30352F]">
                          Variation #{variations.length - idx}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Action Toolbar */}
            <div className="flex flex-wrap gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSaveProject}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs sm:text-sm font-semibold hover:bg-[#8D5A3B] transition-colors"
              >
                <Check className="w-4 h-4" />
                {isSavedInProjects ? 'Saved in Projects' : 'Save to My Projects'}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
              >
                <Download className="w-4 h-4" />
                Download Image
              </button>

              <button
                type="button"
                disabled={generatingVariation}
                onClick={handleGenerateVariation}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2] disabled:opacity-60"
              >
                <RefreshCw className={`w-4 h-4 ${generatingVariation ? 'animate-spin' : ''}`} />
                {generatingVariation ? 'Generating Variation...' : 'Generate Another Variation'}
              </button>

              <button
                type="button"
                onClick={handleEditPreferences}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
              >
                <Edit3 className="w-4 h-4" />
                Edit Preferences
              </button>

              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-xs sm:text-sm font-medium text-[#30352F] hover:bg-[#EDEAE2]"
              >
                <Share2 className="w-4 h-4" />
                Share Design
              </button>
            </div>
          </div>

          {/* Right: Design Summary Card (4 Cols) */}
          <aside className="xl:col-span-4 min-w-0 p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-4">
            <h2 className="font-heading text-lg font-bold text-[#30352F]">Design Summary</h2>

            <dl className="space-y-2.5 text-xs border-b border-[#E2DDD4] pb-4">
              <div className="flex justify-between gap-2">
                <dt className="text-[#5E6158]">Style</dt>
                <dd className="font-semibold text-[#30352F]">{design.selectedStyle}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5E6158]">Room Type</dt>
                <dd className="font-semibold text-[#30352F]">{design.roomType}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5E6158]">Budget (BDT)</dt>
                <dd className="font-semibold text-[#B78362]">{design.budget}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5E6158]">Wall Finish</dt>
                <dd className="font-semibold text-[#30352F]">
                  {design.wallFinish || 'Warm Ivory Plaster'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[#5E6158]">Lighting</dt>
                <dd className="font-semibold text-[#30352F]">
                  {design.lightingAtmosphere || 'Warm Layered Ambient'}
                </dd>
              </div>
            </dl>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#30352F]">
                Color Palette: {matchedPalette.name}
              </p>
              <div className="grid grid-cols-4 gap-2">
                {matchedPalette.swatches.map((hex) => (
                  <div key={hex} className="space-y-1 text-center">
                    <div
                      className="h-8 rounded-md border border-[#E2DDD4]"
                      style={{ backgroundColor: hex }}
                    />
                    <span className="text-[10px] text-[#5E6158] block">{hex}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 border-t border-[#E2DDD4] space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5E6158]">
                Design Prompt
              </p>
              <p className="text-xs text-[#30352F] leading-relaxed bg-[#F7F5F0] p-3 rounded-lg border border-[#E2DDD4]">
                {displayedPrompt}
              </p>
            </div>
          </aside>
        </div>

        {/* SECTION H: FURNITURE AND BUDGET RECOMMENDATIONS (BDT ৳) */}
        <section className="p-5 sm:p-6 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-[#E2DDD4]">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-[#B78362] font-semibold">
                Curated Specification
              </p>
              <h2 className="font-heading text-xl font-bold text-[#30352F] mt-0.5">
                Furniture, Decor & BDT (৳) Budget Recommendations
              </h2>
            </div>
            <ProvenanceBadge variant="estimated" label="Estimated Ranges (Not Verified Vendor Quotes)" />
          </div>

          <div className="p-3.5 rounded-lg bg-[#F7F5F0] border border-[#E2DDD4] text-xs text-[#5E6158] leading-relaxed">
            <strong className="text-[#30352F]">Price Transparency Notice:</strong> Cost figures below represent <strong className="text-[#30352F]">estimated BDT (৳) market ranges</strong> for planning purposes only and are explicitly distinguished from verified retailer quotes.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {recommendations.map((rec) => (
              <div
                key={rec.item}
                className="p-4 rounded-xl bg-[#F7F5F0] border border-[#E2DDD4] flex flex-col justify-between space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider font-semibold text-[#899582]">
                      {rec.category}
                    </span>
                    <h3 className="font-heading text-sm sm:text-base font-bold text-[#30352F] mt-0.5">
                      {rec.item}
                    </h3>
                  </div>
                  <span className="px-2 py-0.5 rounded bg-[#EDEAE2] text-[10px] font-medium text-[#5E6158] shrink-0">
                    Estimated
                  </span>
                </div>

                <div className="pt-2 border-t border-[#E2DDD4] flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
                  <span className="font-bold text-[#B78362]">{rec.estimatedRangeBdt}</span>
                  <span className="text-[#4C5947] font-medium">Budget alt: {rec.alternative}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Full-Size Preview Modal */}
      <Modal
        open={fullscreenOpen}
        onClose={() => setFullscreenOpen(false)}
        title={design.title}
        subtitle={`${design.roomType} · ${design.selectedStyle}`}
        maxWidth="max-w-5xl"
      >
        <BeforeAfterSlider
          beforeImg={design.originalImageUrl}
          afterImg={displayedAfterUrl}
          beforeLabel="Original Room"
          afterLabel={`${design.selectedStyle} Redesign`}
        />
      </Modal>

      {/* Share Design Modal */}
      <Modal
        open={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        title="Share Design Concept"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-xs text-[#5E6158] leading-relaxed">
            Share this {design.selectedStyle} {design.roomType.toLowerCase()} concept link with family, clients, or contractors.
          </p>
          <div className="flex gap-2">
            <input
              type="text"
              readOnly
              value={shareUrl}
              className="flex-1 min-w-0 px-3 py-2 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs text-[#30352F]"
            />
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="px-3.5 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy
            </button>
          </div>
        </div>
      </Modal>

      {/* Generate Variation Honest Check Modal */}
      <Modal
        open={variationModalOpen}
        onClose={() => setVariationModalOpen(false)}
        title="Variation Requires Connected AI Provider"
        subtitle="Phase 4 Integration Pending"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[#5E6158] leading-relaxed">
            Generating a new AI variation is disabled until a live image-to-image AI provider is connected on the backend. You can adjust preferences in the Studio right now.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              onClick={() => {
                setVariationModalOpen(false);
                handleEditPreferences();
              }}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              Edit in Studio
            </button>
            <button
              type="button"
              onClick={() => setVariationModalOpen(false)}
              className="py-2.5 px-4 rounded-lg border border-[#E2DDD4] bg-[#F7F5F0] text-xs sm:text-sm font-medium"
            >
              Close
            </button>
          </div>
        </div>
      </Modal>
    </AppShell>
  );
}
