// A university campus standing on an open book, in front of a shield: the logo idea as a scene.
// Drawn for navy backgrounds. Decorative, so screen readers skip it.

const range = (n) => Array.from({ length: n }, (_, i) => i);

function Wing({ x, lit = [] }) {
    return (
        <g>
            <rect x={x} y="262" width="150" height="138" fill="#C9D8F6" />
            <rect x={x - 5} y="252" width="160" height="12" rx="2" fill="#E9F0FD" />
            <rect x={x} y="326" width="150" height="5" fill="#AFC4EE" />
            {range(2).map((row) =>
                range(4).map((col) => (
                    <path
                        key={`${row}-${col}`}
                        d={`M${x + 14 + col * 33} ${row ? 386 : 316}v-32a11 11 0 0 1 22 0v32z`}
                        fill={lit.includes(row * 4 + col) ? "#FFDF9E" : "#2B4F9E"}
                    />
                )),
            )}
        </g>
    );
}

function Tree({ x, y, s = 1 }) {
    return (
        <g transform={`translate(${x} ${y}) scale(${s})`}>
            <rect x="-3" y="-26" width="6" height="28" rx="2" fill="#0E5F4B" />
            <ellipse cx="0" cy="-52" rx="23" ry="33" fill="#159B72" />
            <path d="M0-85a23 33 0 0 1 0 66z" fill="#0F7F5D" />
        </g>
    );
}

export default function CampusArt({ className = "" }) {
    return (
        <svg className={className} viewBox="0 0 720 560" fill="none" aria-hidden="true">
            {/* Shield */}
            <path d="M360 10c62 48 142 72 238 74v178c0 128-96 216-238 268C218 478 122 390 122 262V84c96-2 176-26 238-74Z" fill="#3678E5" fillOpacity=".2" stroke="#6FA0F2" strokeOpacity=".7" strokeWidth="3" strokeLinejoin="round" />
            <path d="M360 40c58 40 130 61 214 65v157c0 114-84 194-214 242C230 456 146 376 146 262V105c84-4 156-25 214-65Z" stroke="#6FA0F2" strokeOpacity=".32" strokeWidth="2" strokeLinejoin="round" />

            {/* Clock tower */}
            <path d="M360 62v26" stroke="#E9F0FD" strokeWidth="4" strokeLinecap="round" />
            <path d="M326 126c0-26 14-40 34-40s34 14 34 40z" fill="#3678E5" />
            <path d="M360 86c20 0 34 14 34 40h-34z" fill="#2456C5" />
            <rect x="318" y="124" width="84" height="9" rx="2" fill="#F5F8FE" />
            <rect x="324" y="133" width="72" height="66" fill="#DCE7FB" />
            <rect x="360" y="133" width="36" height="66" fill="#C9D8F6" />
            <circle cx="360" cy="165" r="19" fill="#fff" stroke="#2456C5" strokeWidth="3.500" />
            <path d="M360 154v11l8 6" stroke="#101D3A" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />

            {/* Wings */}
            <Wing x={116} lit={[1, 6]} />
            <Wing x={454} lit={[3, 4, 5]} />

            {/* Main hall */}
            <rect x="258" y="246" width="204" height="154" fill="#E3ECFC" />
            <path d="M360 186 478 244H242l118-58Z" fill="#F7FAFF" />
            <path d="M360 199 447 238H273l87-39Z" fill="#C9D8F6" />
            <path d="M360 206l12 4.300v8.500c0 6.800-4.800 11.800-12 14.700-7.200-2.900-12-7.900-12-14.700v-8.500l12-4.300Z" fill="#2456C5" />
            <path d="m355 219 4 4 7-7.500" stroke="#fff" strokeWidth="2.600" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="248" y="244" width="224" height="13" rx="2" fill="#fff" />
            <rect x="262" y="257" width="196" height="143" fill="#24478F" />
            <path d="M338 400v-74a22 22 0 0 1 44 0v74z" fill="#FFDF9E" />
            <path d="M360 304v96" stroke="#D9A94A" strokeWidth="2" />
            {[268, 304, 398, 434].map((x) => (
                <g key={x}>
                    <rect x={x} y="264" width="18" height="130" fill="#F7FAFF" />
                    <rect x={x + 11} y="264" width="7" height="130" fill="#CBD9F6" />
                    <rect x={x - 4} y="257" width="26" height="8" rx="1.500" fill="#fff" />
                    <rect x={x - 4} y="392" width="26" height="8" rx="1.500" fill="#fff" />
                </g>
            ))}
            <path d="M248 400h224v9H248zM236 409h248v9H236zM224 418h272v10H224z" fill="#EDF3FE" />
            <path d="M236 409h248M224 418h272" stroke="#B9CBF0" strokeWidth="1.500" />

            <Tree x={96} y={424} s={1.150} />
            <Tree x={210} y={430} s={0.780} />
            <Tree x={512} y={430} s={0.780} />
            <Tree x={626} y={424} s={1.150} />

            {/* Open book */}
            <path d="M360 552c-70-30-180-36-316-18l-14-96h660l-14 96c-136-18-246-12-316 18Z" fill="#2456C5" />
            <path d="M360 534c-72-32-178-38-300-22l-16-92c128-22 246-12 316 22v92Z" fill="#fff" />
            <path d="M360 534c72-32 178-38 300-22l16-92c-128-22-246-12-316 22v92Z" fill="#EAF0FC" />
            <path d="M360 442v92" stroke="#A9C0EC" strokeWidth="3" />
            <path d="M92 448c86-10 164-3 226 18M96 468c84-9 160-2 222 18M100 488c82-8 156-1 218 18" stroke="#B9CBF0" strokeWidth="4" strokeLinecap="round" />
            <path d="M628 448c-86-10-164-3-226 18M624 468c-84-9-160-2-222 18M620 488c-60-6-114-4-162 6" stroke="#A9C0EC" strokeWidth="4" strokeLinecap="round" />
        </svg>
    );
}
