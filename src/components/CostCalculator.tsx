import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Calculator, ArrowLeft, Ruler, ChevronDown, Info } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

const glassTypes: { id: string; name: string; startPrice: number | null; description: string }[] = [
  { id: 'clear-10', name: 'زجاج شفاف سيكوريت 10 ملم', startPrice: 170, description: 'يبدأ من 170 ر.س/م² تقريبًا. زجاج معالج حرارياً مقاوم للصدمات، مثالي للواجهات والأبواب الداخلية.' },
  { id: 'clear-12', name: 'زجاج شفاف سيكوريت 12 ملم', startPrice: 170, description: 'يبدأ من 170 ر.س/م² تقريبًا. أكثر سماكة وأماناً، يستخدم للواجهات الخارجية والأبواب الكبيرة.' },
  { id: 'frosted-10', name: 'زجاج مثلج سيكوريت 10 ملم', startPrice: null, description: 'يُحدد بعد المعاينة المجانية. يوفر الخصوصية مع السماح بمرور الضوء، مناسب لقواطع المكاتب ودورات المياه.' },
  { id: 'double', name: 'زجاج مزدوج (عازل حراري وصوتي)', startPrice: 170, description: 'واجهات زجاجية تبدأ من 170 ر.س/م² تقريبًا. لوحين من الزجاج بينهما غاز عازل لتقليل انتقال الحرارة والصوت بشكل كبير.' },
  { id: 'tinted', name: 'زجاج سيكوريت ملون', startPrice: 170, description: 'يبدأ من 170 ر.س/م² تقريبًا. زجاج مصبوغ يقلل من وهج الشمس ويضفي لمسة جمالية، متوفر بعدة ألوان.' },
  { id: 'mirror', name: 'مرايا جدارية ديكورية', startPrice: 250, description: 'يبدأ من 250 ر.س/م² تقريبًا، والمرايا المضيئة تبدأ من 450 ر.س/م² تقريبًا. مرايا نقية وعالية الجودة تعكس الإضاءة وتعطي اتساعاً للمكان.' },
];

export default function CostCalculator() {
  const { language } = useLanguage();
  const isAr = language === 'ar';
  const [selectedGlass, setSelectedGlass] = useState(glassTypes[0].id);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedType = glassTypes.find((g) => g.id === selectedGlass) || glassTypes[0];

  const widthNum = parseFloat(width) || 0;
  const heightNum = parseFloat(height) || 0;
  const area = widthNum * heightNum;
  const estimatedStart =
    selectedType.startPrice !== null ? Math.round(area * selectedType.startPrice) : null;
  const isCalculated = area > 0;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.6 }}
      className="rg-glass-panel rounded-3xl overflow-hidden max-w-4xl mx-auto"
    >
      <div className="grid grid-cols-1 md:grid-cols-2">
        <div className="p-8 md:p-10 bg-[#1A1D24] text-[#FBF9F5] flex flex-col justify-center relative overflow-hidden">
          <div className="pointer-events-none absolute -top-20 -left-20 w-56 h-56 rounded-full bg-[#D4AF37]/15 blur-3xl" />
          <div className="w-13 h-13 bg-[#C5A059]/15 text-[#E8CF8A] flex items-center justify-center mb-6 rounded-2xl border border-[#C5A059]/40 relative z-10">
            <Calculator className="h-6 w-6" strokeWidth={1.6} />
          </div>
          <h3 className="text-2xl font-extrabold mb-3 relative z-10">
            {isAr ? 'حاسبة التكلفة التقديرية' : 'Estimated Cost Calculator'}
          </h3>
          <p className="text-[#E6DFD2]/85 mb-8 leading-relaxed text-sm relative z-10">
            {isAr
              ? 'احصل على تقدير مبدئي يبدأ من سعر المتر التقريبي. أدخل الأبعاد ونوع الزجاج المطلوب، والسعر النهائي يُحدد بعد المعاينة المجانية في كل أحياء الرياض وحسب الإكسسوارات المستخدمة.'
              : 'Get an initial estimate based on approximate starting prices per m². The final price is confirmed after a free inspection across all Riyadh districts, depending on accessories used.'}
          </p>

          <AnimatePresence mode="wait">
            {isCalculated ? (
              <motion.div
                key="result"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="bg-white/10 border border-[#C5A059]/40 p-6 rounded-2xl relative z-10"
              >
                <div className="text-xs text-[#E8CF8A] font-semibold mb-2">
                  {isAr ? 'التكلفة تبدأ من تقريبًا (ريال سعودي)' : 'Estimated Cost Starts From Approx. (SAR)'}
                </div>
                {estimatedStart !== null ? (
                  <div className="text-3xl sm:text-4xl font-extrabold text-[#E8CF8A] tabular-nums mb-2 flex items-baseline gap-2">
                    <span>{estimatedStart.toLocaleString()}</span>
                    <span className="text-lg text-white/50 font-normal">
                      {isAr ? `(${selectedType.startPrice} ر.س/م² تقريبًا)` : `(${selectedType.startPrice} SAR/m² approx.)`}
                    </span>
                  </div>
                ) : (
                  <div className="text-2xl sm:text-3xl font-extrabold text-[#E8CF8A] mb-2">
                    {isAr ? 'يُحدد بعد المعاينة المجانية' : 'Priced After Free Inspection'}
                  </div>
                )}
                <div className="text-sm text-[#E6DFD2]/85 flex justify-between">
                  <span>{isAr ? 'المساحة الإجمالية:' : 'Total Area:'}</span>
                  <span className="font-bold text-white tabular-nums">
                    {area.toFixed(2)} {isAr ? 'متر مربع' : 'm²'}
                  </span>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="placeholder"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="bg-white/5 border border-[#C5A059]/35 border-dashed p-6 rounded-2xl text-center text-[#E6DFD2]/80 text-sm relative z-10"
              >
                {isAr ? 'أدخل الأبعاد لرؤية التكلفة التقديرية' : 'Enter dimensions to calculate estimate'}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="p-8 md:p-10 bg-white/60 backdrop-blur-md">
          <div className="space-y-6">
            <div ref={dropdownRef} className="relative z-20">
              <label htmlFor="glass-type" className="block text-sm font-bold text-[#1A1D24] mb-2">
                {isAr ? 'نوع الزجاج' : 'Glass Type'}
              </label>
              <button
                id="glass-type"
                type="button"
                aria-haspopup="listbox"
                aria-expanded={isDropdownOpen}
                onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                className="w-full flex items-center justify-between rounded-xl p-3.5 text-right bg-white/80 border border-[#C5A059]/35 text-[#1A1D24] hover:border-[#C5A059] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/25 transition-colors"
              >
                <span className="truncate">{selectedType.name}</span>
                <ChevronDown className={`h-4 w-4 text-[#B59044] transition-transform shrink-0 ${isDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {isDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute top-full left-0 right-0 mt-2 bg-[#FBF9F5] rounded-2xl border border-[#C5A059]/40 shadow-xl max-h-60 overflow-y-auto z-30"
                  >
                    {glassTypes.map((type) => (
                      <div
                        key={type.id}
                        className={`p-3.5 flex items-center justify-between cursor-pointer hover:bg-[#EFE9DE] border-b border-[#C5A059]/15 last:border-0 transition-colors ${
                          selectedGlass === type.id ? 'bg-[#EFE9DE] text-[#8C6D2E] font-bold' : 'text-[#1A1D24]'
                        }`}
                        onClick={() => {
                          setSelectedGlass(type.id);
                          setIsDropdownOpen(false);
                        }}
                      >
                        <span className="text-sm">{type.name}</span>
                        <div className="relative group p-1" onClick={(e) => e.stopPropagation()}>
                          <Info className="h-4 w-4 text-[#B59044]" />
                          <div className="absolute top-full end-0 mt-2 hidden group-hover:block w-52 bg-[#1A1D24] text-[#FBF9F5] text-xs p-3 rounded-xl shadow-xl z-50 pointer-events-none leading-relaxed">
                            {type.description}
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="grid grid-cols-2 gap-4 relative z-10">
              <div>
                <label htmlFor="calc-width" className="block text-sm font-bold text-[#1A1D24] mb-2">
                  {isAr ? 'العرض (متر)' : 'Width (m)'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 flex items-center pointer-events-none text-[#B59044] ms-3">
                    <Ruler className="h-4 w-4" />
                  </div>
                  <input
                    id="calc-width"
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder={isAr ? 'مثال: 3.5' : 'e.g. 3.5'}
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    className="w-full rounded-xl p-3.5 ps-10 bg-white/80 border border-[#C5A059]/35 text-[#1A1D24] placeholder:text-[#8E8778] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/25 focus:border-[#C5A059] tabular-nums"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="calc-height" className="block text-sm font-bold text-[#1A1D24] mb-2">
                  {isAr ? 'الارتفاع (متر)' : 'Height (m)'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 start-0 flex items-center pointer-events-none text-[#B59044] ms-3">
                    <Ruler className="h-4 w-4" />
                  </div>
                  <input
                    id="calc-height"
                    type="number"
                    min="0"
                    step="0.1"
                    placeholder={isAr ? 'مثال: 2.8' : 'e.g. 2.8'}
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    className="w-full rounded-xl p-3.5 ps-10 bg-white/80 border border-[#C5A059]/35 text-[#1A1D24] placeholder:text-[#8E8778] focus:outline-none focus:ring-2 focus:ring-[#C5A059]/25 focus:border-[#C5A059] tabular-nums"
                  />
                </div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-[#C5A059]/20 relative z-10">
              <a
                href="#contact"
                className="rg-gold-btn w-full flex items-center justify-center gap-2 py-3.5 px-6 font-bold rounded-full group"
              >
                <span>{isAr ? 'طلب تسعيرة دقيقة' : 'Request Exact Quote'}</span>
                <ArrowLeft className="h-4 w-4 group-hover:-translate-x-1 transition-transform" />
              </a>
              <p className="text-xs text-[#524E46] text-center mt-3">
                {isAr ? '* الأسعار تقريبية وتبدأ من سعر المتر المذكور، ولا تعتبر عرض سعر نهائي؛ السعر النهائي بعد المعاينة المجانية.' : '* Approximate starting prices only; not a final quotation. Final price is confirmed after a free inspection.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
