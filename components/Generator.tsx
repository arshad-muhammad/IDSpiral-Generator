
import React, { useState } from 'react';
import { TemplateConfig, CSVData } from '../types';
import { Download, Play, RefreshCw, ChevronLeft, CheckCircle, Loader2 } from 'lucide-react';
import { generateQRCode } from '../utils/qrHelper';
import { drawIDCard } from '../utils/canvasHelper';
import JSZip from 'jszip';

interface Props {
  config: TemplateConfig;
  csvData: CSVData;
  onBack: () => void;
}

const Generator: React.FC<Props> = ({ config, csvData, onBack }) => {
  const [status, setStatus] = useState<'idle' | 'processing' | 'completed' | 'error'>('idle');
  const [progress, setProgress] = useState(0);
  const [generatedCount, setGeneratedCount] = useState(0);
  const [zipUrl, setZipUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const startGeneration = async () => {
    try {
      setStatus('processing');
      setProgress(0);
      setGeneratedCount(0);
      setErrorMsg(null);
      setZipUrl(null);

      const zip = new JSZip();
      const total = csvData.rows.length;
      
      for (let i = 0; i < total; i++) {
        const row = csvData.rows[i];
        
        // 1. Generate ID (SH001, SH002...) if not present
        const memberId = row['id'] || `SH${String(i + 1).padStart(3, '0')}`;
        const profileUrl = row['profile_url'] || `https://spirai.in/member/${memberId}`;

        // 2. Generate QR if needed
        let qrImage: string | undefined;
        if (config.fields.some(f => f.name === 'qr')) {
          qrImage = await generateQRCode(profileUrl);
        }

        // 3. Prepare data mapping
        const dataMap: Record<string, string> = { 
          ...row, 
          id: memberId,
          qr: qrImage || ''
        };

        // 4. Generate Front Image
        if (config.frontImage) {
          try {
            const blob = await drawIDCard(config.frontImage, config.fields, dataMap);
            zip.file(`${memberId}_front.png`, blob);
          } catch (e) {
            console.error(`Failed to generate card for ${memberId}`, e);
          }
        }
        
        // 5. Update Progress
        setGeneratedCount(i + 1);
        setProgress(((i + 1) / total) * 100);
        
        // Small delay to keep UI responsive
        await new Promise(r => setTimeout(r, 0));
      }

      // Generate the zip file
      const content = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(content);
      setZipUrl(url);

      setStatus('completed');
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message || "An error occurred during generation.");
      setStatus('error');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">4. Process and Generate</h2>
        <p className="text-gray-500 mt-2">Ready to generate {csvData.rows.length} ID cards.</p>
      </div>

      <div className="bg-gray-50 rounded-2xl p-10 border border-gray-200 flex flex-col items-center justify-center min-h-[400px]">
        {status === 'idle' && (
          <div className="text-center space-y-6 animate-in fade-in duration-500">
            <div className="bg-indigo-100 p-6 rounded-full inline-block ring-8 ring-indigo-50">
              <Play className="w-12 h-12 text-indigo-600 ml-1" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900">Start Batch Process</h3>
              <p className="text-gray-500 max-w-sm mx-auto mt-2">
                This will process all records from your CSV and generate optimized PNG files.
              </p>
            </div>
            <button 
              onClick={startGeneration}
              className="px-10 py-4 bg-indigo-600 text-white rounded-2xl font-bold text-lg hover:bg-indigo-700 shadow-xl shadow-indigo-200 transition-all scale-100 hover:scale-105 active:scale-95"
            >
              Generate Cards
            </button>
          </div>
        )}

        {status === 'processing' && (
          <div className="w-full max-w-md space-y-8 text-center animate-in fade-in zoom-in-95">
            <div className="relative mx-auto w-20 h-20">
              <Loader2 className="w-20 h-20 text-indigo-600 animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-indigo-600">
                {Math.round(progress)}%
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-lg font-bold text-gray-900">Generating ID Cards...</h3>
              <p className="text-gray-500 font-medium">{generatedCount} of {csvData.rows.length} completed</p>
            </div>
            <div className="w-full bg-gray-200 h-3 rounded-full overflow-hidden shadow-inner">
              <div 
                className="bg-indigo-600 h-full transition-all duration-300 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-gray-400">Please do not close this tab.</p>
          </div>
        )}

        {status === 'completed' && (
          <div className="text-center space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <div className="bg-green-100 p-6 rounded-full inline-block ring-8 ring-green-50">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Generation Complete!</h3>
              <p className="text-gray-500 mt-2">Successfully processed {generatedCount} records.</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
              <button 
                onClick={() => setStatus('idle')}
                className="px-6 py-3 border border-gray-300 font-bold rounded-xl text-gray-600 hover:bg-gray-50 transition-colors"
              >
                Start Over
              </button>
              
              {zipUrl ? (
                <a 
                  href={zipUrl}
                  download="spirai_id_cards.zip"
                  className="px-8 py-3 bg-green-600 text-white font-bold rounded-xl shadow-lg shadow-green-200 hover:bg-green-700 hover:shadow-xl transition-all flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5" />
                  Download ZIP
                </a>
              ) : (
                 <button disabled className="px-8 py-3 bg-gray-300 text-white font-bold rounded-xl cursor-not-allowed">
                    Preparing Download...
                 </button>
              )}
            </div>
          </div>
        )}

        {status === 'error' && (
          <div className="text-center space-y-6 animate-in shake">
            <div className="bg-red-100 p-6 rounded-full inline-block ring-8 ring-red-50">
              <RefreshCw className="w-12 h-12 text-red-600" />
            </div>
            <div>
              <h3 className="text-xl font-bold text-red-600">Generation Failed</h3>
              <p className="text-gray-500 mt-2 max-w-md mx-auto">{errorMsg}</p>
            </div>
            <button 
              onClick={startGeneration}
              className="px-8 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-lg hover:bg-indigo-700 transition-all"
            >
              Try Again
            </button>
          </div>
        )}
      </div>

      {status !== 'processing' && (
        <div className="flex justify-center">
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-6 py-3 text-gray-500 font-bold hover:text-gray-700 transition-colors"
          >
            <ChevronLeft className="w-5 h-5" />
            Back to CSV Upload
          </button>
        </div>
      )}
    </div>
  );
};

export default Generator;
