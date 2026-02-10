
import React, { useState } from 'react';
import { CSVData, TemplateConfig } from '../types';
import { Upload, FileText, ChevronLeft, ChevronRight, AlertCircle, CheckCircle2 } from 'lucide-react';

interface Props {
  config: TemplateConfig;
  onDataLoad: (data: CSVData) => void;
  onBack: () => void;
  onNext: () => void;
}

const CSVUploader: React.FC<Props> = ({ config, onDataLoad, onBack, onNext }) => {
  const [data, setData] = useState<CSVData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      parseCSV(content);
    };
    reader.readAsText(file);
  };

  const parseCSV = (content: string) => {
    try {
      const lines = content.split('\n').map(l => l.trim()).filter(l => l);
      if (lines.length < 2) throw new Error("CSV must have at least a header and one row.");

      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const rows = lines.slice(1).map(line => {
        const values = line.split(',');
        const obj: Record<string, string> = {};
        headers.forEach((header, i) => {
          obj[header] = values[i]?.trim() || '';
        });
        return obj;
      });

      // Validation: Check if all marked fields (except 'id' and 'qr' which are auto-gen) exist in CSV
      const missingFields = config.fields
        .map(f => f.name)
        .filter(name => name !== 'id' && name !== 'qr' && !headers.includes(name));

      if (missingFields.length > 0) {
        setError(`CSV missing headers for these fields: ${missingFields.join(', ')}`);
        setData(null);
      } else {
        setError(null);
        const csvData = { headers, rows };
        setData(csvData);
        onDataLoad(csvData);
      }
    } catch (err: any) {
      setError(err.message || "Failed to parse CSV file.");
      setData(null);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-gray-900">3. Upload Bulk Data</h2>
        <p className="text-gray-500 mt-2">Upload a CSV file containing your member details.</p>
      </div>

      <div className={`border-2 border-dashed rounded-2xl p-12 text-center transition-all ${
        data ? 'bg-green-50 border-green-200' : 'bg-gray-50 border-gray-300'
      }`}>
        {data ? (
          <div className="space-y-4">
            <div className="bg-white p-4 rounded-full shadow-md inline-block">
              <CheckCircle2 className="w-10 h-10 text-green-500" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900">CSV Loaded Successfully</h3>
              <p className="text-sm text-gray-500">{data.rows.length} records found.</p>
            </div>
            <button 
              onClick={() => setData(null)}
              className="text-sm font-medium text-indigo-600 hover:underline"
            >
              Choose different file
            </button>
          </div>
        ) : (
          <label className="cursor-pointer group">
            <div className="bg-white p-4 rounded-full shadow-sm inline-block mb-4 group-hover:scale-110 transition-transform">
              <Upload className="w-8 h-8 text-indigo-600" />
            </div>
            <p className="text-lg font-bold text-gray-700">Click to upload CSV</p>
            <p className="text-sm text-gray-400 mt-1">Columns must match your field names</p>
            <input type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
          </label>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 p-4 rounded-xl flex items-start gap-3 text-red-600">
          <AlertCircle className="w-5 h-5 mt-0.5 shrink-0" />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}

      {data && (
        <div className="bg-white border rounded-xl overflow-hidden shadow-sm">
          <div className="bg-gray-50 px-4 py-3 border-b">
            <h4 className="font-bold text-xs uppercase tracking-widest text-gray-400">Data Preview (First 3 rows)</h4>
          </div>
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50/50">
              <tr>
                {data.headers.map(h => <th key={h} className="px-4 py-2 border-r last:border-r-0 font-semibold">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.slice(0, 3).map((row, i) => (
                <tr key={i} className="border-t">
                  {data.headers.map(h => <td key={h} className="px-4 py-2 border-r last:border-r-0 text-gray-600">{row[h]}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex justify-center gap-4 pt-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 px-6 py-3 text-gray-600 font-bold"
        >
          <ChevronLeft className="w-5 h-5" />
          Back to Marking
        </button>
        <button
          disabled={!data}
          onClick={onNext}
          className={`flex items-center gap-2 px-10 py-3 rounded-xl font-bold transition-all shadow-lg ${
            data 
              ? 'bg-indigo-600 text-white hover:bg-indigo-700 scale-105' 
              : 'bg-gray-100 text-gray-400'
          }`}
        >
          Generate ID Cards
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export default CSVUploader;
