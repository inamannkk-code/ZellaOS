'use intelligence';

import React from 'react';
import { 
  History, 
  Calendar, 
  Trash2, 
  CheckCircle, 
  AlertCircle,
  FileSpreadsheet,
  Plus,
  Briefcase
} from 'lucide-react';
import { useStore } from '@/lib/store';

export default function ImportHistoryView() {
  const { importBatches, deleteImportBatch } = useStore();

  const handleDelete = (id: string, fileName: string) => {
    const confirm = window.confirm(`Are you sure you want to delete the import batch "${fileName}"? This will permanently delete all trades imported in this batch.`);
    if (confirm) {
      deleteImportBatch(id);
    }
  };

  return (
    <div className="space-y-6">
      {/* ================== TITLE BAR ================== */}
      <div className="flex justify-between items-center pb-2 border-b border-gray-200/50">
        <div>
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider flex items-center gap-1.5">
            <History className="w-4 h-4 text-emerald-600" />
            Universal Statement Import History
          </h3>
          <p className="text-[10px] text-gray-400 font-semibold mt-0.5">Manage uploaded Demat CSV/Excel files and undo import batches.</p>
        </div>
        <span className="text-[10px] text-gray-400 font-bold uppercase tracking-wider">{importBatches.length} Batches Loaded</span>
      </div>

      {/* ================== BATCHES LIST ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        {importBatches.length === 0 ? (
          <div className="py-12 text-center text-gray-400 space-y-3">
            <FileSpreadsheet className="w-12 h-12 text-gray-300 mx-auto animate-pulse" />
            <h4 className="font-bold text-sm text-gray-700">No import history found</h4>
            <p className="text-xs text-gray-400 max-w-sm mx-auto font-medium">Use the Statement Importer in the Demats sidebar to upload trades from Zerodha, Dhan, Groww, Upstox, etc.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-gray-600 font-medium">
              <thead>
                <tr className="border-b border-gray-200 text-gray-400 uppercase tracking-wider text-[9px] font-bold">
                  <th className="py-3 pl-2">Uploaded Date</th>
                  <th>File Name</th>
                  <th>Execution Broker</th>
                  <th>Imported Trades</th>
                  <th>Status</th>
                  <th className="text-right pr-2">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 font-bold text-gray-700">
                {importBatches.map((batch) => (
                  <tr key={batch.id} className="hover:bg-gray-100/50 transition-colors">
                    <td className="py-4 pl-2 text-gray-400 font-medium">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-gray-400" />
                        {new Date(batch.uploadDate).toLocaleDateString('en-IN', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </td>
                    <td className="text-gray-800 font-extrabold flex items-center gap-2 py-4">
                      <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span className="truncate max-w-[200px]" title={batch.fileName}>{batch.fileName}</span>
                    </td>
                    <td>
                      <span className="flex items-center gap-1.5 text-gray-800">
                        <Briefcase className="w-3.5 h-3.5 text-indigo-500" />
                        {batch.brokerName}
                      </span>
                    </td>
                    <td className="text-emerald-700 text-sm font-black pl-4">
                      {batch.tradesCount}
                    </td>
                    <td>
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                        batch.status === 'Success' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                          : batch.status === 'Partial' 
                          ? 'bg-amber-50 text-amber-700 border-amber-100' 
                          : 'bg-red-50 text-red-700 border-red-100'
                      }`}>
                        {batch.status === 'Success' && <CheckCircle className="w-3 h-3 text-emerald-600" />}
                        {batch.status === 'Partial' && <AlertCircle className="w-3 h-3 text-amber-600" />}
                        {batch.status === 'Failed' && <AlertCircle className="w-3 h-3 text-red-600" />}
                        {batch.status}
                      </span>
                    </td>
                    <td className="text-right pr-2">
                      <button
                        onClick={() => handleDelete(batch.id, batch.fileName)}
                        className="p-1.5 hover:bg-red-50 text-gray-400 hover:text-red-600 rounded-lg transition-all"
                        title="Delete Batch & Trades"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
