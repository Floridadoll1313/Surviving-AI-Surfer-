import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Brain, 
  Sparkles, 
  Database, 
  History, 
  Zap, 
  Shield, 
  Users, 
  Target, 
  X,
  Cpu,
  Network,
  Lightbulb,
  Search,
  ChevronRight,
  CheckCircle2,
  Circle,
  RefreshCw,
  Loader2,
  AlertCircle,
  Play,
  Download
} from 'lucide-react';
import { GameState, AIStage, AIKnowledgePiece, Contestant, PillarAsset } from '../types';
import { AI_STAGES } from '../gameConstants';
import { GoogleGenAI } from "@google/genai";

interface AILabProps {
  gameState: GameState;
  onClose: () => void;
  onTrainCharacter: (contestantId: string, assetIds: string[]) => void;
  onAddAsset?: (asset: Omit<PillarAsset, 'id' | 'timestamp'>) => void;
}

const AILab: React.FC<AILabProps> = ({ gameState, onClose, onTrainCharacter, onAddAsset }) => {
  const [activeView, setActiveView] = useState<'knowledge' | 'training'>('knowledge');
  const [selectedContestantId, setSelectedContestantId] = useState<string | null>(null);
  const [selectedAssetIds, setSelectedAssetIds] = useState<string[]>([]);
  const [isTraining, setIsTraining] = useState(false);
  const [isGeneratingVideo, setIsGeneratingVideo] = useState(false);
  const [videoResultUrl, setVideoResultUrl] = useState<string | null>(null);
  const [generationStatus, setGenerationStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  const aiStageInfo = AI_STAGES[gameState.aiStage];
  const knowledgeBank = gameState.survivor.aiKnowledgeBank;
  const contentAssets = gameState.pillarsVault.filter(a => a.pillarId === 'content');
  const contestants = gameState.survivor.contestants.filter(c => c.status === 'active');

  const handleTrain = () => {
    if (!selectedContestantId || selectedAssetIds.length < 3) return;
    setIsTraining(true);
    setTimeout(() => {
      onTrainCharacter(selectedContestantId, selectedAssetIds);
      setIsTraining(false);
      setSelectedAssetIds([]);
      setSelectedContestantId(null);
    }, 3000);
  };

  const handleGenerateTrainingVideo = async () => {
    if (!selectedContestantId || selectedAssetIds.length === 0) return;
    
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
      setGenerationStatus('Synthesizing training simulation...');
      
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY! });
      const contestant = contestants.find(c => c.id === selectedContestantId);
      const assets = gameState.pillarsVault.filter(a => selectedAssetIds.includes(a.id));
      
      const prompt = `A cinematic training simulation of ${contestant?.name} (${contestant?.archetype}) on Hatteras Island. 
      The simulation incorporates elements from: ${assets.map(a => a.description).join(', ')}. 
      High-tech neural interface overlays, futuristic training environment, cinematic lighting.`;

      const config: any = {
        numberOfVideos: 1,
        resolution: '1080p',
        aspectRatio: '16:9'
      };

      const payload: any = {
        model: 'veo-3.1-fast-generate-preview',
        prompt,
        config
      };

      // Use the first selected asset as a reference frame if it's an image
      const firstImageAsset = assets.find(a => a.type === 'image');
      if (firstImageAsset) {
        setGenerationStatus('Processing reference frame...');
        const response = await fetch(firstImageAsset.url);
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

      setGenerationStatus('Generating cinematic simulation (this may take a few minutes)...');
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
        setGenerationStatus('Simulation complete!');
      }
    } catch (err: any) {
      console.error('Simulation generation error:', err);
      setError(err.message || 'Failed to generate simulation. Please try again.');
    } finally {
      setIsGeneratingVideo(false);
    }
  };

  const handleSaveSimulation = () => {
    if (!videoResultUrl || !onAddAsset) return;
    const contestant = contestants.find(c => c.id === selectedContestantId);
    onAddAsset({
      pillarId: 'content',
      year: new Date().getFullYear(),
      description: `Training Simulation: ${contestant?.name}`,
      url: videoResultUrl,
      type: 'video'
    });
    setVideoResultUrl(null);
  };

  const toggleAsset = (id: string) => {
    setSelectedAssetIds(prev => 
      prev.includes(id) ? prev.filter(a => a !== id) : [...prev, id]
    );
  };

  const categories = [
    { id: 'social', icon: Users, color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { id: 'technical', icon: Cpu, color: 'text-purple-400', bg: 'bg-purple-500/10' },
    { id: 'strategic', icon: Target, color: 'text-red-400', bg: 'bg-red-500/10' },
    { id: 'survival', icon: Shield, color: 'text-emerald-400', bg: 'bg-emerald-500/10' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-black/95 backdrop-blur-3xl"
    >
      <div className="relative w-full max-w-6xl h-[85vh] bg-[#0a0a0a] border border-blue-900/30 rounded-[3rem] shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-12 border-b border-blue-900/20 bg-gradient-to-r from-blue-900/10 to-transparent flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="w-20 h-20 rounded-3xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20 relative group">
              <Brain className="text-white w-10 h-10 group-hover:scale-110 transition-transform" />
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.5, 0.2, 0.5] }}
                transition={{ duration: 2, repeat: Infinity }}
                className="absolute inset-0 rounded-3xl bg-blue-500/50"
              />
            </div>
            <div>
              <h2 className="text-5xl font-bold text-white tracking-tighter uppercase italic leading-none">AI Evolution Lab</h2>
              <p className="text-blue-400 font-mono text-sm uppercase tracking-[0.4em] mt-2">Hatteras Island • Neural Growth Matrix</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-3 hover:bg-blue-900/20 rounded-full transition-colors text-blue-400"
          >
            <X className="w-10 h-10" />
          </button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Left: AI Stage & Evolution */}
          <div className="w-1/3 p-12 border-r border-blue-900/10 bg-black/40 flex flex-col gap-12">
            <div className="space-y-6">
              <div className="flex items-center gap-3 text-blue-400">
                <Network className="w-5 h-5" />
                <h3 className="text-xl font-bold uppercase tracking-tight">Current AI Stage</h3>
              </div>
              
              <div className="p-8 bg-blue-600/10 border border-blue-500/30 rounded-3xl text-center">
                <span className="text-[10px] text-blue-400 font-mono uppercase tracking-widest block mb-2">Stage {Object.keys(AI_STAGES).indexOf(gameState.aiStage) + 1}</span>
                <span className="text-4xl font-black text-white uppercase italic tracking-tighter">
                  {aiStageInfo.name}
                </span>
                <p className="text-xs text-blue-400/60 mt-4 leading-relaxed uppercase tracking-widest">
                  {aiStageInfo.description}
                </p>
              </div>

              <div className="space-y-3">
                <div className="flex justify-between text-[10px] font-mono uppercase tracking-widest text-blue-400/60">
                  <span>Evolution Progress</span>
                  <span>{Math.floor(gameState.evolution * 100)}%</span>
                </div>
                <div className="h-4 bg-blue-900/30 rounded-full overflow-hidden p-1 border border-blue-500/20">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${gameState.evolution * 100}%` }}
                    className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 rounded-full shadow-[0_0_15px_rgba(37,99,235,0.5)]"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-3 text-blue-400">
                <Sparkles className="w-5 h-5" />
                <h3 className="text-xl font-bold uppercase tracking-tight">Active Traits</h3>
              </div>
              <div className="grid grid-cols-1 gap-3">
                {gameState.traits.map((trait, i) => (
                  <div key={i} className="p-4 bg-white/5 border border-white/10 rounded-2xl flex items-center gap-4 group hover:border-blue-500/30 transition-all">
                    <div className="w-10 h-10 bg-blue-500/20 rounded-xl flex items-center justify-center text-blue-400">
                      <Zap className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-gray-300 uppercase italic">{trait}</span>
                  </div>
                ))}
                {gameState.traits.length === 0 && (
                  <p className="text-[10px] font-mono text-gray-600 italic uppercase tracking-widest">No traits evolved yet...</p>
                )}
              </div>
            </div>
          </div>

          {/* Right: Knowledge Bank & Memory */}
          <div className="flex-1 p-12 overflow-y-auto custom-scrollbar flex flex-col gap-12">
            <div className="flex items-center gap-4 mb-4">
              <button 
                onClick={() => setActiveView('knowledge')}
                className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all ${activeView === 'knowledge' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-gray-500 hover:text-white'}`}
              >
                Knowledge Bank
              </button>
              <button 
                onClick={() => setActiveView('training')}
                className={`px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest transition-all ${activeView === 'training' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20' : 'bg-white/5 text-gray-500 hover:text-white'}`}
              >
                Character Training
              </button>
            </div>

            {activeView === 'knowledge' ? (
              <div className="space-y-8">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-blue-400">
                    <Database className="w-5 h-5" />
                    <h3 className="text-xl font-bold uppercase tracking-tight">AI Knowledge Bank</h3>
                  </div>
                  <div className="px-4 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-full">
                    <span className="text-[10px] text-blue-400 font-mono uppercase tracking-widest font-bold">
                      {knowledgeBank.length} Pieces Collected
                    </span>
                  </div>
                </div>

                {gameState.inventory.includes('Secret AI Key') && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-8 bg-gradient-to-r from-blue-600/20 to-purple-600/20 border border-blue-500/40 rounded-[2.5rem] relative overflow-hidden mb-8"
                  >
                    <div className="absolute top-0 right-0 p-6 opacity-10">
                      <Sparkles className="w-32 h-32 text-blue-400" />
                    </div>
                    <div className="relative z-10">
                      <div className="flex items-center gap-4 mb-6">
                        <div className="w-12 h-12 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20">
                          <Brain className="text-white w-6 h-6" />
                        </div>
                        <div>
                          <h4 className="text-2xl font-bold text-white uppercase italic tracking-tighter">Secret AI Knowledge Unlocked</h4>
                          <p className="text-[10px] text-blue-400 font-mono uppercase tracking-widest">Master Level Business Elevation Protocols</p>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-4 bg-black/40 border border-blue-500/20 rounded-2xl">
                          <h5 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Neural Strategy</h5>
                          <p className="text-xs text-white/80 italic">"AI doesn't replace humans; it replaces humans who don't use AI. Elevate your business by automating the mundane."</p>
                        </div>
                        <div className="p-4 bg-black/40 border border-blue-500/20 rounded-2xl">
                          <h5 className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Growth Protocol</h5>
                          <p className="text-xs text-white/80 italic">"The secret to scaling is not more people, but more efficient agents. Your business is a neural network."</p>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {knowledgeBank.map((piece) => {
                    const category = categories.find(c => c.id === piece.category);
                    const Icon = category?.icon || Lightbulb;

                    return (
                      <motion.div
                        key={piece.id}
                        whileHover={{ scale: 1.02 }}
                        className="p-6 bg-white/5 border border-white/10 rounded-[2rem] space-y-4 group hover:border-blue-500/30 transition-all"
                      >
                        <div className="flex items-center justify-between">
                          <div className={`p-3 rounded-2xl ${category?.bg} ${category?.color}`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <span className="text-[10px] font-mono text-gray-500 uppercase tracking-widest">
                            {new Date(piece.timestamp).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="text-xl font-bold text-white uppercase italic tracking-tight">{piece.title}</h4>
                        <p className="text-xs text-gray-400 leading-relaxed uppercase tracking-widest">
                          {piece.description}
                        </p>
                      </motion.div>
                    );
                  })}
                  {knowledgeBank.length === 0 && (
                    <div className="col-span-2 p-12 border border-dashed border-blue-900/20 rounded-[2rem] text-center">
                      <Search className="w-12 h-12 text-blue-900/40 mx-auto mb-4" />
                      <p className="text-[10px] font-mono text-blue-900/60 uppercase tracking-[0.4em]">Scan for AI pieces in the realm...</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-12">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3 text-blue-400">
                    <Users className="w-5 h-5" />
                    <h3 className="text-xl font-bold uppercase tracking-tight">Character Model Training</h3>
                  </div>
                  <div className="px-4 py-1.5 bg-blue-600/20 border border-blue-500/30 rounded-full">
                    <span className="text-[10px] text-blue-400 font-mono uppercase tracking-widest font-bold">
                      {contentAssets.length} Reference Frames Available
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                  {/* Step 1: Select Character */}
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase italic tracking-widest text-white/40">Step 1: Select Character</h4>
                    <div className="grid grid-cols-1 gap-3">
                      {contestants.map(c => (
                        <button 
                          key={c.id}
                          onClick={() => setSelectedContestantId(c.id)}
                          className={`p-4 rounded-2xl border transition-all flex items-center justify-between group ${selectedContestantId === c.id ? 'bg-blue-600/20 border-blue-500 text-white' : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'}`}
                        >
                          <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-black/40 border border-white/10 flex items-center justify-center">
                              <Users className="w-6 h-6 text-blue-400" />
                            </div>
                            <div className="text-left">
                              <div className="font-bold text-sm uppercase italic">{c.name}</div>
                              <div className="text-[10px] font-mono opacity-50">{c.aiModel || 'Base Model'}</div>
                            </div>
                          </div>
                          {selectedContestantId === c.id ? <CheckCircle2 className="w-5 h-5 text-blue-400" /> : <Circle className="w-5 h-5 opacity-20" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Step 2: Select Reference Frames */}
                  <div className="space-y-6">
                    <h4 className="text-sm font-black uppercase italic tracking-widest text-white/40">Step 2: Select Reference Frames (Min 3)</h4>
                    <div className="grid grid-cols-3 gap-3">
                      {contentAssets.map(asset => (
                        <button 
                          key={asset.id}
                          onClick={() => toggleAsset(asset.id)}
                          className={`aspect-square rounded-xl border-2 overflow-hidden transition-all relative group ${selectedAssetIds.includes(asset.id) ? 'border-blue-500' : 'border-transparent opacity-60 hover:opacity-100'}`}
                        >
                          <img src={asset.url} alt={asset.description} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                          {selectedAssetIds.includes(asset.id) && (
                            <div className="absolute inset-0 bg-blue-600/40 flex items-center justify-center">
                              <CheckCircle2 className="w-8 h-8 text-white" />
                            </div>
                          )}
                        </button>
                      ))}
                      {contentAssets.length === 0 && (
                        <div className="col-span-3 p-8 border border-dashed border-white/10 rounded-2xl text-center text-gray-600">
                          No Content assets found in Vault.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="pt-8 border-t border-white/5 flex flex-col items-center gap-8">
                  <div className="text-center">
                    <div className="text-[10px] font-mono text-gray-500 uppercase tracking-[0.3em] mb-2">Training Configuration</div>
                    <div className="flex items-center gap-8">
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-bold text-white uppercase italic">LoRA Rank</span>
                        <span className="text-lg font-black text-blue-400">16</span>
                      </div>
                      <div className="w-px h-8 bg-white/10" />
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-bold text-white uppercase italic">Alpha</span>
                        <span className="text-lg font-black text-blue-400">32</span>
                      </div>
                      <div className="w-px h-8 bg-white/10" />
                      <div className="flex flex-col items-center">
                        <span className="text-xs font-bold text-white uppercase italic">Resolution</span>
                        <span className="text-lg font-black text-blue-400">1024px</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full max-w-2xl">
                    <button
                      onClick={handleGenerateTrainingVideo}
                      disabled={!selectedContestantId || selectedAssetIds.length === 0 || isGeneratingVideo}
                      className="flex-1 py-6 bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-white font-black uppercase italic tracking-tighter flex items-center justify-center gap-3 transition-all shadow-xl shadow-purple-600/20"
                    >
                      {isGeneratingVideo ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin" />
                          Synthesizing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-6 h-6" />
                          Generate Simulation
                        </>
                      )}
                    </button>
                    <button
                      onClick={handleTrain}
                      disabled={!selectedContestantId || selectedAssetIds.length < 3 || isTraining}
                      className="flex-1 py-6 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed rounded-2xl text-white font-black uppercase italic tracking-tighter flex items-center justify-center gap-3 transition-all shadow-xl shadow-blue-600/20"
                    >
                      {isTraining ? (
                        <>
                          <Loader2 className="w-6 h-6 animate-spin" />
                          Training...
                        </>
                      ) : (
                        <>
                          <Zap className="w-6 h-6" />
                          Execute Training
                        </>
                      )}
                    </button>
                  </div>

                  {isGeneratingVideo && (
                    <div className="p-4 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center gap-3 text-purple-400 font-mono text-[10px] uppercase tracking-[0.2em]">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      {generationStatus}
                    </div>
                  )}

                  {error && (
                    <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl flex items-center gap-3 text-red-400 text-[10px] font-mono uppercase tracking-[0.2em]">
                      <AlertCircle className="w-4 h-4" />
                      {error}
                    </div>
                  )}

                  {videoResultUrl && (
                    <motion.div 
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="w-full max-w-2xl space-y-4"
                    >
                      <div className="aspect-video rounded-2xl overflow-hidden border border-white/10 bg-black relative group">
                        <video 
                          src={videoResultUrl} 
                          controls 
                          autoPlay 
                          loop 
                          className="w-full h-full object-contain"
                        />
                      </div>
                      <div className="flex items-center gap-4">
                        <button 
                          onClick={() => setVideoResultUrl(null)}
                          className="flex-1 py-4 bg-white/5 hover:bg-white/10 rounded-xl text-white font-bold uppercase text-xs transition-all"
                        >
                          Discard
                        </button>
                        <button 
                          onClick={handleSaveSimulation}
                          className="flex-1 py-4 bg-emerald-600 hover:bg-emerald-500 rounded-xl text-white font-black uppercase italic tracking-tighter flex items-center justify-center gap-3 transition-all shadow-xl shadow-emerald-600/20"
                        >
                          Save to Vault
                          <Download className="w-5 h-5" />
                        </button>
                      </div>
                    </motion.div>
                  )}

                  <p className="text-[10px] font-mono text-gray-600 uppercase tracking-widest">
                    Requires minimum 3 reference frames for training, or 1 for simulation generation.
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-8">
              <div className="flex items-center gap-3 text-blue-400">
                <History className="w-5 h-5" />
                <h3 className="text-xl font-bold uppercase tracking-tight">Neural Memory Bank</h3>
              </div>
              <div className="flex flex-wrap gap-3">
                {gameState.memory.map((mem, i) => (
                  <div key={i} className="px-6 py-3 bg-white/5 border border-white/10 rounded-full text-[10px] font-mono uppercase tracking-widest text-gray-400 hover:text-blue-400 hover:border-blue-500/30 transition-all cursor-default">
                    {mem}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-8 bg-black/60 border-t border-blue-900/20 flex justify-center">
          <div className="flex items-center gap-4 text-blue-500/40 text-[10px] font-mono uppercase tracking-[0.5em]">
            <Sparkles className="w-4 h-4" />
            <span>AI Learning is a Constant Evolution</span>
            <Sparkles className="w-4 h-4" />
          </div>
        </div>
      </div>
    </motion.div>
  );
};

export default AILab;
