
import React, { useRef } from 'react';
import { TemplateConfig } from '../types';
import { Upload, Image as ImageIcon, ChevronRight } from 'lucide-react';

interface Props {
  config: TemplateConfig;
  onUpdate: (update: Partial<TemplateConfig>) => void;
  onNext: () => void;
}

const TemplateUploader: React.FC<Props> = ({ config, onUpdate, onNext }) => {
  const handleFile = (e: React.ChangeEvent<HTMLInputElement>, side: 'frontImage' | 'backImage') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        onUpdate({ [side]: event.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const isComplete = config.frontImage && config.backImage;

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-gray-900">1. Upload Your Templates</h2>
        <p className="text-gray-500 mt-2">Start by uploading the front and back design of your ID card.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Front Template */}
        <div className="space-y-4">
          <label className="block font-medium text-gray-700">Front Side Template</label>
          <div 
            className={`relative border-2 border-dashed rounded-xl overflow-hidden aspect-[85.6/53.98] transition-all flex flex-col items-center justify-center p-4 ${
              config.frontImage ? 'border-indigo-200 bg-indigo-50' : 'border-gray-300 bg-gray-50 hover:border-indigo-400'
            }`}
          >
            {config.frontImage ? (
              <>
                <img src={config.frontImage} alt="Front Template" className="absolute inset-0 w-full h-full object-contain p-2" />
                <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                  <button 
                    onClick={() => onUpdate({ frontImage: null })}
                    className="bg-white text-red-600 px-3 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center">
                <div className="bg-white p-3 rounded-full shadow-sm inline-block mb-3">
                  <Upload className="w-6 h-6 text-indigo-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">Click to upload front</p>
                <p className="text-xs text-gray-400">CR80 Standard (85.6 x 53.98 mm)</p>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={(e) => handleFile(e, 'frontImage')}
                />
              </div>
            )}
          </div>
        </div>

        {/* Back Template */}
        <div className="space-y-4">
          <label className="block font-medium text-gray-700">Back Side Template</label>
          <div 
            className={`relative border-2 border-dashed rounded-xl overflow-hidden aspect-[85.6/53.98] transition-all flex flex-col items-center justify-center p-4 ${
              config.backImage ? 'border-indigo-200 bg-indigo-50' : 'border-gray-300 bg-gray-50 hover:border-indigo-400'
            }`}
          >
            {config.backImage ? (
              <>
                <img src={config.backImage} alt="Back Template" className="absolute inset-0 w-full h-full object-contain p-2" />
                <div className="absolute inset-0 bg-black/40 opacity-0 hover:opacity-100 flex items-center justify-center transition-opacity">
                  <button 
                    onClick={() => onUpdate({ backImage: null })}
                    className="bg-white text-red-600 px-3 py-1.5 rounded-lg text-sm font-semibold"
                  >
                    Remove
                  </button>
                </div>
              </>
            ) : (
              <div className="text-center">
                <div className="bg-white p-3 rounded-full shadow-sm inline-block mb-3">
                  <Upload className="w-6 h-6 text-indigo-600" />
                </div>
                <p className="text-sm text-gray-600 mb-1">Click to upload back</p>
                <p className="text-xs text-gray-400">CR80 Standard (85.6 x 53.98 mm)</p>
                <input 
                  type="file" 
                  accept="image/*" 
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={(e) => handleFile(e, 'backImage')}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-12 flex justify-center">
        <button
          disabled={!isComplete}
          onClick={onNext}
          className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold transition-all shadow-lg ${
            isComplete 
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 scale-105' 
              : 'bg-gray-100 text-gray-400 cursor-not-allowed'
          }`}
        >
          Proceed to Marking
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default TemplateUploader;
