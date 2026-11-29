import type {
  AppConfig,
  AppPlugin,
  DiagramComment,
  UserAccount,
  VehicleCategory,
  WiringDiagram,
} from "@/types/autowire";

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

const TOYOTA_ECU_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" width="900" height="520">
  <rect width="900" height="520" fill="#0f172a"/>
  <g stroke="#1e293b" stroke-width="1">
    <path d="M0 40 H900 M0 80 H900 M0 120 H900 M0 160 H900 M0 200 H900 M0 240 H900 M0 280 H900 M0 320 H900 M0 360 H900 M0 400 H900 M0 440 H900 M0 480 H900"/>
    <path d="M60 0 V520 M120 0 V520 M180 0 V520 M240 0 V520 M300 0 V520 M360 0 V520 M420 0 V520 M480 0 V520 M540 0 V520 M600 0 V520 M660 0 V520 M720 0 V520 M780 0 V520 M840 0 V520"/>
  </g>
  <text x="28" y="34" fill="#38bdf8" font-family="monospace" font-size="18" font-weight="bold">TOYOTA 1NZ-FE / NZE161 — IGNITION COIL &amp; EFI MAIN RELAY SCHEMATIC</text>
  <!-- Battery -->
  <rect x="35" y="75" width="120" height="75" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
  <text x="95" y="105" text-anchor="middle" fill="#fbbf24" font-family="monospace" font-size="14" font-weight="bold">BATTERY 12V</text>
  <text x="95" y="128" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="12">+B (FL MAIN)</text>
  <!-- AM2 Fuse -->
  <rect x="200" y="90" width="90" height="44" rx="6" fill="#1e293b" stroke="#ef4444" stroke-width="2"/>
  <text x="245" y="110" text-anchor="middle" fill="#fca5a5" font-family="monospace" font-size="12" font-weight="bold">AM2 FUSE</text>
  <text x="245" y="126" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="11">15A / 30A</text>
  <!-- Ignition Switch -->
  <rect x="340" y="80" width="130" height="65" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2"/>
  <text x="405" y="105" text-anchor="middle" fill="#7dd3fc" font-family="monospace" font-size="13" font-weight="bold">IG SW (IG2)</text>
  <text x="405" y="126" text-anchor="middle" fill="#cbd5e1" font-family="monospace" font-size="11">PIN 6 -> IG2</text>
  <!-- EFI Main Relay -->
  <rect x="330" y="205" width="175" height="105" rx="8" fill="#172554" stroke="#60a5fa" stroke-width="2.5"/>
  <text x="417" y="230" text-anchor="middle" fill="#93c5fd" font-family="monospace" font-size="13" font-weight="bold">EFI MAIN RELAY</text>
  <text x="345" y="258" fill="#e2e8f0" font-family="monospace" font-size="11">30: +B Constant</text>
  <text x="345" y="276" fill="#e2e8f0" font-family="monospace" font-size="11">85: Ground (E1)</text>
  <text x="345" y="294" fill="#e2e8f0" font-family="monospace" font-size="10.5">86: ECM MREL | 87: Out</text>
  <!-- ECM -->
  <rect x="570" y="75" width="295" height="235" rx="10" fill="#1e293b" stroke="#22c55e" stroke-width="2.5"/>
  <text x="717" y="103" text-anchor="middle" fill="#4ade80" font-family="monospace" font-size="15" font-weight="bold">ENGINE ECM (A24 / B31)</text>
  <text x="588" y="138" fill="#fef08a" font-family="monospace" font-size="12">B31-12 (+B)  &lt;-- Red/White</text>
  <text x="588" y="168" fill="#93c5fd" font-family="monospace" font-size="12">B31-28 (IGSW)&lt;-- Black/Red</text>
  <text x="588" y="198" fill="#fb923c" font-family="monospace" font-size="12">A24-14 (IGT1)--&gt; Yellow (Cyl 1)</text>
  <text x="588" y="228" fill="#fb923c" font-family="monospace" font-size="12">A24-15 (IGT2)--&gt; Green  (Cyl 2)</text>
  <text x="588" y="258" fill="#c084fc" font-family="monospace" font-size="12">A24-22 (IGF) &lt;-- Blue/Yellow</text>
  <text x="588" y="288" fill="#94a3b8" font-family="monospace" font-size="12">A24-01 (E1)  --&gt; Brown (GND)</text>
  <!-- Coils -->
  <rect x="570" y="365" width="295" height="115" rx="8" fill="#1e293b" stroke="#f97316" stroke-width="2"/>
  <text x="717" y="392" text-anchor="middle" fill="#fdba74" font-family="monospace" font-size="14" font-weight="bold">4-PIN SMART IGNITION COILS</text>
  <text x="586" y="420" fill="#fca5a5" font-family="monospace" font-size="11">PIN 1: +B 12V (Black/White from IG2)</text>
  <text x="586" y="442" fill="#fde047" font-family="monospace" font-size="11">PIN 2: IGT Trigger (5V Pulse from ECM)</text>
  <text x="586" y="464" fill="#c084fc" font-family="monospace" font-size="11">PIN 3: IGF Confirm | PIN 4: GND (Brown)</text>
  <!-- Wires -->
  <path d="M155 112 H200" stroke="#ef4444" stroke-width="4" fill="none"/>
  <path d="M290 112 H340" stroke="#ef4444" stroke-width="4" fill="none"/>
  <path d="M470 112 H530 V164 H570" stroke="#f87171" stroke-width="3.5" fill="none"/>
  <path d="M505 257 H545 V134 H570" stroke="#fbbf24" stroke-width="3.5" fill="none"/>
  <path d="M510 112 V415 H570" stroke="#e2e8f0" stroke-width="3" stroke-dasharray="6,4" fill="none"/>
  <path d="M717 310 V365" stroke="#fb923c" stroke-width="3.5" fill="none"/>
  <!-- Ground Box -->
  <rect x="35" y="370" width="275" height="110" rx="8" fill="#111827" stroke="#64748b" stroke-width="2"/>
  <text x="55" y="398" fill="#38bdf8" font-family="monospace" font-size="13" font-weight="bold">QUICK DIAGNOSTIC CHECKS:</text>
  <text x="55" y="423" fill="#e2e8f0" font-family="monospace" font-size="11">1. Key ON: Coil Pin 1 must have 12.0V+</text>
  <text x="55" y="445" fill="#e2e8f0" font-family="monospace" font-size="11">2. Cranking: IGT Pin 2 pulses 0-5V</text>
  <text x="55" y="467" fill="#e2e8f0" font-family="monospace" font-size="11">3. Missing IGF cuts injector pulse!</text>
</svg>
`);

const SUZUKI_FUEL_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" width="900" height="520">
  <rect width="900" height="520" fill="#0f172a"/>
  <text x="28" y="34" fill="#34d399" font-family="monospace" font-size="18" font-weight="bold">SUZUKI WAGON R / ALTO (K6A / R06A) — FUEL PUMP &amp; MAIN RELAY</text>
  <rect x="40" y="80" width="180" height="90" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
  <text x="130" y="112" text-anchor="middle" fill="#fbbf24" font-family="monospace" font-size="14" font-weight="bold">FUSE BOX (ENG ROOM)</text>
  <text x="130" y="138" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="12">FI MAIN: 15A (Red)</text>
  <text x="130" y="156" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="12">IG COIL: 15A (Wht/Blk)</text>

  <rect x="300" y="80" width="230" height="130" rx="8" fill="#172554" stroke="#38bdf8" stroke-width="2.5"/>
  <text x="415" y="108" text-anchor="middle" fill="#7dd3fc" font-family="monospace" font-size="14" font-weight="bold">FUEL PUMP RELAY (4-PIN)</text>
  <text x="320" y="138" fill="#fde047" font-family="monospace" font-size="12">PIN 30: +12V from FI Fuse (Wht/Red)</text>
  <text x="320" y="160" fill="#93c5fd" font-family="monospace" font-size="12">PIN 85: IG1 +12V (Black/White)</text>
  <text x="320" y="182" fill="#4ade80" font-family="monospace" font-size="12">PIN 86: ECM Ground Control (Pnk/Blk)</text>
  <text x="320" y="200" fill="#fb923c" font-family="monospace" font-size="12">PIN 87: To Pump Motor (Pink)</text>

  <rect x="610" y="80" width="240" height="130" rx="8" fill="#1e293b" stroke="#ec4899" stroke-width="2.5"/>
  <text x="730" y="112" text-anchor="middle" fill="#f472b6" font-family="monospace" font-size="14" font-weight="bold">IN-TANK FUEL PUMP</text>
  <text x="630" y="142" fill="#fbcfe8" font-family="monospace" font-size="12">PIN 4: +12V Feed (Pink)</text>
  <text x="630" y="166" fill="#cbd5e1" font-family="monospace" font-size="12">PIN 5: Body Ground (Black)</text>
  <text x="630" y="190" fill="#94a3b8" font-family="monospace" font-size="12">PIN 1-2: Level Sender (Yel/Red)</text>

  <rect x="300" y="275" width="550" height="185" rx="8" fill="#1e293b" stroke="#22c55e" stroke-width="2"/>
  <text x="325" y="308" fill="#4ade80" font-family="monospace" font-size="14" font-weight="bold">TECHNICIAN CONNECTION &amp; TEST PROCEDURE</text>
  <text x="325" y="338" fill="#e2e8f0" font-family="monospace" font-size="12">• Key ON primes pump for 2.5 seconds via ECM Pin 86 (Low-side trigger).</text>
  <text x="325" y="364" fill="#e2e8f0" font-family="monospace" font-size="12">• If no crank prime: Jump Relay Pin 30 to Pin 87 to test pump motor directly.</text>
  <text x="325" y="390" fill="#e2e8f0" font-family="monospace" font-size="12">• Pump current draw normal range: 3.5A – 5.2A @ 12.6V (3.0 bar pressure).</text>
  <text x="325" y="416" fill="#fde047" font-family="monospace" font-size="12">• Common fault: Burned Pink/Black ground driver or oxidized rear tank plug.</text>

  <path d="M220 125 H300" stroke="#ef4444" stroke-width="4" fill="none"/>
  <path d="M530 145 H610" stroke="#ec4899" stroke-width="4" fill="none"/>
</svg>
`);

const HONDA_HYBRID_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" width="900" height="520">
  <rect width="900" height="520" fill="#0f172a"/>
  <text x="28" y="34" fill="#fb923c" font-family="monospace" font-size="18" font-weight="bold">HONDA FIT GP5 / VEZEL RU3 — 12V DC-DC CHARGING &amp; ELD SENSOR</text>
  <rect x="40" y="85" width="230" height="125" rx="8" fill="#431407" stroke="#f97316" stroke-width="2.5"/>
  <text x="155" y="118" text-anchor="middle" fill="#fdba74" font-family="monospace" font-size="14" font-weight="bold">IPU / DC-DC CONVERTER</text>
  <text x="60" y="146" fill="#fed7aa" font-family="monospace" font-size="12">HV Input: 173V DC (Orange)</text>
  <text x="60" y="170" fill="#fde047" font-family="monospace" font-size="12">12V Output: 13.8V - 14.4V</text>
  <text x="60" y="194" fill="#93c5fd" font-family="monospace" font-size="12">LIN Control: Pin B4 (White)</text>

  <rect x="340" y="85" width="220" height="125" rx="8" fill="#1e293b" stroke="#38bdf8" stroke-width="2.5"/>
  <text x="450" y="118" text-anchor="middle" fill="#7dd3fc" font-family="monospace" font-size="14" font-weight="bold">UNDER-HOOD FUSE / ELD</text>
  <text x="360" y="148" fill="#e2e8f0" font-family="monospace" font-size="12">MAIN 100A Bolt-In Fuse</text>
  <text x="360" y="172" fill="#e2e8f0" font-family="monospace" font-size="12">ELD Pin 1: Blk/Yel (+12V IG)</text>
  <text x="360" y="194" fill="#4ade80" font-family="monospace" font-size="12">ELD Pin 3: Grn/Red (Signal)</text>

  <rect x="630" y="85" width="225" height="125" rx="8" fill="#1e293b" stroke="#22c55e" stroke-width="2.5"/>
  <text x="742" y="118" text-anchor="middle" fill="#4ade80" font-family="monospace" font-size="14" font-weight="bold">12V AUX BATTERY</text>
  <text x="650" y="148" fill="#fca5a5" font-family="monospace" font-size="12">POS (+): Red 4 AWG</text>
  <text x="650" y="172" fill="#cbd5e1" font-family="monospace" font-size="12">NEG (-): Battery Sensor</text>
  <text x="650" y="194" fill="#94a3b8" font-family="monospace" font-size="12">Chassis GND: G101</text>

  <rect x="40" y="265" width="815" height="190" rx="8" fill="#111827" stroke="#f59e0b" stroke-width="2"/>
  <text x="65" y="298" fill="#fbbf24" font-family="monospace" font-size="14" font-weight="bold">SAFETY &amp; WIRING NOTES (HYBRID SYSTEM)</text>
  <text x="65" y="330" fill="#fca5a5" font-family="monospace" font-size="12">! ALWAYS pull orange Service Plug &amp; wait 10 mins before touching HV orange cables.</text>
  <text x="65" y="358" fill="#e2e8f0" font-family="monospace" font-size="12">• READY ON with 12.1V (no charge): Check 100A fuse + DC-DC 12V output terminal.</text>
  <text x="65" y="386" fill="#e2e8f0" font-family="monospace" font-size="12">• Battery current sensor on negative post uses 2-pin LIN wire (fault = P16BB).</text>
  <text x="65" y="414" fill="#38bdf8" font-family="monospace" font-size="12">• Headlights ON forces DC-DC converter from 12.8V eco mode to 14.3V boost.</text>

  <path d="M270 148 H340" stroke="#ef4444" stroke-width="5" fill="none"/>
  <path d="M560 148 H630" stroke="#ef4444" stroke-width="5" fill="none"/>
</svg>
`);

const NISSAN_HEADLIGHT_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" width="900" height="520">
  <rect width="900" height="520" fill="#0f172a"/>
  <text x="28" y="34" fill="#60a5fa" font-family="monospace" font-size="18" font-weight="bold">NISSAN NV200 / CARAVAN — HEADLIGHT RELAY &amp; IPDM GROUND SWITCHING</text>
  <rect x="45" y="85" width="210" height="120" rx="8" fill="#1e293b" stroke="#60a5fa" stroke-width="2.5"/>
  <text x="150" y="115" text-anchor="middle" fill="#93c5fd" font-family="monospace" font-size="14" font-weight="bold">COMBI SWITCH</text>
  <text x="65" y="145" fill="#e2e8f0" font-family="monospace" font-size="12">LOW BEAM: Brown/White</text>
  <text x="65" y="168" fill="#e2e8f0" font-family="monospace" font-size="12">HIGH BEAM: Blue/Black</text>
  <text x="65" y="191" fill="#94a3b8" font-family="monospace" font-size="12">COMMON: Black (GND)</text>

  <rect x="325" y="85" width="245" height="120" rx="8" fill="#172554" stroke="#38bdf8" stroke-width="2.5"/>
  <text x="447" y="115" text-anchor="middle" fill="#7dd3fc" font-family="monospace" font-size="14" font-weight="bold">HEADLIGHT RELAYS (5-PIN)</text>
  <text x="345" y="145" fill="#fca5a5" font-family="monospace" font-size="12">H/L LO FUSE 15A (L) / 15A (R)</text>
  <text x="345" y="168" fill="#fde047" font-family="monospace" font-size="12">H/L HI FUSE 15A (L) / 15A (R)</text>
  <text x="345" y="191" fill="#4ade80" font-family="monospace" font-size="12">Relay Coil +B: Red/Yellow</text>

  <rect x="640" y="85" width="215" height="120" rx="8" fill="#1e293b" stroke="#facc15" stroke-width="2.5"/>
  <text x="747" y="115" text-anchor="middle" fill="#fde047" font-family="monospace" font-size="14" font-weight="bold">H4 BULB SOCKET</text>
  <text x="660" y="145" fill="#e2e8f0" font-family="monospace" font-size="12">LEFT: Ground (Black)</text>
  <text x="660" y="168" fill="#e2e8f0" font-family="monospace" font-size="12">TOP: Low Beam (Red/Blk)</text>
  <text x="660" y="191" fill="#e2e8f0" font-family="monospace" font-size="12">RIGHT: High Beam (Blu)</text>

  <rect x="45" y="265" width="810" height="185" rx="8" fill="#1e293b" stroke="#475569" stroke-width="2"/>
  <text x="70" y="300" fill="#38bdf8" font-family="monospace" font-size="14" font-weight="bold">CONVERSION &amp; RELAY UPGRADE GUIDE (FOR HALOGEN / LED)</text>
  <text x="70" y="332" fill="#e2e8f0" font-family="monospace" font-size="12">1. Nissan uses NEGATIVE-SWITCHED bulbs on older models and IPDM on newer models.</text>
  <text x="70" y="360" fill="#e2e8f0" font-family="monospace" font-size="12">2. When adding external 4-pin heavy-duty relays, tap +12V via 20A inline fuse.</text>
  <text x="70" y="388" fill="#e2e8f0" font-family="monospace" font-size="12">3. Connect H4 socket common pin to solid chassis earth (less than 0.2 Ohm).</text>
  <path d="M255 145 H325" stroke="#38bdf8" stroke-width="4" fill="none"/>
  <path d="M570 145 H640" stroke="#facc15" stroke-width="4" fill="none"/>
</svg>
`);

const BAJAJ_CDI_SVG = svgToDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" width="900" height="520">
  <rect width="900" height="520" fill="#0f172a"/>
  <text x="28" y="34" fill="#a78bfa" font-family="monospace" font-size="18" font-weight="bold">BAJAJ RE 4-STROKE / MOTORCYCLE — STATOR, REGULATOR &amp; DC CDI</text>
  <rect x="45" y="85" width="215" height="130" rx="8" fill="#1e293b" stroke="#a78bfa" stroke-width="2.5"/>
  <text x="152" y="115" text-anchor="middle" fill="#c4b5fd" font-family="monospace" font-size="14" font-weight="bold">MAGNETO STATOR</text>
  <text x="65" y="145" fill="#fde047" font-family="monospace" font-size="12">Charge Coils: Blue/White x2</text>
  <text x="65" y="170" fill="#f87171" font-family="monospace" font-size="12">Pickup Pulsar: White/Red</text>
  <text x="65" y="195" fill="#94a3b8" font-family="monospace" font-size="12">Pickup Ground: Black/Yellow</text>

  <rect x="330" y="85" width="235" height="130" rx="8" fill="#1e293b" stroke="#22c55e" stroke-width="2.5"/>
  <text x="447" y="115" text-anchor="middle" fill="#4ade80" font-family="monospace" font-size="14" font-weight="bold">RR UNIT (REGULATOR)</text>
  <text x="350" y="145" fill="#fde047" font-family="monospace" font-size="12">AC IN: Blue/White (25-60V AC)</text>
  <text x="350" y="170" fill="#fca5a5" font-family="monospace" font-size="12">DC OUT (+): White/Red (14.2V)</text>
  <text x="350" y="195" fill="#cbd5e1" font-family="monospace" font-size="12">GND (-): Black/Yellow</text>

  <rect x="635" y="85" width="220" height="130" rx="8" fill="#1e293b" stroke="#f59e0b" stroke-width="2.5"/>
  <text x="745" y="115" text-anchor="middle" fill="#fbbf24" font-family="monospace" font-size="14" font-weight="bold">DC CDI &amp; HT COIL</text>
  <text x="655" y="145" fill="#fdba74" font-family="monospace" font-size="12">Pin 1: +12V IG (Brown)</text>
  <text x="655" y="170" fill="#f87171" font-family="monospace" font-size="12">Pin 2: Pickup (White/Red)</text>
  <text x="655" y="195" fill="#38bdf8" font-family="monospace" font-size="12">Pin 3: HT Coil (Black/Red)</text>

  <rect x="45" y="270" width="810" height="180" rx="8" fill="#111827" stroke="#8b5cf6" stroke-width="2"/>
  <text x="70" y="305" fill="#c4b5fd" font-family="monospace" font-size="14" font-weight="bold">TESTING VALUES (MULTIMETER QUICK CHECK)</text>
  <text x="70" y="335" fill="#e2e8f0" font-family="monospace" font-size="12">• Pulsar / Pickup coil resistance: 180 – 240 Ohms (White/Red to Black/Yellow).</text>
  <text x="70" y="363" fill="#e2e8f0" font-family="monospace" font-size="12">• Stator charging AC voltage at 3000 RPM (unplugged): 40V+ AC between Blue/Whites.</text>
  <text x="70" y="391" fill="#e2e8f0" font-family="monospace" font-size="12">• DC CDI needs steady 12V on Brown wire when key ON — check Kill Switch &amp; 10A fuse.</text>
  <path d="M260 145 H330" stroke="#fde047" stroke-width="4" fill="none"/>
  <path d="M565 145 H635" stroke="#f59e0b" stroke-width="4" fill="none"/>
</svg>
`);

export const SEED_USERS: UserAccount[] = [
  {
    username: "admin",
    password: "admin123",
    displayName: "Chief Admin",
    role: "admin",
    purchasedDiagramIds: ["diag-honda-hybrid", "diag-bajaj-cdi"],
    purchasedPluginIds: [],
    createdAt: "2026-01-10T08:00:00.000Z",
  },
  {
    username: "tech1",
    password: "1234",
    displayName: "Kasun (Auto Electrician)",
    role: "technician",
    purchasedDiagramIds: [],
    purchasedPluginIds: [],
    createdAt: "2026-02-15T09:30:00.000Z",
  },
];

export const SEED_CATEGORIES: VehicleCategory[] = [
  {
    id: "cat-toyota-nze161",
    make: "Toyota",
    model: "Corolla / Axio NZE161",
    chassisOrEngine: "1NZ-FE / 2NR-FE",
    icon: "Car",
    order: 1,
  },
  {
    id: "cat-honda-gp5",
    make: "Honda",
    model: "Fit GP5 / Vezel RU3",
    chassisOrEngine: "LEB-H1 Hybrid",
    icon: "Zap",
    order: 2,
  },
  {
    id: "cat-suzuki-wagonr",
    make: "Suzuki",
    model: "WagonR / Alto",
    chassisOrEngine: "R06A / K6A",
    icon: "Gauge",
    order: 3,
  },
  {
    id: "cat-nissan-nv200",
    make: "Nissan",
    model: "NV200 / Caravan",
    chassisOrEngine: "HR16DE / YD25",
    icon: "Truck",
    order: 4,
  },
  {
    id: "cat-bajaj-re",
    make: "Bajaj",
    model: "RE 4S / Motorcycle",
    chassisOrEngine: "205cc / DTS-i",
    icon: "Wrench",
    order: 5,
  },
];

export const SEED_DIAGRAMS: WiringDiagram[] = [
  {
    id: "diag-toyota-ign",
    title: "1NZ-FE Ignition Coil & EFI Main Relay Wiring",
    categoryId: "cat-toyota-nze161",
    make: "Toyota",
    model: "Corolla / Axio NZE161",
    system: "Ignition & ECU",
    summary:
      "Complete 4-pin smart coil wiring, EFI main relay trigger (MREL), and ECM +B/IGSW power supply connections for quick no-spark troubleshooting.",
    imageDataUrl: TOYOTA_ECU_SVG,
    mediaType: "diagram",
    connections: [
      {
        pinOrWire: "Coil Pin 1 (+B)",
        color: "Black / White",
        colorHex: "#e2e8f0",
        destination: "AM2 Fuse (15A) via IG2 Switch",
        note: "Must show full battery voltage (12V+) when ignition key is ON.",
      },
      {
        pinOrWire: "Coil Pin 2 (IGT1-4)",
        color: "Yellow / Green",
        colorHex: "#facc15",
        destination: "ECM Connector A24 Pins 14-17",
        note: "5V square-wave trigger pulse from ECM during cranking/running.",
      },
      {
        pinOrWire: "Coil Pin 3 (IGF)",
        color: "Blue / Yellow",
        colorHex: "#38bdf8",
        destination: "ECM Connector A24 Pin 22",
        note: "Ignition confirmation feedback. If open, ECM shuts off fuel injectors.",
      },
      {
        pinOrWire: "Coil Pin 4 (GND)",
        color: "Brown",
        colorHex: "#a16207",
        destination: "Cylinder Head Earth (E1)",
        note: "Verify less than 0.2 Ohm resistance to battery negative.",
      },
    ],
    tags: ["toyota", "1nz-fe", "nze161", "axio", "coil", "ignition", "efi", "relay", "ecu"],
    isPaid: false,
    priceLkr: 0,
    uploadedBy: "admin",
    createdAt: "2026-03-01T10:00:00.000Z",
    cachedOffline: true,
  },
  {
    id: "diag-suzuki-fuel",
    title: "Suzuki Fuel Pump Relay & In-Tank Sender Pinout",
    categoryId: "cat-suzuki-wagonr",
    make: "Suzuki",
    model: "WagonR / Alto",
    system: "Fuel System",
    summary:
      "4-pin fuel pump relay layout, FI main fuse feed, ECM low-side trigger wire, and tank connector pinout for crank-no-start diagnosis.",
    imageDataUrl: SUZUKI_FUEL_SVG,
    mediaType: "diagram",
    connections: [
      {
        pinOrWire: "Relay Pin 30",
        color: "White / Red",
        colorHex: "#ef4444",
        destination: "FI Main 15A Fuse (+12V Constant)",
        note: "Always live battery supply from engine bay fuse box.",
      },
      {
        pinOrWire: "Relay Pin 86",
        color: "Pink / Black",
        colorHex: "#ec4899",
        destination: "ECM Fuel Pump Driver",
        note: "ECM pulls this wire to ground for 2.5s at Key ON and continuously when cranking.",
      },
      {
        pinOrWire: "Tank Pin 4 (+)",
        color: "Pink",
        colorHex: "#f472b6",
        destination: "Relay Pin 87 Output",
        note: "Normal pump current draw is 3.5A to 5.2A.",
      },
    ],
    tags: ["suzuki", "wagonr", "alto", "k6a", "r06a", "fuel pump", "relay", "no start"],
    isPaid: false,
    priceLkr: 0,
    uploadedBy: "admin",
    createdAt: "2026-03-05T11:30:00.000Z",
    cachedOffline: true,
  },
  {
    id: "diag-nissan-hl",
    title: "NV200 / Caravan Headlight Relay & H4 Bulb Wiring",
    categoryId: "cat-nissan-nv200",
    make: "Nissan",
    model: "NV200 / Caravan",
    system: "Lighting",
    summary:
      "Negative-switched vs IPDM headlight relay layout, H4 socket pin orientation, and heavy-duty external relay upgrade wiring.",
    imageDataUrl: NISSAN_HEADLIGHT_SVG,
    mediaType: "diagram",
    connections: [
      {
        pinOrWire: "H4 Left Pin",
        color: "Black",
        colorHex: "#64748b",
        destination: "Chassis Earth / Relay Output",
        note: "Check ground voltage drop before replacing bulbs.",
      },
      {
        pinOrWire: "H4 Top Pin",
        color: "Red / Black",
        colorHex: "#f87171",
        destination: "Low Beam 15A Fuse",
        note: "Low beam filament feed.",
      },
      {
        pinOrWire: "H4 Right Pin",
        color: "Blue",
        colorHex: "#3b82f6",
        destination: "High Beam 15A Fuse",
        note: "High beam filament feed.",
      },
    ],
    tags: ["nissan", "nv200", "caravan", "headlight", "h4", "relay", "lighting"],
    isPaid: false,
    priceLkr: 0,
    uploadedBy: "admin",
    createdAt: "2026-03-10T14:20:00.000Z",
    cachedOffline: true,
  },
  {
    id: "diag-honda-hybrid",
    title: "Honda Fit GP5 / Vezel DC-DC Converter & ELD Charging",
    categoryId: "cat-honda-gp5",
    make: "Honda",
    model: "Fit GP5 / Vezel RU3",
    system: "Charging & Hybrid",
    summary:
      "Pro Technician Pack: 12V charging via IPU DC-DC converter, 100A main fuse check, ELD 3-pin signal values, and LIN battery sensor wiring.",
    imageDataUrl: HONDA_HYBRID_SVG,
    mediaType: "diagram",
    connections: [
      {
        pinOrWire: "DC-DC 12V Stud",
        color: "Red (4 AWG)",
        colorHex: "#ef4444",
        destination: "Under-hood 100A Fuse -> Battery (+)",
        note: "Outputs 13.8V–14.4V in READY mode; drops to 12.8V under low load.",
      },
      {
        pinOrWire: "ELD Pin 3 (Signal)",
        color: "Green / Red",
        colorHex: "#22c55e",
        destination: "PCM Electrical Load Input",
        note: "Voltage varies between 0.5V and 4.5V based on cabin electrical load.",
      },
      {
        pinOrWire: "IBS LIN Wire",
        color: "White",
        colorHex: "#f8fafc",
        destination: "PCM / DC-DC Control",
        note: "Broken LIN wire triggers charging warning & P16BB.",
      },
    ],
    tags: ["honda", "fit", "gp5", "vezel", "hybrid", "dc-dc", "charging", "eld", "12v"],
    isPaid: true,
    priceLkr: 750,
    uploadedBy: "admin",
    createdAt: "2026-03-14T09:00:00.000Z",
    cachedOffline: true,
  },
  {
    id: "diag-bajaj-cdi",
    title: "Bajaj RE 4S / Motorcycle Stator, RR Unit & DC CDI",
    categoryId: "cat-bajaj-re",
    make: "Bajaj",
    model: "RE 4S / Motorcycle",
    system: "Ignition & Charging",
    summary:
      "Pro Pack: Stator AC coil readings, Regulator/Rectifier (RR) pinout, Pickup pulsar Ohms, and DC CDI ignition coil wiring.",
    imageDataUrl: BAJAJ_CDI_SVG,
    mediaType: "diagram",
    connections: [
      {
        pinOrWire: "Stator Charge Wires",
        color: "Blue / White (x2)",
        colorHex: "#38bdf8",
        destination: "RR Unit AC Inputs",
        note: "Measure 25V–60V AC at 3000 RPM when disconnected from RR.",
      },
      {
        pinOrWire: "Pickup Pulsar",
        color: "White / Red",
        colorHex: "#f87171",
        destination: "DC CDI Pin 2",
        note: "Expected coil resistance: 180–240 Ohms.",
      },
      {
        pinOrWire: "CDI Power (+12V)",
        color: "Brown",
        colorHex: "#b45309",
        destination: "Ignition Switch Output (10A Fuse)",
        note: "Verify steady 12V DC at CDI plug with key ON.",
      },
    ],
    tags: ["bajaj", "three wheeler", "re", "cdi", "stator", "regulator", "bike", "spark"],
    isPaid: true,
    priceLkr: 500,
    uploadedBy: "admin",
    createdAt: "2026-03-18T16:15:00.000Z",
    cachedOffline: true,
  },
];

export const SEED_COMMENTS: DiagramComment[] = [
  {
    id: "cmt-1",
    diagramId: "diag-toyota-ign",
    username: "tech1",
    userRole: "technician",
    text: "Verified on a 2014 Axio NZE161 — corroded IGF wire near the intake manifold harness caused sudden stalling after 3 seconds.",
    createdAt: "2026-03-19T10:15:00.000Z",
    syncStatus: "synced",
  },
  {
    id: "cmt-2",
    diagramId: "diag-suzuki-fuel",
    username: "admin",
    userRole: "admin",
    text: "Tip for students: Always check the Pink/Black wire with an LED test light (not a heavy halogen bulb) to avoid damaging the ECM driver.",
    createdAt: "2026-03-20T08:45:00.000Z",
    syncStatus: "synced",
  },
];

export const SEED_PLUGINS: AppPlugin[] = [
  {
    id: "plugin-wire-calc",
    name: "Wire Gauge & Voltage Drop Calculator",
    description:
      "Calculate safe automotive cable size (mm² / AWG) and voltage drop based on amps, wire length, and 12V/24V system.",
    kind: "wire-calculator",
    enabled: true,
    isPaid: false,
    priceLkr: 0,
    iconName: "Calculator",
  },
  {
    id: "plugin-relay-guide",
    name: "ISO 4-Pin / 5-Pin Relay Tester",
    description:
      "Interactive terminal reference for Pins 30, 85, 86, 87, 87a with live coil/load wiring check.",
    kind: "relay-guide",
    enabled: true,
    isPaid: false,
    priceLkr: 0,
    iconName: "Cpu",
  },
  {
    id: "plugin-obd-lookup",
    name: "OBD-II Electrical Fault Code Lookup",
    description:
      "Offline quick reference for common electrical DTCs (P0351, P0230, P0562, U0100, P16BB) and probable wiring faults.",
    kind: "obd-lookup",
    enabled: true,
    isPaid: false,
    priceLkr: 0,
    iconName: "Activity",
  },
];

export const SEED_CONFIG: AppConfig = {
  id: "main",
  appName: "RVL AutoWire Pro",
  tagline: "Fast Offline Wiring Diagrams & Pinouts for Technicians & Students",
  announcement: "Works 100% offline after first login • Pro packs link permanently to your username",
  customMenuItems: [
    { id: "menu-ign", label: "Ignition & ECU", filterTag: "Ignition", enabled: true },
    { id: "menu-fuel", label: "Fuel & Relays", filterTag: "Fuel", enabled: true },
    { id: "menu-hybrid", label: "Hybrid / Charging", filterTag: "Charging", enabled: true },
  ],
};
