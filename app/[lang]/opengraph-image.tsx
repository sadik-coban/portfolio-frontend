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
                    width="500"
                    height="350"
                    viewBox="0 0 520 360"
                    style={{
                        position: 'absolute',
                        right: '56px',
                        top: '135px',
                        opacity: 0.30,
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
                        borderBottom: '1px solid #e5e2dc',
                        paddingBottom: '20px',
                        fontSize: '28px',
                        fontWeight: 700,
                        letterSpacing: '-0.03em',
                        color: '#1a1a1a',
                    }}
                >
                    <span>sc</span>
                    <span style={{ color: '#047857' }}>.</span>
                </div>

                <div
                    style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '14px',
                        maxWidth: '640px',
                    }}
                >
                    <div
                        style={{
                            fontSize: '84px',
                            fontWeight: 700,
                            letterSpacing: '-0.035em',
                            lineHeight: 1.05,
                            color: '#1a1a1a',
                        }}
                    >
                        Sadık Çoban
                    </div>
                    <div
                        style={{
                            fontSize: '30px',
                            fontWeight: 500,
                            lineHeight: 1.35,
                            color: '#047857',
                        }}
                    >
                        {tr ? 'İstatistik ve Makine Öğrenmesi' : 'Statistics & Machine Learning'}
                    </div>
                </div>

                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        borderTop: '1px solid #e5e2dc',
                        paddingTop: '22px',
                        fontSize: '20px',
                        color: '#86857e',
                        letterSpacing: '0.03em',
                    }}
                >
                    <span>sadikcoban.com</span>
                </div>
            </div>
        ),
        { ...size }
    );
}
