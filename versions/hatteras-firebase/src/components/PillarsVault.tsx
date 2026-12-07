import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Search, 
  Calendar, 
  FileText, 
  Image as ImageIcon, 
  Video, 
  ChevronRight,
  Download,
  ExternalLink,
  Plus,
  Sparkles,
  Loader2,
  Play,
  AlertCircle,
  Zap
} from 'lucide-react';
import { GameState, PillarAsset } from '../types';
import { PILLARS } from '../gameConstants';
import { GoogleGenAI } from "@google/genai";

declare global {
  interface Window {
    aistudio: {
      hasSelectedApiKey: () => Promise<boolean>;
      openSelectKey: () => Promise<void>;
    };
  }
}

interface PillarsVaultProps {
  gameState: GameState;
  onClose: () => void;
  onAddAsset: (asset: Omit<PillarAsset, 'id' | 'timestamp'>) => void;
}

const PillarsVault: React.FC<PillarsVaultProps> = ({ gameState, onClose, onAddAsset }) => {
  const [selectedPillarId, setSelectedPillarId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showUpload, setShowUpload] = useState(false);
  const [showVideoGenerator, setShowVideoGenerator] = useState(false);
  const [showImageGenerator, setShowImageGenerator] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [videoPrompt, setVideoPrompt] = useState('');
  const [imagePrompt, setImagePrompt] = useState('');
  const [videoResultUrl, setVideoResultUrl] = useState<string | null>(null);
  const [imageResultUrl, setImageResultUrl] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState('');
  const [selectedImageForVideo, setSelectedImageForVideo] = useState<PillarAsset | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      try {
        const has = window.aistudio?.hasSelectedApiKey ? await window.aistudio.hasSelectedApiKey() : false;
        setHasApiKey(has);
      } catch (e) {
        console.error(e);
      }
    };
    checkKey();
  }, []);

  const handleConnectKey = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      const has = await window.aistudio.hasSelectedApiKey();
      setHasApiKey(has);
    }
  };

  const handleGenerateImage = async () => {
    if (!imagePrompt) return;
    
    try {
      setError(null);
      setIsGeneratingImage(true);
      setGenerationStatus('Synthesizing visual asset...');
      
      // Use gemini-2.5-flash-image for standard generation (no key needed)
      // or gemini-3.1-flash-image-preview for high-end (key needed)
      const useHighEnd = hasApiKey;
      const apiKey = process.env.GEMINI_API_KEY;
      const model = useHighEnd ? 'gemini-3.1-flash-image-preview' : 'gemini-2.5-flash-image';
      
      const ai = new GoogleGenAI({ apiKey: apiKey! });
      
      const response = await ai.models.generateContent({
        model: model,
        contents: {
          parts: [{ text: imagePrompt }],
        },
        config: {
          imageConfig: {
            aspectRatio: "16:9",
            ...(useHighEnd ? { imageSize: "1K" } : {})
          }
        }
      });

      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) {
          const base64 = part.inlineData.data;
          setImageResultUrl(`data:image/png;base64,${base64}`);
          setGenerationStatus('Generation complete!');
          break;
        }
      }
    } catch (err: any) {
      console.error('Image generation error:', err);
      setError(err.message || 'Failed to generate image. Please try again.');
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const handleSaveImageToVault = () => {
    if (!imageResultUrl) return;
    onAddAsset({
      pillarId: 'content',
      year: new Date().getFullYear(),
      description: `AI Visual: ${imagePrompt.substring(0, 30)}...`,
      url: imageResultUrl,
      type: 'image'
    });
    setShowImageGenerator(false);
    setImageResultUrl(null);
    setImagePrompt('');
  };

  const [newAsset, setNewAsset] = useState<Omit<PillarAsset, 'id' | 'timestamp'>>({
    pillarId: 'business',
    year: new Date().getFullYear(),
    description: '',
    url: '',
    type: 'image'
  });

  const handleGenerateVideo = async () => {
    if (!videoPrompt) return;
    
    try {
      setError(null);
      const hasKey = window.aistudio?.hasSelectedApiKey ? await window.aistudio.hasSelectedApiKey() : false;
      if (!hasKey) {
        if (window.aistudio?.openSelectKey) {
          await window.aistudio.openSelectKey();
        } else {
          setError('API Key selection is not available in this environment.');
        }
        return;
      }

      setIsGeneratingVideo(true);
      setGenerationStatus('Initializing AI engine...');
      
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      
      const config: any = {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: '16:9'
      };

      const payload: any = {
        model: 'veo-3.1-fast-generate-preview',
        prompt: videoPrompt,
        config
      };

      if (selectedImageForVideo) {
        setGenerationStatus('Processing reference frame...');
        const response = await fetch(selectedImageForVideo.url);
        const blob = await response.blob();
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(blob);
        });
        
        payload.image = {
          imageBytes: base64,
          mimeType: blob.type
        };
      }

      setGenerationStatus('Generating cinematic sequence (this may take a few minutes)...');
      let operation = await ai.models.generateVideos(payload);

      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        setGenerationStatus(`Synthesizing frames... ${new Date().toLocaleTimeString()}`);
        operation = await ai.operations.getVideosOperation({ operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const videoResponse = await fetch(downloadLink, {
          method: 'GET',
          headers: { 'x-goog-api-key': process.env.GEMINI_API_KEY || '' },
        });
        const videoBlob = await videoResponse.blob();
        const videoUrl = URL.createObjectURL(videoBlob);
        setVideoResultUrl(videoUrl);
        setGenerationStatus('Generation complete!');
      }
    } catch (err: any) {
      console.error('Video generation error:', err);
      if (err.message?.includes('Requested entity was not found')) {
        setError('API Key session expired. Please re-select your key.');
        if (window.aistudio?.openSelectKey) {
          await window.aistudio.openSelectKey();
        }
      } else {
        setError(err.message || 'Failed to generate video. Please try again.');
      }
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleSaveVideoToVault = () => {
    if (!videoResultUrl) return;
    onAddAsset({
      pillarId: 'content',
      year: new Date().getFullYear(),
      description: `AI Generated: ${videoPrompt.substring(0, 30)}...`,
      url: videoResultUrl,
      type: 'video'
    });
    setShowVideoGenerator(false);
    setVideoResultUrl(null);
    setVideoPrompt('');
  };

  const handleUpload = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAsset.description || !newAsset.url) return;
    onAddAsset(newAsset);
    setShowUpload(false);
    setNewAsset({
      pillarId: 'business',
      year: new Date().getFullYear(),
      description: '',
      url: '',
      type: 'image'
    });
  };

  const selectedPillar = PILLARS.find(p => p.id === selectedPillarId);
  
  const filteredAssets = gameState.pillarsVault.filter(asset => {
    const matchesPillar = !selectedPillarId || asset.pillarId === selectedPillarId;
    const matchesSearch = asset.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         asset.pillarId.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesPillar && matchesSearch;
  });

  const assetsByYear = filteredAssets.reduce((acc, asset) => {
    if (!acc[asset.year]) acc[asset.year] = [];
    acc[asset.year].push(asset);
    return acc;
  }, {} as Record<number, PillarAsset[]>);

  const sortedYears = Object.keys(assetsByYear).map(Number).sort((a, b) => b - a);

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-xl p-4 md:p-8"
    >
      <div className="relative w-full max-w-7xl h-full max-h-[90vh] bg-[#0a0a0a] rounded-[2.5rem] border border-white/10 overflow-hidden flex flex-col shadow-2xl shadow-blue-500/10">
        {/* Header */}
        <div className="p-8 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-blue-500/5 to-purple-500/5">
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
              <Calendar className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-4xl font-black uppercase italic tracking-tighter text-white">13 Pillars Vault</h2>
              <p className="text-blue-400 font-mono text-xs uppercase tracking-[0.3em]">System of Record • Digital Asset Management</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {!hasApiKey && (
              <button 
                onClick={handleConnectKey}
                className="px-4 py-2 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/30 rounded-full text-[10px] font-mono font-bold text-orange-500 flex items-center gap-2 transition-all"
              >
                <Zap className="w-3 h-3" />
                CONNECT AI KEY
              </button>
            )}
            <button 
              onClick={() => setShowImageGenerator(true)}
              className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 rounded-full text-sm font-bold flex items-center gap-2 transition-all group"
            >
              <ImageIcon className="w-4 h-4 group-hover:scale-110 transition-transform" />
              GENERATE IMAGE
            </button>
            <button 
              onClick={() => setShowVideoGenerator(true)}
              className="px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 rounded-full text-sm font-bold flex items-center gap-2 transition-all shadow-lg shadow-purple-500/20 group"
            >
              <Sparkles className="w-4 h-4 group-hover:rotate-12 transition-transform" />
              CINEMATIC AI
            </button>
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500" />
              <input 
                type="text"
                placeholder="Search assets..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-12 pr-6 py-3 bg-white/5 border border-white/10 rounded-full text-sm focus:outline-none focus:border-blue-500/50 w-64 transition-all"
              />
            </div>
            <button 
              onClick={onClose}
              className="p-4 bg-white/5 hover:bg-red-500/20 rounded-full transition-all text-gray-400 hover:text-red-400 border border-white/10"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar - Pillar Selection */}
          <div className="w-80 border-r border-white/5 overflow-y-auto p-6 space-y-2 bg-black/20">
            <button 
              onClick={() => setSelectedPillarId(null)}
              className={`w-full p-4 rounded-2xl flex items-center gap-4 transition-all border ${!selectedPillarId ? 'bg-blue-600/20 border-blue-500/50 text-white' : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'}`}
            >
              <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center">
                <ImageIcon className="w-5 h-5" />
              </div>
              <span className="font-bold uppercase italic text-sm tracking-wider">All Assets</span>
            </button>

            <div className="h-px bg-white/5 my-4" />

            {PILLARS.map(pillar => {
              const Icon = pillar.icon;
              const isSelected = selectedPillarId === pillar.id;
              const count = gameState.pillarsVault.filter(a => a.pillarId === pillar.id).length;

              return (
                <button 
                  key={pillar.id}
                  onClick={() => setSelectedPillarId(pillar.id)}
                  className={`w-full p-4 rounded-2xl flex items-center justify-between transition-all border group ${isSelected ? 'bg-white/10 border-white/20 text-white' : 'bg-white/5 border-transparent text-gray-400 hover:bg-white/10'}`}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-10 h-10 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                      style={{ backgroundColor: `${pillar.color}20`, color: pillar.color, border: `1px solid ${pillar.color}40` }}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <span className="font-bold uppercase italic text-xs tracking-wider block">{pillar.name}</span>
                      <span className="text-[10px] opacity-50 font-mono">{count} items</span>
                    </div>
                  </div>
                  {isSelected && <ChevronRight className="w-4 h-4 text-blue-400" />}
                </button>
              );
            })}
          </div>

          {/* Main Content - Asset Grid */}
          <div className="flex-1 overflow-y-auto p-8 bg-black/40">
            {selectedPillar && (
              <div className="mb-12 p-8 rounded-[2rem] border border-white/10 relative overflow-hidden group" style={{ backgroundColor: `${selectedPillar.color}05` }}>
                <div className="absolute top-0 right-0 w-64 h-64 blur-[100px] opacity-20 pointer-events-none" style={{ backgroundColor: selectedPillar.color }} />
                <div className="flex items-center gap-6 relative z-10">
                  <div 
                    className="w-20 h-20 rounded-3xl flex items-center justify-center shadow-2xl"
                    style={{ backgroundColor: `${selectedPillar.color}20`, color: selectedPillar.color, border: `1px solid ${selectedPillar.color}40` }}
                  >
                    {React.createElement(selectedPillar.icon, { className: "w-10 h-10" })}
                  </div>
                  <div>
                    <h3 className="text-3xl font-black uppercase italic tracking-tighter text-white">{selectedPillar.name} Pillar</h3>
                    <p className="text-gray-400 max-w-xl mt-2">{selectedPillar.description}</p>
                  </div>
                </div>
              </div>
            )}

            {sortedYears.length > 0 ? (
              <div className="space-y-16">
                {sortedYears.map(year => (
                  <div key={year} className="space-y-8">
                    <div className="flex items-center gap-4">
                      <h4 className="text-2xl font-black italic text-white/20 tracking-widest">{year}</h4>
                      <div className="h-px flex-1 bg-white/5" />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                      {assetsByYear[year].map(asset => {
                        const pillar = PILLARS.find(p => p.id === asset.pillarId);
                        return (
                          <motion.div 
                            key={asset.id}
                            layoutId={asset.id}
                            className="group relative bg-white/5 border border-white/10 rounded-3xl overflow-hidden hover:border-blue-500/50 transition-all hover:shadow-2xl hover:shadow-blue-500/10"
                          >
                            {/* Asset Preview */}
                            <div className="aspect-square bg-black relative overflow-hidden">
                              {asset.type === 'image' ? (
                                <img 
                                  src={asset.url} 
                                  alt={asset.description}
                                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
                                  referrerPolicy="no-referrer"
                                />
                              ) : asset.type === 'video' ? (
                                <div className="w-full h-full relative group/video">
                                  <video 
                                    src={asset.url} 
                                    className="w-full h-full object-cover"
                                    muted
                                    loop
                                    onMouseEnter={(e) => e.currentTarget.play()}
                                    onMouseLeave={(e) => {
                                      e.currentTarget.pause();
                                      e.currentTarget.currentTime = 0;
                                    }}
                                  />
                                  <div className="absolute inset-0 flex items-center justify-center bg-black/40 group-hover/video:bg-transparent transition-all">
                                    <Play className="w-12 h-12 text-white/50 group-hover/video:scale-125 transition-transform" />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
                                  <FileText className="w-12 h-12 text-purple-400" />
                                </div>
                              )}
                              
                              {/* Overlay */}
                              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                                <button className="p-3 bg-white/10 hover:bg-white/20 rounded-full text-white transition-all backdrop-blur-md border border-white/10">
                                  <Download className="w-5 h-5" />
                                </button>
                                <button className="p-3 bg-blue-600 hover:bg-blue-500 rounded-full text-white transition-all shadow-lg shadow-blue-600/40">
                                  <ExternalLink className="w-5 h-5" />
                                </button>
                              </div>

                              {/* Pillar Label */}
                              <div 
                                className="absolute top-4 left-4 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest text-black shadow-lg"
                                style={{ backgroundColor: pillar?.color || '#fff' }}
                              >
                                {pillar?.name}
                              </div>
                            </div>

                            {/* Info */}
                            <div className="p-5 space-y-2">
                              <div className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
                                {pillar?.name} : {asset.year} : {asset.id.slice(0, 8)}
                              </div>
                              <h5 className="font-bold text-white text-sm line-clamp-2 leading-tight group-hover:text-blue-400 transition-colors">
                                {asset.description}
                              </h5>
                              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                <span className="text-[9px] text-gray-500 font-mono">
                                  {new Date(asset.timestamp).toLocaleDateString()}
                                </span>
                                <span className="text-[9px] text-blue-400 uppercase font-black tracking-tighter">
                                  {asset.type}
                                </span>
                              </div>
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-6 opacity-30">
                <div className="w-24 h-24 rounded-full border-2 border-dashed border-white/20 flex items-center justify-center">
                  <Search className="w-10 h-10" />
                </div>
                <div>
                  <h4 className="text-xl font-bold uppercase italic tracking-widest">No Assets Found</h4>
                  <p className="text-sm">Try adjusting your filters or search query.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer / Stats */}
        <div className="p-6 border-t border-white/5 bg-black/40 flex items-center justify-between px-10">
          <div className="flex items-center gap-8">
            <div className="flex flex-col">
              <span className="text-[8px] text-gray-500 font-mono uppercase tracking-widest">Total Assets</span>
              <span className="text-lg font-black text-white">{gameState.pillarsVault.length}</span>
            </div>
            <div className="h-8 w-px bg-white/10" />
            <div className="flex flex-col">
              <span className="text-[8px] text-gray-500 font-mono uppercase tracking-widest">Storage Used</span>
              <span className="text-lg font-black text-white">1.2 GB</span>
            </div>
          </div>

          <button 
            onClick={() => setShowUpload(true)}
            className="px-8 py-3 bg-blue-600 text-white rounded-full font-black uppercase italic text-xs tracking-widest shadow-lg shadow-blue-600/20 hover:bg-blue-50 hover:text-blue-600 transition-all flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            Capture New Asset
          </button>
        </div>

        {/* Image Generator Modal */}
        <AnimatePresence>
          {showImageGenerator && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md p-8"
            >
              <div className="w-full max-w-4xl bg-[#0f0f0f] rounded-[2rem] border border-white/10 overflow-hidden flex flex-col shadow-2xl">
                <div className="p-8 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-blue-500/10 to-emerald-500/10">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center text-blue-400">
                      <ImageIcon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white">Visual Asset Generator</h3>
                      <p className="text-blue-400 font-mono text-[10px] uppercase tracking-[0.2em]">
                        {hasApiKey ? 'High Fidelity Mode Active • 1K Resolution' : 'Standard Mode • Connect Key for 1K'}
                      </p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowImageGenerator(false)}
                    className="p-3 hover:bg-white/5 rounded-full transition-all text-gray-400"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-8 flex-1 overflow-y-auto space-y-8">
                  {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <p>{error}</p>
                    </div>
                  )}

                  {!imageResultUrl ? (
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500">Visual Prompt</label>
                        <textarea 
                          value={imagePrompt}
                          onChange={(e) => setImagePrompt(e.target.value)}
                          placeholder="Describe the visual you want to synthesize..."
                          className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-lg focus:outline-none focus:border-blue-500/50 transition-all resize-none"
                        />
                      </div>

                      <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-4">
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em]">
                          <span className="text-gray-500">Model</span>
                          <span className="text-white">{hasApiKey ? 'Gemini 3.1 Flash' : 'Gemini 2.5 Flash'}</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em]">
                          <span className="text-gray-500">Aspect Ratio</span>
                          <span className="text-white">16:9 Cinematic</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black relative group">
                        <img 
                          src={imageResultUrl} 
                          alt="Generated result" 
                          className="w-full h-full object-contain"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                      <div className="p-6 bg-blue-600/10 border border-blue-500/20 rounded-2xl">
                        <h4 className="text-white font-bold mb-2">Synthesis Complete!</h4>
                        <p className="text-gray-400 text-sm">Your visual asset has been generated. You can now save it to your 13 Pillars Vault.</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-8 border-t border-white/5 bg-black/40 flex items-center justify-between">
                  {isGeneratingImage ? (
                    <div className="flex items-center gap-4 text-blue-400">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em]">{generationStatus}</div>
                    </div>
                  ) : (
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500">
                      {imageResultUrl ? 'Visual Ready' : 'Ready to Synthesize'}
                    </div>
                  )}

                  <div className="flex items-center gap-4">
                    {!imageResultUrl ? (
                      <button 
                        onClick={handleGenerateImage}
                        disabled={isGeneratingImage || !imagePrompt}
                        className="px-8 py-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-full text-white font-black uppercase italic tracking-tighter flex items-center gap-3 transition-all shadow-xl shadow-blue-600/20"
                      >
                        {isGeneratingImage ? 'Synthesizing...' : 'Generate Visual'}
                        <Sparkles className="w-5 h-5" />
                      </button>
                    ) : (
                      <>
                        <button 
                          onClick={() => setImageResultUrl(null)}
                          className="px-8 py-4 bg-white/5 hover:bg-white/10 rounded-full text-white font-bold uppercase text-xs transition-all"
                        >
                          Discard
                        </button>
                        <button 
                          onClick={handleSaveImageToVault}
                          className="px-8 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-full text-white font-black uppercase italic tracking-tighter flex items-center gap-3 transition-all shadow-xl shadow-emerald-600/20"
                        >
                          Save to Vault
                          <Download className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Video Generator Modal */}
        <AnimatePresence>
          {showVideoGenerator && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-[110] flex items-center justify-center bg-black/90 backdrop-blur-md p-8"
            >
              <div className="w-full max-w-4xl bg-[#0f0f0f] rounded-[2rem] border border-white/10 overflow-hidden flex flex-col shadow-2xl">
                <div className="p-8 border-b border-white/5 flex items-center justify-between bg-gradient-to-r from-purple-500/10 to-blue-500/10">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-purple-600/20 border border-purple-500/30 flex items-center justify-center text-purple-400">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white">Cinematic AI Generator</h3>
                      <p className="text-purple-400 font-mono text-[10px] uppercase tracking-[0.2em]">Powered by Veo 3.1 • High Fidelity Video Synthesis</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setShowVideoGenerator(false)}
                    className="p-3 hover:bg-white/5 rounded-full transition-all text-gray-400"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="p-8 flex-1 overflow-y-auto space-y-8">
                  {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-sm">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      <p>{error}</p>
                    </div>
                  )}

                  {!videoResultUrl ? (
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500">Cinematic Prompt</label>
                        <textarea 
                          value={videoPrompt}
                          onChange={(e) => setVideoPrompt(e.target.value)}
                          placeholder="Describe your cinematic vision (e.g., 'A drone shot of Rodanthe dunes at sunset with neon holograms flickering in the distance')..."
                          className="w-full h-32 bg-white/5 border border-white/10 rounded-2xl p-6 text-white text-lg focus:outline-none focus:border-purple-500/50 transition-all resize-none"
                        />
                      </div>

                      <div className="space-y-4">
                        <label className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500">Reference Frame (Optional)</label>
                        <div className="grid grid-cols-4 gap-4">
                          {gameState.pillarsVault.filter(a => a.type === 'image').slice(0, 4).map(asset => (
                            <button 
                              key={asset.id}
                              onClick={() => setSelectedImageForVideo(selectedImageForVideo?.id === asset.id ? null : asset)}
                              className={`relative aspect-video rounded-xl overflow-hidden border-2 transition-all ${selectedImageForVideo?.id === asset.id ? 'border-purple-500 scale-95 shadow-lg shadow-purple-500/20' : 'border-transparent opacity-50 hover:opacity-100'}`}
                            >
                              <img src={asset.url} alt={asset.description} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                              {selectedImageForVideo?.id === asset.id && (
                                <div className="absolute inset-0 bg-purple-600/20 flex items-center justify-center">
                                  <Sparkles className="w-6 h-6 text-white" />
                                </div>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="p-6 bg-white/5 rounded-2xl border border-white/10 space-y-4">
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em]">
                          <span className="text-gray-500">Resolution</span>
                          <span className="text-white">1080p Full HD</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em]">
                          <span className="text-gray-500">Aspect Ratio</span>
                          <span className="text-white">16:9 Cinematic</span>
                        </div>
                        <div className="flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em]">
                          <span className="text-gray-500">Duration</span>
                          <span className="text-white">7 Seconds (Extendable)</span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-6">
                      <div className="aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black relative group">
                        <video 
                          src={videoResultUrl} 
                          controls 
                          autoPlay 
                          loop 
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="p-6 bg-purple-600/10 border border-purple-500/20 rounded-2xl">
                        <h4 className="text-white font-bold mb-2">Generation Complete!</h4>
                        <p className="text-gray-400 text-sm">Your cinematic sequence has been synthesized. You can now save it to your 13 Pillars Vault or download it directly.</p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-8 border-t border-white/5 bg-black/40 flex items-center justify-between">
                  {isGeneratingVideo ? (
                    <div className="flex items-center gap-4 text-purple-400">
                      <Loader2 className="w-6 h-6 animate-spin" />
                      <div className="font-mono text-[10px] uppercase tracking-[0.2em]">{generationStatus}</div>
                    </div>
                  ) : (
                    <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-gray-500">
                      {videoResultUrl ? 'Sequence Ready' : 'Ready to Synthesize'}
                    </div>
                  )}

                  <div className="flex items-center gap-4">
                    {!videoResultUrl ? (
                      <button 
                        onClick={handleGenerateVideo}
                        disabled={isGeneratingVideo || !videoPrompt}
                        className="px-8 py-4 bg-purple-600 hover:bg-purple-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-full text-white font-black uppercase italic tracking-tighter flex items-center gap-3 transition-all shadow-xl shadow-purple-600/20"
                      >
                        {isGeneratingVideo ? 'Synthesizing...' : 'Generate Sequence'}
                        <Sparkles className="w-5 h-5" />
                      </button>
                    ) : (
                      <>
                        <button 
                          onClick={() => setVideoResultUrl(null)}
                          className="px-8 py-4 bg-white/5 hover:bg-white/10 rounded-full text-white font-bold uppercase text-xs transition-all"
                        >
                          Discard
                        </button>
                        <button 
                          onClick={handleSaveVideoToVault}
                          className="px-8 py-4 bg-blue-600 hover:bg-blue-500 rounded-full text-white font-black uppercase italic tracking-tighter flex items-center gap-3 transition-all shadow-xl shadow-blue-600/20"
                        >
                          Save to Vault
                          <Download className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload Modal */}
        <AnimatePresence>
          {showUpload && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
            >
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="bg-[#0f0f0f] border border-white/10 rounded-[2rem] p-8 w-full max-w-md shadow-2xl"
              >
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-black uppercase italic tracking-tighter text-white">Capture Asset</h3>
                  <button onClick={() => setShowUpload(false)} className="text-gray-500 hover:text-white">
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <form onSubmit={handleUpload} className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Pillar</label>
                    <select 
                      value={newAsset.pillarId}
                      onChange={(e) => setNewAsset({...newAsset, pillarId: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
                    >
                      {PILLARS.map(p => (
                        <option key={p.id} value={p.id}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Description</label>
                    <input 
                      type="text"
                      placeholder="e.g. Rodanthe Dunes : Site Mapping"
                      value={newAsset.description}
                      onChange={(e) => setNewAsset({...newAsset, description: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Year</label>
                      <input 
                        type="number"
                        value={newAsset.year}
                        onChange={(e) => setNewAsset({...newAsset, year: parseInt(e.target.value)})}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Type</label>
                      <select 
                        value={newAsset.type}
                        onChange={(e) => setNewAsset({...newAsset, type: e.target.value as any})}
                        className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
                      >
                        <option value="image">Image</option>
                        <option value="video">Video</option>
                        <option value="document">Document</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">Asset URL</label>
                    <input 
                      type="url"
                      placeholder="https://..."
                      value={newAsset.url}
                      onChange={(e) => setNewAsset({...newAsset, url: e.target.value})}
                      className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-blue-500/50"
                      required
                    />
                  </div>

                  <button 
                    type="submit"
                    className="w-full py-4 bg-blue-600 text-white rounded-xl font-black uppercase italic text-sm tracking-widest shadow-lg shadow-blue-600/20 hover:bg-blue-500 transition-all"
                  >
                    Add to Vault
                  </button>
                </form>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
};

export default PillarsVault;
