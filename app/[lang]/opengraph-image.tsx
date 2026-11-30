import { ImageResponse } from 'next/og';

export const alt = 'Sadık Çoban | Statistics & Machine Learning';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default async function Image({ params }: { params: Promise<{ lang: string }> }) {
    const { lang } = await params;
    const tr = lang === 'tr';

    return new ImageResponse(
        (
            <div
                style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    backgroundColor: '#f7f6f3',
                    color: '#1a1a1a',
                    padding: '64px 72px',
                    position: 'relative',
                    fontFamily: 'sans-serif',
                }}
            >
                <svg
                    width="520"
                    height="360"
                    viewBox="0 0 520 360"
                    style={{
                        position: 'absolute',
                        right: '48px',
                        top: '135px',
                        opacity: 0.28,
                    }}
                >
                    <line x1="20" y1="300" x2="500" y2="300" stroke="#86857e" strokeWidth="1.5" />
                    <line x1="260" y1="40" x2="260" y2="310" stroke="#047857" strokeWidth="1.5" strokeDasharray="5 5" />
                    <path
                        d="M 20 296 C 110 295, 165 255, 205 160 C 230 95, 245 52, 260 52 C 275 52, 290 95, 315 160 C 355 255, 410 295, 500 296"
                        fill="none"
                        stroke="#047857"
                        strokeWidth="3"
                    />
                    <path
                        d="M 110 296 C 155 294, 195 270, 230 215 C 245 190, 253 176, 260 176 C 267 176, 275 190, 290 215 C 325 270, 365 294, 410 296"
                        fill="none"
                        stroke="#86857e"
                        strokeWidth="1.5"
                    />
                </svg>

                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderBottom: '1px solid #e5e2dc',
                        paddingBottom: '20px',
                        fontSize: '20px',
                        color: '#5f5f5a',
                        letterSpacing: '0.04em',
                    }}
                >
                    <span>sadikcoban.com</span>
                    <span style={{ color: '#047857' }}>
                        {tr ? 'TR / EN' : 'EN / TR'}
                    </span>
                </div>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '16px',
                        maxWidth: '780px',
                    }}
                >
                    <div
                        style={{
                            fontSize: '22px',
                            color: '#047857',
                            letterSpacing: '0.02em',
                        }}
                    >
                        {tr ? 'İstatistik 4. Sınıf · Marmara Üniversitesi' : 'Statistics Senior · Marmara University'}
                    </div>
                    <div
                        style={{
                            fontSize: '74px',
                            fontWeight: 700,
                            letterSpacing: '-0.03em',
                            lineHeight: 1.05,
                            color: '#1a1a1a',
                        }}
                    >
                        Sadık Çoban
                    </div>
                    <div
                        style={{
                            fontSize: '28px',
                            lineHeight: 1.45,
                            color: '#454540',
                            marginTop: '6px',
                        }}
                    >
                        {tr
                            ? 'İstatistiksel modelleme, tablosal makine öğrenmesi ve çıktıları doğrulanabilir yazılımlar.'
                            : 'Statistical modelling, tabular machine learning, and working software with verifiable outputs.'}
                    </div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        borderTop: '1px solid #e5e2dc',
                        paddingTop: '22px',
                        fontSize: '20px',
                        color: '#5f5f5a',
                    }}
                >
                    <span>
                        {tr
                            ? 'Araç Fiyat Tahmini  ·  CRAN MFF  ·  DSC Marmara'
                            : 'Car Price Model  ·  CRAN MFF  ·  DSC Marmara'}
                    </span>
                    <span style={{ color: '#86857e' }}>
                        {tr ? 'İstanbul' : 'Istanbul'}
                    </span>
                </div>
            </div>
        ),
        { ...size }
    );
}
