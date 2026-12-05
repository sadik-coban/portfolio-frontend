export type GlossaryCategory = 'metrics' | 'validation' | 'modeling' | 'uncertainty';

export interface GlossaryCopy {
    title: string;
    alias?: string;
    short: string;
    detail: string;
    inReport?: string;
}

export interface GlossaryTerm {
    id: string;
    category: GlossaryCategory;
    tr: GlossaryCopy;
    en: GlossaryCopy;
    patterns: {
        tr: string[];
        en: string[];
    };
    matchInCode?: boolean;
}

export const GLOSSARY_CATEGORIES: { id: GlossaryCategory; tr: string; en: string }[] = [
    { id: 'metrics', tr: 'Hata & Başarı', en: 'Error & Accuracy' },
    { id: 'validation', tr: 'Veri & İstatistik', en: 'Data & Statistics' },
    { id: 'modeling', tr: 'Model & Özellikler', en: 'Model & Features' },
    { id: 'uncertainty', tr: 'Belirsizlik & SHAP', en: 'Uncertainty & SHAP' },
];

export const GLOSSARY_TERMS: GlossaryTerm[] = [
    {
        id: 'mae',
        category: 'metrics',
        tr: {
            title: 'MAE',
            alias: 'Ortalama Mutlak Hata',
            short: 'Tahmin ile gerçek fiyat arasındaki TL farkının ortalaması; her ₺1 sapmaya eşit ağırlık verir.',
            detail: 'Tüm ilanlar için |gerçek fiyat - tahmin| farklarının aritmetik ortalamasıdır. Ölçü birimi doğrudan TL olduğu için pratikte araç başına ortalama kaç lira yanıldığımızı gösterir.',
            inReport: 'LightGBM OOF hatası ₺109.776; emsal medyanı tabanı ₺191.224 (araç başına ~₺81K iyileşme).',
        },
        en: {
            title: 'MAE',
            alias: 'Mean Absolute Error',
            short: 'Average lira gap between predicted and actual prices; every ₺1 error carries equal weight.',
            detail: 'The arithmetic mean of |actual price - prediction| across all listings. Because it stays in currency units (₺), it directly tells you how many lira the model misses per car on average.',
            inReport: 'LightGBM OOF MAE is ₺109,776 vs ₺191,224 for the comparable-median baseline (~₺81K improvement per car).',
        },
        patterns: {
            tr: ['MAE'],
            en: ['MAE'],
        },
    },
    {
        id: 'medae',
        category: 'metrics',
        tr: {
            title: 'MedAE',
            alias: 'Medyan Mutlak Hata',
            short: 'Hataların tam ortadaki (medyan) TL değeri; birkaç uç ilanın ortalamayı çekmesinden etkilenmez.',
            detail: 'Tüm ilanların mutlak TL hataları küçükten büyüğe sıralandığında tam ortada kalan değerdir. Pahalı veya nadir araçlardaki birkaç büyük hatadan etkilenmediği için tipik bir ilandaki sapmayı verir.',
            inReport: 'LightGBM OOF MedAE ₺75.320; yani ilanların yarısında hata ₺75K ve altındadır.',
        },
        en: {
            title: 'MedAE',
            alias: 'Median Absolute Error',
            short: 'The middle (median) absolute currency error; unaffected by a few extreme outlier misses.',
            detail: 'The 50th percentile of absolute lira errors across listings. Because a handful of extreme luxury misses cannot pull it upward, it reflects the typical error on an ordinary car.',
            inReport: 'LightGBM OOF MedAE is ₺75,320, meaning half of all listings fall within ₺75K.',
        },
        patterns: {
            tr: ['MedAE'],
            en: ['MedAE'],
        },
    },
    {
        id: 'rmse',
        category: 'metrics',
        tr: {
            title: 'RMSE',
            alias: 'Kök Ortalama Kare Hata',
            short: 'Büyük hataları karesini alarak daha sert cezalandıran TL hata ölçüsü; uç sapmalara duyarlıdır.',
            detail: 'Hataların karesinin ortalaması alınıp karekökü hesaplanır. Küçük sapmaları görece hafif, büyük sapmaları ise çok ağır cezalandırdığı için pahalı veya nadir araçlardaki riskleri yakalamakta faydalıdır.',
            inReport: 'LightGBM RMSE ₺176.225; aynı veride emsal medyanı RMSE ₺305.050.',
        },
        en: {
            title: 'RMSE',
            alias: 'Root Mean Squared Error',
            short: 'Square root of mean squared error; penalizes large misses much more heavily than MAE.',
            detail: 'Squares each lira residual before averaging and taking the square root. Because large errors grow quadratically, RMSE highlights tail risk on rare or expensive listings.',
            inReport: 'LightGBM OOF RMSE is ₺176,225 compared with ₺305,050 for the comparable-median baseline.',
        },
        patterns: {
            tr: ['RMSE'],
            en: ['RMSE'],
        },
    },
    {
        id: 'mape',
        category: 'metrics',
        tr: {
            title: 'MAPE',
            alias: 'Ortalama Mutlak Yüzde Hata',
            short: 'Tahmin hatasının gerçek fiyata yüzde oranı; ucuz ve pahalı araçları aynı yüzde ölçeğinde kıyaslar.',
            detail: 'Her ilanda |gerçek - tahmin| / gerçek oranının ortalamasıdır. ₺800K bir araçta ₺80K hata %10 iken ₺4M araçta %2 olduğu için farklı fiyat segmentlerini adil kıyaslamayı sağlar.',
            inReport: 'LightGBM OOF MAPE %6,49; emsal medyanı %11,20; ileri testte %6,78.',
        },
        en: {
            title: 'MAPE',
            alias: 'Mean Absolute Percentage Error',
            short: 'Average percentage error relative to actual price; puts cheap and expensive cars on one scale.',
            detail: 'Computes the mean of |actual - prediction| / actual across listings. Since ₺80K is 10% on an ₺800K car but 2% on a ₺4M car, MAPE compares accuracy fairly across price tiers.',
            inReport: 'LightGBM achieves 6.49% OOF MAPE (vs 11.20% baseline) and 6.78% on the forward test.',
        },
        patterns: {
            tr: ['MAPE'],
            en: ['MAPE'],
        },
    },
    {
        id: 'r2',
        category: 'metrics',
        tr: {
            title: 'R²',
            alias: 'Açıklanan Varyans Oranı (Belirlilik Katsayısı)',
            short: 'Fiyatlardaki toplam değişkenliğin model tarafından açıklanan oranı; 1,0 değerine yaklaştıkça doğruluk artar.',
            detail: 'Sadece ortalama tahmini kullanan kör bir tabana göre hata karesi toplamını yüzde kaç azalttığımızı gösterir. 0 ise model ortalama kadar, 1 ise tüm değişimi hatasız açıklar; çok kötü tabanlarda eksiye düşebilir.',
            inReport: 'LightGBM TL ölçeğinde 0,9745 R², log fiyat ölçeğinde 0,9699 R² verir.',
        },
        en: {
            title: 'R²',
            alias: 'Coefficient of Determination',
            short: 'Share of total price variance explained by the model; closer to 1.0 means tighter fit.',
            detail: 'Measures how much squared error drops compared with always predicting the sample mean. Values near 1.0 indicate strong fit; fallback tiers with severe misses can drop below 0.',
            inReport: 'LightGBM reaches 0.9745 R² in currency space and 0.9699 R² in log-price space.',
        },
        patterns: {
            tr: ['R²'],
            en: ['R²'],
        },
    },
    {
        id: 'residual',
        category: 'metrics',
        tr: {
            title: 'Artık (Residual)',
            alias: 'Tahmin Sapması',
            short: 'Gerçek ilan fiyatı ile modelin tahmini arasındaki fark (TL ya da yüzde).',
            detail: 'Artığın artı çıkması modelin gerçek fiyattan düşük kaldığını, eksi çıkması ise fazla tahmin ettiğini gösterir. Mutlak değer (|artık|) hatanın yönünden bağımsız büyüklüğünü ölçer.',
            inReport: 'Medyan |artık| %4,68; ilanların %80,0 kesiminde |artık| ±%10 bandı içindedir.',
        },
        en: {
            title: 'Residual',
            alias: 'Prediction Error',
            short: 'The gap between actual asking price and the model prediction (in lira or percent).',
            detail: 'A positive residual means the listing asked more than predicted; negative means less. Absolute residual (|residual|) measures error magnitude regardless of direction.',
            inReport: 'Median |residual| is 4.68%, and 80.0% of OOF predictions stay within ±10%.',
        },
        patterns: {
            tr: ['\\|artık\\|', 'artıklar\\p{L}*', 'artığı', 'artık'],
            en: ['\\|residual\\|', 'residuals', 'residual'],
        },
    },
    {
        id: 'cv',
        category: 'validation',
        tr: {
            title: 'Çapraz Doğrulama (5-fold CV)',
            alias: 'Cross-Validation',
            short: 'Veriyi 5 parçaya bölüp her seferinde 4 parça ile eğitip kalan 1 parçada test etme yöntemi.',
            detail: 'Tek bir eğitim/test bölünmesine bağlı şansı ortadan kaldırmak için veri 5 katmana ayrılır. Her katman sırayla test kümesi olurken kalan 4 katman modeli ve TF-IDF dönüşümlerini sıfırdan eğitir.',
            inReport: 'Tekilleştirilmiş 29.988 ilan üzerinde uygulanır; aynı ilanın eski/yeni kopyaları farklı katlara düşemez.',
        },
        en: {
            title: '5-fold Cross-Validation (CV)',
            short: 'Splits the data into 5 folds, training on 4 and testing on the held-out fold five times.',
            detail: 'Prevents lucky single train/test splits. Each fold takes a turn as validation while the remaining four folds fit both the tree model and text encoders from scratch.',
            inReport: 'Run on the 29,988 deduplicated listings so repeated snapshots of one listing never split across folds.',
        },
        patterns: {
            tr: ['5-fold CV', 'çapraz doğrulama\\p{L}*'],
            en: ['5-fold cross-validation', '5-fold CV', 'cross-validation'],
        },
        matchInCode: true,
    },
    {
        id: 'oof',
        category: 'validation',
        tr: {
            title: 'Kat Dışı (OOF)',
            alias: 'Out-of-Fold',
            short: 'Her ilanın, kendisini eğitimde hiç görmemiş kat modelinden elde edilen sızıntısız tahmini.',
            detail: '5 katlı çapraz doğrulamada her ilanın tahmini yalnızca onu içermeyen 4 katlık modelden alınır. Tüm hata metrikleri, aralık kapsaması ve SHAP değerleri bu dürüst tahminler üzerinden hesaplanır.',
            inReport: 'Rapordaki tüm doğruluk, hata, kalibrasyon ve TreeSHAP grafikleri 29.988 ilanın OOF tahminine dayanır.',
        },
        en: {
            title: 'Out-of-Fold (OOF)',
            short: 'Predictions produced for each listing exclusively by the fold model that never saw it in training.',
            detail: 'Combining the 5 held-out validation slices yields an honest, leak-free prediction for every single listing in the dataset without touching training residuals.',
            inReport: 'All reported error bands, interval coverage, reliability curves, and SHAP shares use 29,988 OOF predictions.',
        },
        patterns: {
            tr: ['kat dışı\\p{L}*', "OOF(?:'ta|'te|'tan)?"],
            en: ['out-of-fold', 'OOF'],
        },
    },
    {
        id: 'leakage',
        category: 'validation',
        tr: {
            title: 'Veri Sızıntısı (Data Leakage)',
            short: 'Test veya doğrulama bilgisinin eğitime karışıp model başarısını yapay biçimde yüksek göstermesi.',
            detail: 'Örneğin aynı ilanın farklı tarihli kopyalarının hem eğitime hem teste düşmesi veya TF-IDF sözlüğünün tüm veriyle kurulması sızıntı yaratır. Bu projede tekilleştirme ve kat içi dönüşümle engellenir.',
            inReport: '45.159 ham taramadan 10.831 tekrarlı ilan tekilleştirilerek CV sızıntısı önlenmiştir.',
        },
        en: {
            title: 'Data Leakage',
            short: 'When information from the test set leaks into training, artificially inflating accuracy.',
            detail: 'Examples include putting duplicate scrapes of the same car into both train and validation folds, or fitting text encoders on the full dataset. Here deduplication and inside-fold pipelines prevent it.',
            inReport: 'Deduplicating 45,159 raw rows down to 29,988 listings keeps the 10,831 multi-scrape ads from splitting across folds.',
        },
        patterns: {
            tr: ['sızıntısız', 'sızıntıyı', 'sızıntı'],
            en: ['leak-free', 'data leakage', 'leakage'],
        },
    },
    {
        id: 'forward_test',
        category: 'validation',
        tr: {
            title: 'İleri Test (Forward Test)',
            alias: 'Zamansal Test',
            short: 'Geçmiş taramalarla eğitilen modeli yalnızca sonraki tarihte ilk kez görülen yeni ilanlarda sınama.',
            detail: 'Modelin canlıya çıktıktan sonra gelecek yeni ilanlarda nasıl davranacağını ölçer. Test kümesindeki ilanlar modele hiç gösterilmemiş, tarihçe olarak sonraki taramadan gelen taze ilanlardır.',
            inReport: '2026-03-21 öncesi 21.099 ilanla eğitilip 2026-06-27 taramasındaki 8.889 yeni ilanda MAPE %6,78 ölçüldü.',
        },
        en: {
            title: 'Forward Test',
            alias: 'Temporal Out-of-Time Test',
            short: 'Trains the model on earlier snapshots and evaluates strictly on new listings appearing later.',
            detail: 'Simulates real deployment where a trained model prices fresh listings arriving weeks later. Nothing from the test snapshot shapes trees, intervals, or scaling parameters.',
            inReport: 'Trained on 21,099 listings up to 2026-03-21 and tested on 8,889 fresh listings in 2026-06-27 (MAPE 6.78%).',
        },
        patterns: {
            tr: ['ileri test\\p{L}*'],
            en: ['forward-test', 'forward test'],
        },
    },
    {
        id: 'log1p',
        category: 'validation',
        tr: {
            title: 'log1p Dönüşümü',
            alias: 'Doğal Logaritma: ln(1 + fiyat)',
            short: 'Fiyatı logaritmik ölçeğe alarak uç pahalı araçların baskısını azaltır ve hataları görece oransal kılar.',
            detail: 'Otomobil fiyatları sağa çarpık olduğu için ₺6M bir araçtaki ₺300K hata ile ₺800K bir araçtaki ₺300K hata aynı değildir. log1p ölçeğinde eğitilen modeller yüzde hatayı dengeler.',
            inReport: 'Ham fiyattaki 1,62 çarpıklığı 0,28 düzeyine indirir; tahminler ters işlem (expm1, yani e^x - 1) ile tekrar TL ölçeğine döner.',
        },
        en: {
            title: 'log1p Transform',
            alias: 'Natural Log: ln(1 + price)',
            short: 'Maps prices to a log scale so high-end cars do not dominate training and errors stay proportional.',
            detail: 'Because a ₺300K miss means something very different on a ₺800K car than on a ₺6M car, fitting on ln(1 + price) aligns optimization with percentage accuracy.',
            inReport: 'Reduces raw price skewness from 1.62 down to 0.28 before the inverse transform (expm1, i.e. e^x - 1) maps predictions back to lira.',
        },
        patterns: {
            tr: ['log1p\\([^)]*\\)', 'log1p'],
            en: ['log1p\\([^)]*\\)', 'log1p'],
        },
        matchInCode: true,
    },
    {
        id: 'skewness',
        category: 'validation',
        tr: {
            title: 'Çarpıklık (Skewness)',
            short: 'Dağılımın bir tarafa (burada pahalı araçlara doğru) ne kadar uzun kuyruk yaptığını ölçer.',
            detail: 'Tam simetrik bir dağılımda çarpıklık 0 kabul edilir. Piyasadaki birkaç çok pahalı lüks ve spor araç fiyat dağılımını sağa çeker; bu nedenle medyan ortalamadan küçüktür.',
            inReport: 'Ham fiyat çarpıklığı 1,62 (medyan ₺1,54M vs ortalama ₺1,87M); log dönüşümü sonrası 0,28.',
        },
        en: {
            title: 'Skewness',
            short: 'Measures how strongly a distribution stretches toward one tail (high-price cars here).',
            detail: 'A symmetric distribution has skewness near 0. High-end outliers pull the price distribution to the right, lifting the mean well above the median.',
            inReport: 'Raw asking prices have 1.62 skewness (median ₺1.54M vs mean ₺1.87M), dropping to 0.28 on log prices.',
        },
        patterns: {
            tr: ['çarpıklığı', 'çarpıklık', 'çarpıktır'],
            en: ['skewness', 'right-skewed', 'skewed'],
        },
    },
    {
        id: 'quartile',
        category: 'validation',
        tr: {
            title: 'Çeyrek (Q1-Q4)',
            alias: 'Fiyat Çeyrekleri',
            short: 'İlanları tahmin edilen fiyata göre küçükten büyüğe 4 eşit (%25) gruba ayırma.',
            detail: 'Q1 en ucuz %25 dilimi, Q4 en pahalı %25 dilimi temsil eder. Yüzde hata genelde ucuz dilimde (Q1), TL hatası ise pahalı dilimde (Q4) büyür; ikisini birlikte incelemek riski doğru okumayı sağlar.',
            inReport: 'Q1 (< ₺1,15M) %7,0 medyan yüzde hataya sahipken Q4 (> ₺2,26M) toplam TL hatasının %38,9 payını taşır.',
        },
        en: {
            title: 'Quartiles (Q1-Q4)',
            alias: 'Predicted Price Quartiles',
            short: 'Splits listings into four equal 25% buckets ordered from lowest to highest predicted price.',
            detail: 'Q1 holds the cheapest 25% of predictions and Q4 holds the most expensive 25%. Percentage error peaks in Q1 while absolute lira error concentrates in Q4.',
            inReport: 'Q1 (< ₺1.15M) has 7.0% median error; Q4 (> ₺2.26M) accounts for 38.9% of total lira error.',
        },
        patterns: {
            tr: ['çeyreklere', 'çeyreklerinde', 'çeyrekte', 'çeyrekleri', 'çeyrek'],
            en: ['quartiles', 'quartile'],
        },
    },
    {
        id: 'spearman',
        category: 'validation',
        tr: {
            title: 'Spearman Korelasyonu',
            alias: 'Sıra Korelasyonu',
            short: 'İki değişkenin doğrusal olmasa bile aynı veya ters yönde birlikte hareket etme gücünü ölçer (-1 ile +1 arası).',
            detail: 'Sayıların ham değerleri yerine sıralamaları (rank) üzerinden hesaplanır; bu sayede uç değerlerden ve eğrisel ilişkilerden etkilenmez. +1 tam aynı yön, -1 tam ters yön, 0 ilişkisizlik demektir.',
            inReport: 'Yaş ile kilometre arası 0,736; SHAP yön kontrolünde yaş -0,99, km -0,96, güç +0,89.',
        },
        en: {
            title: 'Spearman Correlation',
            alias: 'Rank Correlation',
            short: 'Measures how strongly two variables move monotonically together (-1 to +1) using ranks.',
            detail: 'Evaluates monotonic relationship via value ranks rather than raw linear values, making it robust to outliers and curves. +1 is strictly increasing, -1 is strictly decreasing.',
            inReport: 'Age vs mileage is 0.736; OOF SHAP direction checks yield -0.99 (age), -0.96 (mileage), and +0.89 (power).',
        },
        patterns: {
            tr: ['Spearman'],
            en: ['Spearman'],
        },
    },
    {
        id: 'theils_u',
        category: 'validation',
        tr: {
            title: "Theil's U",
            alias: 'Belirsizlik Katsayısı',
            short: 'Bir kategorik özellik bilindiğinde diğer kategorik özellikteki belirsizliğin yüzde kaç azaldığını ölçer.',
            detail: 'Klasik korelasyon kategorik (metin) sütunlarda çalışmaz; Theil\'s U bilgi kuramı üzerinden yönlü bağlılığı ölçer. İlk özellik bilindiğinde ikincisi için skor 1\'e yakınsa ikinci özellik neredeyse kesinleşir.',
            inReport: 'model -> series yönünde 0,999 iken tersi 0,387: yani model adı bilindiğinde seri ve marka zaten bellidir.',
        },
        en: {
            title: "Theil's U",
            alias: 'Uncertainty Coefficient',
            short: 'Measures how much uncertainty in one categorical column disappears once you know another.',
            detail: 'An asymmetric information-theoretic measure (0 to 1) for categorical data. When knowing the first column gives a score near 1.0, uncertainty in the second column is practically eliminated.',
            inReport: 'Theil\'s U(series | model) is 0.999 vs 0.387 in reverse, confirming model names already encode series and brand.',
        },
        patterns: {
            tr: ["Theil's U"],
            en: ["Theil's U"],
        },
    },
    {
        id: 'bootstrap_ci',
        category: 'validation',
        tr: {
            title: 'Küme Bootstrap / %95 GA',
            alias: 'Cluster Bootstrap & %95 Güven Aralığı',
            short: 'Aynı araç modelindeki ilanları grup halinde yeniden örnekleyerek ölçümün %95 güven bandını hesaplar.',
            detail: 'Aynı model adı içindeki ilanlar birbirine benzediği için tek tek satır çekmek yerine araç modeli kümeleri yerine koyarak 1.000 kez çekilir. %95 GA gerçek değerin %95 olasılıkla içinde kaldığı bandı verir.',
            inReport: 'İleri testteki +0,18 puan MAPE artışının %95 küme bootstrap GA değeri [0,10, 0,26] puan.',
        },
        en: {
            title: 'Cluster Bootstrap & 95% CI',
            short: 'Resamples entire car-model groups with replacement to build a realistic 95% confidence interval.',
            detail: 'Because listings of the same car model share error patterns, resampling whole model clusters (1,000 draws) avoids over-confident standard errors and yields a conservative 95% CI.',
            inReport: 'Forward-test MAPE change (+0.18 pts) has a 95% cluster bootstrap CI of [0.10, 0.26].',
        },
        patterns: {
            tr: ['küme bootstrap', '%95 GA'],
            en: ['cluster bootstrap', '95% cluster CI', '95% CI'],
        },
    },
    {
        id: 'hedonic',
        category: 'modeling',
        tr: {
            title: 'Hedonik Regresyon',
            alias: 'Sabit Etkili Fiyat Ayrıştırma',
            short: 'Fiyatı yaş, km, hasar ve motor özelliklerine ayırıp diğerleri sabitken her özelliğin fiyat farkını ölçen model.',
            detail: 'Araç fiyatının her özelliğe göre nasıl farklılaştığını istatistiksel olarak ayrıştırır. Araç modeli sabit etkisi eklendiğinde yalnızca aynı modelin kendi içindeki ilanlar kıyaslanır; ancak bu farklar nedensel reçete değil gözlemsel ilişkidir.',
            inReport: 'Aynı model içinde +1 yaş -%5,8, +100 bin km -%14,8, ağır hasar -%12,5 fiyat farkıyla ilişkilidir.',
        },
        en: {
            title: 'Hedonic Regression',
            alias: 'Fixed-Effects Price Decomposition',
            short: 'Decomposes log price into age, mileage, damage, and engine attributes while holding vehicle identity fixed.',
            detail: 'Estimates how asking prices vary with each feature inside the same car model (within-model fixed effects). Coefficients measure controlled observational differences, not causal prescriptions.',
            inReport: 'Within the same model: -5.8% per year of age, -14.8% per 100k km, and -12.5% for heavy damage.',
        },
        patterns: {
            tr: ['hedonik\\p{L}*'],
            en: ['hedonic\\p{L}*'],
        },
    },
    {
        id: 'lightgbm',
        category: 'modeling',
        tr: {
            title: 'LightGBM',
            alias: 'Gradient Boosted Decision Trees',
            short: 'Karar ağaçlarını ardışık ekleyerek önceki hatayı küçülten, tablo verisinde yüksek doğruluklu ağaç modeli.',
            detail: 'Her yeni ağaç bir önceki ağaç topluluğunun yaptığı hataları düzeltmek üzere eğitilir. Sayısal ve kategorik verilerle doğrusal olmayan etkileşimleri (ör. yaş x kilometre) doğal olarak yakalar.',
            inReport: 'CPU\'da deterministik çalışması nedeniyle 258 ağaçla servis modeli seçilmiştir (₺109.776 MAE, %6,49 MAPE).',
        },
        en: {
            title: 'LightGBM',
            alias: 'Light Gradient Boosting Machine',
            short: 'A fast tree-boosting model that builds trees sequentially to correct residual errors.',
            detail: 'Each tree fits the remaining gradient of earlier trees, naturally capturing non-linear patterns and interactions (such as age x mileage) across tabular features.',
            inReport: 'Selected as the production model (258 trees, deterministic on CPU) at ₺109,776 MAE and 6.49% MAPE.',
        },
        patterns: {
            tr: ['LightGBM(?:\'in|\'e)?'],
            en: ['LightGBM(?:\'s)?'],
        },
    },
    {
        id: 'catboost',
        category: 'modeling',
        tr: {
            title: 'CatBoost',
            short: 'Kategorik ve metin alanlarını güçlü işleyen, LightGBM ile aynı doğruluk seviyesini doğruladığımız alternatif ağaç modeli.',
            detail: 'Simetrik (oblivious) karar ağaçları kurar ve yüksek kardinaliteli kategorik sütunları doğrudan işleyebilir. İki farklı model ailesini kıyaslayarak başarının tek bir kütüphaneye özgü olmadığını doğrulamak için kullanıldı.',
            inReport: 'SVD matrisleriyle CatBoost %6,44 MAPE / ₺110.085 MAE ile LightGBM ile pratikte berabere kalır.',
        },
        en: {
            title: 'CatBoost',
            short: 'An alternative gradient-boosted tree family strong on categoricals, used to benchmark LightGBM.',
            detail: 'Grows symmetric decision trees and supports native categorical/text encoding. Comparing it against LightGBM verifies that accuracy and joint feature behavior are not library artifacts.',
            inReport: 'CatBoost (SVD) scores 6.44% MAPE / ₺110,085 MAE, effectively tied with LightGBM.',
        },
        patterns: {
            tr: ['CatBoost(?:\'un|\'a)?'],
            en: ['CatBoost(?:\'s)?'],
        },
    },
    {
        id: 'tfidf_svd',
        category: 'modeling',
        tr: {
            title: 'TF-IDF + SVD',
            alias: 'Metin Vektörleştirme ve Boyut İndirgeme',
            short: 'Araç modeli ve seri adlarındaki kelimeleri ağırlıklandırıp (TF-IDF) az sayıda yoğun sayısal sütuna (SVD) sıkıştırır.',
            detail: 'Yüzlerce serbest donanım ve model adını ("520i M Sport", "A4 2.0 TDI S Line") modele verebilmek için kelime/ikili frekanslarını ağırlıklandırır, ardından Truncated SVD ile gürültüyü atıp ana bileşenleri tutar.',
            inReport: 'Her CV katında yalnızca eğitim verisiyle sıfırdan kurulur; böylece nadir donanım kelimeleri sızıntı yapmaz.',
        },
        en: {
            title: 'TF-IDF + SVD',
            alias: 'Text Vectorization & Dimensionality Reduction',
            short: 'Converts model and series names into weighted word features (TF-IDF) compressed into dense numeric components (SVD).',
            detail: 'Captures trim and package cues ("520i M Sport", "2.0 TDI S Line") without exploding into thousands of sparse dummies, always fit strictly inside each training fold.',
            inReport: 'Transforms the model and series text columns inside each fold with zero validation leakage.',
        },
        patterns: {
            tr: ['TF-IDF\\+SVD', 'TF-IDF'],
            en: ['TF-IDF\\+SVD', 'TF-IDF'],
        },
        matchInCode: true,
    },
    {
        id: 'baseline',
        category: 'modeling',
        tr: {
            title: 'Emsal Medyanı (Taban Model)',
            alias: 'Comparable-Median Baseline',
            short: 'Makine öğrenmesi yerine aynı model ve model yılındaki ilanların ortanca fiyatını alan basit kıyas tabanı.',
            detail: 'Klasik galericilik fiyatlamasını taklit eder: önce aynı model+yıl hücresinin medyanına bakar, emsal yoksa tüm yıllara, o da yoksa piyasa geneline düşer. Kilometre ve hasar farkını okumadığı için modelimizin gerçek kazancını ölçen kıyas noktasıdır.',
            inReport: 'Emsal medyanı %11,20 MAPE / ₺191.224 MAE verirken LightGBM %6,49 MAPE / ₺109.776 MAE ile %43 daha az hata yapar.',
        },
        en: {
            title: 'Comparable-Median Baseline',
            short: 'A simple non-ML benchmark taking the median price of the same car model and year.',
            detail: 'Mimics traditional manual pricing: looks up the model+year cell median, falling back to all years or overall median when empty. Because it ignores mileage and damage, it sets an honest bar for ML gains.',
            inReport: 'Scores 11.20% MAPE / ₺191,224 MAE overall vs LightGBM\'s 6.49% / ₺109,776 (43% error reduction).',
        },
        patterns: {
            tr: ['emsal medyan\\p{L}*'],
            en: ['comparable-median baseline', 'comparable median'],
        },
    },
    {
        id: 'lofo_ablation',
        category: 'modeling',
        tr: {
            title: 'LOFO ve Ablasyon',
            alias: 'Leave-One-Feature-Out / Çıkarım Testi',
            short: 'Bir özellik grubunu (LOFO) veya sütunu (ablasyon) çıkarıp modeli yeniden eğiterek hataya gerçek etkisini ölçme.',
            detail: 'Sadece ağaçların bölme sayısına bakmak yanıltıcı olabilir çünkü bir sütun çıkınca başka bir sütun onun bilgisini devralabilir. Yeniden eğitimli ablasyon, o bilginin model dışından ne kadar ikame edilebildiğini test eder.',
            inReport: 'Kilometre çıkarılınca +2,63 puan MAPE artarken, marka ablasyonu model adı zaten markayı taşıdığı için MAE\'yi yalnızca ₺1 değiştirir.',
        },
        en: {
            title: 'LOFO & Ablation',
            alias: 'Leave-One-Feature-Group-Out',
            short: 'Drops one feature group (LOFO) or column (ablation) and retrains to measure unique predictive signal.',
            detail: 'Unlike internal feature importance, retraining without a group reveals whether remaining columns (like model name covering brand or engine) already supply the same information.',
            inReport: 'Dropping mileage raises MAPE by +2.63 pts, whereas adding brand onto series+model shifts MAE by just ₺1.',
        },
        patterns: {
            tr: ['LOFO(?:\'da)?', 'ablasyon\\p{L}*'],
            en: ['LOFO', 'ablation'],
        },
    },
    {
        id: 'brier',
        category: 'uncertainty',
        tr: {
            title: 'Brier Skoru ve İyileşme',
            alias: 'Brier Score & Skill Score',
            short: 'Tahminin ±%10 içinde kalma olasılığı (p, 0-1 arası) ile gerçekleşen sonucun (y: tuttuysa 1, tutmadıysa 0) ortalama kareli hatası; 0 kusursuzdur.',
            detail: 'Formülü mean((p - y)²): burada p modelin araç için verdiği ±%10 isabet olasılığı, y ise fiyat tahmini gerçek ilan fiyatıyla kıyaslandığında çıkan gerçekleşmiş sonuçtur (±%10 içindeyse 1, dışındaysa 0). Hem olasılıkların doğruluğunu hem de kolay ve zor araçları ayırma gücünü ölçer; Brier iyileşmesi sabit tabana göre hata azalışını verir.',
            inReport: 'OOF Brier skoru 0,1493; sabit %78,3 tahmini veren tabana kıyasla %12,2 iyileşme sağlar.',
        },
        en: {
            title: 'Brier Score & Skill',
            short: 'Mean squared error between predicted ±10% hit probability (p, 0-1) and actual outcome (y: 1 if within ±10%, else 0); 0 is perfect.',
            detail: 'Computed as mean((p - y)²), where p is the model\'s predicted probability of landing within ±10% and y is the realized binary check after comparing the prediction with the real asking price (1 if hit, 0 if miss). Brier skill shows percentage improvement over always predicting the base rate.',
            inReport: 'OOF Brier score is 0.1493, delivering 12.2% skill over a constant 78.3% baseline.',
        },
        patterns: {
            tr: ['Brier'],
            en: ['Brier'],
        },
    },
    {
        id: 'calibration',
        category: 'uncertainty',
        tr: {
            title: 'Kalibrasyon ve Güvenilirlik Eğrisi',
            alias: 'Reliability Curve',
            short: 'Modelin tahmin ettiği fiyatın veya "±%10 isabet" olasılığının gerçek gözlemle birebir hizalanması.',
            detail: 'Güvenilirlik eğrisinde tahmin edilen olasılık yatay (x), gerçekte ±%10 içine düşen oran dikey (y) eksendedir; noktaların ideal 45 derece y = x köşegenine oturması güven olasılıklarının abartısız ve dürüst olduğunu gösterir.',
            inReport: 'OOF\'ta öngörülen %78,3 ile gerçekleşen %78,3 tam örtüşür; 10\'da 9 puanda gerçek isabet %94,2\'dir.',
        },
        en: {
            title: 'Calibration & Reliability Curve',
            short: 'Checks whether predicted values and ±10% hit probabilities match observed frequencies.',
            detail: 'On a reliability curve, predicted probability sits on x and observed hit rate on y; points hugging the ideal 45-degree y = x diagonal confirm the confidence scores are neither over- nor under-confident.',
            inReport: 'OOF mean predicted (78.3%) matches observed (78.3%); at 9 out of 10, observed hits reach 94.2%.',
        },
        patterns: {
            tr: ['kalibrasyon\\p{L}*', 'kalibredir', 'kalibre', 'güvenilirlik eğri\\p{L}*'],
            en: ['calibration', 'calibrated', 'reliability curve'],
        },
    },
    {
        id: 'scale_conformal',
        category: 'uncertainty',
        tr: {
            title: 'Ölçek Modeli ve Konformal Aralık',
            alias: 'Adaptive Conformal Prediction',
            short: 'Her aracın beklenen hatasını s(x) ile öngörüp kalibreli çarpanla (k × s(x)) araca özel %90 fiyat bandı kurar.',
            detail: 'Sabit marj yerine ikinci bir model, aracın özelliklerine (x) bakarak beklenen mutlak log hatayı s(x) tahmin eder (emsal arttıkça belirsizlik artamaz kısıtıyla). Ardından iç içe konformal kalibrasyondan gelen güvenlik katsayısı k ile çarpılarak (yarı genişlik = k × s(x)) kolay araçta dar, emsalsiz araçta geniş bant verilir.',
            inReport: 'k = 2,0874 ile genel %90,09 kapsama tuttururken ilanların %62,4 kesiminde eski tek paydan daha dar bant verir.',
        },
        en: {
            title: 'Scale Model & Conformal Interval',
            alias: 'Adaptive Conformal Prediction',
            short: 'Predicts per-car expected error s(x) from car features x and scales it (k × s(x)) into an adaptive 90% band.',
            detail: 'Instead of a fixed margin, a second model uses each car\'s features (x) to predict its expected absolute log error s(x), constrained so more comparables never raise uncertainty. Multiplying by a cross-calibrated multiplier k (half-width = k × s(x)) widens bands for rare cars and narrows them for routine ones.',
            inReport: 'With k = 2.0874, hits 90.09% coverage overall and narrows 62.4% of intervals compared with fixed margin.',
        },
        patterns: {
            tr: ['ölçek modeli(?:nin|ne|nde)?', 'ölçek aralığ\\p{L}*'],
            en: ['scale model', 'conformal margin', 'scale interval'],
        },
    },
    {
        id: 'coverage_is',
        category: 'uncertainty',
        tr: {
            title: 'Aralık Kapsaması ve Aralık Skoru',
            alias: 'Coverage & Winkler Interval Score',
            short: 'Kapsama gerçek fiyatın banda düşme yüzdesi; aralık skoru ise hem darlığı hem bant dışı taşma cezasını birlikte ölçer.',
            detail: 'Kapsama tek başına kolayca hile yapılabilir (çok geniş bant vererek %100 yapılabilir). Aralık skoru genişliği ve bant dışına düşen taşmaları birlikte cezalandırdığı için keskinlik + dürüstlük dengesini ölçer (küçük olan iyidir).',
            inReport: 'Ölçek modeli Q1 kapsamayı %81,0\'dan %89,9\'a çıkarır ve aralık skorunu 0,4211\'den 0,3657\'ye düşürür.',
        },
        en: {
            title: 'Interval Coverage & Interval Score',
            alias: 'Winkler Interval Score',
            short: 'Coverage is the share of prices inside the band; interval score jointly scores sharpness and miss penalty.',
            detail: 'High coverage alone is trivial with huge bands. The proper interval score rewards narrow bands while adding a heavy penalty for misses outside the interval (lower is better).',
            inReport: 'Scale model lifts Q1 coverage from 81.0% to 89.9% and improves interval score from 0.4211 to 0.3657.',
        },
        patterns: {
            tr: ['aralık skoru\\p{L}*', 'aralık kapsamas\\p{L}*', 'ölçek kapsamas\\p{L}*'],
            en: ['interval score', 'interval coverage', 'scale coverage'],
        },
    },
    {
        id: 'drift_psi',
        category: 'uncertainty',
        tr: {
            title: 'PSI / KS / EMD (Dağılım Kayması)',
            alias: 'Population Stability Index & Drift',
            short: 'İki dönem arasındaki özellik dağılımı farkını ölçen testler; örtüşen taramalarda saf piyasa kaymasını hayatta kalma etkisinden ayıramaz.',
            detail: 'PSI, Kolmogorov-Smirnov (KS) ve Earth Mover\'s Distance (EMD) taramalar arası kaymayı sayısal özetler; ancak aynı satılmamış ilanların sonraki taramalarda tekrar görünmesi dağılım farkını bozar.',
            inReport: 'Düzensiz ve örtüşen stok dökümleri nedeniyle ham PSI/KS/EMD yerine temiz tek ileri test tercih edilmiştir.',
        },
        en: {
            title: 'PSI / KS / EMD (Drift Metrics)',
            alias: 'Distribution Shift Tests',
            short: 'Standard statistical tests for distribution shift between snapshots, excluded here due to overlapping listings.',
            detail: 'Population Stability Index, Kolmogorov-Smirnov, and Earth Mover\'s Distance conflate real market drift with listing survival when stock snapshots share many unsold ads.',
            inReport: 'Excluded in favor of a clean single forward test on newly appearing listings only.',
        },
        patterns: {
            tr: ['PSI/KS/EMD', 'PSI/drift'],
            en: ['PSI/KS/EMD', 'PSI/drift'],
        },
    },
    {
        id: 'shap',
        category: 'uncertainty',
        tr: {
            title: 'SHAP / TreeSHAP (Arı Kovanı & Şelale)',
            short: 'Eğitilmiş ağaç modelinin bir tahmini taban ortalamadan başlayarak her özelliğe ne kadar log/TL yazarak kurduğunu tam ayrıştırır.',
            detail: 'Oyun kuramından gelen Shapley değerlerinin ağaç modelleri için kesin (exact) algoritmasıdır. Arı kovanı tüm veri setindeki yön dağılımını, şelale ise tek bir ilanın başlangıçtan final tahmine adım adım yolculuğunu gösterir; nedensellik değil model içi bağımlılığı ölçer.',
            inReport: '29.988 ilanın tamamında OOF exact TreeSHAP hesaplandı; katkı toplamlarının model tahmininden en büyük sapması 2.8e-11 (pratik olarak sıfır).',
        },
        en: {
            title: 'SHAP / TreeSHAP (Beeswarm & Waterfall)',
            short: 'Exactly decomposes how a tree model builds a prediction from the baseline across each feature.',
            detail: 'Computes exact game-theoretic Shapley attributions on trees. Beeswarms show global direction across all cars, while waterfalls break down one listing step by step; measures model reliance, not causality.',
            inReport: 'Computed out-of-fold via exact TreeSHAP for all 29,988 listings; max sum-to-prediction difference (additivity gap) is 2.8e-11 (virtually zero).',
        },
        patterns: {
            tr: ['TreeSHAP', 'SHAP', 'arı kovan\\p{L}*', 'şelale(?:si|de|yi|ye)?'],
            en: ['TreeSHAP', 'SHAP', 'beeswarm', 'waterfall'],
        },
    },
];

export const GLOSSARY_BY_ID: Record<string, GlossaryTerm> = Object.fromEntries(
    GLOSSARY_TERMS.map((t) => [t.id, t]),
);
