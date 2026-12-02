import { useMemo, useState } from 'react';
import { ArrowUpDown, Download, RotateCcw, Search } from 'lucide-react';
import { useHadir } from '../context/HadirContext';
import { formatArabicDateTime } from '../services/dataService';

export function AttendanceLogPage() {
  const { logs, event } = useHadir();
  const [searchQuery, setSearchQuery] = useState('');
  const [officerFilter, setOfficerFilter] = useState<string>('all');
  const [gateFilter, setGateFilter] = useState<string>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  const uniqueOfficers = useMemo(() => {
    const names = new Set<string>();
    logs.forEach((entry) => names.add(entry.officerName));
    return Array.from(names);
  }, [logs]);

  const uniqueGates = useMemo(() => {
    const gates = new Set<string>();
    logs.forEach((entry) => gates.add(entry.gateName));
    return Array.from(gates);
  }, [logs]);

  const filteredLogs = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = logs.filter((entry) => {
      if (officerFilter !== 'all' && entry.officerName !== officerFilter) return false;
      if (gateFilter !== 'all' && entry.gateName !== gateFilter) return false;

      if (!query) return true;
      return (
        entry.operationNumber.toLowerCase().includes(query) ||
        entry.officerName.toLowerCase().includes(query) ||
        entry.gateName.toLowerCase().includes(query)
      );
    });

    return sortOrder === 'newest' ? filtered : [...filtered].reverse();
  }, [logs, searchQuery, officerFilter, gateFilter, sortOrder]);

  const totalFilteredPeople = useMemo(
    () => filteredLogs.reduce((sum, item) => sum + item.peopleCount, 0),
    [filteredLogs]
  );

  const hasActiveFilters =
    searchQuery.trim() !== '' || officerFilter !== 'all' || gateFilter !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setOfficerFilter('all');
    setGateFilter('all');
    setSortOrder('newest');
  };

  const handleExportCsv = () => {
    const headers = ['رقم العملية', 'اسم موظف الأمن', 'البوابة', 'وقت الدخول', 'عدد الأشخاص'];
    const rows = filteredLogs.map((entry) => [
      entry.operationNumber,
      entry.officerName,
      entry.gateName,
      formatArabicDateTime(entry.timestamp),
      String(entry.peopleCount),
    ]);

    const csvContent =
      '\uFEFF' +
      [headers, ...rows]
        .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
        .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HADIR-Attendance-Log-${event.id}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <section className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-bold text-white">سجل الحضور</h1>
          <p className="text-xs sm:text-sm text-[#9CA3AF]">
            كشف كامل بجميع عمليات الدخول المؤكدة · عرض{' '}
            <span className="font-mono tabular-nums text-white">{filteredLogs.length}</span> عملية (
            <span className="font-mono tabular-nums text-emerald-400">{totalFilteredPeople}</span>{' '}
            شخص)
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={filteredLogs.length === 0}
          className="min-h-[44px] px-4 rounded-lg bg-[#1A1D24] hover:bg-[#232833] active:scale-[0.98] disabled:opacity-50 border border-[#2E3440] text-sm font-medium text-white inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 text-[#9CA3AF]" />
          <span>تصدير CSV</span>
        </button>
      </section>

      {/* Search & Filter Toolbar */}
      <section className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg p-4 space-y-3 sm:space-y-4">
        <div className="grid grid-cols-2 md:grid-cols-12 gap-2.5 sm:gap-3">
          {/* Search Input */}
          <div className="col-span-2 md:col-span-5 relative">
            <Search
              className="w-4 h-4 text-[#7A8291] absolute top-1/2 -translate-y-1/2 right-3.5 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="بحث برقم العملية أو الاسم..."
              className="w-full h-12 sm:h-11 pr-10 pl-3.5 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none placeholder:text-[#646C7A]"
              aria-label="بحث في سجل الحضور"
            />
          </div>

          {/* Officer Filter */}
          <div className="col-span-1 md:col-span-3">
            <select
              value={officerFilter}
              onChange={(e) => setOfficerFilter(e.target.value)}
              className="w-full h-12 sm:h-11 px-3 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none"
              aria-label="تصفية حسب موظف الأمن"
            >
              <option value="all">كل الموظفين</option>
              {uniqueOfficers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </div>

          {/* Gate Filter */}
          <div className="col-span-1 md:col-span-2">
            <select
              value={gateFilter}
              onChange={(e) => setGateFilter(e.target.value)}
              className="w-full h-12 sm:h-11 px-3 rounded-lg bg-[#0A0B0D] border border-[#2C313C] text-white text-base sm:text-sm focus:border-red-500 focus:outline-none"
              aria-label="تصفية حسب البوابة"
            >
              <option value="all">كل البوابات</option>
              {uniqueGates.map((gate) => (
                <option key={gate} value={gate}>
                  {gate}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Order Toggle */}
          <div className="col-span-2 md:col-span-2">
            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="w-full min-h-[44px] px-3 rounded-lg bg-[#181B22] hover:bg-[#222630] border border-[#2C313C] text-xs font-medium text-[#E5E7EB] inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              <ArrowUpDown className="w-3.5 h-3.5 text-[#9CA3AF]" />
              <span>{sortOrder === 'newest' ? 'الأحدث أولاً' : 'الأقدم أولاً'}</span>
            </button>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between pt-2 border-t border-[#1E222B] text-xs">
            <span className="text-[#9CA3AF]">
              نتائج التصفية: <strong className="text-white font-mono">{filteredLogs.length}</strong>{' '}
              من <strong className="text-white font-mono">{logs.length}</strong>
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="min-h-[36px] px-2 text-red-400 hover:text-red-300 inline-flex items-center gap-1.5 font-medium whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>إعادة التعيين</span>
            </button>
          </div>
        )}
      </section>

      {/* Mobile Card List + Desktop High-Density Table */}
      <section className="bg-[#121418] border border-[#242832] rounded-xl sm:rounded-lg overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-10 sm:p-12 text-center space-y-3">
            <p className="text-sm font-medium text-white">
              {logs.length === 0
                ? 'لا توجد عمليات دخول مسجلة حتى الآن'
                : 'لا توجد سجلات مطابقة لمعايير البحث'}
            </p>
            <p className="text-xs text-[#8B93A1]">
              {logs.length === 0
                ? 'سيظهر هنا كل دخول مؤكد تلقائياً فور مسح رمز QR الموحد.'
                : 'جرّب تغيير كلمة البحث أو إعادة تعيين الفلاتر.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="min-h-[44px] px-4 rounded-lg bg-[#1B1F27] hover:bg-[#242934] border border-[#2F3542] text-xs font-medium text-white transition-colors"
              >
                مسح الفلاتر
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Mobile Tap-Friendly List */}
            <div className="md:hidden divide-y divide-[#1D212A]">
              {filteredLogs.map((entry) => (
                <div key={entry.id} className="px-4 py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-mono tabular-nums font-semibold text-white">
                        {entry.operationNumber}
                      </span>
                      <span className="text-[#4B5262]" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-[#E5E7EB] truncate">{entry.officerName}</span>
                    </div>
                    <p className="text-xs text-[#8B93A1] truncate">
                      {entry.gateName} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatArabicDateTime(entry.timestamp)}
                      </span>
                    </p>
                  </div>
                  <span className="font-mono tabular-nums text-xs font-semibold text-emerald-400 shrink-0">
                    {entry.peopleCount} شخص
                  </span>
                </div>
              ))}
            </div>

            {/* Desktop Data Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-right text-sm">
                <thead>
                  <tr className="border-b border-[#22262F] text-xs text-[#8B93A1] bg-[#0F1115]">
                    <th className="py-3.5 px-6 font-medium">رقم العملية</th>
                    <th className="py-3.5 px-4 font-medium">اسم موظف الأمن</th>
                    <th className="py-3.5 px-4 font-medium">البوابة</th>
                    <th className="py-3.5 px-4 font-medium">وقت الدخول</th>
                    <th className="py-3.5 px-6 font-medium text-left">عدد الأشخاص</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1D212A]">
                  {filteredLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#161920] transition-colors">
                      <td className="py-3.5 px-6 font-mono tabular-nums font-semibold text-white whitespace-nowrap">
                        {entry.operationNumber}
                      </td>
                      <td className="py-3.5 px-4 text-[#E5E7EB] whitespace-nowrap">
                        {entry.officerName}
                      </td>
                      <td className="py-3.5 px-4 text-[#9CA3AF] whitespace-nowrap">
                        {entry.gateName}
                      </td>
                      <td className="py-3.5 px-4 font-mono tabular-nums text-[#9CA3AF] whitespace-nowrap">
                        {formatArabicDateTime(entry.timestamp)}
                      </td>
                      <td className="py-3.5 px-6 font-mono tabular-nums text-emerald-400 font-semibold text-left whitespace-nowrap">
                        {entry.peopleCount} شخص
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
