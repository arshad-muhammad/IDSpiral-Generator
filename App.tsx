
import React, { useState, useEffect } from 'react';
import { Step, TemplateConfig, CSVData, Field } from './types';
import TemplateUploader from './components/TemplateUploader';
import FieldMarker from './components/FieldMarker';
import CSVUploader from './components/CSVUploader';
import Generator from './components/Generator';
import { Layout, CreditCard, Crosshair, FileSpreadsheet, PlayCircle, Settings, Trash2 } from 'lucide-react';

const STORAGE_KEY = 'spirai_id_config_v1';

const App: React.FC = () => {
  const [currentStep, setCurrentStep] = useState<Step>(Step.UPLOAD_TEMPLATES);
  const [config, setConfig] = useState<TemplateConfig>({
    frontImage: null,
    backImage: null,
    fields: [],
  });
  const [csvData, setCsvData] = useState<CSVData | null>(null);

  // Load saved configuration on mount
  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        // We only restore fields, as images might be too large for localStorage
        // or expire if they were blob URLs.
        setConfig(prev => ({ ...prev, fields: parsed.fields || [] }));
      } catch (e) {
        console.error("Failed to load saved config", e);
      }
    }
  }, []);

  // Save fields whenever they change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ fields: config.fields }));
  }, [config.fields]);

  const resetAll = () => {
    if (confirm("Are you sure you want to reset all data?")) {
      setConfig({ frontImage: null, backImage: null, fields: [] });
      setCsvData(null);
      setCurrentStep(Step.UPLOAD_TEMPLATES);
    }
  };

  const steps = [
    { id: Step.UPLOAD_TEMPLATES, label: 'Upload Templates', icon: CreditCard },
    { id: Step.MARK_FIELDS, label: 'Mark Fields', icon: Crosshair },
    { id: Step.UPLOAD_CSV, label: 'Upload CSV', icon: FileSpreadsheet },
    { id: Step.GENERATE, label: 'Generate', icon: PlayCircle },
  ];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="bg-white border-b px-6 py-4 flex items-center justify-between sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="bg-indigo-600 p-2 rounded-lg">
            <Layout className="text-white w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-gray-900 tracking-tight">
            Spirai <span className="text-indigo-600">ID Gen</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-4">
          <button 
            onClick={resetAll}
            className="flex items-center gap-2 text-sm text-gray-500 hover:text-red-600 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
            Reset
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex flex-col max-w-7xl mx-auto w-full p-6">
        {/* Progress Bar */}
        <div className="mb-8 overflow-x-auto">
          <div className="flex items-center justify-between min-w-[600px] relative">
            <div className="absolute top-1/2 left-0 w-full h-0.5 bg-gray-200 -translate-y-1/2 z-0" />
            {steps.map((step, idx) => {
              const Icon = step.icon;
              const isActive = currentStep === step.id;
              const isPast = currentStep > step.id;
              
              return (
                <div key={step.id} className="relative z-10 flex flex-col items-center gap-2">
                  <div 
                    className={`w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-300 ${
                      isActive 
                        ? 'bg-indigo-600 border-indigo-100 text-white scale-110 shadow-lg' 
                        : isPast 
                          ? 'bg-green-500 border-green-100 text-white' 
                          : 'bg-white border-gray-100 text-gray-400'
                    }`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className={`text-xs font-semibold uppercase tracking-wider ${
                    isActive ? 'text-indigo-600' : isPast ? 'text-green-600' : 'text-gray-400'
                  }`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Step Views */}
        <div className="flex-1 bg-white rounded-2xl shadow-sm border p-8">
          {currentStep === Step.UPLOAD_TEMPLATES && (
            <TemplateUploader 
              config={config} 
              onUpdate={(newConfig) => setConfig({ ...config, ...newConfig })} 
              onNext={() => setCurrentStep(Step.MARK_FIELDS)} 
            />
          )}

          {currentStep === Step.MARK_FIELDS && (
            <FieldMarker 
              config={config} 
              onUpdate={(fields) => setConfig({ ...config, fields })} 
              onBack={() => setCurrentStep(Step.UPLOAD_TEMPLATES)}
              onNext={() => setCurrentStep(Step.UPLOAD_CSV)} 
            />
          )}

          {currentStep === Step.UPLOAD_CSV && (
            <CSVUploader 
              config={config}
              onDataLoad={setCsvData}
              onBack={() => setCurrentStep(Step.MARK_FIELDS)}
              onNext={() => setCurrentStep(Step.GENERATE)}
            />
          )}

          {currentStep === Step.GENERATE && csvData && (
            <Generator 
              config={config} 
              csvData={csvData} 
              onBack={() => setCurrentStep(Step.UPLOAD_CSV)} 
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="py-4 text-center text-gray-400 text-xs border-t bg-white">
        &copy; 2024 Spirai ID Generation System. All rights reserved.
      </footer>
    </div>
  );
};

export default App;
