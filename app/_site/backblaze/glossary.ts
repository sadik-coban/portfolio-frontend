import type { GlossaryCopy } from '../reports/glossary';

export type BackblazeGlossaryCategory = 'data' | 'metrics' | 'validation' | 'operations';

export interface BackblazeGlossaryTerm {
    id: string;
    category: BackblazeGlossaryCategory;
    tr: GlossaryCopy;
    en: GlossaryCopy;
    patterns: {
        tr: string[];
        en: string[];
    };
}

export const BACKBLAZE_GLOSSARY_CATEGORIES: { id: BackblazeGlossaryCategory; tr: string; en: string }[] = [
    { id: 'data', tr: 'Veri & Güvenilirlik', en: 'Data & Reliability' },
    { id: 'metrics', tr: 'Metrikler & Sıralama', en: 'Metrics & Ranking' },
    { id: 'validation', tr: 'Doğrulama & Kalibrasyon', en: 'Validation & Calibration' },
    { id: 'operations', tr: 'Operasyon & Drift', en: 'Operations & Drift' },
];

export const BACKBLAZE_GLOSSARY_TERMS: BackblazeGlossaryTerm[] = [
    {
        id: 'drive-day',
        category: 'data',
        tr: {
            title: 'Drive-day',
            alias: 'Disk-Gün Maruziyeti',
            short: 'Bir diskin bir gün boyunca çalışıp telemetri kaydettiği tek maruziyet birimi.',
            detail: 'Güvenilirlik analizinde farklı sayıda ve farklı sürelerde çalışan diskleri adil karşılaştırmak için disk adedi yerine toplam çalışma günü (drive-day) payda olarak kullanılır.',
            inReport: 'Veri HDD kapsamı: 177.793.583 drive-day, 53 kanonik model, 6.879 arıza satırı.',
        },
        en: {
            title: 'Drive-day',
            alias: 'Exposure Unit',
            short: 'One drive operating and logging telemetry for one calendar day.',
            detail: 'Reliability rates divide failures by total drive-days rather than drive counts so models deployed for different durations or fleet sizes remain directly comparable.',
            inReport: 'Data-HDD scope: 177,793,583 drive-days, 53 canonical models, 6,879 failure records.',
        },
        patterns: {
            tr: ['drive-day', 'disk-gün'],
            en: ['drive-days', 'drive-day'],
        },
    },
    {
        id: 'afr',
        category: 'data',
        tr: {
            title: 'AFR',
            alias: 'Yıllıklandırılmış Arıza Oranı',
            short: 'Drive-day başına arıza oranının 365 gün üzerinden yıllık yüzdeye çevrilmiş hali.',
            detail: 'AFR = (arıza sayısı / toplam drive-day) × 365 × 100 formülüyle hesaplanır. Bir modelin bir yıl boyunca sürekli çalışan 100 diskinden ortalama kaçının arızalanacağını gösterir.',
            inReport: 'Filo genelinde AFR %1,412 (%95 GA %1,379 - %1,446); kabaca her 25.846 drive-day için bir arıza.',
        },
        en: {
            title: 'AFR',
            alias: 'Annualized Failure Rate',
            short: 'Failures per drive-day scaled over 365 days as an annual percentage.',
            detail: 'Computed as (failures / total drive-days) × 365 × 100. Expresses roughly how many drives out of 100 running continuously for a year would be expected to fail.',
            inReport: 'Fleet-wide AFR is 1.412% (95% CI 1.379% - 1.446%), roughly one failure per 25,846 drive-days.',
        },
        patterns: {
            tr: ['AFR'],
            en: ['AFR'],
        },
    },
    {
        id: 'smart',
        category: 'data',
        tr: {
            title: 'S.M.A.R.T.',
            alias: 'Disk Sağlık Telemetrisi',
            short: 'Disklerin kendi içinde tuttuğu donanım sayaçları; ham değer kötüleştikçe artar, normalize değer üretici skorudur.',
            detail: 'Yeniden tahsis edilen sektörler (5), düzeltilemeyen/bekleyen sektörler (187, 197, 198) ve çalışma saati (9) gibi sensörlerden oluşur. Üreticiye bağlı olarak bazı sayaçlar hiç raporlanmaz; eksik değer sıfır anlamına gelmez.',
            inReport: 'SMART 187 doluluğu yalnızca %33,83; 6.879 arıza satırının %21,30 kadarında kritik sayaçlar hiç sıfırın üstüne çıkmadı.',
        },
        en: {
            title: 'S.M.A.R.T.',
            alias: 'Self-Monitoring Telemetry',
            short: 'Drive self-monitoring counters; raw values rise as a drive deteriorates while normalised values are vendor health scores.',
            detail: 'Covers hardware signals such as reallocated sectors (5), uncorrectable/pending sectors (187, 197, 198), and power-on hours (9). Availability depends on vendor, so missing values do not mean zero.',
            inReport: 'SMART 187 fill rate is only 33.83%; 21.30% of the 6,879 failure records never showed any critical counter above zero.',
        },
        patterns: {
            tr: ['SMART'],
            en: ['SMART'],
        },
    },
    {
        id: 'oe',
        category: 'data',
        tr: {
            title: 'O/E Oranı',
            alias: 'Gözlenen / Beklenen Oran',
            short: 'Bir ayda gerçekleşen arıza sayısının, o ayın model karışımına göre beklenen arıza sayısına oranı.',
            detail: 'O/E = 1,00 beklenen tempoda arıza demektir. Her modelin tüm dönemdeki oranı o ayın aktif disk karışımına uygulandığı için, sadece filoya yeni model girmesinden kaynaklanan farkları ayrıştırır.',
            inReport: '18 ayın 10 tanesinde %95 aralığı 1 değerini dışlıyor: Aralık 2025 O/E 0,369, Nisan 2026 O/E 1,777.',
        },
        en: {
            title: 'O/E Ratio',
            alias: 'Observed / Expected Ratio',
            short: 'Monthly observed failures divided by failures expected from that month’s drive-model mix.',
            detail: 'An O/E of 1.00 matches the fleet’s period baseline after adjusting for which models were active that month, separating genuine regime shifts from fleet-composition changes.',
            inReport: 'In 10 of 18 months the 95% CI excludes 1: Dec 2025 O/E is 0.369, Apr 2026 O/E is 1.777.',
        },
        patterns: {
            tr: ['O/E'],
            en: ['O/E'],
        },
    },
    {
        id: 'poisson-ci',
        category: 'data',
        tr: {
            title: 'Poisson Güven Aralığı (Byar)',
            alias: 'Nadir Olay Aralığı',
            short: 'Nadir arıza sayıları için oran belirsizliğini ölçen %95 güven aralığı; küçük sayılarda kesin sınırlar, büyüklerde Byar yaklaşımı.',
            detail: 'Az sayıda arıza gözlenen model veya aylarda tek bir nokta oranı yanıltıcı olur. Poisson aralığı, normal dağılımın simetrisini varsaymadan AFR ve aylık O/E çevresindeki örnekleme belirsizliğini ölçer.',
            inReport: 'Her AFR ve aylık O/E değerinin yanında, raporlama eşiğiyle (en az 10.000 drive-day ve dönem sonunda en az 60 disk) birlikte kullanıldı.',
        },
        en: {
            title: 'Poisson CI (Byar)',
            alias: 'Rare-Event Rate Interval',
            short: '95% confidence interval for rare failure counts using exact limits for small counts and Byar’s approximation above.',
            detail: 'Point failure rates from small exposure counts swing wildly. Poisson intervals quantify sampling uncertainty around AFR and monthly O/E ratios without assuming Gaussian symmetry.',
            inReport: 'Used on every AFR and monthly O/E figure, alongside the reporting threshold (at least 10,000 drive-days and 60 drives at period end).',
        },
        patterns: {
            tr: ['Poisson %95 güven aralığı', 'Byar yaklaşımı', 'Poisson bandına', 'Poisson aralığıyla'],
            en: ['Poisson 95% confidence interval', "Byar's approximation", 'Poisson band', 'Poisson interval'],
        },
    },
    {
        id: 'pr-auc',
        category: 'metrics',
        tr: {
            title: 'PR-AUC',
            alias: 'Kesinlik-Duyarlılık Eğrisi Altı Alan',
            short: 'Aşırı nadir olaylarda modelin gerçek arızaları en üst skorlarda ne kadar iyi topladığını ölçer.',
            detail: 'Rastgele sıralamanın PR-AUC değeri taban oran kadardır (Fold 5 test penceresinde ~0,00125). Milyonlarca kolay negatiften şişmediği için sınıf dengesizliği yüksek öngörücü bakım problemlerinde ana sıralama metriğidir.',
            inReport: 'Fold 5 popülasyon PR-AUC: R0-seviye 0,0254, R2 LightGBM 0,1624 (taban oranın 129,6 katı). 5 fold ortalaması 0,1126.',
        },
        en: {
            title: 'PR-AUC',
            alias: 'Precision-Recall Area Under Curve',
            short: 'Measures how well a scorer concentrates true failures at the top of the ranking under extreme rarity.',
            detail: 'A random ranking scores roughly the base rate (~0.00125 in the Fold 5 test window). Unlike ROC-AUC, PR-AUC is not inflated by millions of easy negatives, making it the primary ranking metric here.',
            inReport: 'Fold 5 population PR-AUC: R0-level 0.0254 vs R2 LightGBM 0.1624 (129.6× base rate); 5-fold mean 0.1126.',
        },
        patterns: {
            tr: ['PR-AUC'],
            en: ['PR-AUC'],
        },
    },
    {
        id: 'roc-auc',
        category: 'metrics',
        tr: {
            title: 'ROC-AUC',
            alias: 'Alıcı İşletim Karakteristiği Alanı',
            short: 'Rastgele bir pozitifin rastgele bir negatiften yüksek skor alma olasılığı.',
            detail: 'Nadir olaylarda milyonlarca kolay negatif yanlış pozitif oranını çok küçük tuttuğu için zayıf kurallar bile yüksek ROC-AUC alabilir; kesinlik düşük olsa da model olduğundan başarılı görünür.',
            inReport: 'R0-seviye kuralı 0,8499 ROC-AUC ile yüksek görünürken PR-AUC değeri yalnızca 0,0254’tür.',
        },
        en: {
            title: 'ROC-AUC',
            alias: 'Receiver Operating Characteristic AUC',
            short: 'Probability that a random positive ranks above a random negative.',
            detail: 'Under extreme class imbalance, millions of easy negatives keep the false-positive rate tiny, allowing weak rules to score high ROC-AUC despite poor precision.',
            inReport: 'R0-level reaches 0.8499 ROC-AUC while its PR-AUC is only 0.0254.',
        },
        patterns: {
            tr: ['ROC-AUC'],
            en: ['ROC-AUC'],
        },
    },
    {
        id: 'lift',
        category: 'metrics',
        tr: {
            title: 'Lift',
            alias: 'Taban Orana Göre Kat',
            short: 'Alarm verilen dilimdeki arıza oranının tüm filonun taban arıza oranına oranı.',
            detail: 'Alarm kesinliğinin taban orana bölünmesiyle bulunur. Rastgele seçime kıyasla modelin hedeflenen arızaları kaç kat yoğunlaştırdığını söyler.',
            inReport: '304 günlük replay’de Top-100 bütçesinde R2 Retrained alarm kesinliği %29,45 ve yaklaşık 292,1× lift sağlar.',
        },
        en: {
            title: 'Lift',
            alias: 'Multiple Over Base Rate',
            short: 'How many times higher the failure rate is inside the alarmed slice than across the fleet.',
            detail: 'Computed as alarm precision divided by the base rate. Quantifies concentration power independent of how rare the event is.',
            inReport: 'At Top-100 across the 304-day replay, R2 Retrained reaches 29.45% alarm precision (~292.1× lift).',
        },
        patterns: {
            tr: ['lift'],
            en: ['lift'],
        },
    },
    {
        id: 'ticket-precision',
        category: 'metrics',
        tr: {
            title: 'Bilet Kesinliği',
            alias: 'Ticket Precision',
            short: 'Aynı diske üst üste gelen alarmlar tek bilet sayıldığında, alarmın ardından 30 gün içinde gerçekten arızalanan bilet oranı.',
            detail: 'Operasyon ekibi aynı diski her gün yeniden değiştirmez; ardışık alarmlar tek iş emri (bilet) oluşturur. Bu nedenle bilet kesinliği, satır bazlı alarm kesinliğinden daha gerçekçi bir operasyon ölçüsüdür.',
            inReport: 'Top-100 bütçesinde 304 günde 2.292 bilet açıldı ve %44,2’si doğru çıktı (R0 kuralında %26,6).',
        },
        en: {
            title: 'Ticket Precision',
            alias: 'Episode-Level Precision',
            short: 'Share of deduplicated drive tickets (consecutive alarms merged per drive) whose drive really fails within 30 days of an alarm.',
            detail: 'An operations team does not replace the same drive twice on consecutive days. Merging consecutive alarms into one ticket reflects true dispatch precision.',
            inReport: 'At Top-100 over 304 days, 2,292 tickets were opened with 44.2% precision (vs 26.6% for R0).',
        },
        patterns: {
            tr: ['bilet kesinliği', 'doğru çıkan biletlerin payı'],
            en: ['ticket precision', 'share of tickets that proved correct'],
        },
    },
    {
        id: 'lead-time',
        category: 'metrics',
        tr: {
            title: 'Medyan Öncülük Süresi',
            alias: 'Median Lead Time',
            short: 'Yakalanan arızalarda ilk alarm ile arıza günü arasında geçen ortanca gün sayısı.',
            detail: 'Diski plansız çökmeden önce değiştirmek için ekibe ne kadar zaman kaldığını gösterir. Yalnızca yakalanan arızalarda ölçüldüğü ve 30 günlük etiketle sınırlı olduğu için tek başına öngörü gücü sayılmaz.',
            inReport: 'R2 Retrained Top-100 bütçesinde medyan 18 gün.',
        },
        en: {
            title: 'Median Lead Time',
            alias: 'Warning Horizon',
            short: 'Median days between first alarm and actual failure among caught failures.',
            detail: 'Indicates how much runway operators get before unplanned failure. Because it is computed only on caught failures and capped at 30 days by the label, it is not a standalone measure of foresight.',
            inReport: '18 days median lead time for R2 Retrained at Top-100.',
        },
        patterns: {
            tr: ['Medyan öncülük süresi', 'öncülük süresi'],
            en: ['Median lead time', 'lead time'],
        },
    },
    {
        id: 'embargo',
        category: 'validation',
        tr: {
            title: 'Ambargo',
            alias: 'Tampon Zaman Boşluğu',
            short: 'İleriye bakan etiketlerde aynı arızanın hem eğitimde hem testte yer almasını önleyen zaman boşluğu.',
            detail: 'Etiket sonraki 30 güne baktığı için eğitimin son günündeki satır, test penceresindeki arızadan bilgi taşıyabilir. Eğitim ile test arasına en az ufuk kadar boşluk koymak bu sızıntıyı kapatır.',
            inReport: '5 fold’un tamamında boşluk 30-31 gün ve kod iki tarafta ortak arıza olmadığını assert ediyor.',
        },
        en: {
            title: 'Embargo',
            alias: 'Temporal Buffer Gap',
            short: 'A gap between training end and test start that stops forward-looking labels from leaking across the split.',
            detail: 'When each row looks 30 days ahead, late training rows can inherit outcomes from failures inside the test period. Leaving at least a 30-day gap prevents event overlap.',
            inReport: 'All 5 folds keep a 30-31 day gap, with code assertions confirming zero shared failure events.',
        },
        patterns: {
            tr: ['ambargo'],
            en: ['embargo'],
        },
    },
    {
        id: 'walk-forward',
        category: 'validation',
        tr: {
            title: 'Walk-Forward Backtest',
            alias: 'Genişleyen Pencereli Zamansal Test',
            short: 'Eğitim penceresi zamanla genişlerken modelin daima gelecekteki test pencerelerinde sınandığı değerlendirme.',
            detail: 'Rastgele çapraz doğrulama zaman akışını bozar. Walk-forward düzeni modelin gerçek üretimde karşılaşacağı filo ve rejim değişimlerini zaman sırasıyla test eder.',
            inReport: '5 genişleyen fold üzerinde statik (ort. PR-AUC 0,1060) ve yeniden eğitilen (0,1126) model karşılaştırıldı.',
        },
        en: {
            title: 'Walk-Forward Backtest',
            alias: 'Expanding-Window Evaluation',
            short: 'Temporal evaluation where the training window expands forward and every test window lies strictly in the future.',
            detail: 'Random cross-validation violates time ordering. Walk-forward testing exposes the model to real fleet turnover and monthly failure-rate shifts.',
            inReport: 'Across 5 expanding folds, static mean PR-AUC is 0.1060 vs 0.1126 for periodic retraining.',
        },
        patterns: {
            tr: ['walk-forward', 'genişleyen fold'],
            en: ['walk-forward', 'expanding folds'],
        },
    },
    {
        id: 'subsampling',
        category: 'validation',
        tr: {
            title: 'Alt Örnekleme',
            alias: 'Negatif Alt Örnekleme',
            short: 'Tüm pozitifleri tutup çok büyük negatif sınıfın bilinen bir oranını eğitime alma yöntemi.',
            detail: 'Sentetik örnek üreten SMOTE yerine gerçek negatiflerin bilinen bir payı (β = 0,02) alınır. Oran bilindiği için ham olasılıklar kapalı formülle geri düzeltilebilir ve test metrikleri ağırlıkla popülasyona taşınır.',
            inReport: 'Negatiflerin %2’si tutuldu (3.329.685 panel satırı); tüm değerlendirme metrikleri negatif ağırlığı 50 ile popülasyon düzeyinde hesaplandı.',
        },
        en: {
            title: 'Subsampling',
            alias: 'Negative Subsampling',
            short: 'Keeping all positive rows while sampling a known fraction of the massive negative class for training.',
            detail: 'Unlike SMOTE, subsampling avoids synthetic rows and preserves an exact mathematical link (β = 0.02) back to population probabilities and weighted evaluation metrics.',
            inReport: 'Kept 2% of negatives (weight 50 in population-level metrics); 3,329,685 panel rows.',
        },
        patterns: {
            tr: ['alt örnekleme', 'alt örneklemenin'],
            en: ['subsampling', 'subsampled'],
        },
    },
    {
        id: 'prior-correction',
        category: 'validation',
        tr: {
            title: 'Dal Pozzolo Prior Düzeltmesi',
            alias: 'Kapalı Formüllü Olasılık Düzeltmesi',
            short: 'Negatif alt örnekleme nedeniyle şişen ham olasılıkları β oranıyla gerçek prior ölçeğine indiren formül.',
            detail: 'Negatifler β oranında örneklenince modelin gördüğü odds gerçek odds’un 1/β katı olur. p = β·p_s / (β·p_s − p_s + 1) dönüşümü bu kaymayı ek eğitim verisi olmadan düzeltir.',
            inReport: 'Ham tahmin/gözlenen oranı 21,237 katından β = 0,02 düzeltmesiyle 0,857 katına indi.',
        },
        en: {
            title: 'Dal Pozzolo Prior Correction',
            alias: 'Closed-Form Prior Shift Formula',
            short: 'Exact formula mapping subsampled probabilities back to the true population scale using sampling rate β.',
            detail: 'Subsampling negatives by β multiplies learned odds by 1/β. Applying p = β·p_s / (β·p_s − p_s + 1) removes the sampling distortion analytically without fitting extra parameters.',
            inReport: 'Reduced the predicted/observed ratio from 21.237× down to 0.857× at β = 0.02.',
        },
        patterns: {
            tr: ['Dal Pozzolo prior düzeltmesi', 'prior düzeltmesi'],
            en: ['Dal Pozzolo prior correction', 'prior correction'],
        },
    },
    {
        id: 'ece',
        category: 'validation',
        tr: {
            title: 'ECE',
            alias: 'Beklenen Kalibrasyon Hatası',
            short: 'Tahmin edilen olasılıklarla kutu içindeki gerçekleşen arıza oranları arasındaki ağırlıklı ortalama fark.',
            detail: 'Sıfıra yaklaştıkça modelin verdiği olasılıklar gerçekleşen frekanslarla daha iyi örtüşür. Nadir olaylarda kutular logaritmik ölçekte kurulur.',
            inReport: 'Fold 5 log-kutu ECE: prior düzeltmesi 0,000237, izotonik eklenince 0,000276.',
        },
        en: {
            title: 'ECE',
            alias: 'Expected Calibration Error',
            short: 'Weighted average gap between predicted probabilities and observed failure rates across bins.',
            detail: 'Lower values mean predicted probabilities better match realised frequencies. Under extreme rarity, bins are spaced on a log probability scale.',
            inReport: 'Fold 5 log-binned ECE: 0.000237 after prior correction vs 0.000276 with isotonic added.',
        },
        patterns: {
            tr: ['ECE'],
            en: ['ECE'],
        },
    },
    {
        id: 'isotonic',
        category: 'validation',
        tr: {
            title: 'İzotonik Kalibrasyon',
            alias: 'Monoton Olasılık Eşleme',
            short: 'Sıralamayı bozmadan model skorlarını gerçekleşen oranlara uyduran parametresiz kalibrasyon adımı.',
            detail: 'Veri dağılımı veya taban oran aydan aya kaydığında doğrulama ayına aşırı uyum yapabilir. Bu çalışmada asıl iyileşmeyi kapalı prior formülü sağladı.',
            inReport: 'Fold 5’te ECE’yi hafifçe kötüleştirdi; diske yazılan final kalibratör örneklem dışında ölçülmedi.',
        },
        en: {
            title: 'Isotonic Calibration',
            alias: 'Monotone Probability Mapping',
            short: 'Non-parametric monotone mapping that adjusts scores toward observed rates without changing rank order.',
            detail: 'Can overfit the calibration month when the base rate shifts across time. Here the analytical prior correction already does the heavy lifting.',
            inReport: 'Slightly worsened Fold 5 ECE; the final calibrator saved to disk was never measured out of sample.',
        },
        patterns: {
            tr: ['İzotonik kalibratör', 'izotonik kalibratör', 'İzotonik adım', 'izotonik adım', 'İzotonik', 'izotonik'],
            en: ['isotonic calibrator', 'isotonic step', 'isotonic'],
        },
    },
    {
        id: 'bootstrap',
        category: 'validation',
        tr: {
            title: 'Disk Düzeyi Bootstrap',
            alias: 'Küme Yeniden Örnekleme',
            short: 'Aynı diskin tüm günlerini blok halinde yeniden örnekleyerek PR-AUC belirsizlik aralığını üretme yöntemi.',
            detail: 'Aynı diskin ardışık günleri bağımsız olmadığı için satır bazlı örnekleme aralığı yapay olarak daraltır. Yeniden örnekleme disk kimliği düzeyinde yapılır.',
            inReport: '200 disk düzeyi yeniden örnekleme ile Fold 5 R2 PR-AUC %95 GA: 0,1430 - 0,1959.',
        },
        en: {
            title: 'Drive-Level Bootstrap',
            alias: 'Cluster Resampling',
            short: 'Resampling whole drives rather than individual rows to build valid PR-AUC confidence intervals.',
            detail: 'Because consecutive days of the same drive are correlated, row-level resampling understates variance. Resampling by drive preserves within-drive dependence.',
            inReport: '200 drive-level resamples give a Fold 5 R2 PR-AUC 95% CI of 0.1430 - 0.1959.',
        },
        patterns: {
            tr: ['bootstrap'],
            en: ['bootstrap'],
        },
    },
    {
        id: 'topk-budget',
        category: 'operations',
        tr: {
            title: 'Top-K Alarm Bütçesi',
            alias: 'Sabit Kapasiteli Sıralama',
            short: 'Sabit olasılık eşiği yerine her gün ekibin bakabileceği en riskli K diski seçme kuralı.',
            detail: 'Taban oran ve rejim kaydığında sabit olasılık eşiği günlük alarm yükünü birkaç katına çıkarabilir. Top-K sıralaması iş yükünü sabit tutar ve belirsiz olasılık ölçeğine bağımlılığı azaltır.',
            inReport: 'Replay 50, 100 ve 350 alarm/gün duraklarında koşuldu; K = 100’de 4.306 olayın 1.013’ü (%23,5) yakalandı.',
        },
        en: {
            title: 'Top-K Alarm Budget',
            alias: 'Capacity-Constrained Ranking',
            short: 'Flagging the K highest-risk drives each day instead of cutting at a fixed probability threshold.',
            detail: 'Fixed thresholds let alarm volume explode when regimes shift. Ranking to a fixed daily budget K stabilizes operations and removes reliance on drifting absolute probabilities.',
            inReport: 'Replayed at K = 50, 100, and 350 alarms/day; K = 100 catches 1,013 of 4,306 events (23.5%).',
        },
        patterns: {
            tr: ['Top-K'],
            en: ['Top-K'],
        },
    },
    {
        id: 'break-even',
        category: 'operations',
        tr: {
            title: 'Başabaş Maliyet Oranı (r*)',
            alias: 'Break-Even Ratio',
            short: 'Kaçırılan bir arızanın yanlış alarma göre kaç kat pahalı olması halinde modelin net kâra geçtiği eşik.',
            detail: 'Yanlış alarm 1 birim sayıldığında r* = 1 + fp_episodes / caught formülüyle hesaplanır. Sahadaki gerçek maliyet oranı r > r* olduğu sürece modelin net tasarrufu pozitiftir.',
            inReport: 'R2 Retrained Top-100 bütçesinde r* = 2,26 (R0 kuralında 3,75).',
        },
        en: {
            title: 'Break-Even Cost Ratio (r*)',
            alias: 'Cost Threshold',
            short: 'Minimum ratio of missed-failure cost to false-alarm cost at which the scorer breaks even.',
            detail: 'With false-alarm cost normalised to 1, r* = 1 + fp_episodes / caught. Whenever the true operational cost ratio r exceeds r*, net savings are positive.',
            inReport: 'For R2 Retrained at Top-100, r* = 2.26 (vs 3.75 for the R0 rule).',
        },
        patterns: {
            tr: ['başabaş oranı', 'r*'],
            en: ['break-even ratio', 'r*'],
        },
    },
    {
        id: 'drift',
        category: 'operations',
        tr: {
            title: 'Drift (Dağılım ve Rejim Kayması)',
            alias: 'Distribution & Regime Shift',
            short: 'Zaman içinde filo bileşiminin (20+ TB diskler) ve aylık arıza temposunun değişmesi.',
            detail: 'Üretimde veriler durağan kalmaz; yeni modeller devreye girer ve aylık arıza oranı oynar. Etiket 30 gün gecikmeli geldiği için anlık kontroller (model karışımı, sabit eşikte alarm yükü) ile gecikmeli kontroller (aylık O/E, Precision@K) ayrı izlenmelidir.',
            inReport: '≥20 TB payı %12,4’ten %27,4’e çıktı; sabit eşikte Nisan 2026 alarm yükü bütçenin 1,98 katına fırlayacaktı.',
        },
        en: {
            title: 'Drift',
            alias: 'Distribution & Regime Shift',
            short: 'Changes over time in fleet composition (≥20 TB drives) and monthly failure intensity.',
            detail: 'Production data is not stationary: new models enter and the monthly failure rate moves. Because labels arrive 30 days late, monitoring must separate immediate checks (model mix, fixed-threshold alarm load) from delayed checks (monthly O/E and Precision@K).',
            inReport: '≥20 TB share grew from 12.4% to 27.4%; a fixed threshold would have pushed Apr 2026 alarm load to 1.98× budget.',
        },
        patterns: {
            tr: ['rejim değiştikçe', 'rejimle birlikte', 'kayar', 'drift'],
            en: ['drifts', 'drift'],
        },
    },
    {
        id: 'erasure-coding',
        category: 'operations',
        tr: {
            title: 'Erasure Coding',
            alias: 'Parçalı Yedeklilik (Reed-Solomon / LRC)',
            short: 'Veriyi parçalara ve parite bloklarına bölerek farklı disk ve raflara dağıtan hata toleransı katmanı.',
            detail: 'Bir veya birkaç disk hiç uyarı vermeden aniden ölse bile veri kaybı yaşanmamasını sağlar. Makine öğrenmesi bu yedeklilik katmanını tamamlar: disk hâlâ okunabilirken veriyi kopyalayarak ağır yeniden inşa (rebuild) maliyetini azaltır.',
            inReport: 'Backblaze 17+3 Vault mimarisinde ve büyük bulut kümelerinde veri korumanın temel katmanıdır.',
        },
        en: {
            title: 'Erasure Coding',
            alias: 'Striped Redundancy (Reed-Solomon / LRC)',
            short: 'Fault-tolerance layer that splits data and parity blocks across multiple drives and racks.',
            detail: 'Prevents data loss when one or more drives die without warning, up to the parity limit. Machine learning complements it by proactively draining failing drives before expensive rebuilds are triggered.',
            inReport: 'Core data-protection layer in Backblaze’s 17+3 Vaults and hyperscale storage clusters.',
        },
        patterns: {
            tr: ['Erasure Coding'],
            en: ['Erasure Coding'],
        },
    },
    {
        id: 'gray-failure',
        category: 'operations',
        tr: {
            title: 'Gray Failure',
            alias: 'Kısmi / Sessiz Performans Çöküşü',
            short: 'Tamamen arızalanmadığı halde yüksek I/O gecikmesi veya aralıklı hata üreten yarı bozuk disk durumu.',
            detail: 'Disk tamamen ölmediği için klasik sağlık kontrolleri bunu kaçırabilir ama servis gecikmesini (tail latency) bozar. Bulut sağlayıcıları günlük SMART verisine ek olarak işletim sistemi I/O gecikmesi ve SCSI hata günlükleriyle bu durumu yakalar.',
            inReport: 'Kamuya açık Backblaze Drive Stats verisinde I/O gecikmesi ve SCSI logları bulunmadığı için bu çalışma günlük SMART sınırıyla değerlendirilir.',
        },
        en: {
            title: 'Gray Failure',
            alias: 'Partial Degradation',
            short: 'A drive that has not failed outright but causes severe I/O tail latency or intermittent errors.',
            detail: 'Often missed by binary health checks even while degrading user latency. Cloud providers combine live I/O latency and OS/SCSI logs with SMART telemetry to detect it early.',
            inReport: 'Public Backblaze Drive Stats omits I/O latency and SCSI logs, setting the natural signal boundary of this study.',
        },
        patterns: {
            tr: ['gray failure'],
            en: ['gray failure'],
        },
    },
];

export const BACKBLAZE_GLOSSARY_BY_ID: Record<string, BackblazeGlossaryTerm> = Object.fromEntries(
    BACKBLAZE_GLOSSARY_TERMS.map((t) => [t.id, t]),
);
