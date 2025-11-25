import React, { useState, useEffect } from 'react';
import { ImageUploader } from './components/ImageUploader';
import { ComparisonSlider } from './components/ComparisonSlider';
import { Button } from './components/Button';
import { ImageAsset, ProcessingState, UpscaleResolution } from './types';
import { upscaleImage, ensureApiKey, requestApiKey } from './services/geminiService';

const App: React.FC = () => {
  const [originalImage, setOriginalImage] = useState<ImageAsset | null>(null);
  const [upscaledImage, setUpscaledImage] = useState<string | null>(null);
  const [resolution, setResolution] = useState<UpscaleResolution>(UpscaleResolution.RES_2K);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [processing, setProcessing] = useState<ProcessingState>({
    isProcessing: false,
    error: null,
    progressMessage: ''
  });

  useEffect(() => {
    // Check for API key on mount
    ensureApiKey().then(setHasApiKey);
  }, []);

  const handleApiKeyRequest = async () => {
    try {
      await requestApiKey();
      // We assume it succeeded if no error, but strict check on re-render or state update
      // Re-checking immediately
      const key = await ensureApiKey();
      setHasApiKey(key);
    } catch (e) {
      console.error("API Key selection failed", e);
    }
  };

  const handleUpscale = async () => {
    if (!originalImage) return;

    // Double check key before starting high-cost operation
    const key = await ensureApiKey();
    if (!key) {
      setHasApiKey(false);
      return;
    }

    setProcessing({
      isProcessing: true,
      error: null,
      progressMessage: 'Initializing Gemini 3 Pro model...'
    });

    try {
      // Simulate progress steps for UX (since API doesn't stream progress percentage for image gen)
      const progressTimer = setInterval(() => {
        setProcessing(prev => {
          if (prev.progressMessage === 'Initializing Gemini 3 Pro model...') return { ...prev, progressMessage: 'Analyzing image details...' };
          if (prev.progressMessage === 'Analyzing image details...') return { ...prev, progressMessage: 'Generating high-fidelity pixels...' };
          return prev;
        });
      }, 2000);

      const resultBase64 = await upscaleImage(originalImage, resolution);
      
      clearInterval(progressTimer);
      setUpscaledImage(resultBase64);
      setProcessing({ isProcessing: false, error: null, progressMessage: '' });
    } catch (error: any) {
      setProcessing({
        isProcessing: false,
        error: error.message || 'An unexpected error occurred during upscaling.',
        progressMessage: ''
      });
      // Handle the specific "Requested entity was not found" case for API keys
      if (error.message && error.message.includes('Requested entity was not found')) {
         setHasApiKey(false);
         setProcessing(prev => ({...prev, error: "API Key invalid or expired. Please select again."}));
      }
    }
  };

  const handleReset = () => {
    setOriginalImage(null);
    setUpscaledImage(null);
    setProcessing({ isProcessing: false, error: null, progressMessage: '' });
  };

  const downloadImage = () => {
    if (!upscaledImage) return;
    const link = document.createElement('a');
    link.href = `data:image/png;base64,${upscaledImage}`;
    link.download = `lumina_upscale_${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans selection:bg-indigo-500/30">
      
      {/* Header */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-white">
                <path fillRule="evenodd" d="M9.315 7.584C12.195 3.883 16.695 1.5 21.75 1.5a.75.75 0 01.75.75c0 5.056-2.383 9.555-6.084 12.436h.001c-3.7 2.881-8.2 5.264-13.255 5.264a.75.75 0 01-.75-.75c0-5.055 2.383-9.555 6.084-12.436z" clipRule="evenodd" />
                <path d="M4.786 19.214c3.483-3.483 8.356-4.57 12.368-3.553a6.76 6.76 0 01-3.552 3.553c-1.017-4.012.07-8.885 3.553-12.368L4.786 19.214z" />
              </svg>
            </div>
            <span className="font-bold text-xl tracking-tight">Lumina<span className="text-indigo-400">Upscale</span></span>
          </div>
          
          <div className="flex items-center gap-4">
            {!hasApiKey ? (
               <Button variant="outline" onClick={handleApiKeyRequest} className="text-xs sm:text-sm h-9">
                 Connect AI Studio
               </Button>
            ) : (
              <div className="flex items-center gap-2 text-xs text-emerald-400 font-medium bg-emerald-400/10 px-3 py-1.5 rounded-full border border-emerald-400/20">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Gemini Pro Connected
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl mx-auto px-4 w-full py-8 sm:py-12">
        
        {/* Intro / Empty State */}
        {!originalImage && (
          <div className="max-w-2xl mx-auto text-center mb-12 animate-fade-in-up">
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-6 bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-100 to-indigo-200">
              Reveal the Details <br/> You Didn't Know Existed
            </h1>
            <p className="text-lg text-slate-400 mb-8 leading-relaxed">
              Transform low-resolution photos into crisp, high-fidelity masterpieces using Google's advanced Gemini 3 Pro Vision model.
            </p>
            
            {!hasApiKey && (
              <div className="bg-slate-800/50 border border-indigo-500/30 p-6 rounded-xl mb-8 text-left">
                <div className="flex items-start gap-4">
                  <div className="bg-indigo-500/20 p-2 rounded-lg text-indigo-400 mt-1">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
                    </svg>
                  </div>
                  <div>
                    <h3 className="font-semibold text-white mb-1">Access Required</h3>
                    <p className="text-slate-400 text-sm mb-4">
                      This tool uses the paid <code>gemini-3-pro-image-preview</code> model. You must select a project with billing enabled.
                    </p>
                    <div className="flex flex-wrap gap-3">
                      <Button onClick={handleApiKeyRequest} className="w-full sm:w-auto">
                        Select API Key
                      </Button>
                      <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noreferrer" className="text-sm text-indigo-400 hover:text-indigo-300 underline self-center">
                        Billing Docs
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <ImageUploader onImageSelected={setOriginalImage} />
          </div>
        )}

        {/* Workflow Area */}
        {originalImage && (
          <div className="flex flex-col gap-8 animate-fade-in">
            
            {/* Toolbar */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700">
              <div className="flex items-center gap-4">
                <Button variant="outline" onClick={handleReset} disabled={processing.isProcessing} className="h-10">
                  <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 15l-3-3m0 0l3-3m-3 3h8M3 12a9 9 0 1118 0 9 9 0 01-18 0z" />
                  </svg>
                  New Image
                </Button>
                <div className="h-8 w-px bg-slate-700 hidden sm:block"></div>
                
                <div className="flex flex-col sm:flex-row gap-2 sm:items-center">
                  <span className="text-sm font-medium text-slate-400">Target Resolution:</span>
                  <div className="flex bg-slate-900 rounded-lg p-1 border border-slate-700">
                    {Object.values(UpscaleResolution).map((res) => (
                      <button
                        key={res}
                        onClick={() => setResolution(res)}
                        disabled={processing.isProcessing || !!upscaledImage}
                        className={`px-3 py-1 rounded text-sm font-medium transition-all ${
                          resolution === res 
                            ? 'bg-indigo-600 text-white shadow' 
                            : 'text-slate-400 hover:text-slate-200'
                        } ${processing.isProcessing || upscaledImage ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        {res}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex gap-3 w-full sm:w-auto">
                {!upscaledImage ? (
                  <Button 
                    onClick={handleUpscale} 
                    isLoading={processing.isProcessing}
                    disabled={!hasApiKey}
                    className="w-full sm:w-auto"
                  >
                    {!hasApiKey ? 'Connect API Key' : 'Start Upscale'}
                  </Button>
                ) : (
                  <Button onClick={downloadImage} variant="primary" className="w-full sm:w-auto animate-pulse-soft">
                    <svg className="w-4 h-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                    </svg>
                    Download Result
                  </Button>
                )}
              </div>
            </div>

            {/* Error Display */}
            {processing.error && (
              <div className="bg-red-500/10 border border-red-500/50 text-red-200 p-4 rounded-xl flex items-center gap-3">
                <svg className="w-5 h-5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <span>{processing.error}</span>
                {processing.error.includes("API Key") && (
                   <button onClick={handleApiKeyRequest} className="underline hover:text-white ml-auto text-sm">Retry Key Selection</button>
                )}
              </div>
            )}

            {/* Loading Indicator */}
            {processing.isProcessing && (
              <div className="flex flex-col items-center justify-center py-12 animate-pulse">
                <div className="w-16 h-16 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mb-4"></div>
                <p className="text-lg font-medium text-indigo-300">{processing.progressMessage}</p>
                <p className="text-sm text-slate-500 mt-2">This may take up to 30 seconds for high resolution.</p>
              </div>
            )}

            {/* Viewer Area */}
            {!processing.isProcessing && (
              <div className="rounded-2xl overflow-hidden border border-slate-700 bg-slate-900 shadow-2xl">
                 {upscaledImage ? (
                   <ComparisonSlider 
                     beforeImage={`data:${originalImage.mimeType};base64,${originalImage.data}`}
                     afterImage={upscaledImage}
                   />
                 ) : (
                    <div className="relative">
                      <div className="absolute top-4 left-4 z-10 bg-black/60 backdrop-blur text-white px-3 py-1 rounded text-xs uppercase tracking-wider font-bold">Original Preview</div>
                      <img 
                        src={`data:${originalImage.mimeType};base64,${originalImage.data}`} 
                        className="w-full h-auto max-h-[70vh] object-contain mx-auto" 
                        alt="Original Upload" 
                      />
                    </div>
                 )}
              </div>
            )}

          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-6 mt-8">
        <div className="max-w-6xl mx-auto px-4 text-center text-slate-500 text-sm">
          <p>Powered by Gemini 3 Pro Vision. Images are processed securely and not stored.</p>
        </div>
      </footer>
    </div>
  );
};

export default App;