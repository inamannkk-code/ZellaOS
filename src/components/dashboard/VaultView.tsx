'use intelligence';

import React, { useState } from 'react';
import { 
  FolderOpen, 
  Search, 
  FileText, 
  Image as ImageIcon, 
  Download, 
  Trash2, 
  Plus, 
  FileUp, 
  CheckCircle,
  Eye
} from 'lucide-react';
import { useStore } from '@/lib/store';

export default function VaultView() {
  const { vault } = useStore();
  const [fileSearch, setFileSearch] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState(vault);
  const [dragActive, setDragActive] = useState(false);
  
  // Simulated markup gallery
  const [markups, setMarkups] = useState([
    { id: 'm1', name: 'reliance_triangle_breakout.png', size: '420 KB', date: '2026-06-19', url: '#' },
    { id: 'm2', name: 'tata_motors_ev_rally.jpg', size: '510 KB', date: '2026-06-18', url: '#' },
    { id: 'm3', name: 'nifty_futures_cooloff.png', size: '280 KB', date: '2026-06-16', url: '#' }
  ]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      const file = e.dataTransfer.files[0];
      const newFile = {
        id: `f_${Date.now()}`,
        name: file.name,
        size: `${Math.round(file.size / 1024)} KB`,
        type: file.name.split('.').pop()?.toUpperCase() || 'FILE',
        uploadedAt: new Date().toISOString().split('T')[0],
        url: '#'
      };
      setUploadedFiles(prev => [newFile, ...prev]);
    }
  };

  const filteredFiles = uploadedFiles.filter(f => 
    f.name.toLowerCase().includes(fileSearch.toLowerCase())
  );

  const deleteFile = (id: string) => {
    setUploadedFiles(prev => prev.filter(f => f.id !== id));
  };

  const deleteMarkup = (id: string) => {
    setMarkups(prev => prev.filter(m => m.id !== id));
  };

  return (
    <div className="space-y-8">
      {/* ================== SCREENSHOT VAULT ================== */}
      <div>
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Screenshot Vault</h3>
            <p className="text-[10px] text-gray-400 font-medium">Cloud synced chart markups, execution entry points, and trade reviews</p>
          </div>
          
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[11px] font-bold text-gray-600 shadow-sm transition-all">
            <Plus className="w-3.5 h-3.5 text-emerald-600" />
            <span>Upload Image</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {markups.map((m) => (
            <div key={m.id} className="bg-gray-50 border border-gray-200/80 rounded-2xl overflow-hidden shadow-xs hover:border-emerald-500/30 transition-all text-left">
              {/* Image Preview box */}
              <div className="aspect-[16/10] bg-gray-200 flex items-center justify-center relative select-none">
                <ImageIcon className="w-8 h-8 text-gray-400" />
                <span className="absolute bottom-2 right-2 text-[9px] bg-black/60 text-white px-1.5 py-0.5 rounded">
                  {m.size}
                </span>
              </div>
              <div className="p-3.5 space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <h4 className="font-bold text-xs text-gray-800 truncate">{m.name}</h4>
                  <button 
                    onClick={() => deleteMarkup(m.id)}
                    className="text-gray-400 hover:text-red-600 p-0.5 rounded hover:bg-gray-100"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex justify-between items-center text-[10px] text-gray-400 font-semibold">
                  <span>Uploaded: {m.date}</span>
                  <button className="text-emerald-700 hover:underline flex items-center gap-0.5">
                    <Eye className="w-3 h-3" /> View Full
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ================== FILE VAULT ================== */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Upload Zone */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider text-left">Statement Storage</h3>
          
          <div 
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all h-[340px] flex flex-col items-center justify-center ${
              dragActive 
                ? 'border-emerald-500 bg-emerald-50/30' 
                : 'border-gray-300 bg-gray-50/50 hover:border-gray-400/80'
            }`}
          >
            <FileUp className="w-8 h-8 text-gray-400 mb-3" />
            <p className="text-xs font-bold text-gray-700">Drag & drop files here</p>
            <p className="text-[9px] text-gray-400 mt-1 font-semibold">Supports CSV, Excel, PDF broker ledgers</p>
            
            <span className="text-[9px] text-gray-300 my-3 block font-bold">OR</span>
            
            <label className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-[10px] font-bold shadow-sm transition-all cursor-pointer">
              <span>Browse Files</span>
              <input 
                type="file" 
                className="hidden" 
                onChange={(e) => {
                  if (e.target.files && e.target.files[0]) {
                    const file = e.target.files[0];
                    setUploadedFiles(prev => [{
                      id: `f_${Date.now()}`,
                      name: file.name,
                      size: `${Math.round(file.size / 1024)} KB`,
                      type: file.name.split('.').pop()?.toUpperCase() || 'FILE',
                      uploadedAt: new Date().toISOString().split('T')[0],
                      url: '#'
                    }, ...prev]);
                  }
                }} 
              />
            </label>
          </div>
        </div>

        {/* File List */}
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6 flex flex-col h-[340px]">
          <div className="flex justify-between items-center mb-4">
            <div className="relative w-full max-w-xs">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Search storage files..."
                className="w-full pl-9 pr-4 py-2 text-xs rounded-lg glass-input bg-white"
                value={fileSearch}
                onChange={(e) => setFileSearch(e.target.value)}
              />
            </div>
            <span className="text-[10px] text-gray-400 font-semibold">{filteredFiles.length} files stored</span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-2 text-xs">
            {filteredFiles.map((f) => (
              <div 
                key={f.id} 
                className="p-3 bg-white border border-gray-200/80 rounded-xl flex items-center justify-between hover:border-emerald-500/20 transition-all"
              >
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-emerald-600 bg-emerald-50 p-1 rounded-md" />
                  <div>
                    <h4 className="font-bold text-gray-800 text-xs truncate max-w-xs md:max-w-md">{f.name}</h4>
                    <span className="text-[9px] text-gray-400 font-semibold">{f.size} • Uploaded {f.uploadedAt}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button className="p-1.5 hover:bg-gray-50 text-gray-400 hover:text-emerald-700 rounded-lg">
                    <Download className="w-4 h-4" />
                  </button>
                  <button 
                    onClick={() => deleteFile(f.id)}
                    className="p-1.5 hover:bg-gray-50 text-gray-400 hover:text-red-600 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
