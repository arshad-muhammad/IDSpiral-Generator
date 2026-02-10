
import React, { useRef, useState, useEffect, useCallback } from 'react';
import { TemplateConfig, Field, FieldType, FontConfig } from '../types';
import { 
  ChevronLeft, ChevronRight, Trash2, Info, Type, ImageIcon, QrCode, X, Plus, 
  ZoomIn, ZoomOut, Eye, EyeOff, AlignLeft, AlignCenter, AlignRight, 
  Bold, Italic, Maximize2
} from 'lucide-react';

interface Props {
  config: TemplateConfig;
  onUpdate: (fields: Field[]) => void;
  onBack: () => void;
  onNext: () => void;
}

const DEFAULT_FONT: FontConfig = {
  family: 'Inter',
  color: '#000000',
  weight: 'bold',
  style: 'normal',
  align: 'center',
  autoSize: true
};

const FieldMarker: React.FC<Props> = ({ config, onUpdate, onBack, onNext }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const [zoom, setZoom] = useState(1);
  const [isPreview, setIsPreview] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [startPos, setStartPos] = useState({ x: 0, y: 0 });
  const [currentPos, setCurrentPos] = useState({ x: 0, y: 0 });
  
  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<FieldType>('text');
  const [fontConfig, setFontConfig] = useState<FontConfig>(DEFAULT_FONT);
  const [pendingRect, setPendingRect] = useState<Omit<Field, 'id' | 'name' | 'type' | 'fontConfig'> | null>(null);

  const getFieldColor = (type: FieldType) => {
    switch (type) {
      case 'qr': return '#ec4899';
      case 'image': return '#10b981';
      default: return '#4f46e5';
    }
  };

  const drawCanvas = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !config.frontImage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.src = config.frontImage;
    await new Promise(resolve => img.onload = resolve);

    const baseWidth = containerRef.current?.clientWidth || 800;
    const scale = (baseWidth / img.naturalWidth) * zoom;
    
    canvas.width = baseWidth * zoom;
    canvas.height = (img.naturalHeight * (baseWidth / img.naturalWidth)) * zoom;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Sample data for preview
    const sampleData: Record<string, string> = {
      name: "John Doe",
      designation: "Senior Engineer",
      id: "SH001",
      email: "john@example.com",
      phone: "+1 234 567 890",
      qr: "https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=SH001",
      pic: "https://i.pravatar.cc/300"
    };

    for (const field of config.fields) {
      const x = (field.x / 100) * canvas.width;
      const y = (field.y / 100) * canvas.height;
      const w = (field.width / 100) * canvas.width;
      const h = (field.height / 100) * canvas.height;

      if (isPreview) {
        if (field.type === 'text') {
          const style = field.fontConfig || DEFAULT_FONT;
          const text = sampleData[field.name] || field.name.toUpperCase();
          
          ctx.save();
          ctx.fillStyle = style.color;
          ctx.textAlign = style.align;
          ctx.textBaseline = "middle";
          
          let fontSize = style.autoSize ? Math.floor(h * 0.7) : (style.manualSize || 20) * zoom;
          ctx.font = `${style.style} ${style.weight} ${fontSize}px ${style.family}`;
          
          if (style.autoSize) {
             while (ctx.measureText(text).width > w * 0.9 && fontSize > 4) {
              fontSize -= 1;
              ctx.font = `${style.style} ${style.weight} ${fontSize}px ${style.family}`;
            }
          }

          let drawX = x + w / 2;
          if (style.align === 'left') drawX = x + (w * 0.05);
          if (style.align === 'right') drawX = x + (w * 0.95);
          
          ctx.fillText(text, drawX, y + h / 2);
          ctx.restore();
        } else {
           // Simple box for preview mode images/qr to avoid heavy async loads in live loop
           ctx.fillStyle = field.type === 'qr' ? '#ec489933' : '#10b98133';
           ctx.fillRect(x, y, w, h);
           ctx.strokeStyle = field.type === 'qr' ? '#ec4899' : '#10b981';
           ctx.strokeRect(x, y, w, h);
        }
      } else {
        // Normal Marking Mode
        const color = getFieldColor(field.type);
        ctx.strokeStyle = color;
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.strokeRect(x, y, w, h);
        ctx.setLineDash([]);

        ctx.fillStyle = color;
        const labelText = `${field.name.toUpperCase()} (${field.type})`;
        ctx.font = `bold ${Math.max(10, 10 * zoom)}px Inter`;
        const textMetrics = ctx.measureText(labelText);
        ctx.fillRect(x, y - (20 * zoom), textMetrics.width + (10 * zoom), 20 * zoom);
        
        ctx.fillStyle = '#ffffff';
        ctx.fillText(labelText, x + (5 * zoom), y - (7 * zoom));
      }
    }

    if (isDrawing) {
      const x = Math.min(startPos.x, currentPos.x);
      const y = Math.min(startPos.y, currentPos.y);
      const w = Math.abs(currentPos.x - startPos.x);
      const h = Math.abs(currentPos.y - startPos.y);
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 5]);
      ctx.strokeRect(x, y, w, h);
    }
  }, [config.frontImage, config.fields, currentPos, isDrawing, zoom, isPreview]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  const getMousePos = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    if (pendingRect || isPreview) return;
    const pos = getMousePos(e);
    setStartPos(pos);
    setCurrentPos(pos);
    setIsDrawing(true);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDrawing) return;
    setCurrentPos(getMousePos(e));
  };

  const handleMouseUp = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (!canvas) return;
    const x = Math.min(startPos.x, currentPos.x);
    const y = Math.min(startPos.y, currentPos.y);
    const w = Math.abs(currentPos.x - startPos.x);
    const h = Math.abs(currentPos.y - startPos.y);
    if (w < 10 || h < 10) return;
    setPendingRect({
      x: (x / canvas.width) * 100,
      y: (y / canvas.height) * 100,
      width: (w / canvas.width) * 100,
      height: (h / canvas.height) * 100
    });
  };

  const addField = () => {
    if (!pendingRect || !fieldName) return;
    const newField: Field = {
      ...pendingRect,
      id: Math.random().toString(36).substr(2, 9),
      name: fieldName.toLowerCase().trim(),
      type: fieldType,
      fontConfig: fieldType === 'text' ? fontConfig : undefined
    };
    onUpdate([...config.fields, newField]);
    setPendingRect(null);
    setFieldName('');
    setFieldType('text');
    setFontConfig(DEFAULT_FONT);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">2. Mark Dynamic Fields</h2>
          <p className="text-sm text-gray-500">Drag to create placeholders for names, photos, or QR codes.</p>
        </div>
        <div className="flex items-center gap-3 bg-white p-2 rounded-xl border shadow-sm">
          <button onClick={() => setZoom(z => Math.max(0.5, z - 0.25))} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <ZoomOut className="w-5 h-5" />
          </button>
          <span className="text-xs font-bold text-gray-400 w-12 text-center">{Math.round(zoom * 100)}%</span>
          <button onClick={() => setZoom(z => Math.min(3, z + 0.25))} className="p-2 hover:bg-gray-100 rounded-lg text-gray-600">
            <ZoomIn className="w-5 h-5" />
          </button>
          <div className="w-px h-6 bg-gray-200 mx-1" />
          <button 
            onClick={() => setIsPreview(!isPreview)}
            className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-all ${isPreview ? 'bg-indigo-600 text-white shadow-md' : 'bg-gray-50 text-gray-600 hover:bg-gray-100'}`}
          >
            {isPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            <span className="text-xs font-bold">{isPreview ? 'Edit Markers' : 'Live Preview'}</span>
          </button>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        <div ref={containerRef} className="flex-1 border bg-gray-100 rounded-2xl overflow-auto shadow-inner min-h-[500px] relative custom-scrollbar">
          <div className="flex items-center justify-center p-8 min-w-full min-h-full">
             <canvas 
              ref={canvasRef}
              onMouseDown={handleMouseDown}
              onMouseMove={handleMouseMove}
              onMouseUp={handleMouseUp}
              className={`block shadow-2xl transition-all ${isPreview ? 'cursor-default' : 'cursor-crosshair'}`}
            />
          </div>

          {pendingRect && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-[100] backdrop-blur-sm">
              <div className="bg-white p-6 rounded-3xl shadow-2xl w-full max-w-lg border border-gray-100 animate-in zoom-in-95 duration-200">
                <div className="flex justify-between items-center mb-6">
                  <h3 className="text-xl font-bold text-gray-900">Configure New Field</h3>
                  <button onClick={() => setPendingRect(null)} className="text-gray-400 hover:text-gray-600 bg-gray-100 p-2 rounded-full">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-3">
                    {(['text', 'image', 'qr'] as FieldType[]).map(type => (
                      <button 
                        key={type}
                        onClick={() => setFieldType(type)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all ${fieldType === type ? 'border-indigo-600 bg-indigo-50 text-indigo-600' : 'border-gray-100 bg-white text-gray-400 hover:border-gray-200'}`}
                      >
                        {type === 'text' && <Type className="w-6 h-6" />}
                        {type === 'image' && <ImageIcon className="w-6 h-6" />}
                        {type === 'qr' && <QrCode className="w-6 h-6" />}
                        <span className="text-xs font-bold uppercase">{type}</span>
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold text-gray-400 uppercase tracking-widest mb-2">CSV Column Mapping</label>
                      <input 
                        autoFocus
                        type="text"
                        placeholder="e.g. name, pic_url, designation..."
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 outline-none font-bold"
                        value={fieldName}
                        onChange={(e) => setFieldName(e.target.value)}
                      />
                    </div>

                    {fieldType === 'text' && (
                      <div className="bg-gray-50 p-5 rounded-2xl space-y-4">
                         <div className="flex items-center justify-between mb-2">
                           <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Typography Settings</span>
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                            <select 
                              className="bg-white border rounded-lg px-3 py-2 text-sm font-medium"
                              value={fontConfig.family}
                              onChange={(e) => setFontConfig({...fontConfig, family: e.target.value})}
                            >
                              <option value="Inter">Inter (Sans)</option>
                              <option value="Arial">Arial</option>
                              <option value="Times New Roman">Times New Roman</option>
                              <option value="Courier New">Monospace</option>
                            </select>
                            <div className="flex items-center gap-2 bg-white border rounded-lg p-1">
                               <input 
                                  type="color" 
                                  className="w-10 h-8 border-none bg-transparent cursor-pointer"
                                  value={fontConfig.color}
                                  onChange={(e) => setFontConfig({...fontConfig, color: e.target.value})}
                               />
                               <span className="text-xs font-bold text-gray-400">{fontConfig.color.toUpperCase()}</span>
                            </div>
                         </div>
                         <div className="flex items-center gap-2">
                            <button 
                              onClick={() => setFontConfig({...fontConfig, weight: fontConfig.weight === 'bold' ? 'normal' : 'bold'})}
                              className={`p-2 rounded-lg border ${fontConfig.weight === 'bold' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600'}`}
                            >
                              <Bold className="w-4 h-4" />
                            </button>
                            <button 
                               onClick={() => setFontConfig({...fontConfig, style: fontConfig.style === 'italic' ? 'normal' : 'italic'})}
                               className={`p-2 rounded-lg border ${fontConfig.style === 'italic' ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600'}`}
                            >
                              <Italic className="w-4 h-4" />
                            </button>
                            <div className="flex bg-white border rounded-lg p-1 ml-auto">
                               <button 
                                  onClick={() => setFontConfig({...fontConfig, align: 'left'})}
                                  className={`p-1.5 rounded-md ${fontConfig.align === 'left' ? 'bg-gray-200 text-indigo-600' : 'text-gray-400'}`}
                               >
                                  <AlignLeft className="w-4 h-4" />
                               </button>
                               <button 
                                  onClick={() => setFontConfig({...fontConfig, align: 'center'})}
                                  className={`p-1.5 rounded-md ${fontConfig.align === 'center' ? 'bg-gray-200 text-indigo-600' : 'text-gray-400'}`}
                               >
                                  <AlignCenter className="w-4 h-4" />
                               </button>
                               <button 
                                  onClick={() => setFontConfig({...fontConfig, align: 'right'})}
                                  className={`p-1.5 rounded-md ${fontConfig.align === 'right' ? 'bg-gray-200 text-indigo-600' : 'text-gray-400'}`}
                               >
                                  <AlignRight className="w-4 h-4" />
                               </button>
                            </div>
                         </div>
                         <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 text-sm font-medium text-gray-600 cursor-pointer">
                               <input 
                                  type="checkbox" 
                                  checked={fontConfig.autoSize} 
                                  onChange={(e) => setFontConfig({...fontConfig, autoSize: e.target.checked})}
                                  className="w-4 h-4 rounded text-indigo-600"
                               />
                               Auto-scale to fit
                            </label>
                            {!fontConfig.autoSize && (
                              <input 
                                type="number" 
                                placeholder="px"
                                className="w-20 border rounded-lg px-2 py-1 text-sm ml-auto"
                                value={fontConfig.manualSize || ''}
                                onChange={(e) => setFontConfig({...fontConfig, manualSize: parseInt(e.target.value)})}
                              />
                            )}
                         </div>
                      </div>
                    )}
                  </div>

                  <button 
                    onClick={addField}
                    disabled={!fieldName}
                    className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50"
                  >
                    Confirm Field Placement
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-full lg:w-80 space-y-6">
          <div className="bg-white p-6 rounded-2xl border shadow-sm h-full flex flex-col">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center justify-between">
              <span>Layers</span>
              <span className="bg-indigo-50 text-indigo-600 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest">{config.fields.length} Active</span>
            </h3>
            
            <div className="flex-1 space-y-3 overflow-y-auto pr-2 custom-scrollbar">
              {config.fields.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-gray-100 rounded-2xl">
                   <Maximize2 className="w-10 h-10 text-gray-100 mx-auto mb-2" />
                   <p className="text-xs text-gray-400 px-4">No fields yet.<br/>Drag on the canvas to start.</p>
                </div>
              ) : (
                config.fields.map(field => (
                  <div key={field.id} className="bg-gray-50 p-3 rounded-xl border border-gray-100 flex items-center justify-between group hover:border-indigo-200 transition-all">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${
                        field.type === 'qr' ? 'bg-pink-100 text-pink-600' : 
                        field.type === 'image' ? 'bg-emerald-100 text-emerald-600' : 
                        'bg-indigo-100 text-indigo-600'
                      }`}>
                        {field.type === 'qr' ? <QrCode className="w-4 h-4" /> : 
                         field.type === 'image' ? <ImageIcon className="w-4 h-4" /> : 
                         <Type className="w-4 h-4" />}
                      </div>
                      <div>
                        <div className="text-xs font-black text-gray-900 uppercase leading-none mb-1">{field.name}</div>
                        <div className="text-[10px] text-gray-400 font-bold uppercase tracking-widest">{field.type}</div>
                      </div>
                    </div>
                    <button onClick={() => onUpdate(config.fields.filter(f => f.id !== field.id))} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="mt-6 space-y-3">
               <button
                onClick={onNext}
                disabled={config.fields.length === 0}
                className="w-full py-4 bg-indigo-600 text-white rounded-2xl font-bold shadow-lg shadow-indigo-100 hover:bg-indigo-700 disabled:bg-gray-100 disabled:text-gray-400 disabled:shadow-none transition-all"
              >
                Proceed to CSV
              </button>
              <button onClick={onBack} className="w-full py-3 text-gray-400 font-bold text-sm hover:text-gray-600 transition-all">
                Back to Templates
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FieldMarker;
