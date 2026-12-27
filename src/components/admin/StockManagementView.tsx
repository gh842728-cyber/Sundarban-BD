import React, { useState, useMemo } from 'react';
import { Package, Search, AlertTriangle, Eye, EyeOff, Plus, Minus, Edit } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { Product } from '../../types';

interface StockManagementViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
  onEditProduct: (prod: Product) => void;
}

export const StockManagementView: React.FC<StockManagementViewProps> = ({
  onNotify,
  onEditProduct,
}) => {
  const { products, settings, updateProduct } = useStore();
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'all' | 'low' | 'out' | 'hidden'>('all');
  const [savingId, setSavingId] = useState<string | null>(null);
  const [draftStocks, setDraftStocks] = useState<Record<string, string>>({});

  const stats = useMemo(() => {
    const low = products.filter((p) => p.stockQuantity > 0 && p.stockQuantity <= 5).length;
    const out = products.filter((p) => p.stockQuantity <= 0).length;
    const hidden = products.filter((p) => Boolean(p.isHidden)).length;
    return { total: products.length, low, out, hidden };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.nameBn.toLowerCase().includes(q) ||
        p.nameEn.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      if (!matchSearch) return false;
      if (filterTab === 'low') return p.stockQuantity <= 5 && p.stockQuantity > 0;
      if (filterTab === 'out') return p.stockQuantity <= 0;
      if (filterTab === 'hidden') return Boolean(p.isHidden);
      return true;
    });
  }, [products, search, filterTab]);

  const handleSetStock = async (prod: Product, nextStock: number) => {
    const clamped = Math.max(0, Math.round(nextStock));
    try {
      setSavingId(prod.id);
      await updateProduct(prod.id, {
        stockQuantity: clamped,
        isAvailable: clamped > 0,
      });
      setDraftStocks((prev) => {
        const copy = { ...prev };
        delete copy[prod.id];
        return copy;
      });
      onNotify(`✓ "${prod.nameBn}" স্টক আপডেট (${clamped} ${prod.unit}) — সাথে সাথে লাইভ!`);
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'স্টক আপডেট ব্যর্থ'), 'error');
    } finally {
      setSavingId(null);
    }
  };

  const handleToggleHidden = async (prod: Product) => {
    try {
      setSavingId(prod.id);
      const nextHidden = !prod.isHidden;
      await updateProduct(prod.id, { isHidden: nextHidden });
      onNotify(
        nextHidden
          ? `"${prod.nameBn}" ওয়েবসাইট থেকে লুকানো হয়েছে।`
          : `✓ "${prod.nameBn}" এখন ওয়েবসাইটে প্রদর্শিত হচ্ছে!`
      );
    } catch (err: unknown) {
      onNotify('ত্রুটি: ' + ((err as Error)?.message || 'দৃশ্যমানতা পরিবর্তন ব্যর্থ'), 'error');
    } finally {
      setSavingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-gray-200 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-black text-base text-gray-900 flex items-center gap-2">
              <Package className="w-5 h-5 text-emerald-700" />
              <span>স্টক ম্যানেজমেন্ট (Stock &amp; Visibility)</span>
            </h3>
            <p className="text-xs text-gray-500 mt-0.5">
              এক ক্লিকে স্টক বাড়ান/কমান এবং প্রয়োজন অনুযায়ী পণ্য লুকিয়ে রাখুন বা পুনরায় দেখান।
            </p>
          </div>

          <div className="relative">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="পণ্য খুঁজুন..."
              className="pl-8 pr-3 py-1.5 text-xs border border-gray-300 rounded-xl w-full sm:w-56"
            />
            <Search className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setFilterTab('all')}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
              filterTab === 'all'
                ? 'bg-emerald-800 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            সকল ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('low')}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer flex items-center gap-1 ${
              filterTab === 'low'
                ? 'bg-amber-500 text-gray-950'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            <AlertTriangle className="w-3 h-3" />
            <span>কম স্টক ({stats.low})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('out')}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
              filterTab === 'out'
                ? 'bg-rose-600 text-white'
                : 'bg-rose-50 text-rose-700 border border-rose-200'
            }`}
          >
            স্টক শেষ ({stats.out})
          </button>
          <button
            type="button"
            onClick={() => setFilterTab('hidden')}
            className={`px-3 py-1 rounded-lg font-bold cursor-pointer ${
              filterTab === 'hidden'
                ? 'bg-slate-800 text-white'
                : 'bg-slate-100 text-slate-700 border border-slate-200'
            }`}
          >
            লুকানো ({stats.hidden})
          </button>
        </div>

        {/* Stock Rows */}
        <div className="divide-y divide-gray-100">
          {filtered.length === 0 ? (
            <p className="text-center text-xs text-gray-500 py-8">কোনো পণ্য পাওয়া যায়নি।</p>
          ) : (
            filtered.map((p) => {
              const currentDraft = draftStocks[p.id];
              const displayQty = currentDraft !== undefined ? currentDraft : String(p.stockQuantity ?? 0);
              const isBusy = savingId === p.id;
              return (
                <div
                  key={p.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
                    p.isHidden ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={p.images?.[0] || '/logo.png'}
                      alt={p.nameBn}
                      className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0"
                    />
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h4 className="font-bold text-gray-900 truncate">{p.nameBn}</h4>
                        {p.isHidden && (
                          <span className="px-1.5 py-0.5 rounded bg-slate-200 text-slate-800 font-black text-[10px]">
                            লুকানো (Hidden)
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-gray-500">
                        {p.category} • {settings.currencySymbol}{p.salePrice} / {p.unit}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <div className="flex items-center gap-1 bg-slate-50 border border-gray-200 rounded-xl p-1">
                      <button
                        type="button"
                        disabled={isBusy || (p.stockQuantity ?? 0) <= 0}
                        onClick={() => handleSetStock(p, (p.stockQuantity ?? 0) - 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                        title="১ কমান"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>

                      <input
                        type="number"
                        min="0"
                        value={displayQty}
                        onChange={(e) =>
                          setDraftStocks((prev) => ({ ...prev, [p.id]: e.target.value }))
                        }
                        className={`w-16 text-center py-1 rounded-lg border text-xs font-black tabular-nums ${
                          p.stockQuantity <= 0
                            ? 'bg-rose-50 border-rose-300 text-rose-700'
                            : p.stockQuantity <= 5
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-white border-gray-300 text-emerald-900'
                        }`}
                      />

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleSetStock(p, (p.stockQuantity ?? 0) + 1)}
                        className="w-7 h-7 rounded-lg bg-white border border-gray-200 flex items-center justify-center hover:bg-gray-100 disabled:opacity-40 cursor-pointer"
                        title="১ বাড়ান"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>

                      {currentDraft !== undefined && Number(currentDraft) !== p.stockQuantity && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleSetStock(p, Number(currentDraft) || 0)}
                          className="px-2 py-1 bg-emerald-700 text-white rounded-lg text-[11px] font-bold cursor-pointer"
                        >
                          সেভ
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleToggleHidden(p)}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                        p.isHidden
                          ? 'bg-slate-800 text-white border-slate-900'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200 hover:bg-emerald-100'
                      }`}
                      title={p.isHidden ? 'ওয়েবসাইটে দেখান' : 'ওয়েবসাইট থেকে লুকান'}
                    >
                      {p.isHidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{p.isHidden ? 'লুকানো' : 'দৃশ্যমান'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditProduct(p)}
                      className="p-1.5 text-blue-600 hover:bg-blue-50 border border-blue-200 rounded-xl cursor-pointer"
                      title="পূর্ণ এডিট"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
